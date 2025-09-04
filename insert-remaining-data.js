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

async function insertRemainingData() {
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
        
        console.log('\n🎉 Remaining seed data inserted successfully!');
        console.log('📊 Summary:');
        console.log(`   🔗 Facility Users: ${facilityUsers.length}`);
        console.log(`   ☀️ Solar Systems: ${solarSystems.length}`);
        
    } catch (error) {
        console.error('❌ Fatal error:', error.message);
        process.exit(1);
    }
}

// Run the insertion
insertRemainingData();
