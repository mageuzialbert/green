-- Seed file without relying on the facility_id trigger
-- This manually sets facility_id values to avoid conflicts

-- Temporarily disable the facility_id trigger to avoid conflicts
DROP TRIGGER IF EXISTS set_facility_id ON facilities;

-- Insert sample facilities with manual facility_id values
INSERT INTO facilities (id, facility_id, name, type, nida_id, health_facility_reg_id, region, district, ward, address, coordinates, number_of_staff, current_power_source, status, is_active, created_at, updated_at) VALUES
(
    '660e8400-e29b-41d4-a716-446655440001',
    'HFR-001-2025',
    'Mwanza Regional Hospital',
    'HOSPITAL',
    'NIDA001234567',
    'HFR001234567',
    'Mwanza',
    'Ilemela',
    'Nyamanoro',
    'Nyamanoro Street, Mwanza, Tanzania',
    '{"lat": -2.5167, "lng": 32.9000}',
    150,
    'SOLAR',
    'ACTIVE',
    true,
    NOW(),
    NOW()
),
(
    '660e8400-e29b-41d4-a716-446655440002',
    'HFR-002-2025',
    'Arusha Health Center',
    'HEALTH_CENTER',
    'NIDA001234568',
    'HFR001234568',
    'Arusha',
    'Arusha City',
    'Sokon I',
    'Sokon I Street, Arusha, Tanzania',
    '{"lat": -3.3731, "lng": 36.6823}',
    45,
    'SOLAR',
    'ACTIVE',
    true,
    NOW(),
    NOW()
),
(
    '660e8400-e29b-41d4-a716-446655440003',
    'HFR-003-2025',
    'Dodoma Dispensary',
    'DISPENSARY',
    'NIDA001234569',
    'HFR001234569',
    'Dodoma',
    'Dodoma City',
    'Mlimwa',
    'Mlimwa Street, Dodoma, Tanzania',
    '{"lat": -6.1730, "lng": 35.7419}',
    25,
    'SOLAR',
    'MAINTENANCE',
    true,
    NOW(),
    NOW()
);

-- Insert facility-user relationships
INSERT INTO facility_users (facility_id, user_id, role, is_active, created_at, updated_at) VALUES
(
    '660e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440002',
    'MANAGER',
    true,
    NOW(),
    NOW()
),
(
    '660e8400-e29b-41d4-a716-446655440002',
    '550e8400-e29b-41d4-a716-446655440003',
    'MANAGER',
    true,
    NOW(),
    NOW()
),
(
    '660e8400-e29b-41d4-a716-446655440003',
    '550e8400-e29b-41d4-a716-446655440002',
    'MANAGER',
    true,
    NOW(),
    NOW()
);

-- Insert sample solar systems
INSERT INTO solar_systems (id, facility_id, package_type, capacity, panel_count, battery_capacity, inverter_efficiency, installation_date, manufacturer, model, warranty_expiry, status, is_active, created_at, updated_at) VALUES
(
    '770e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440001',
    'STANDARD_2KW',
    5.0,
    20,
    10.0,
    0.95,
    '2024-01-15',
    'SolarTech Pro',
    'STP-250W',
    '2029-01-15',
    'OPERATIONAL',
    true,
    NOW(),
    NOW()
),
(
    '770e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440002',
    'STANDARD_1KW',
    2.5,
    10,
    5.0,
    0.92,
    '2024-02-20',
    'SolarTech Pro',
    'STP-250W',
    '2029-02-20',
    'OPERATIONAL',
    true,
    NOW(),
    NOW()
),
(
    '770e8400-e29b-41d4-a716-446655440003',
    '660e8400-e29b-41d4-a716-446655440003',
    'STANDARD_500W',
    1.0,
    4,
    2.5,
    0.90,
    '2024-03-10',
    'SolarTech Pro',
    'STP-250W',
    '2029-03-10',
    'OPERATIONAL',
    true,
    NOW(),
    NOW()
);

-- Insert sample energy data
INSERT INTO energy_data (id, facility_id, solar_system_id, power_generated, battery_level, power_consumed, grid_import, grid_export, efficiency, timestamp, created_at, updated_at) VALUES
(
    '880e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440001',
    '770e8400-e29b-41d4-a716-446655440001',
    4.2,
    85.5,
    3.8,
    0.0,
    0.4,
    95.2,
    NOW() - INTERVAL '1 hour',
    NOW(),
    NOW()
),
(
    '880e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440002',
    '770e8400-e29b-41d4-a716-446655440002',
    2.1,
    78.3,
    2.0,
    0.0,
    0.1,
    92.1,
    NOW() - INTERVAL '2 hours',
    NOW(),
    NOW()
),
(
    '880e8400-e29b-41d4-a716-446655440003',
    '660e8400-e29b-41d4-a716-446655440003',
    '770e8400-e29b-41d4-a716-446655440003',
    0.8,
    65.7,
    0.9,
    0.1,
    0.0,
    88.9,
    NOW() - INTERVAL '3 hours',
    NOW(),
    NOW()
);

-- Insert sample temperature data
INSERT INTO temperature_data (id, facility_id, solar_system_id, ambient, panel, battery, inverter, timestamp, created_at, updated_at) VALUES
(
    '990e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440001',
    '770e8400-e29b-41d4-a716-446655440001',
    28.5,
    45.2,
    32.1,
    38.7,
    NOW() - INTERVAL '1 hour',
    NOW(),
    NOW()
),
(
    '990e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440002',
    '770e8400-e29b-41d4-a716-446655440002',
    26.8,
    42.9,
    30.5,
    36.2,
    NOW() - INTERVAL '2 hours',
    NOW(),
    NOW()
),
(
    '990e8400-e29b-41d4-a716-446655440003',
    '660e8400-e29b-41d4-a716-446655440003',
    '770e8400-e29b-41d4-a716-446655440003',
    29.1,
    47.3,
    33.8,
    39.1,
    NOW() - INTERVAL '3 hours',
    NOW(),
    NOW()
);

-- Insert sample payments
INSERT INTO payments (id, facility_id, user_id, amount, currency, payment_method, payment_plan, status, due_date, paid_date, transaction_id, created_at, updated_at) VALUES
(
    'aa0e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440002',
    89.00,
    'USD',
    'MPESA',
    'MONTHLY',
    'COMPLETED',
    NOW() + INTERVAL '15 days',
    NOW(),
    'TXN001234567',
    NOW(),
    NOW()
),
(
    'aa0e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440002',
    '550e8400-e29b-41d4-a716-446655440003',
    45.00,
    'USD',
    'MPESA',
    'MONTHLY',
    'PENDING',
    NOW() + INTERVAL '20 days',
    NULL,
    NULL,
    NOW(),
    NOW()
),
(
    'aa0e8400-e29b-41d4-a716-446655440003',
    '660e8400-e29b-41d4-a716-446655440003',
    '550e8400-e29b-41d4-a716-446655440002',
    25.00,
    'USD',
    'MPESA',
    'MONTHLY',
    'PENDING',
    NOW() + INTERVAL '25 days',
    NULL,
    NULL,
    NOW(),
    NOW()
);

-- Insert sample carbon credits
INSERT INTO carbon_credits (id, facility_id, solar_system_id, amount, price, total_value, status, calculation_method, verification_method, expires_at, created_at, updated_at) VALUES
(
    'bb0e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440001',
    '770e8400-e29b-41d4-a716-446655440001',
    2.1,
    0.0450,
    94.50,
    'VERIFIED',
    'ENERGY_BASED',
    'AUTOMATIC',
    NOW() + INTERVAL '1 year',
    NOW(),
    NOW()
),
(
    'bb0e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440002',
    '770e8400-e29b-41d4-a716-446655440002',
    1.25,
    0.0450,
    56.25,
    'VERIFIED',
    'ENERGY_BASED',
    'AUTOMATIC',
    NOW() + INTERVAL '1 year',
    NOW(),
    NOW()
),
(
    'bb0e8400-e29b-41d4-a716-446655440003',
    '660e8400-e29b-41d4-a716-446655440003',
    '770e8400-e29b-41d4-a716-446655440003',
    0.4,
    0.0450,
    18.00,
    'VERIFIED',
    'ENERGY_BASED',
    'AUTOMATIC',
    NOW() + INTERVAL '1 year',
    NOW(),
    NOW()
);

-- Insert sample maintenance records
INSERT INTO maintenance (id, facility_id, solar_system_id, type, description, scheduled_date, priority, estimated_duration, estimated_cost, status, created_at, updated_at) VALUES
(
    'cc0e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440001',
    '770e8400-e29b-41d4-a716-446655440001',
    'PREVENTIVE',
    'Monthly system inspection and cleaning',
    NOW() + INTERVAL '7 days',
    'LOW',
    2,
    50.00,
    'SCHEDULED',
    NOW(),
    NOW()
),
(
    'cc0e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440003',
    '770e8400-e29b-41d4-a716-446655440003',
    'CORRECTIVE',
    'Battery replacement and system optimization',
    NOW() + INTERVAL '2 days',
    'HIGH',
    6,
    200.00,
    'SCHEDULED',
    NOW(),
    NOW()
);

-- Insert sample alerts
INSERT INTO alerts (id, facility_id, solar_system_id, type, severity, title, message, is_read, is_resolved, created_at, updated_at) VALUES
(
    'dd0e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440003',
    '770e8400-e29b-41d4-a716-446655440003',
    'LOW_BATTERY',
    'ERROR',
    'Low Battery Alert',
    'Battery level is below 25%. Please check system status.',
    false,
    false,
    NOW() - INTERVAL '1 hour',
    NOW()
),
(
    'dd0e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440002',
    '770e8400-e29b-41d4-a716-446655440002',
    'HIGH_TEMPERATURE',
    'WARNING',
    'High Temperature Warning',
    'Panel temperature is above optimal range: 48°C',
    false,
    false,
    NOW() - INTERVAL '2 hours',
    NOW()
);

-- Insert sample notifications
INSERT INTO notifications (id, user_id, type, title, message, delivery_method, is_read, is_sent, created_at, updated_at) VALUES
(
    'ee0e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440002',
    'PAYMENT_REMINDER',
    'Payment Due Soon',
    'Your monthly payment of $89 is due in 3 days',
    'EMAIL',
    false,
    true,
    NOW() - INTERVAL '1 day',
    NOW()
),
(
    'ee0e8400-e29b-41d4-a716-446655440002',
    '550e8400-e29b-41d4-a716-446655440003',
    'SYSTEM_ALERT',
    'System Status Update',
    'Your solar system is operating normally',
    'EMAIL',
    false,
    true,
    NOW() - INTERVAL '2 days',
    NOW()
);

-- Insert sample documents
INSERT INTO documents (id, facility_id, name, type, file_path, file_size, mime_type, uploaded_by, is_public, created_at, updated_at) VALUES
(
    'ff0e8400-e29b-41d4-a716-446655440001',
    '660e8400-e29b-41d4-a716-446655440001',
    'Installation Certificate - Mwanza Hospital',
    'CONTRACT',
    '/documents/contracts/mwanza-installation-2024.pdf',
    2048576,
    'application/pdf',
    '550e8400-e29b-41d4-a716-446655440001',
    false,
    NOW(),
    NOW()
),
(
    'ff0e8400-e29b-41d4-a716-446655440002',
    '660e8400-e29b-41d4-a716-446655440002',
    'Maintenance Report - Arusha Health Center',
    'MAINTENANCE_REPORT',
    '/documents/maintenance/arusha-maintenance-2024.pdf',
    1536000,
    'application/pdf',
    '550e8400-e29b-41d4-a716-446655440002',
    false,
    NOW(),
    NOW()
);

-- Re-enable the facility_id trigger for future use
CREATE TRIGGER set_facility_id BEFORE INSERT ON facilities FOR EACH ROW EXECUTE FUNCTION generate_facility_id();

-- Success message
SELECT 'Seed data inserted successfully!' as status;
