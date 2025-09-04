import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { supabase, supabaseAdmin, TABLES } from '../../config/supabase';
import { rateLimiter } from '../middleware/rateLimiter';
import Joi from 'joi';

const router = Router();

// Validation schemas
const facilitySchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  type: Joi.string().valid('HOSPITAL', 'CLINIC', 'PHARMACY', 'LABORATORY', 'VACCINE_STORAGE').required(),
  address: Joi.string().min(5).max(200).required(),
  city: Joi.string().min(2).max(50).required(),
  country: Joi.string().min(2).max(50).required(),
  coordinates: Joi.object({
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
  }).required(),
  managerId: Joi.string().uuid().required(),
});

const updateFacilitySchema = facilitySchema.fork(['name', 'type', 'address', 'city', 'country', 'coordinates', 'managerId'], (schema) => schema.optional());

// Get all facilities with pagination and filtering
router.get('/', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { page = 1, limit = 10, type, city, country, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from(TABLES.FACILITIES)
      .select(`
        *,
        manager:users!facilities_managerId_fkey(id, firstName, lastName, email, role),
        solarSystems:solar_systems(id, capacity, status, lastMaintenance)
      `)
      .eq('isActive', true);

    // Apply filters
    if (type) query = query.eq('type', type);
    if (city) query = query.ilike('city', `%${city}%`);
    if (country) query = query.ilike('country', `%${country}%`);
    if (search) {
      query = query.or(`name.ilike.%${search}%,address.ilike.%${search}%`);
    }

    // Get total count for pagination
    const { count } = await supabase
      .from(TABLES.FACILITIES)
      .select('*', { count: 'exact', head: true })
      .eq('isActive', true);

    // Get paginated results
    const { data: facilities, error } = await query
      .range(offset, offset + Number(limit) - 1)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    return res.json({
      success: true,
      data: facilities,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error('Error fetching facilities:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch facilities',
      details: error.message,
    });
  }
});

// Get facility by ID with detailed information
router.get('/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: facility, error } = await supabase
      .from(TABLES.FACILITIES)
      .select(`
        *,
        manager:users!facilities_managerId_fkey(*),
        solarSystems:solar_systems(
          *,
          energyData:energy_data(
            id, timestamp, solarGeneration, batteryLevel, consumption, efficiency
          ),
          temperatureData:temperature_data(
            id, timestamp, ambient, panel, battery, inverter
          ),
          maintenance:maintenance(
            id, type, description, scheduledDate, status, cost
          ),
          alerts:alerts(
            id, type, severity, title, message, isRead, createdAt
          )
        ),
        payments:payments(
          id, amount, currency, method, status, paidAt, createdAt
        ),
        carbonCredits:carbon_credits(
          id, amount, price, totalValue, status, verifiedAt, expiresAt
        )
      `)
      .eq('id', id)
      .eq('isActive', true)
      .single();

    if (error) throw error;
    if (!facility) {
      return res.status(404).json({
        success: false,
        error: 'Facility not found',
      });
    }

    return res.json({
      success: true,
      data: facility,
    });
  } catch (error: any) {
    console.error('Error fetching facility:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch facility',
      details: error.message,
    });
  }
});

// Create new facility
router.post('/', authenticateToken, rateLimiter, validateRequest(facilitySchema), async (req, res) => {
  try {
    const facilityData = req.body;
    const userId = (req as any).user.id;

    // Check if user has permission to create facilities
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to create facilities',
      });
    }

    const { data: facility, error } = await supabase
      .from(TABLES.FACILITIES)
      .insert({
        ...facilityData,
        createdBy: userId,
        updatedBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'CREATE',
      table: TABLES.FACILITIES,
      recordId: facility.id,
      userId,
      details: { facilityData },
    });

    res.status(201).json({
      success: true,
      data: facility,
      message: 'Facility created successfully',
    });
  } catch (error: any) {
    console.error('Error creating facility:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create facility',
      details: error.message,
    });
  }
});

// Update facility
router.put('/:id', authenticateToken, rateLimiter, validateRequest(updateFacilitySchema), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const userId = (req as any).user.id;

    // Check if facility exists and user has permission
    const { data: existingFacility } = await supabase
      .from(TABLES.FACILITIES)
      .select('managerId')
      .eq('id', id)
      .single();

    if (!existingFacility) {
      return res.status(404).json({
        success: false,
        error: 'Facility not found',
      });
    }

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && existingFacility.managerId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to update this facility',
      });
    }

    const { data: facility, error } = await supabase
      .from(TABLES.FACILITIES)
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
      table: TABLES.FACILITIES,
      recordId: id,
      userId,
      details: { updateData },
    });

    return res.json({
      success: true,
      data: facility,
      message: 'Facility updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating facility:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update facility',
      details: error.message,
    });
  }
});

// Delete facility (soft delete)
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
        error: 'Only administrators can delete facilities',
      });
    }

    const { error } = await supabase
      .from(TABLES.FACILITIES)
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
      table: TABLES.FACILITIES,
      recordId: id,
      userId,
      details: { softDelete: true },
    });

    return res.json({
      success: true,
      message: 'Facility deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting facility:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete facility',
      details: error.message,
    });
  }
});

// Get facility statistics
router.get('/:id/stats', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '30' } = req.query; // days

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(period));

    // Get energy generation stats
    const { data: energyStats } = await supabase
      .from(TABLES.ENERGY_DATA)
      .select('solarGeneration, consumption, batteryLevel')
      .eq('facilityId', id)
      .gte('timestamp', startDate.toISOString());

    // Get maintenance stats
    const { data: maintenanceStats } = await supabase
      .from(TABLES.MAINTENANCE)
      .select('status, cost')
      .eq('facilityId', id)
      .gte('scheduledDate', startDate.toISOString());

    // Get carbon credit stats
    const { data: carbonStats } = await supabase
      .from(TABLES.CARBON_CREDITS)
      .select('amount, totalValue, status')
      .eq('facilityId', id);

    // Calculate statistics
    const totalEnergyGenerated = energyStats?.reduce((sum, record) => sum + (record.solarGeneration || 0), 0) || 0;
    const totalConsumption = energyStats?.reduce((sum, record) => sum + (record.consumption || 0), 0) || 0;
    const avgBatteryLevel = energyStats?.length ? energyStats.reduce((sum, record) => sum + (record.batteryLevel || 0), 0) / energyStats.length : 0;
    const totalMaintenanceCost = maintenanceStats?.reduce((sum, record) => sum + (record.cost || 0), 0) || 0;
    const totalCarbonCredits = carbonStats?.reduce((sum, record) => sum + (record.amount || 0), 0) || 0;

    return res.json({
      success: true,
      data: {
        period: `${period} days`,
        energy: {
          generated: totalEnergyGenerated,
          consumed: totalConsumption,
          efficiency: totalEnergyGenerated > 0 ? ((totalEnergyGenerated - totalConsumption) / totalEnergyGenerated * 100).toFixed(2) : 0,
          avgBatteryLevel: avgBatteryLevel.toFixed(2),
        },
        maintenance: {
          totalCost: totalMaintenanceCost,
          recordCount: maintenanceStats?.length || 0,
        },
        carbonCredits: {
          totalAmount: totalCarbonCredits,
          totalValue: carbonStats?.reduce((sum, record) => sum + (record.totalValue || 0), 0) || 0,
        },
      },
    });
  } catch (error: any) {
    console.error('Error fetching facility stats:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch facility statistics',
      details: error.message,
    });
  }
});

export default router;
