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

async function checkDatabase() {
    try {
        console.log('🔍 Checking database contents...');
        
        // Check facilities
        const { data: facilities, error: facilitiesError } = await supabase
            .from('facilities')
            .select('*');
            
        if (facilitiesError) {
            console.error('❌ Error checking facilities:', facilitiesError.message);
        } else {
            console.log(`🏥 Facilities: ${facilities.length} records`);
            facilities.forEach(f => {
                console.log(`   - ${f.name} (${f.facility_id})`);
            });
        }
        
        // Check users
        const { data: users, error: usersError } = await supabase
            .from('users')
            .select('*');
            
        if (usersError) {
            console.error('❌ Error checking users:', usersError.message);
        } else {
            console.log(`👥 Users: ${users.length} records`);
            users.forEach(u => {
                console.log(`   - ${u.first_name} ${u.last_name} (${u.email})`);
            });
        }
        
        // Check facility_users
        const { data: facilityUsers, error: facilityUsersError } = await supabase
            .from('facility_users')
            .select('*');
            
        if (facilityUsersError) {
            console.error('❌ Error checking facility_users:', facilityUsersError.message);
        } else {
            console.log(`🔗 Facility Users: ${facilityUsers.length} records`);
        }
        
        // Check solar_systems
        const { data: solarSystems, error: solarSystemsError } = await supabase
            .from('solar_systems')
            .select('*');
            
        if (solarSystemsError) {
            console.error('❌ Error checking solar_systems:', solarSystemsError.message);
        } else {
            console.log(`☀️ Solar Systems: ${solarSystems.length} records`);
        }
        
    } catch (error) {
        console.error('❌ Fatal error:', error.message);
    }
}

// Run the check
checkDatabase();
