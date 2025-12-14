-- Add last_username_change column to user_profiles table
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS last_username_change TIMESTAMP WITH TIME ZONE;

-- Add comment to explain the column
COMMENT ON COLUMN user_profiles.last_username_change IS 'Timestamp of the last username change. Users can only change username once per month.';
