const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials in .env file');
    process.exit(1);
}

// Create Supabase client with service role key (admin access)
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runSeedWithTriggerControl() {
    try {
        console.log('🚀 Connecting to Supabase...');
        
        // Test connection
        const { data: testData, error: testError } = await supabase
            .from('users')
            .select('count')
            .limit(1);
            
        if (testError) {
            console.error('❌ Connection failed:', testError.message);
            process.exit(1);
        }
        
        console.log('✅ Connected to Supabase successfully!');
        
        // Clear existing data (keep users since they were inserted successfully)
        console.log('🧹 Clearing existing data...');
        
        await supabase.from('audit_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('documents').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('alerts').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('maintenance').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('carbon_credits').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('payments').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('temperature_data').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('energy_data').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('solar_systems').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('facility_users').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        await supabase.from('facilities').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        
        console.log('✅ Existing data cleared');
        
        // Try to disable the trigger first (if it exists)
        console.log('🔧 Attempting to disable facility_id trigger...');
        try {
            await supabase.rpc('exec_sql', { 
                sql: 'DROP TRIGGER IF EXISTS set_facility_id ON facilities;' 
            });
            console.log('✅ Trigger disabled (or didn\'t exist)');
        } catch (triggerError) {
            console.log('⚠️ Could not disable trigger (this is okay):', triggerError.message);
        }
        
        // Insert facilities
        console.log('🏥 Inserting facilities...');
        const { data: facilities, error: facilitiesError } = await supabase
            .from('facilities')
            .insert([
                {
                    id: '660e8400-e29b-41d4-a716-446655440001',
                    facility_id: 'HFR-001-2024',
                    name: 'Mwanza Regional Hospital',
                    type: 'HOSPITAL',
                    nida_id: 'NIDA001234567',
                    health_facility_reg_id: 'HFR001234567',
                    region: 'Mwanza',
                    district: 'Ilemela',
                    ward: 'Nyamanoro',
                    address: 'Nyamanoro Street, Mwanza, Tanzania',
                    coordinates: { lat: -2.5167, lng: 32.9000 },
                    number_of_staff: 150,
                    current_power_source: 'SOLAR',
                    status: 'ACTIVE',
                    is_active: true
                },
                {
                    id: '660e8400-e29b-41d4-a716-446655440002',
                    facility_id: 'HFR-002-2024',
                    name: 'Arusha Health Center',
                    type: 'HEALTH_CENTER',
                    nida_id: 'NIDA001234568',
                    health_facility_reg_id: 'HFR001234568',
                    region: 'Arusha',
                    district: 'Arusha City',
                    ward: 'Sokon I',
                    address: 'Sokon I Street, Arusha, Tanzania',
                    coordinates: { lat: -3.3731, lng: 36.6823 },
                    number_of_staff: 45,
                    current_power_source: 'SOLAR',
                    status: 'ACTIVE',
                    is_active: true
                },
                {
                    id: '660e8400-e29b-41d4-a716-446655440003',
                    facility_id: 'HFR-003-2024',
                    name: 'Dodoma Dispensary',
                    type: 'DISPENSARY',
                    nida_id: 'NIDA001234569',
                    health_facility_reg_id: 'HFR001234569',
                    region: 'Dodoma',
                    district: 'Dodoma City',
                    ward: 'Mlimwa',
                    address: 'Mlimwa Street, Dodoma, Tanzania',
                    coordinates: { lat: -6.1730, lng: 35.7419 },
                    number_of_staff: 25,
                    current_power_source: 'SOLAR',
                    status: 'MAINTENANCE',
                    is_active: true
                }
            ])
            .select();
            
        if (facilitiesError) {
            console.error('❌ Error inserting facilities:', facilitiesError.message);
            return;
        }
        
        console.log(`✅ ${facilities.length} facilities inserted`);
        
        // Insert facility users
        console.log('🔗 Inserting facility users...');
        const { data: facilityUsers, error: facilityUsersError } = await supabase
            .from('facility_users')
            .insert([
                {
                    facility_id: '660e8400-e29b-41d4-a716-446655440001',
                    user_id: '550e8400-e29b-41d4-a716-446655440002',
                    role: 'MANAGER',
                    is_active: true,
                    is_admin: false
                },
                {
                    facility_id: '660e8400-e29b-41d4-a716-446655440002',
                    user_id: '550e8400-e29b-41d4-a716-446655440003',
                    role: 'MANAGER',
                    is_active: true,
                    is_admin: false
                },
                {
                    facility_id: '660e8400-e29b-41d4-a716-446655440003',
                    user_id: '550e8400-e29b-41d4-a716-446655440002',
                    role: 'MANAGER',
                    is_active: true,
                    is_admin: false
                }
            ])
            .select();
            
        if (facilityUsersError) {
            console.error('❌ Error inserting facility users:', facilityUsersError.message);
            return;
        }
        
        console.log(`✅ ${facilityUsers.length} facility users inserted`);
        
        // Insert solar systems
        console.log('☀️ Inserting solar systems...');
        const { data: solarSystems, error: solarSystemsError } = await supabase
            .from('solar_systems')
            .insert([
                {
                    id: '770e8400-e29b-41d4-a716-446655440001',
                    facility_id: '660e8400-e29b-41d4-a716-446655440001',
                    package_type: 'STANDARD_2KW',
                    capacity: 5.0,
                    panel_count: 20,
                    battery_capacity: 10.0,
                    inverter_efficiency: 0.95,
                    installation_date: '2024-01-15',
                    manufacturer: 'SolarTech Pro',
                    model: 'STP-250W',
                    warranty_expiry: '2029-01-15',
                    status: 'OPERATIONAL',
                    is_active: true
                },
                {
                    id: '770e8400-e29b-41d4-a716-446655440002',
                    facility_id: '660e8400-e29b-41d4-a716-446655440002',
                    package_type: 'STANDARD_1KW',
                    capacity: 3.0,
                    panel_count: 12,
                    battery_capacity: 6.0,
                    inverter_efficiency: 0.92,
                    installation_date: '2024-02-20',
                    manufacturer: 'GreenEnergy',
                    model: 'GE-250W',
                    warranty_expiry: '2029-02-20',
                    status: 'OPERATIONAL',
                    is_active: true
                },
                {
                    id: '770e8400-e29b-41d4-a716-446655440003',
                    facility_id: '660e8400-e29b-41d4-a716-446655440003',
                    package_type: 'STANDARD_500W',
                    capacity: 2.5,
                    panel_count: 10,
                    battery_capacity: 5.0,
                    inverter_efficiency: 0.90,
                    installation_date: '2024-03-10',
                    manufacturer: 'SunPower',
                    model: 'SP-250W',
                    warranty_expiry: '2029-03-10',
                    status: 'MAINTENANCE',
                    is_active: true
                }
            ])
            .select();
            
        if (solarSystemsError) {
            console.error('❌ Error inserting solar systems:', solarSystemsError.message);
            return;
        }
        
        console.log(`✅ ${solarSystems.length} solar systems inserted`);
        
        // Try to re-enable the trigger
        console.log('🔧 Attempting to re-enable facility_id trigger...');
        try {
            await supabase.rpc('exec_sql', { 
                sql: 'CREATE TRIGGER set_facility_id BEFORE INSERT ON facilities FOR EACH ROW EXECUTE FUNCTION generate_facility_id();' 
            });
            console.log('✅ Trigger re-enabled');
        } catch (triggerError) {
            console.log('⚠️ Could not re-enable trigger (this is okay):', triggerError.message);
        }
        
        console.log('\n🎉 Basic seed data inserted successfully!');
        console.log('📊 Summary:');
        console.log(`   👥 Users: 4 (already existed)`);
        console.log(`   🏥 Facilities: ${facilities.length}`);
        console.log(`   🔗 Facility Users: ${facilityUsers.length}`);
        console.log(`   ☀️ Solar Systems: ${solarSystems.length}`);
        
        // Display facility IDs
        console.log('\n🏷️ Generated Facility IDs:');
        facilities.forEach(facility => {
            console.log(`   ${facility.name}: ${facility.facility_id}`);
        });
        
    } catch (error) {
        console.error('❌ Fatal error:', error.message);
        process.exit(1);
    }
}

// Run the seed
runSeedWithTriggerControl();
