// Core types for Ubuntu AfyaLink system

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCreate {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: UserRole;
}

export interface UserUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface UserLogin {
  email: string;
  password: string;
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  FACILITY_ADMIN = 'FACILITY_ADMIN',
  TECHNICIAN = 'TECHNICIAN',
  VIEWER = 'VIEWER'
}

// Facility types
export interface Facility {
  id: string;
  facilityId: string; // HFR-001-2024 format
  name: string;
  type: FacilityType;
  nidaId: string;
  healthFacilityRegId: string;
  region: string;
  district: string;
  ward: string;
  address?: string;
  coordinates?: { lat: number; lng: number };
  numberOfStaff: number;
  currentPowerSource: PowerSource;
  status: FacilityStatus;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface FacilityCreate {
  name: string;
  type: FacilityType;
  nidaId: string;
  healthFacilityRegId: string;
  region: string;
  district: string;
  ward: string;
  address?: string;
  coordinates?: { lat: number; lng: number };
  numberOfStaff: number;
  currentPowerSource: PowerSource;
}

export interface FacilityUpdate {
  name?: string;
  type?: FacilityType;
  address?: string;
  coordinates?: { lat: number; lng: number };
  numberOfStaff?: number;
  currentPowerSource?: PowerSource;
  status?: FacilityStatus;
  isActive?: boolean;
}

export enum FacilityType {
  HOSPITAL = 'HOSPITAL',
  HEALTH_CENTER = 'HEALTH_CENTER',
  DISPENSARY = 'DISPENSARY',
  CLINIC = 'CLINIC',
  PHARMACY = 'PHARMACY',
  LABORATORY = 'LABORATORY'
}

export enum PowerSource {
  GRID = 'GRID',
  GENERATOR = 'GENERATOR',
  SOLAR = 'SOLAR',
  BATTERY = 'BATTERY',
  NONE = 'NONE'
}

export enum FacilityStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  SUSPENDED = 'SUSPENDED',
  INACTIVE = 'INACTIVE'
}

// Solar system types
export interface SolarSystem {
  id: string;
  facilityId: string;
  packageType: SolarPackage;
  capacity: number; // kW
  batteryCapacity: number; // kWh
  inverterEfficiency: number; // percentage
  installationDate: Date;
  warrantyExpiry: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SolarSystemCreate {
  facilityId: string;
  packageType: SolarPackage;
  capacity: number;
  batteryCapacity: number;
  inverterEfficiency: number;
  installationDate: Date;
  warrantyExpiry: Date;
}

export enum SolarPackage {
  STANDARD_500W = 'STANDARD_500W',
  STANDARD_1KW = 'STANDARD_1KW',
  STANDARD_2KW = 'STANDARD_2KW',
  PREMIUM_1KW = 'PREMIUM_1KW',
  PREMIUM_2KW = 'PREMIUM_2KW',
  CUSTOM = 'CUSTOM'
}

// Energy monitoring types
export interface EnergyData {
  id: string;
  facilityId: string;
  solarSystemId: string;
  timestamp: Date;
  powerGenerated: number; // kWh
  powerConsumed: number; // kWh
  batteryLevel: number; // percentage
  batteryVoltage: number; // V
  solarVoltage: number; // V
  inverterTemperature: number; // °C
  ambientTemperature: number; // °C
  humidity: number; // percentage
}

export interface EnergyDataCreate {
  facilityId: string;
  solarSystemId: string;
  powerGenerated: number;
  powerConsumed: number;
  batteryLevel: number;
  batteryVoltage: number;
  solarVoltage: number;
  inverterTemperature: number;
  ambientTemperature: number;
  humidity: number;
}

// Temperature monitoring types
export interface TemperatureData {
  id: string;
  facilityId: string;
  solarSystemId: string;
  timestamp: Date;
  fridgeTemperature: number; // °C
  roomTemperature: number; // °C
  humidity: number; // percentage
  isOptimal: boolean;
}

export interface TemperatureDataCreate {
  facilityId: string;
  solarSystemId: string;
  fridgeTemperature: number;
  roomTemperature: number;
  humidity: number;
  isOptimal: boolean;
}

// Payment types
export interface Payment {
  id: string;
  facilityId: string;
  userId: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentPlan: PaymentPlan;
  status: PaymentStatus;
  dueDate: Date;
  paidDate?: Date;
  transactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentCreate {
  facilityId: string;
  userId: string;
  amount: number;
  currency?: string;
  paymentMethod: PaymentMethod;
  paymentPlan: PaymentPlan;
  dueDate: Date;
}

export enum PaymentMethod {
  MPESA = 'MPESA',
  AIRTEL_MONEY = 'AIRTEL_MONEY',
  TIGOPESA = 'TIGOPESA',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CREDIT_CARD = 'CREDIT_CARD',
  CASH = 'CASH'
}

export enum PaymentPlan {
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  ANNUALLY = 'ANNUALLY',
  PAY_AS_YOU_GO = 'PAY_AS_YOU_GO',
  LEASE_TO_OWN = 'LEASE_TO_OWN'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED'
}

// Carbon credit types
export interface CarbonCredit {
  id: string;
  facilityId: string;
  userId: string;
  amount: number; // kg CO2
  date: Date;
  type: CarbonCreditType;
  status: CarbonCreditStatus;
  verificationDate?: Date;
  marketValue?: number; // USD per kg
  totalValue?: number; // USD
  createdAt: Date;
  updatedAt: Date;
}

export interface CarbonCreditCreate {
  facilityId: string;
  userId: string;
  amount: number;
  date: Date;
  type: CarbonCreditType;
  marketValue?: number;
}

export enum CarbonCreditType {
  SOLAR_GENERATION = 'SOLAR_GENERATION',
  FUEL_DISPLACEMENT = 'FUEL_DISPLACEMENT',
  BATTERY_OPTIMIZATION = 'BATTERY_OPTIMIZATION',
  SYSTEM_EFFICIENCY = 'SYSTEM_EFFICIENCY'
}

export enum CarbonCreditStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  TRADED = 'TRADED',
  EXPIRED = 'EXPIRED'
}

// Maintenance types
export interface Maintenance {
  id: string;
  facilityId: string;
  solarSystemId?: string;
  userId: string;
  type: MaintenanceType;
  description: string;
  priority: Priority;
  status: MaintenanceStatus;
  scheduledDate?: Date;
  completedDate?: Date;
  cost?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MaintenanceCreate {
  facilityId: string;
  solarSystemId?: string;
  userId: string;
  type: MaintenanceType;
  description: string;
  priority?: Priority;
  scheduledDate?: Date;
  cost?: number;
  notes?: string;
}

export enum MaintenanceType {
  PREVENTIVE = 'PREVENTIVE',
  CORRECTIVE = 'CORRECTIVE',
  EMERGENCY = 'EMERGENCY',
  INSPECTION = 'INSPECTION',
  UPGRADE = 'UPGRADE'
}

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum MaintenanceStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

// Alert types
export interface Alert {
  id: string;
  facilityId: string;
  userId: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  isRead: boolean;
  isResolved: boolean;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AlertCreate {
  facilityId: string;
  userId: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
}

export enum AlertType {
  SYSTEM_OFFLINE = 'SYSTEM_OFFLINE',
  LOW_BATTERY = 'LOW_BATTERY',
  HIGH_TEMPERATURE = 'HIGH_TEMPERATURE',
  PAYMENT_OVERDUE = 'PAYMENT_OVERDUE',
  MAINTENANCE_DUE = 'MAINTENANCE_DUE',
  CARBON_CREDIT_READY = 'CARBON_CREDIT_READY',
  ENERGY_OPTIMIZATION = 'ENERGY_OPTIMIZATION'
}

export enum AlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL'
}

// Notification types
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  isSent: boolean;
  sentAt?: Date;
  deliveryMethod: DeliveryMethod;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationCreate {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  deliveryMethod: DeliveryMethod;
}

export enum NotificationType {
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  PAYMENT_REMINDER = 'PAYMENT_REMINDER',
  MAINTENANCE_SCHEDULE = 'MAINTENANCE_SCHEDULE',
  CARBON_CREDIT_UPDATE = 'CARBON_CREDIT_UPDATE',
  ENERGY_REPORT = 'ENERGY_REPORT',
  GENERAL = 'GENERAL'
}

export enum DeliveryMethod {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP',
  IN_APP = 'IN_APP',
  PUSH = 'PUSH'
}

// Document types
export interface Document {
  id: string;
  facilityId: string;
  name: string;
  type: DocumentType;
  filePath: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: string;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DocumentCreate {
  facilityId: string;
  name: string;
  type: DocumentType;
  filePath: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: string;
  isPublic?: boolean;
}

export enum DocumentType {
  CONTRACT = 'CONTRACT',
  INVOICE = 'INVOICE',
  MAINTENANCE_REPORT = 'MAINTENANCE_REPORT',
  ENERGY_REPORT = 'ENERGY_REPORT',
  CARBON_CREDIT_CERT = 'CARBON_CREDIT_CERT',
  TRAINING_MATERIAL = 'TRAINING_MATERIAL',
  OTHER = 'OTHER'
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Dashboard types
export interface DashboardStats {
  totalFacilities: number;
  activeFacilities: number;
  totalEnergyGenerated: number;
  totalCarbonSaved: number;
  systemUptime: number;
  pendingApprovals: number;
  activeAlerts: number;
  monthlyGrowth: {
    facilities: number;
    energy: number;
    carbon: number;
  };
}

export interface FacilityDashboard {
  facility: Facility;
  solarSystem?: SolarSystem;
  currentEnergy: EnergyData;
  currentTemperature: TemperatureData;
  recentAlerts: Alert[];
  upcomingPayments: Payment[];
  carbonCredits: CarbonCredit[];
  maintenance: Maintenance[];
  stats: {
    batteryLevel: number;
    powerGeneration: number;
    fridgeTemperature: number;
    systemUptime: number;
    carbonSaved: number;
    fuelSaved: number;
  };
}

// Authentication types
export interface AuthToken {
  token: string;
  refreshToken: string;
  expiresIn: number;
  user: Omit<User, 'password'>;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  facilityIds?: string[];
}

// WebSocket types
export interface WebSocketMessage {
  type: 'energy_update' | 'temperature_update' | 'alert' | 'status_change';
  facilityId: string;
  data: any;
  timestamp: Date;
}

// Mobile money payment types
export interface MobileMoneyPayment {
  phoneNumber: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  reference: string;
  description: string;
}

export interface PaymentVerification {
  transactionId: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  timestamp: Date;
}

