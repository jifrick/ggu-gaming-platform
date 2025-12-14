-- Create a sequence for GGU ID starting from 1
-- You can change START WITH 1 to START WITH 1000 if you want GGU01000 instead
CREATE SEQUENCE IF NOT EXISTS ggu_id_seq START WITH 1;

-- Function to generate GGU ID format (GGU + 5 digits, e.g., GGU00001)
CREATE OR REPLACE FUNCTION generate_ggu_id()
RETURNS TRIGGER AS $$
BEGIN
    -- Only set ggu_id if it's not already provided
    IF NEW.ggu_id IS NULL THEN
        NEW.ggu_id := 'GGU' || LPAD(nextval('ggu_id_seq')::TEXT, 5, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically assign the ID when a new user_profile is created
DROP TRIGGER IF EXISTS set_ggu_id_trigger ON user_profiles;
CREATE TRIGGER set_ggu_id_trigger
BEFORE INSERT ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION generate_ggu_id();
