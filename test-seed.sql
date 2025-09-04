-- Test seed with just one facility to test the trigger
INSERT INTO facilities (id, name, type, nida_id, health_facility_reg_id, region, district, ward, address, coordinates, number_of_staff, current_power_source, status, is_active, created_at, updated_at) VALUES
(
    '660e8400-e29b-41d4-a716-446655440001',
    'Test Hospital',
    'HOSPITAL',
    'NIDA001234567',
    'HFR001234567',
    'Test Region',
    'Test District',
    'Test Ward',
    'Test Address, Test City, Tanzania',
    '{"lat": -2.5167, "lng": 32.9000}',
    150,
    'SOLAR',
    'ACTIVE',
    true,
    NOW(),
    NOW()
);

-- Check what was generated
SELECT id, facility_id, name FROM facilities;

