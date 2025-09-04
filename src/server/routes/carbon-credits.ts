import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { supabase, supabaseAdmin, TABLES } from '../../config/supabase';
import { rateLimiter } from '../middleware/rateLimiter';
import Joi from 'joi';

const router = Router();

// Validation schemas
const carbonCreditSchema = Joi.object({
  facilityId: Joi.string().uuid().required(),
  solarSystemId: Joi.string().uuid().optional(),
  amount: Joi.number().positive().max(10000).required(), // tons of CO2
  price: Joi.number().positive().max(1000).required(), // USD per ton
  calculationMethod: Joi.string().valid('ENERGY_BASED', 'MANUAL', 'THIRD_PARTY').default('ENERGY_BASED'),
  verificationSource: Joi.string().max(200).optional(),
  notes: Joi.string().max(500).optional(),
  expiresAt: Joi.date().iso().min('now').required(),
});

const updateCarbonCreditSchema = carbonCreditSchema.fork(['facilityId'], (schema) => schema.optional());

const calculationRequestSchema = Joi.object({
  facilityId: Joi.string().uuid().required(),
  solarSystemId: Joi.string().uuid().optional(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
  calculationMethod: Joi.string().valid('ENERGY_BASED', 'MANUAL', 'THIRD_PARTY').default('ENERGY_BASED'),
});

// Carbon credit calculation constants
const CARBON_FACTORS = {
  GRID_ELECTRICITY: 0.5, // kg CO2 per kWh (average grid mix)
  SOLAR_ELECTRICITY: 0.0, // kg CO2 per kWh (solar is carbon-free)
  BATTERY_STORAGE: 0.1, // kg CO2 per kWh (battery manufacturing and disposal)
  PANEL_MANUFACTURING: 0.05, // kg CO2 per kWh (panel manufacturing)
};

const VERIFICATION_THRESHOLDS = {
  AUTOMATIC: 100, // tons - automatic verification
  MANUAL_REVIEW: 500, // tons - requires manual review
  THIRD_PARTY: 1000, // tons - requires third-party verification
};

// Calculate carbon credits based on energy generation
async function calculateCarbonCredits(facilityId: string, solarSystemId: string | null, startDate: Date, endDate: Date) {
  try {
    let query = supabase
      .from(TABLES.ENERGY_DATA)
      .select('solarGeneration, consumption, gridImport, gridExport, timestamp')
      .eq('facilityId', facilityId)
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString());

    if (solarSystemId) {
      query = query.eq('solarSystemId', solarSystemId);
    }

    const { data: energyData, error } = await query;
    if (error) throw error;

    if (!energyData || energyData.length === 0) {
      return {
        totalEnergyGenerated: 0,
        totalEnergyConsumed: 0,
        netGridImport: 0,
        carbonCreditsEarned: 0,
        carbonCreditsSaved: 0,
        totalCarbonCredits: 0,
      };
    }

    let totalEnergyGenerated = 0;
    let totalEnergyConsumed = 0;
    let totalGridImport = 0;
    let totalGridExport = 0;

    energyData.forEach(record => {
      totalEnergyGenerated += record.solarGeneration || 0;
      totalEnergyConsumed += record.consumption || 0;
      totalGridImport += record.gridImport || 0;
      totalGridExport += record.gridExport || 0;
    });

    // Calculate carbon credits
    const netGridImport = totalGridImport - totalGridExport;
    
    // Carbon credits earned from solar generation (avoided grid electricity)
    const carbonCreditsEarned = (totalEnergyGenerated * CARBON_FACTORS.GRID_ELECTRICITY) / 1000; // Convert to tons
    
    // Carbon credits saved from reduced grid consumption
    const carbonCreditsSaved = (netGridImport * CARBON_FACTORS.GRID_ELECTRICITY) / 1000; // Convert to tons
    
    // Total carbon credits (net positive impact)
    const totalCarbonCredits = carbonCreditsEarned - carbonCreditsSaved;

    return {
      totalEnergyGenerated,
      totalEnergyConsumed,
      netGridImport,
      carbonCreditsEarned: Math.max(0, carbonCreditsEarned),
      carbonCreditsSaved: Math.max(0, carbonCreditsSaved),
      totalCarbonCredits: Math.max(0, totalCarbonCredits),
    };
  } catch (error) {
    console.error('Error calculating carbon credits:', error);
    throw error;
  }
}

// Get all carbon credits with pagination and filtering
router.get('/', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { page = 1, limit = 10, facilityId, status, startDate, endDate, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from(TABLES.CARBON_CREDITS)
      .select(`
        *,
        facility:facilities!carbon_credits_facilityId_fkey(
          id, name, type, city, country
        ),
        solarSystem:solar_systems!carbon_credits_solarSystemId_fkey(
          id, capacity, manufacturer, model
        )
      `)
      .eq('isActive', true);

    // Apply filters
    if (facilityId) query = query.eq('facilityId', facilityId);
    if (status) query = query.eq('status', status);
    if (startDate) query = query.gte('createdAt', startDate);
    if (endDate) query = query.lte('createdAt', endDate);
    if (search) {
      query = query.or(`notes.ilike.%${search}%,verificationSource.ilike.%${search}%`);
    }

    // Get total count for pagination
    const { count } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .select('*', { count: 'exact', head: true })
      .eq('isActive', true);

    // Get paginated results
    const { data: carbonCredits, error } = await query
      .range(offset, offset + Number(limit) - 1)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    return res.json({
      success: true,
      data: carbonCredits,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error('Error fetching carbon credits:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch carbon credits',
      details: error.message,
    });
  }
});

// Get carbon credit by ID
router.get('/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: carbonCredit, error } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .select(`
        *,
        facility:facilities!carbon_credits_facilityId_fkey(*),
        solarSystem:solar_systems!carbon_credits_solarSystemId_fkey(*)
      `)
      .eq('id', id)
      .eq('isActive', true)
      .single();

    if (error) throw error;
    if (!carbonCredit) {
      return res.status(404).json({
        success: false,
        error: 'Carbon credit not found',
      });
    }

    return res.json({
      success: true,
      data: carbonCredit,
    });
  } catch (error: any) {
    console.error('Error fetching carbon credit:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch carbon credit',
      details: error.message,
    });
  }
});

// Calculate carbon credits for a facility
router.post('/calculate', authenticateToken, rateLimiter, validateRequest(calculationRequestSchema), async (req, res) => {
  try {
    const { facilityId, solarSystemId, startDate, endDate, calculationMethod } = req.body;
    const userId = (req as any).user.id;

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to calculate carbon credits',
      });
    }

    // Verify facility exists and user has access
    const { data: facility } = await supabase
      .from(TABLES.FACILITIES)
      .select('managerId')
      .eq('id', facilityId)
      .single();

    if (!facility) {
      return res.status(404).json({
        success: false,
        error: 'Facility not found',
      });
    }

    if (user?.role !== 'ADMIN' && facility.managerId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to calculate carbon credits for this facility',
      });
    }

    // Calculate carbon credits
    const calculation = await calculateCarbonCredits(
      facilityId,
      solarSystemId,
      new Date(startDate),
      new Date(endDate)
    );

    // Determine verification requirements
    let verificationStatus = 'PENDING';
    let verificationMethod = 'AUTOMATIC';

    if (calculation.totalCarbonCredits >= VERIFICATION_THRESHOLDS.THIRD_PARTY) {
      verificationMethod = 'THIRD_PARTY';
    } else if (calculation.totalCarbonCredits >= VERIFICATION_THRESHOLDS.MANUAL_REVIEW) {
      verificationMethod = 'MANUAL_REVIEW';
    }

    // Get current carbon credit price (in real app, fetch from market API)
    const currentPrice = 25; // USD per ton (example price)

    const carbonCreditData = {
      facilityId,
      solarSystemId,
      amount: calculation.totalCarbonCredits,
      price: currentPrice,
      totalValue: calculation.totalCarbonCredits * currentPrice,
      status: verificationStatus,
      calculationMethod,
      verificationMethod,
      calculationPeriod: {
        startDate,
        endDate,
      },
      calculationDetails: calculation,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
      createdBy: userId,
      updatedBy: userId,
    };

    const { data: carbonCredit, error } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .insert(carbonCreditData)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'CARBON_CREDIT_CALCULATION',
      table: TABLES.CARBON_CREDITS,
      recordId: carbonCredit.id,
      userId,
      details: { calculation, calculationMethod, verificationMethod },
    });

    res.status(201).json({
      success: true,
      data: {
        ...carbonCredit,
        calculation,
        verificationMethod,
      },
      message: 'Carbon credits calculated successfully',
    });
  } catch (error: any) {
    console.error('Error calculating carbon credits:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate carbon credits',
      details: error.message,
    });
  }
});

// Create carbon credit manually
router.post('/', authenticateToken, rateLimiter, validateRequest(carbonCreditSchema), async (req, res) => {
  try {
    const carbonCreditData = req.body;
    const userId = (req as any).user.id;

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to create carbon credits',
      });
    }

    // Verify facility exists
    const { data: facility } = await supabase
      .from(TABLES.FACILITIES)
      .select('managerId')
      .eq('id', carbonCreditData.facilityId)
      .single();

    if (!facility) {
      return res.status(404).json({
        success: false,
        error: 'Facility not found',
      });
    }

    // Calculate total value
    const totalValue = carbonCreditData.amount * carbonCreditData.price;

    // Determine verification requirements
    let verificationMethod = 'MANUAL';
    if (carbonCreditData.amount >= VERIFICATION_THRESHOLDS.THIRD_PARTY) {
      verificationMethod = 'THIRD_PARTY';
    } else if (carbonCreditData.amount >= VERIFICATION_THRESHOLDS.MANUAL_REVIEW) {
      verificationMethod = 'MANUAL_REVIEW';
    }

    const { data: carbonCredit, error } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .insert({
        ...carbonCreditData,
        totalValue,
        status: 'PENDING',
        verificationMethod,
        createdBy: userId,
        updatedBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'CREATE',
      table: TABLES.CARBON_CREDITS,
      recordId: carbonCredit.id,
      userId,
      details: { carbonCreditData },
    });

    return res.status(201).json({
      success: true,
      data: carbonCredit,
      message: 'Carbon credit created successfully',
    });
  } catch (error: any) {
    console.error('Error creating carbon credit:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create carbon credit',
      details: error.message,
    });
  }
});

// Update carbon credit status
router.patch('/:id/status', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, verificationNotes } = req.body;
    const userId = (req as any).user.id;

    if (!['PENDING', 'VERIFIED', 'SOLD', 'EXPIRED'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status value',
      });
    }

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to update carbon credit status',
      });
    }

    const updateData: any = {
      status,
      updatedBy: userId,
      updatedAt: new Date().toISOString(),
    };

    if (status === 'VERIFIED') {
      updateData.verifiedAt = new Date().toISOString();
    }

    if (verificationNotes) {
      updateData.verificationNotes = verificationNotes;
    }

    const { data: carbonCredit, error } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'STATUS_UPDATE',
      table: TABLES.CARBON_CREDITS,
      recordId: id,
      userId,
      details: { status, verificationNotes },
    });

    return res.json({
      success: true,
      data: carbonCredit,
      message: 'Carbon credit status updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating carbon credit status:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update carbon credit status',
      details: error.message,
    });
  }
});

// Update carbon credit
router.put('/:id', authenticateToken, rateLimiter, validateRequest(updateCarbonCreditSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const userId = (req as any).user.id;

    // Check if carbon credit exists and user has permission
    const { data: existingCredit } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .select('facilityId, status')
      .eq('id', id)
      .single();

    if (!existingCredit) {
      return res.status(404).json({
        success: false,
        error: 'Carbon credit not found',
      });
    }

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN') {
      const { data: facility } = await supabase
        .from(TABLES.FACILITIES)
        .select('managerId')
        .eq('id', existingCredit.facilityId)
        .single();

      if (facility?.managerId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient permissions to update this carbon credit',
        });
      }
    }

    // Prevent updates to sold or expired credits
    if (['SOLD', 'EXPIRED'].includes(existingCredit.status)) {
      return res.status(400).json({
        success: false,
        error: 'Cannot update sold or expired carbon credits',
      });
    }

    // Recalculate total value if amount or price changed
    if (updateData.amount || updateData.price) {
      const currentCredit = await supabase
        .from(TABLES.CARBON_CREDITS)
        .select('amount, price')
        .eq('id', id)
        .single();

      const newAmount = updateData.amount || currentCredit.data?.amount;
      const newPrice = updateData.price || currentCredit.data?.price;
      updateData.totalValue = newAmount * newPrice;
    }

    const { data: carbonCredit, error } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .update({
        ...updateData,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'UPDATE',
      table: TABLES.CARBON_CREDITS,
      recordId: id,
      userId,
      details: { updateData },
    });

    return res.json({
      success: true,
      data: carbonCredit,
      message: 'Carbon credit updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating carbon credit:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update carbon credit',
      details: error.message,
    });
  }
});

// Get carbon credit statistics
router.get('/stats/overview', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const userId = (req as any).user.id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(period));

    // Get carbon credit statistics
    const { data: carbonCredits } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .select('amount, price, totalValue, status, createdAt, verifiedAt')
      .gte('createdAt', startDate.toISOString());

    // Calculate statistics
    const totalCredits = carbonCredits?.length || 0;
    const totalAmount = carbonCredits?.reduce((sum, credit) => sum + (credit.amount || 0), 0) || 0;
    const totalValue = carbonCredits?.reduce((sum, credit) => sum + (credit.totalValue || 0), 0) || 0;
    const verifiedCredits = carbonCredits?.filter(c => c.status === 'VERIFIED').length || 0;
    const pendingCredits = carbonCredits?.filter(c => c.status === 'PENDING').length || 0;
    const soldCredits = carbonCredits?.filter(c => c.status === 'SOLD').length || 0;
    const expiredCredits = carbonCredits?.filter(c => c.status === 'EXPIRED').length || 0;

    // Average price
    const averagePrice = totalCredits > 0 ? totalValue / totalAmount : 0;

    // Verification rate
    const verificationRate = totalCredits > 0 ? ((verifiedCredits / totalCredits) * 100) : 0;

    return res.json({
      success: true,
      data: {
        period: `${period} days`,
        overview: {
          totalCredits,
          totalAmount: totalAmount.toFixed(2),
          totalValue: totalValue.toFixed(2),
          averagePrice: averagePrice.toFixed(2),
          verifiedCredits,
          pendingCredits,
          soldCredits,
          expiredCredits,
          verificationRate: verificationRate.toFixed(2),
        },
      },
    });
  } catch (error: any) {
    console.error('Error fetching carbon credit statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch carbon credit statistics',
      details: error.message,
    });
  }
});

// Delete carbon credit (soft delete)
router.delete('/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.id;

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Only administrators can delete carbon credits',
      });
    }

    const { error } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .update({
        isActive: false,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'DELETE',
      table: TABLES.CARBON_CREDITS,
      recordId: id,
      userId,
      details: { softDelete: true },
    });

    return res.json({
      success: true,
      message: 'Carbon credit deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting carbon credit:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete carbon credit',
      details: error.message,
    });
  }
});

export default router;
