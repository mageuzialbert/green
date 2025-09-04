import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

// Validation schemas
const registrationSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).optional(),
  role: Joi.string().valid('SUPER_ADMIN', 'ADMIN', 'FACILITY_ADMIN', 'TECHNICIAN', 'VIEWER').optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const facilityCreateSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  type: Joi.string().valid('HOSPITAL', 'HEALTH_CENTER', 'DISPENSARY', 'CLINIC', 'PHARMACY', 'LABORATORY').required(),
  nidaId: Joi.string().min(5).max(20).required(),
  healthFacilityRegId: Joi.string().min(5).max(20).required(),
  region: Joi.string().min(2).max(50).required(),
  district: Joi.string().min(2).max(50).required(),
  ward: Joi.string().min(2).max(50).required(),
  address: Joi.string().max(200).optional(),
  coordinates: Joi.object({
    lat: Joi.number().min(-90).max(90).required(),
    lng: Joi.number().min(-180).max(180).required()
  }).optional(),
  numberOfStaff: Joi.number().integer().min(1).max(10000).required(),
  currentPowerSource: Joi.string().valid('GRID', 'GENERATOR', 'SOLAR', 'BATTERY', 'NONE').required()
});

const solarSystemCreateSchema = Joi.object({
  facilityId: Joi.string().required(),
  packageType: Joi.string().valid('STANDARD_500W', 'STANDARD_1KW', 'STANDARD_2KW', 'PREMIUM_1KW', 'PREMIUM_2KW', 'CUSTOM').required(),
  capacity: Joi.number().positive().max(100).required(),
  batteryCapacity: Joi.number().positive().max(1000).required(),
  inverterEfficiency: Joi.number().min(0).max(100).required(),
  installationDate: Joi.date().max('now').required(),
  warrantyExpiry: Joi.date().min('now').required()
});

const energyDataCreateSchema = Joi.object({
  facilityId: Joi.string().required(),
  solarSystemId: Joi.string().required(),
  powerGenerated: Joi.number().min(0).max(1000).required(),
  powerConsumed: Joi.number().min(0).max(1000).required(),
  batteryLevel: Joi.number().min(0).max(100).required(),
  batteryVoltage: Joi.number().min(0).max(100).required(),
  solarVoltage: Joi.number().min(0).max(1000).required(),
  inverterTemperature: Joi.number().min(-50).max(100).required(),
  ambientTemperature: Joi.number().min(-50).max(100).required(),
  humidity: Joi.number().min(0).max(100).required()
});

const temperatureDataCreateSchema = Joi.object({
  facilityId: Joi.string().required(),
  solarSystemId: Joi.string().required(),
  fridgeTemperature: Joi.number().min(-50).max(50).required(),
  roomTemperature: Joi.number().min(-50).max(100).required(),
  humidity: Joi.number().min(0).max(100).required(),
  isOptimal: Joi.boolean().required()
});

const paymentCreateSchema = Joi.object({
  facilityId: Joi.string().required(),
  userId: Joi.string().required(),
  amount: Joi.number().positive().max(100000).required(),
  currency: Joi.string().length(3).default('USD'),
  paymentMethod: Joi.string().valid('MPESA', 'AIRTEL_MONEY', 'TIGOPESA', 'BANK_TRANSFER', 'CREDIT_CARD', 'CASH').required(),
  paymentPlan: Joi.string().valid('MONTHLY', 'QUARTERLY', 'ANNUALLY', 'PAY_AS_YOU_GO', 'LEASE_TO_OWN').required(),
  dueDate: Joi.date().min('now').required()
});

const carbonCreditCreateSchema = Joi.object({
  facilityId: Joi.string().required(),
  userId: Joi.string().required(),
  amount: Joi.number().positive().max(1000000).required(),
  date: Joi.date().max('now').required(),
  type: Joi.string().valid('SOLAR_GENERATION', 'FUEL_DISPLACEMENT', 'BATTERY_OPTIMIZATION', 'SYSTEM_EFFICIENCY').required(),
  marketValue: Joi.number().positive().max(1000).optional()
});

const maintenanceCreateSchema = Joi.object({
  facilityId: Joi.string().required(),
  solarSystemId: Joi.string().optional(),
  userId: Joi.string().required(),
  type: Joi.string().valid('PREVENTIVE', 'CORRECTIVE', 'EMERGENCY', 'INSPECTION', 'UPGRADE').required(),
  description: Joi.string().min(10).max(1000).required(),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'CRITICAL').default('MEDIUM'),
  scheduledDate: Joi.date().min('now').optional(),
  cost: Joi.number().positive().max(100000).optional(),
  notes: Joi.string().max(1000).optional()
});

// Validation middleware functions
export const validateRegistration = (req: Request, res: Response, next: NextFunction) => {
  const { error } = registrationSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

export const validateLogin = (req: Request, res: Response, next: NextFunction) => {
  const { error } = loginSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

export const validateFacilityCreate = (req: Request, res: Response, next: NextFunction) => {
  const { error } = facilityCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

export const validateSolarSystemCreate = (req: Request, res: Response, next: NextFunction) => {
  const { error } = solarSystemCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

export const validateEnergyDataCreate = (req: Request, res: Response, next: NextFunction) => {
  const { error } = energyDataCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
    }
  return next();
};

export const validateTemperatureDataCreate = (req: Request, res: Response, next: NextFunction) => {
  const { error } = temperatureDataCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

export const validatePaymentCreate = (req: Request, res: Response, next: NextFunction) => {
  const { error } = paymentCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

export const validateCarbonCreditCreate = (req: Request, res: Response, next: NextFunction) => {
  const { error } = carbonCreditCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

export const validateMaintenanceCreate = (req: Request, res: Response, next: NextFunction) => {
  const { error } = maintenanceCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      error: error.details[0]?.message || 'Validation failed'
    });
  }
  return next();
};

// Generic validation middleware
export const validateSchema = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        error: error.details[0]?.message || 'Validation failed'
      });
    }
    return next();
  };
};

// Alias for backward compatibility
export const validateRequest = validateSchema;

