import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { supabase, supabaseAdmin, TABLES } from '../../config/supabase';
import { rateLimiter } from '../middleware/rateLimiter';
import Joi from 'joi';

const router = Router();

// Validation schemas
const maintenanceSchema = Joi.object({
  solarSystemId: Joi.string().uuid().required(),
  type: Joi.string().valid('PREVENTIVE', 'CORRECTIVE', 'EMERGENCY').required(),
  description: Joi.string().min(10).max(500).required(),
  scheduledDate: Joi.date().iso().min('now').required(),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'CRITICAL').default('MEDIUM'),
  estimatedDuration: Joi.number().positive().max(168).required(), // hours (max 1 week)
  estimatedCost: Joi.number().positive().max(100000).required(),
  requiredParts: Joi.array().items(Joi.string().max(100)).optional(),
  notes: Joi.string().max(1000).optional(),
  technicianId: Joi.string().uuid().optional(),
});

const updateMaintenanceSchema = maintenanceSchema.fork(['solarSystemId'], (schema) => schema.optional());

const maintenanceUpdateSchema = Joi.object({
  status: Joi.string().valid('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').required(),
  actualDuration: Joi.number().positive().max(168).optional(),
  actualCost: Joi.number().positive().max(100000).optional(),
  completedDate: Joi.date().iso().optional(),
  technicianNotes: Joi.string().max(1000).optional(),
  partsUsed: Joi.array().items(Joi.string().max(100)).optional(),
  nextMaintenanceDate: Joi.date().iso().optional(),
});

// Maintenance scheduling constants
const MAINTENANCE_INTERVALS = {
  PREVENTIVE: {
    PANEL_CLEANING: 90, // days
    INSPECTION: 180, // days
    BATTERY_CHECK: 365, // days
    FULL_SERVICE: 730, // days
  },
  CORRECTIVE: {
    IMMEDIATE: 1, // days
    URGENT: 7, // days
    NORMAL: 30, // days
  },
};

// Get all maintenance records with pagination and filtering
router.get('/', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { page = 1, limit = 10, facilityId, solarSystemId, status, type, priority, startDate, endDate, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from(TABLES.MAINTENANCE)
      .select(`
        *,
        solarSystem:solar_systems!maintenance_solarSystemId_fkey(
          id, capacity, manufacturer, model,
          facility:facilities!solar_systems_facilityId_fkey(
            id, name, type, city, country
          )
        ),
        technician:users!maintenance_technicianId_fkey(
          id, firstName, lastName, email, phone
        )
      `)
      .eq('isActive', true);

    // Apply filters
    if (facilityId) {
      query = query.eq('solarSystem.facility.id', facilityId);
    }
    if (solarSystemId) query = query.eq('solarSystemId', solarSystemId);
    if (status) query = query.eq('status', status);
    if (type) query = query.eq('type', type);
    if (priority) query = query.eq('priority', priority);
    if (startDate) query = query.gte('scheduledDate', startDate);
    if (endDate) query = query.lte('scheduledDate', endDate);
    if (search) {
      query = query.or(`description.ilike.%${search}%,notes.ilike.%${search}%`);
    }

    // Get total count for pagination
    const { count } = await supabase
      .from(TABLES.MAINTENANCE)
      .select('*', { count: 'exact', head: true })
      .eq('isActive', true);

    // Get paginated results
    const { data: maintenanceRecords, error } = await query
      .range(offset, offset + Number(limit) - 1)
      .order('scheduledDate', { ascending: true });

    if (error) throw error;

    return res.json({
      success: true,
      data: maintenanceRecords,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error('Error fetching maintenance records:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch maintenance records',
      details: error.message,
    });
  }
});

// Get maintenance record by ID
router.get('/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: maintenance, error } = await supabase
      .from(TABLES.MAINTENANCE)
      .select(`
        *,
        solarSystem:solar_systems!maintenance_solarSystemId_fkey(
          *,
          facility:facilities!maintenance_facilityId_fkey(*)
        ),
        technician:users!maintenance_technicianId_fkey(*)
      `)
      .eq('id', id)
      .eq('isActive', true)
      .single();

    if (error) throw error;
    if (!maintenance) {
      return res.status(404).json({
        success: false,
        error: 'Maintenance record not found',
      });
    }

    return res.json({
      success: true,
      data: maintenance,
    });
  } catch (error: any) {
    console.error('Error fetching maintenance record:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch maintenance record',
      details: error.message,
    });
  }
});

// Create new maintenance record
router.post('/', authenticateToken, rateLimiter, validateRequest(maintenanceSchema), async (req, res) => {
  try {
    const maintenanceData = req.body;
    const userId = (req as any).user.id;

    // Check if user has permission to create maintenance records
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER' && user?.role !== 'TECHNICIAN') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to create maintenance records',
      });
    }

    // Verify solar system exists and user has access
    const { data: solarSystem } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select(`
        id, facilityId,
        facility:facilities!solar_systems_facilityId_fkey(managerId)
      `)
      .eq('id', maintenanceData.solarSystemId)
      .single();

    if (!solarSystem) {
      return res.status(404).json({
        success: false,
        error: 'Solar system not found',
      });
    }

    if (user?.role !== 'ADMIN') {
      const facility = solarSystem.facility;
      if (facility?.[0]?.managerId !== userId && maintenanceData.technicianId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient permissions to create maintenance for this solar system',
        });
      }
    }

    // Auto-assign technician if not specified
    if (!maintenanceData.technicianId) {
      const { data: technicians } = await supabase
        .from(TABLES.USERS)
        .select('id')
        .eq('role', 'TECHNICIAN')
        .eq('isActive', true)
        .limit(1);

      if (technicians && technicians.length > 0) {
        maintenanceData.technicianId = technicians[0].id;
      }
    }

    const { data: maintenance, error } = await supabase
      .from(TABLES.MAINTENANCE)
      .insert({
        ...maintenanceData,
        status: 'SCHEDULED',
        createdBy: userId,
        updatedBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Update solar system status if emergency maintenance
    if (maintenanceData.type === 'EMERGENCY') {
      await supabase
        .from(TABLES.SOLAR_SYSTEMS)
        .update({
          status: 'MAINTENANCE',
          updatedBy: userId,
          updatedAt: new Date().toISOString(),
        })
        .eq('id', maintenanceData.solarSystemId);
    }

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'CREATE',
      table: TABLES.MAINTENANCE,
      recordId: maintenance.id,
      userId,
      details: { maintenanceData },
    });

    return res.status(201).json({
      success: true,
      data: maintenance,
      message: 'Maintenance record created successfully',
    });
  } catch (error: any) {
    console.error('Error creating maintenance record:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create maintenance record',
      details: error.message,
    });
  }
});

// Update maintenance record
router.put('/:id', authenticateToken, rateLimiter, validateRequest(updateMaintenanceSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const userId = (req as any).user.id;

    // Check if maintenance record exists and user has permission
    const { data: existingMaintenance } = await supabase
      .from(TABLES.MAINTENANCE)
      .select('solarSystemId, status, technicianId, type')
      .eq('id', id)
      .single();

    if (!existingMaintenance) {
      return res.status(404).json({
        success: false,
        error: 'Maintenance record not found',
      });
    }

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN') {
      const { data: solarSystem } = await supabase
        .from(TABLES.SOLAR_SYSTEMS)
        .select(`
          facilityId,
          facility:facilities!solar_systems_facilityId_fkey(managerId)
        `)
        .eq('id', existingMaintenance.solarSystemId)
        .single();

      const facility = solarSystem?.facility;
      if (facility?.[0]?.managerId !== userId && existingMaintenance.technicianId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient permissions to update this maintenance record',
        });
      }
    }

    // Prevent updates to completed maintenance
    if (existingMaintenance.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update completed maintenance records',
      });
    }

    const { data: maintenance, error } = await supabase
      .from(TABLES.MAINTENANCE)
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
      table: TABLES.MAINTENANCE,
      recordId: id,
      userId,
      details: { updateData },
    });

    return res.json({
      success: true,
      data: maintenance,
      message: 'Maintenance record updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating maintenance record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update maintenance record',
      details: error.message,
    });
  }
});

// Update maintenance status and progress
router.patch('/:id/progress', authenticateToken, rateLimiter, validateRequest(maintenanceUpdateSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const userId = (req as any).user.id;

    // Check if maintenance record exists
    const { data: existingMaintenance } = await supabase
      .from(TABLES.MAINTENANCE)
      .select('solarSystemId, status, technicianId, type')
      .eq('id', id)
      .single();

    if (!existingMaintenance) {
      return res.status(404).json({
        success: false,
        error: 'Maintenance record not found',
      });
    }

    // Check permissions
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && existingMaintenance.technicianId !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to update this maintenance record',
      });
    }

    const updatePayload: any = {
      status: updateData.status,
      updatedBy: userId,
      updatedAt: new Date().toISOString(),
    };

    // Add completion details if maintenance is completed
    if (updateData.status === 'COMPLETED') {
      updatePayload.completedDate = updateData.completedDate || new Date().toISOString();
      updatePayload.actualDuration = updateData.actualDuration;
      updatePayload.actualCost = updateData.actualCost;
      updatePayload.technicianNotes = updateData.technicianNotes;
      updatePayload.partsUsed = updateData.partsUsed;

      // Update solar system last maintenance date
      await supabase
        .from(TABLES.SOLAR_SYSTEMS)
        .update({
          lastMaintenance: new Date().toISOString(),
          status: 'OPERATIONAL',
          updatedBy: userId,
          updatedAt: new Date().toISOString(),
        })
        .eq('id', existingMaintenance.solarSystemId);

      // Schedule next preventive maintenance if this was preventive
      if (existingMaintenance?.type === 'PREVENTIVE' && updateData.nextMaintenanceDate) {
        await supabase
          .from(TABLES.MAINTENANCE)
          .insert({
            solarSystemId: existingMaintenance.solarSystemId,
            type: 'PREVENTIVE',
            description: 'Scheduled preventive maintenance',
            scheduledDate: updateData.nextMaintenanceDate,
            priority: 'LOW',
            estimatedDuration: 4,
            estimatedCost: 100,
            status: 'SCHEDULED',
            createdBy: userId,
            updatedBy: userId,
          });
      }
    }

    const { data: maintenance, error } = await supabase
      .from(TABLES.MAINTENANCE)
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'PROGRESS_UPDATE',
      table: TABLES.MAINTENANCE,
      recordId: id,
      userId,
      details: { updateData },
    });

    return res.json({
      success: true,
      data: maintenance,
      message: 'Maintenance progress updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating maintenance progress:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update maintenance progress',
      details: error.message,
    });
  }
});

// Auto-schedule preventive maintenance
router.post('/auto-schedule', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { facilityId, solarSystemId } = req.body;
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
        error: 'Insufficient permissions to auto-schedule maintenance',
      });
    }

    let query = supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select(`
        id, capacity, manufacturer, model, lastMaintenance, installationDate,
        facility:facilities!solar_systems_facilityId_fkey(id, managerId)
      `)
      .eq('isActive', true);

    if (facilityId) query = query.eq('facilityId', facilityId);
    if (solarSystemId) query = query.eq('id', solarSystemId);

    const { data: solarSystems, error } = await query;
    if (error) throw error;

    if (!solarSystems || solarSystems.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No solar systems found for maintenance scheduling',
      });
    }

    const scheduledMaintenance = [];
    const now = new Date();

    for (const system of solarSystems) {
      const lastMaintenance = system.lastMaintenance ? new Date(system.lastMaintenance) : new Date(system.installationDate);
      const daysSinceLastMaintenance = Math.floor((now.getTime() - lastMaintenance.getTime()) / (1000 * 60 * 60 * 24));

      // Check if maintenance is due
      const maintenanceDue = [];

      if (daysSinceLastMaintenance >= MAINTENANCE_INTERVALS.PREVENTIVE.PANEL_CLEANING) {
        maintenanceDue.push({
          type: 'PREVENTIVE',
          description: 'Solar panel cleaning and inspection',
          priority: 'LOW',
          estimatedDuration: 2,
          estimatedCost: 50,
        });
      }

      if (daysSinceLastMaintenance >= MAINTENANCE_INTERVALS.PREVENTIVE.INSPECTION) {
        maintenanceDue.push({
          type: 'PREVENTIVE',
          description: 'Comprehensive system inspection',
          priority: 'MEDIUM',
          estimatedDuration: 4,
          estimatedCost: 100,
        });
      }

      if (daysSinceLastMaintenance >= MAINTENANCE_INTERVALS.PREVENTIVE.BATTERY_CHECK) {
        maintenanceDue.push({
          type: 'PREVENTIVE',
          description: 'Battery health check and maintenance',
          priority: 'HIGH',
          estimatedDuration: 6,
          estimatedCost: 200,
        });
      }

      if (daysSinceLastMaintenance >= MAINTENANCE_INTERVALS.PREVENTIVE.FULL_SERVICE) {
        maintenanceDue.push({
          type: 'PREVENTIVE',
          description: 'Full system service and optimization',
          priority: 'HIGH',
          estimatedDuration: 8,
          estimatedCost: 500,
        });
      }

      // Schedule maintenance for each due item
      for (const maintenance of maintenanceDue) {
        const scheduledDate = new Date(lastMaintenance);
        scheduledDate.setDate(scheduledDate.getDate() + daysSinceLastMaintenance + 7); // Schedule 1 week from now

        const { data: newMaintenance, error: insertError } = await supabase
          .from(TABLES.MAINTENANCE)
          .insert({
            solarSystemId: system.id,
            ...maintenance,
            scheduledDate: scheduledDate.toISOString(),
            status: 'SCHEDULED',
            createdBy: userId,
            updatedBy: userId,
          })
          .select()
          .single();

        if (!insertError) {
          scheduledMaintenance.push(newMaintenance);
        }
      }
    }

    return res.json({
      success: true,
      data: scheduledMaintenance,
      message: `Auto-scheduled ${scheduledMaintenance.length} maintenance tasks`,
    });
  } catch (error: any) {
    console.error('Error auto-scheduling maintenance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to auto-schedule maintenance',
      details: error.message,
    });
  }
});

// Get maintenance statistics
router.get('/stats/overview', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const userId = (req as any).user.id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(period));

    // Get maintenance statistics
    const { data: maintenanceRecords } = await supabase
      .from(TABLES.MAINTENANCE)
      .select('type, status, priority, estimatedCost, actualCost, scheduledDate, completedDate')
      .gte('scheduledDate', startDate.toISOString());

    // Calculate statistics
    const totalMaintenance = maintenanceRecords?.length || 0;
    const completedMaintenance = maintenanceRecords?.filter(m => m.status === 'COMPLETED').length || 0;
    const pendingMaintenance = maintenanceRecords?.filter(m => m.status === 'SCHEDULED').length || 0;
    const inProgressMaintenance = maintenanceRecords?.filter(m => m.status === 'IN_PROGRESS').length || 0;
    const cancelledMaintenance = maintenanceRecords?.filter(m => m.status === 'CANCELLED').length || 0;

    // Cost statistics
    const totalEstimatedCost = maintenanceRecords?.reduce((sum, m) => sum + (m.estimatedCost || 0), 0) || 0;
    const totalActualCost = maintenanceRecords?.filter(m => m.status === 'COMPLETED').reduce((sum, m) => sum + (m.actualCost || 0), 0) || 0;

    // Type distribution
    const typeStats = maintenanceRecords?.reduce((acc, m) => {
      const type = m.type;
      if (!acc[type]) {
        acc[type] = { count: 0, cost: 0 };
      }
      acc[type].count++;
      acc[type].cost += m.estimatedCost || 0;
      return acc;
    }, {} as Record<string, { count: number; cost: number }>) || {};

    // Priority distribution
    const priorityStats = maintenanceRecords?.reduce((acc, m) => {
      const priority = m.priority;
      if (!acc[priority]) {
        acc[priority] = { count: 0, cost: 0 };
      }
      acc[priority].count++;
      acc[priority].cost += m.estimatedCost || 0;
      return acc;
    }, {} as Record<string, { count: number; cost: number }>) || {};

    // Completion rate
    const completionRate = totalMaintenance > 0 ? ((completedMaintenance / totalMaintenance) * 100) : 0;

    // Cost variance
    const costVariance = totalEstimatedCost > 0 ? ((totalActualCost - totalEstimatedCost) / totalEstimatedCost * 100) : 0;

    return res.json({
      success: true,
      data: {
        period: `${period} days`,
        overview: {
          totalMaintenance,
          completedMaintenance,
          pendingMaintenance,
          inProgressMaintenance,
          cancelledMaintenance,
          completionRate: completionRate.toFixed(2),
        },
        costs: {
          totalEstimatedCost: totalEstimatedCost.toFixed(2),
          totalActualCost: totalActualCost.toFixed(2),
          costVariance: costVariance.toFixed(2),
        },
        byType: typeStats,
        byPriority: priorityStats,
      },
    });
  } catch (error: any) {
    console.error('Error fetching maintenance statistics:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch maintenance statistics',
      details: error.message,
    });
  }
});

// Delete maintenance record (soft delete)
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
        error: 'Only administrators can delete maintenance records',
      });
    }

    const { error } = await supabase
      .from(TABLES.MAINTENANCE)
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
      table: TABLES.MAINTENANCE,
      recordId: id,
      userId,
      details: { softDelete: true },
    });

    return res.json({
      success: true,
      message: 'Maintenance record deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting maintenance record:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete maintenance record',
      details: error.message,
    });
  }
});

export default router;
