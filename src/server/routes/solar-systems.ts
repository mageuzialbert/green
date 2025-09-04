import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { supabase, supabaseAdmin, TABLES } from '../../config/supabase';
import { rateLimiter } from '../middleware/rateLimiter';
import Joi from 'joi';

const router = Router();

// Validation schemas
const solarSystemSchema = Joi.object({
  facilityId: Joi.string().uuid().required(),
  capacity: Joi.number().positive().max(10000).required(), // kW
  panelCount: Joi.number().integer().positive().max(1000).required(),
  batteryCapacity: Joi.number().positive().max(10000).required(), // kWh
  inverterEfficiency: Joi.number().min(0.5).max(1.0).required(),
  installationDate: Joi.date().iso().required(),
  manufacturer: Joi.string().min(2).max(100).optional(),
  model: Joi.string().min(2).max(100).optional(),
  warrantyExpiry: Joi.date().iso().optional(),
});

const updateSolarSystemSchema = solarSystemSchema.fork(['facilityId'], (schema) => schema.optional());

const energyDataSchema = Joi.object({
  solarSystemId: Joi.string().uuid().required(),
  solarGeneration: Joi.number().min(0).max(10000).required(), // kWh
  batteryLevel: Joi.number().min(0).max(10000).required(), // kWh
  consumption: Joi.number().min(0).max(10000).required(), // kWh
  gridImport: Joi.number().min(0).max(10000).required(), // kWh
  gridExport: Joi.number().min(0).max(10000).required(), // kWh
  efficiency: Joi.number().min(0).max(100).required(), // percentage
  timestamp: Joi.date().iso().default(() => new Date().toISOString()),
});

const temperatureDataSchema = Joi.object({
  solarSystemId: Joi.string().uuid().required(),
  ambient: Joi.number().min(-50).max(100).required(), // Celsius
  panel: Joi.number().min(-50).max(150).required(), // Celsius
  battery: Joi.number().min(-50).max(100).required(), // Celsius
  inverter: Joi.number().min(-50).max(100).required(), // Celsius
  timestamp: Joi.date().iso().default(() => new Date().toISOString()),
});

// Get all solar systems with pagination and filtering
router.get('/', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { page = 1, limit = 10, facilityId, status, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select(`
        *,
        facility:facilities!solar_systems_facilityId_fkey(
          id, name, type, city, country
        ),
        energyData:energy_data(
          id, timestamp, solarGeneration, batteryLevel, consumption, efficiency
        ),
        temperatureData:temperature_data(
          id, timestamp, ambient, panel, battery, inverter
        )
      `)
      .eq('isActive', true);

    // Apply filters
    if (facilityId) query = query.eq('facilityId', facilityId);
    if (status) query = query.eq('status', status);
    if (search) {
      query = query.or(`manufacturer.ilike.%${search}%,model.ilike.%${search}%`);
    }

    // Get total count for pagination
    const { count } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select('*', { count: 'exact', head: true })
      .eq('isActive', true);

    // Get paginated results
    const { data: solarSystems, error } = await query
      .range(offset, offset + Number(limit) - 1)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    return res.json({
      success: true,
      data: solarSystems,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / Number(limit)),
      },
    });
  } catch (error: any) {
    console.error('Error fetching solar systems:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch solar systems',
      details: error.message,
    });
  }
});

// Get solar system by ID with detailed information
router.get('/:id', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: solarSystem, error } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select(`
        *,
        facility:facilities!solar_systems_facilityId_fkey(*),
        energyData:energy_data(
          id, timestamp, solarGeneration, batteryLevel, consumption, gridImport, gridExport, efficiency
        ),
        temperatureData:temperature_data(
          id, timestamp, ambient, panel, battery, inverter
        ),
        maintenance:maintenance(
          id, type, description, scheduledDate, completedDate, status, cost, notes
        ),
        alerts:alerts(
          id, type, severity, title, message, isRead, createdAt
        )
      `)
      .eq('id', id)
      .eq('isActive', true)
      .single();

    if (error) throw error;
    if (!solarSystem) {
      return res.status(404).json({
        success: false,
        error: 'Solar system not found',
      });
    }

    return res.json({
      success: true,
      data: solarSystem,
    });
  } catch (error: any) {
    console.error('Error fetching solar system:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch solar system',
      details: error.message,
    });
  }
});

// Create new solar system
router.post('/', authenticateToken, rateLimiter, validateRequest(solarSystemSchema), async (req, res) => {
  try {
    const solarSystemData = req.body;
    const userId = (req as any).user.id;

    // Check if user has permission to create solar systems
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role !== 'ADMIN' && user?.role !== 'FACILITY_MANAGER') {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions to create solar systems',
      });
    }

    // Verify facility exists and user has access
    const { data: facility } = await supabase
      .from(TABLES.FACILITIES)
      .select('managerId')
      .eq('id', solarSystemData.facilityId)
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
        error: 'Insufficient permissions to create solar system for this facility',
      });
    }

    const { data: solarSystem, error } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .insert({
        ...solarSystemData,
        status: 'OPERATIONAL',
        lastMaintenance: new Date().toISOString(),
        createdBy: userId,
        updatedBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'CREATE',
      table: TABLES.SOLAR_SYSTEMS,
      recordId: solarSystem.id,
      userId,
      details: { solarSystemData },
    });

    res.status(201).json({
      success: true,
      data: solarSystem,
      message: 'Solar system created successfully',
    });
  } catch (error: any) {
    console.error('Error creating solar system:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create solar system',
      details: error.message,
    });
  }
});

// Update solar system
router.put('/:id', authenticateToken, rateLimiter, validateRequest(updateSolarSystemSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const userId = (req as any).user.id;

    // Check if solar system exists and user has permission
    const { data: existingSystem } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select('facilityId')
      .eq('id', id)
      .single();

    if (!existingSystem) {
      return res.status(404).json({
        success: false,
        error: 'Solar system not found',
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
        .eq('id', existingSystem.facilityId)
        .single();

      if (facility?.managerId !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient permissions to update this solar system',
        });
      }
    }

    const { data: solarSystem, error } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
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
      table: TABLES.SOLAR_SYSTEMS,
      recordId: id,
      userId,
      details: { updateData },
    });

    return res.json({
      success: true,
      data: solarSystem,
      message: 'Solar system updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating solar system:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update solar system',
      details: error.message,
    });
  }
});

// Update solar system status
router.patch('/:id/status', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = (req as any).user.id;

    if (!['OPERATIONAL', 'MAINTENANCE', 'OFFLINE', 'ERROR'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status value',
      });
    }

    const { data: solarSystem, error } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .update({
        status,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create audit log
    await supabaseAdmin.from('audit_logs').insert({
      action: 'STATUS_UPDATE',
      table: TABLES.SOLAR_SYSTEMS,
      recordId: id,
      userId,
      details: { status },
    });

    return res.json({
      success: true,
      data: solarSystem,
      message: 'Solar system status updated successfully',
    });
  } catch (error: any) {
    console.error('Error updating solar system status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update solar system status',
      details: error.message,
    });
  }
});

// Add energy data
router.post('/:id/energy', authenticateToken, rateLimiter, validateRequest(energyDataSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const energyData = req.body;
    const userId = (req as any).user.id;

    // Verify solar system exists
    const { data: solarSystem } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select('id')
      .eq('id', id)
      .single();

    if (!solarSystem) {
      return res.status(404).json({
        success: false,
        error: 'Solar system not found',
      });
    }

    const { data: energyRecord, error } = await supabase
      .from(TABLES.ENERGY_DATA)
      .insert({
        ...energyData,
        solarSystemId: id,
        createdBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Update solar system last maintenance if efficiency is low
    if (energyData.efficiency < 70) {
      await supabase
        .from(TABLES.SOLAR_SYSTEMS)
        .update({
          status: 'MAINTENANCE',
          updatedBy: userId,
          updatedAt: new Date().toISOString(),
        })
        .eq('id', id);
    }

    res.status(201).json({
      success: true,
      data: energyRecord,
      message: 'Energy data recorded successfully',
    });
  } catch (error: any) {
    console.error('Error recording energy data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record energy data',
      details: error.message,
    });
  }
});

// Add temperature data
router.post('/:id/temperature', authenticateToken, rateLimiter, validateRequest(temperatureDataSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const temperatureData = req.body;
    const userId = (req as any).user.id;

    // Verify solar system exists
    const { data: solarSystem } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
      .select('id')
      .eq('id', id)
      .single();

    if (!solarSystem) {
      return res.status(404).json({
        success: false,
        error: 'Solar system not found',
      });
    }

    const { data: temperatureRecord, error } = await supabase
      .from(TABLES.TEMPERATURE_DATA)
      .insert({
        ...temperatureData,
        solarSystemId: id,
        createdBy: userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Check for high temperature alerts
    if (temperatureData.panel > 80 || temperatureData.battery > 60) {
      await supabase
        .from(TABLES.ALERTS)
        .insert({
          facilityId: id,
          solarSystemId: id,
          type: 'HIGH_TEMPERATURE',
          severity: temperatureData.panel > 90 ? 'CRITICAL' : 'HIGH',
          title: 'High Temperature Alert',
          message: `Solar system temperature exceeds safe limits. Panel: ${temperatureData.panel}°C, Battery: ${temperatureData.battery}°C`,
          createdBy: userId,
        });
    }

    return res.status(201).json({
      success: true,
      data: temperatureRecord,
      message: 'Temperature data recorded successfully',
    });
  } catch (error: any) {
    console.error('Error recording temperature data:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to record temperature data',
      details: error.message,
    });
  }
});

// Get energy data for a solar system
router.get('/:id/energy', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '24', interval = 'hour' } = req.query; // hours, days, weeks

    const startDate = new Date();
    if (interval === 'hour') {
      startDate.setHours(startDate.getHours() - Number(period));
    } else if (interval === 'day') {
      startDate.setDate(startDate.getDate() - Number(period));
    } else if (interval === 'week') {
      startDate.setDate(startDate.getDate() - (Number(period) * 7));
    }

    const { data: energyData, error } = await supabase
      .from(TABLES.ENERGY_DATA)
      .select('*')
      .eq('solarSystemId', id)
      .gte('timestamp', startDate.toISOString())
      .order('timestamp', { ascending: true });

    if (error) throw error;

    return res.json({
      success: true,
      data: energyData,
      period: `${period} ${interval}s`,
    });
  } catch (error: any) {
    console.error('Error fetching energy data:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch energy data',
      details: error.message,
    });
  }
});

// Get temperature data for a solar system
router.get('/:id/temperature', authenticateToken, rateLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '24', interval = 'hour' } = req.query;

    const startDate = new Date();
    if (interval === 'hour') {
      startDate.setHours(startDate.getHours() - Number(period));
    } else if (interval === 'day') {
      startDate.setDate(startDate.getDate() - Number(period));
    } else if (interval === 'week') {
      startDate.setDate(startDate.getDate() - (Number(period) * 7));
    }

    const { data: temperatureData, error } = await supabase
      .from(TABLES.TEMPERATURE_DATA)
      .select('*')
      .eq('solarSystemId', id)
      .gte('timestamp', startDate.toISOString())
      .order('timestamp', { ascending: true });

    if (error) throw error;

    return res.json({
      success: true,
      data: temperatureData,
      period: `${period} ${interval}s`,
    });
  } catch (error: any) {
    console.error('Error fetching temperature data:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch temperature data',
      details: error.message,
    });
  }
});

// Delete solar system (soft delete)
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
        error: 'Only administrators can delete solar systems',
      });
    }

    const { error } = await supabase
      .from(TABLES.SOLAR_SYSTEMS)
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
      table: TABLES.SOLAR_SYSTEMS,
      recordId: id,
      userId,
      details: { softDelete: true },
    });

    return res.json({
      success: true,
      message: 'Solar system deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting solar system:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete solar system',
      details: error.message,
    });
  }
});

export default router;
