-- Confirm the user you just created
-- Replace 'your-email@example.com' with the actual email you used to register

UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email = 'your-email@example.com';

-- Check if the user is now confirmed
SELECT id, email, email_confirmed_at, created_at 
FROM auth.users 
WHERE email = 'your-email@example.com';
