-- Run this in your Supabase SQL Editor to verify/fix existing users
-- It assigns IDs to any user who doesn't have one yet

UPDATE user_profiles
SET ggu_id = 'GGU' || LPAD(nextval('ggu_id_seq')::TEXT, 5, '0')
WHERE ggu_id IS NULL;

-- Confirm it worked
SELECT email, ggu_id FROM user_profiles;
