-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create custom types
CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'ADMIN', 'FACILITY_MANAGER', 'TECHNICIAN', 'VIEWER');
CREATE TYPE facility_type AS ENUM ('HOSPITAL', 'HEALTH_CENTER', 'DISPENSARY', 'CLINIC', 'PHARMACY', 'LABORATORY');
CREATE TYPE power_source AS ENUM ('GRID', 'GENERATOR', 'SOLAR', 'BATTERY', 'NONE');
CREATE TYPE facility_status AS ENUM ('PENDING', 'ACTIVE', 'MAINTENANCE', 'SUSPENDED', 'INACTIVE');
CREATE TYPE solar_package AS ENUM ('STANDARD_500W', 'STANDARD_1KW', 'STANDARD_2KW', 'PREMIUM_1KW', 'PREMIUM_2KW', 'CUSTOM');
CREATE TYPE payment_method AS ENUM ('MPESA', 'AIRTEL_MONEY', 'TIGOPESA', 'BANK_TRANSFER', 'CREDIT_CARD', 'CASH');
CREATE TYPE payment_plan AS ENUM ('MONTHLY', 'QUARTERLY', 'ANNUALLY', 'PAY_AS_YOU_GO', 'LEASE_TO_OWN');
CREATE TYPE payment_status AS ENUM ('PENDING', 'PAID', 'OVERDUE', 'CANCELLED', 'FAILED', 'COMPLETED');
CREATE TYPE carbon_credit_type AS ENUM ('SOLAR_GENERATION', 'FUEL_DISPLACEMENT', 'BATTERY_OPTIMIZATION', 'SYSTEM_EFFICIENCY');
CREATE TYPE carbon_credit_status AS ENUM ('PENDING', 'VERIFIED', 'TRADED', 'EXPIRED');
CREATE TYPE calculation_method AS ENUM ('ENERGY_BASED', 'FUEL_DISPLACEMENT', 'SYSTEM_EFFICIENCY', 'MANUAL');
CREATE TYPE verification_method AS ENUM ('AUTOMATIC', 'MANUAL', 'THIRD_PARTY', 'AUDIT');
CREATE TYPE maintenance_type AS ENUM ('PREVENTIVE', 'CORRECTIVE', 'EMERGENCY', 'INSPECTION', 'UPGRADE');
CREATE TYPE priority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE maintenance_status AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'SCHEDULED');
CREATE TYPE alert_type AS ENUM ('SYSTEM_OFFLINE', 'LOW_BATTERY', 'HIGH_TEMPERATURE', 'PAYMENT_OVERDUE', 'MAINTENANCE_DUE', 'CARBON_CREDIT_READY', 'ENERGY_OPTIMIZATION');
CREATE TYPE alert_severity AS ENUM ('INFO', 'WARNING', 'ERROR', 'CRITICAL');
CREATE TYPE notification_type AS ENUM ('SYSTEM_ALERT', 'PAYMENT_REMINDER', 'MAINTENANCE_SCHEDULE', 'CARBON_CREDIT_UPDATE', 'ENERGY_REPORT', 'GENERAL');
CREATE TYPE delivery_method AS ENUM ('EMAIL', 'SMS', 'WHATSAPP', 'IN_APP', 'PUSH');
CREATE TYPE document_type AS ENUM ('CONTRACT', 'INVOICE', 'MAINTENANCE_REPORT', 'ENERGY_REPORT', 'CARBON_CREDIT_CERT', 'TRAINING_MATERIAL', 'OTHER');

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role user_role DEFAULT 'FACILITY_MANAGER',
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Facilities table
CREATE TABLE facilities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id VARCHAR(50) UNIQUE NOT NULL, -- HFR-001-2024 format
    name VARCHAR(200) NOT NULL,
    type facility_type NOT NULL,
    nida_id VARCHAR(50) UNIQUE NOT NULL,
    health_facility_reg_id VARCHAR(50) UNIQUE NOT NULL,
    region VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    ward VARCHAR(100) NOT NULL,
    address TEXT,
    coordinates JSONB, -- {lat: number, lng: number}
    number_of_staff INTEGER NOT NULL,
    current_power_source power_source NOT NULL,
    status facility_status DEFAULT 'PENDING',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Facility users junction table (many-to-many)
CREATE TABLE facility_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'MEMBER',
    is_active BOOLEAN DEFAULT true,
    is_admin BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(facility_id, user_id)
);

-- Solar systems table
CREATE TABLE solar_systems (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID UNIQUE REFERENCES facilities(id) ON DELETE CASCADE,
    package_type solar_package NOT NULL,
    capacity DECIMAL(8,2) NOT NULL, -- kW
    panel_count INTEGER NOT NULL,
    battery_capacity DECIMAL(8,2) NOT NULL, -- kWh
    inverter_efficiency DECIMAL(5,2) NOT NULL, -- percentage
    installation_date DATE NOT NULL,
    manufacturer VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    warranty_expiry DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'OPERATIONAL',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Energy data table
CREATE TABLE energy_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    solar_system_id UUID REFERENCES solar_systems(id) ON DELETE CASCADE,
    power_generated DECIMAL(10,3) NOT NULL, -- kWh
    battery_level DECIMAL(5,2) NOT NULL, -- percentage
    power_consumed DECIMAL(10,3) NOT NULL, -- kWh
    grid_import DECIMAL(10,3) DEFAULT 0, -- kWh
    grid_export DECIMAL(10,3) DEFAULT 0, -- kWh
    efficiency DECIMAL(5,2) NOT NULL, -- percentage
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Temperature data table
CREATE TABLE temperature_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    solar_system_id UUID REFERENCES solar_systems(id) ON DELETE CASCADE,
    ambient DECIMAL(5,2) NOT NULL, -- °C
    panel DECIMAL(5,2) NOT NULL, -- °C
    battery DECIMAL(5,2) NOT NULL, -- °C
    inverter DECIMAL(5,2) NOT NULL, -- °C
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payments table
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method payment_method NOT NULL,
    payment_plan payment_plan NOT NULL,
    status payment_status DEFAULT 'PENDING',
    due_date DATE NOT NULL,
    paid_date DATE,
    transaction_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Carbon credits table
CREATE TABLE carbon_credits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    solar_system_id UUID REFERENCES solar_systems(id) ON DELETE SET NULL,
    amount DECIMAL(12,3) NOT NULL, -- kg CO2
    price DECIMAL(8,4) NOT NULL, -- USD per kg
    total_value DECIMAL(12,2) NOT NULL, -- USD
    status carbon_credit_status DEFAULT 'PENDING',
    calculation_method calculation_method NOT NULL,
    verification_method verification_method NOT NULL,
    expires_at DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Maintenance table
CREATE TABLE maintenance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    solar_system_id UUID REFERENCES solar_systems(id) ON DELETE SET NULL,
    type maintenance_type NOT NULL,
    description TEXT NOT NULL,
    scheduled_date DATE,
    priority priority DEFAULT 'MEDIUM',
    estimated_duration INTEGER, -- hours
    estimated_cost DECIMAL(10,2),
    status maintenance_status DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alerts table
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    solar_system_id UUID REFERENCES solar_systems(id) ON DELETE SET NULL,
    type alert_type NOT NULL,
    severity alert_severity NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    is_resolved BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE,
    delivery_method delivery_method NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    type document_type NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id UUID NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_facilities_facility_id ON facilities(facility_id);
CREATE INDEX idx_facilities_region ON facilities(region);
CREATE INDEX idx_facilities_status ON facilities(status);
CREATE INDEX idx_energy_data_facility_timestamp ON energy_data(facility_id, timestamp);
CREATE INDEX idx_temperature_data_facility_timestamp ON temperature_data(facility_id, timestamp);
CREATE INDEX idx_payments_facility_status ON payments(facility_id, status);
CREATE INDEX idx_carbon_credits_facility_created ON carbon_credits(facility_id, created_at);
CREATE INDEX idx_maintenance_facility_status ON maintenance(facility_id, status);
CREATE INDEX idx_alerts_facility_system ON alerts(facility_id, solar_system_id);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_documents_facility_type ON documents(facility_id, type);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_facility ON audit_logs(facility_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_facilities_updated_at BEFORE UPDATE ON facilities FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_solar_systems_updated_at BEFORE UPDATE ON solar_systems FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_carbon_credits_updated_at BEFORE UPDATE ON carbon_credits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_maintenance_updated_at BEFORE UPDATE ON maintenance FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_audit_logs_updated_at BEFORE UPDATE ON audit_logs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE facility_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE solar_systems ENABLE ROW LEVEL SECURITY;
ALTER TABLE energy_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE temperature_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE carbon_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid()::text = id::text);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid()::text = id::text);

CREATE POLICY "Admins can view all users" ON users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Facilities policies
CREATE POLICY "Users can view accessible facilities" ON facilities
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = facilities.id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

CREATE POLICY "Admins can manage all facilities" ON facilities
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Facility users policies
CREATE POLICY "Users can view facility users for accessible facilities" ON facility_users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = facility_users.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Solar systems policies
CREATE POLICY "Users can view solar systems for accessible facilities" ON solar_systems
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = solar_systems.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Energy data policies
CREATE POLICY "Users can view energy data for accessible facilities" ON energy_data
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = energy_data.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Temperature data policies
CREATE POLICY "Users can view temperature data for accessible facilities" ON temperature_data
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = temperature_data.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Payments policies
CREATE POLICY "Users can view payments for accessible facilities" ON payments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = payments.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Carbon credits policies
CREATE POLICY "Users can view carbon credits for accessible facilities" ON carbon_credits
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = carbon_credits.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Maintenance policies
CREATE POLICY "Users can view maintenance for accessible facilities" ON maintenance
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = maintenance.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Alerts policies
CREATE POLICY "Users can view alerts for accessible facilities" ON alerts
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = alerts.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON notifications
    FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update own notifications" ON notifications
    FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Documents policies
CREATE POLICY "Users can view documents for accessible facilities" ON documents
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = documents.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Audit logs policies (only admins can view)
CREATE POLICY "Only admins can view audit logs" ON audit_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Insert policies for data creation
CREATE POLICY "Users can create data for accessible facilities" ON energy_data
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = energy_data.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

CREATE POLICY "Users can create data for accessible facilities" ON temperature_data
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM facility_users fu 
            WHERE fu.facility_id = temperature_data.facility_id 
            AND fu.user_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = auth.uid() 
            AND u.role IN ('SUPER_ADMIN', 'ADMIN')
        )
    );

-- Create a function to generate facility ID
CREATE OR REPLACE FUNCTION generate_facility_id()
RETURNS TRIGGER AS $$
DECLARE
    next_id INTEGER;
    year_val INTEGER;
BEGIN
    year_val := EXTRACT(YEAR FROM NOW());
    
    -- If no existing facility_id values, start with 1
    SELECT COALESCE(MAX(CAST(SUBSTRING(facility_id FROM 9 FOR 4) AS INTEGER)), 0) + 1
    INTO next_id
    FROM facilities
    WHERE facility_id LIKE 'HFR-%' || year_val;
    
    -- Generate the facility_id
    NEW.facility_id := 'HFR-' || LPAD(next_id::text, 3, '0') || '-' || year_val;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply facility ID trigger
CREATE TRIGGER set_facility_id BEFORE INSERT ON facilities FOR EACH ROW EXECUTE FUNCTION generate_facility_id();

-- Create a function to calculate carbon credits
CREATE OR REPLACE FUNCTION calculate_carbon_credits(
    p_facility_id UUID,
    p_start_date DATE,
    p_end_date DATE
)
RETURNS DECIMAL(12,3) AS $$
DECLARE
    total_energy DECIMAL(10,3);
    carbon_factor DECIMAL(8,4) := 0.5; -- kg CO2 per kWh (example value)
    carbon_credits DECIMAL(12,3);
BEGIN
    -- Calculate total energy generated in the period
    SELECT COALESCE(SUM(power_generated), 0)
    INTO total_energy
    FROM energy_data
    WHERE facility_id = p_facility_id
    AND timestamp::date BETWEEN p_start_date AND p_end_date;
    
    -- Calculate carbon credits
    carbon_credits := total_energy * carbon_factor;
    
    RETURN carbon_credits;
END;
$$ LANGUAGE plpgsql;

-- Create a function to get facility statistics
CREATE OR REPLACE FUNCTION get_facility_stats(p_facility_id UUID)
RETURNS TABLE(
    total_energy_generated DECIMAL(10,3),
    total_carbon_saved DECIMAL(12,3),
    current_battery_level DECIMAL(5,2),
    system_uptime_percentage DECIMAL(5,2),
    last_energy_update TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(ed.power_generated), 0) as total_energy_generated,
        COALESCE(SUM(ed.power_generated) * 0.5, 0) as total_carbon_saved,
        COALESCE(ed_latest.battery_level, 0) as current_battery_level,
        CASE 
            WHEN COUNT(ed.*) > 0 THEN 100.0
            ELSE 0.0
        END as system_uptime_percentage,
        MAX(ed.timestamp) as last_energy_update
    FROM energy_data ed
    LEFT JOIN LATERAL (
        SELECT battery_level
        FROM energy_data
        WHERE facility_id = p_facility_id
        ORDER BY timestamp DESC
        LIMIT 1
    ) ed_latest ON true
    WHERE ed.facility_id = p_facility_id;
END;
$$ LANGUAGE plpgsql;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

