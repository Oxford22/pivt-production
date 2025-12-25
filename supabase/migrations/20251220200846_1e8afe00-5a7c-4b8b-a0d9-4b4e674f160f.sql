-- Add 'shareholder' to party_role enum if not exists
ALTER TYPE party_role ADD VALUE IF NOT EXISTS 'shareholder';

-- Add share_class column to recipients if not exists (for storing trial cap table share class)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'share_class') THEN
    ALTER TABLE public.recipients ADD COLUMN share_class text;
  END IF;
END $$;

-- Add ownership_percentage column to recipients if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'ownership_percentage') THEN
    ALTER TABLE public.recipients ADD COLUMN ownership_percentage numeric;
  END IF;
END $$;

-- Add shareholder_type column to track founder/investor/employee etc
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'shareholder_type') THEN
    ALTER TABLE public.recipients ADD COLUMN shareholder_type text;
  END IF;
END $$;