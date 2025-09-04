-- Check existing policies on users table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'users';

-- Drop ALL existing policies on users table
DROP POLICY IF EXISTS "Users can insert their own profile" ON users;
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON users;
DROP POLICY IF EXISTS "Enable read access for all users" ON users;
DROP POLICY IF EXISTS "Enable update for users based on email" ON users;

-- Create a simple policy that allows authenticated users to insert their own profile
CREATE POLICY "Allow authenticated users to insert own profile" ON users
    FOR INSERT 
    TO authenticated
    WITH CHECK (auth.uid() = id);

-- Create policy for users to select their own profile
CREATE POLICY "Allow users to select own profile" ON users
    FOR SELECT 
    TO authenticated
    USING (auth.uid() = id);

-- Create policy for users to update their own profile
CREATE POLICY "Allow users to update own profile" ON users
    FOR UPDATE 
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);
