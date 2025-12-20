-- Create certificates table for storing test certificates
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cert_id TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  player_name TEXT NOT NULL,
  ff_player_id TEXT NOT NULL,
  test_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  percentage INTEGER NOT NULL,
  issue_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verification_url TEXT,
  is_valid BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_certificates_cert_id ON certificates(cert_id);
CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON certificates(user_id);

-- Enable RLS
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own certificates" ON certificates;
DROP POLICY IF EXISTS "Public can verify certificates" ON certificates;
DROP POLICY IF EXISTS "Authenticated users can create certificates" ON certificates;

-- Users can view their own certificates
CREATE POLICY "Users can view own certificates"
  ON certificates FOR SELECT
  USING (auth.uid() = user_id);

-- Public can verify certificates (read-only)
CREATE POLICY "Public can verify certificates"
  ON certificates FOR SELECT
  USING (true);

-- Only authenticated users can insert certificates
CREATE POLICY "Authenticated users can create certificates"
  ON certificates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Add comment
COMMENT ON TABLE certificates IS 'Stores all issued GGU test certificates with verification support';
