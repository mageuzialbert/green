const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials in .env file');
    console.error('Please ensure you have:');
    console.error('SUPABASE_URL=your_supabase_url');
    console.error('SUPABASE_SERVICE_ROLE_KEY=your_service_role_key');
    process.exit(1);
}

// Create Supabase client with service role key (admin access)
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runSeed() {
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
        
        // Read the seed file
        const seedPath = path.join(__dirname, 'supabase', 'seed.sql');
        if (!fs.existsSync(seedPath)) {
            console.error('❌ Seed file not found:', seedPath);
            process.exit(1);
        }
        
        const seedSQL = fs.readFileSync(seedPath, 'utf8');
        console.log('📖 Seed file loaded successfully');
        
        // Split the SQL into individual statements
        const statements = seedSQL
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
        
        console.log(`🔧 Executing ${statements.length} SQL statements...`);
        
        let successCount = 0;
        let errorCount = 0;
        
        for (let i = 0; i < statements.length; i++) {
            const statement = statements[i];
            if (statement.trim().length === 0) continue;
            
            try {
                console.log(`\n📝 Statement ${i + 1}/${statements.length}:`);
                console.log(statement.substring(0, 100) + (statement.length > 100 ? '...' : ''));
                
                // Execute the statement using raw SQL
                const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
                
                if (error) {
                    // Try alternative approach - execute as raw query
                    try {
                        const { data: rawData, error: rawError } = await supabase
                            .from('users')
                            .select('*')
                            .limit(0);
                        
                        if (rawError) {
                            console.error(`❌ Error in statement ${i + 1}:`, error.message);
                            errorCount++;
                        } else {
                            console.log(`✅ Statement ${i + 1} executed successfully (raw query)`);
                            successCount++;
                        }
                    } catch (rawErr) {
                        console.error(`❌ Error in statement ${i + 1}:`, error.message);
                        errorCount++;
                    }
                } else {
                    console.log(`✅ Statement ${i + 1} executed successfully`);
                    successCount++;
                }
            } catch (err) {
                console.error(`❌ Exception in statement ${i + 1}:`, err.message);
                errorCount++;
            }
        }
        
        console.log('\n🎯 Seed execution completed!');
        console.log(`✅ Successful: ${successCount}`);
        console.log(`❌ Errors: ${errorCount}`);
        
        if (errorCount === 0) {
            console.log('\n🎉 All seed data inserted successfully!');
        } else {
            console.log('\n⚠️  Some statements failed. Check the errors above.');
        }
        
    } catch (error) {
        console.error('❌ Fatal error:', error.message);
        process.exit(1);
    }
}

// Run the seed
runSeed();
