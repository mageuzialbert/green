-- This is a note - email confirmation is disabled in Supabase Dashboard
-- Go to: Authentication → Settings → Email Confirmation
-- Set "Enable email confirmations" to OFF

-- Alternative: Update existing unconfirmed users to be confirmed
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;
