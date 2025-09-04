-- Cleanup script to drop all existing database objects
-- Run this BEFORE running schema.sql to avoid conflicts

-- Drop all tables first (in reverse dependency order)
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS alerts CASCADE;
DROP TABLE IF EXISTS maintenance CASCADE;
DROP TABLE IF EXISTS carbon_credits CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS temperature_data CASCADE;
DROP TABLE IF EXISTS energy_data CASCADE;
DROP TABLE IF EXISTS solar_systems CASCADE;
DROP TABLE IF EXISTS facility_users CASCADE;
DROP TABLE IF EXISTS facilities CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Drop all custom types/enums
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS facility_type CASCADE;
DROP TYPE IF EXISTS power_source CASCADE;
DROP TYPE IF EXISTS facility_status CASCADE;
DROP TYPE IF EXISTS solar_package CASCADE;
DROP TYPE IF EXISTS payment_method CASCADE;
DROP TYPE IF EXISTS payment_plan CASCADE;
DROP TYPE IF EXISTS payment_status CASCADE;
DROP TYPE IF EXISTS carbon_credit_type CASCADE;
DROP TYPE IF EXISTS carbon_credit_status CASCADE;
DROP TYPE IF EXISTS calculation_method CASCADE;
DROP TYPE IF EXISTS verification_method CASCADE;
DROP TYPE IF EXISTS maintenance_type CASCADE;
DROP TYPE IF EXISTS priority CASCADE;
DROP TYPE IF EXISTS maintenance_status CASCADE;
DROP TYPE IF EXISTS alert_type CASCADE;
DROP TYPE IF EXISTS alert_severity CASCADE;
DROP TYPE IF EXISTS notification_type CASCADE;
DROP TYPE IF EXISTS delivery_method CASCADE;
DROP TYPE IF EXISTS document_type CASCADE;

-- Drop all functions
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS generate_facility_id() CASCADE;
DROP FUNCTION IF EXISTS calculate_carbon_credits() CASCADE;
DROP FUNCTION IF EXISTS get_facility_statistics() CASCADE;
DROP FUNCTION IF EXISTS get_facility_stats() CASCADE;

-- Drop all sequences
DROP SEQUENCE IF EXISTS facilities_id_seq CASCADE;
DROP SEQUENCE IF EXISTS solar_systems_id_seq CASCADE;

-- Success message
SELECT 'Database cleanup completed successfully!' as status;
