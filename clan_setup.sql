-- Reset Tables (CAUTION: Deletes all clan data to fix schema errors)
DROP TABLE IF EXISTS clan_members CASCADE;
DROP TABLE IF EXISTS clans CASCADE;

-- Create Clans Table
CREATE TABLE clans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    tag TEXT UNIQUE NOT NULL, -- e.g., [ABC]
    description TEXT,
    logo_url TEXT,
    leader_id UUID REFERENCES auth.users(id) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    total_score BIGINT DEFAULT 0
);

-- Create Clan Members Table
CREATE TABLE clan_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clan_id UUID REFERENCES clans(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member', -- member, elder, leader
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(clan_id, user_id),
    UNIQUE(user_id) -- User can only be in one clan
);

-- Enable RLS
ALTER TABLE clans ENABLE ROW LEVEL SECURITY;
ALTER TABLE clan_members ENABLE ROW LEVEL SECURITY;

-- Policies for Clans
DROP POLICY IF EXISTS "Clans are viewable by everyone" ON clans;
CREATE POLICY "Clans are viewable by everyone" 
ON clans FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can create clans" ON clans;
CREATE POLICY "Authenticated users can create clans" 
ON clans FOR INSERT WITH CHECK (auth.uid() = leader_id);

DROP POLICY IF EXISTS "Leaders can update their clan" ON clans;
CREATE POLICY "Leaders can update their clan" 
ON clans FOR UPDATE USING (auth.uid() = leader_id);

-- Policies for Clan Members
DROP POLICY IF EXISTS "Clan members are viewable by everyone" ON clan_members;
CREATE POLICY "Clan members are viewable by everyone" 
ON clan_members FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can join (insert itself)" ON clan_members;
CREATE POLICY "Users can join (insert itself)" 
ON clan_members FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can leave (delete itself)" ON clan_members;
CREATE POLICY "Users can leave (delete itself)" 
ON clan_members FOR DELETE USING (auth.uid() = user_id);
