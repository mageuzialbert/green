import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

// Supabase configuration
const supabaseUrl = process.env['SUPABASE_URL']!;
const supabaseAnonKey = process.env['SUPABASE_ANON_KEY']!;
const supabaseServiceKey = process.env['SUPABASE_SERVICE_ROLE_KEY']!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Create Supabase client for client-side operations (with limited permissions)
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  db: {
    schema: 'public'
  }
});

// Create Supabase client for server-side operations (with full permissions)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  },
  db: {
    schema: 'public'
  }
});

// Database table names
export const TABLES = {
  USERS: 'users',
  FACILITIES: 'facilities',
  SOLAR_SYSTEMS: 'solar_systems',
  ENERGY_DATA: 'energy_data',
  TEMPERATURE_DATA: 'temperature_data',
  PAYMENTS: 'payments',
  CARBON_CREDITS: 'carbon_credits',
  MAINTENANCE: 'maintenance',
  ALERTS: 'alerts',
  NOTIFICATIONS: 'notifications',
  DOCUMENTS: 'documents'
} as const;

// Row Level Security (RLS) policies helper
export const RLS_POLICIES = {
  // Users can only see their own data
  USERS_OWN_DATA: 'users_own_data',
  
  // Users can see facilities they have access to
  FACILITIES_ACCESS: 'facilities_access',
  
  // Users can see solar systems for their facilities
  SOLAR_SYSTEMS_ACCESS: 'solar_systems_access',
  
  // Users can see energy data for their facilities
  ENERGY_DATA_ACCESS: 'energy_data_access',
  
  // Users can see temperature data for their facilities
  TEMPERATURE_DATA_ACCESS: 'temperature_data_access',
  
  // Users can see payments for their facilities
  PAYMENTS_ACCESS: 'payments_access',
  
  // Users can see carbon credits for their facilities
  CARBON_CREDITS_ACCESS: 'carbon_credits_access',
  
  // Users can see maintenance for their facilities
  MAINTENANCE_ACCESS: 'maintenance_access',
  
  // Users can see alerts for their facilities
  ALERTS_ACCESS: 'alerts_access',
  
  // Users can see their own notifications
  NOTIFICATIONS_OWN_DATA: 'notifications_own_data',
  
  // Users can see documents for their facilities
  DOCUMENTS_ACCESS: 'documents_access'
} as const;

// Helper function to check if user has access to a facility
export const hasFacilityAccess = async (
  userId: string,
  facilityId: string,
  supabaseClient: SupabaseClient = supabase
): Promise<boolean> => {
  try {
    // Check if user is a super admin or admin
    const { data: user } = await supabaseClient
      .from(TABLES.USERS)
      .select('role')
      .eq('id', userId)
      .single();

    if (user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') {
      return true;
    }

    // Check if user has access to this facility
    const { data: facilityAccess } = await supabaseClient
      .from(TABLES.FACILITIES)
      .select('id')
      .or(`users.cs.{${userId}},admins.cs.{${userId}}`)
      .eq('id', facilityId)
      .single();

    return !!facilityAccess;
  } catch (error) {
    console.error('Error checking facility access:', error);
    return false;
  }
};

// Helper function to get user's accessible facilities
export const getUserFacilities = async (
  userId: string,
  supabaseClient: SupabaseClient = supabase
): Promise<string[]> => {
  try {
    const { data: facilities } = await supabaseClient
      .from(TABLES.FACILITIES)
      .select('id')
      .or(`users.cs.{${userId}},admins.cs.{${userId}}`);

    return facilities?.map(f => f.id) || [];
  } catch (error) {
    console.error('Error getting user facilities:', error);
    return [];
  }
};

// Helper function to validate JWT token with Supabase
export const validateSupabaseToken = async (token: string): Promise<any> => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      throw new Error('Invalid token');
    }

    return user;
  } catch (error) {
    throw new Error('Token validation failed');
  }
};

// Helper function to create audit log
export const createAuditLog = async (
  action: string,
  table: string,
  recordId: string,
  userId: string,
  details: any = {},
  supabaseClient: SupabaseClient = supabaseAdmin
): Promise<void> => {
  try {
    await supabaseClient
      .from('audit_logs')
      .insert({
        action,
        table_name: table,
        record_id: recordId,
        user_id: userId,
        details,
        timestamp: new Date().toISOString()
      });
  } catch (error) {
    console.error('Error creating audit log:', error);
  }
};

// Export types for use in other files
export type { SupabaseClient };

