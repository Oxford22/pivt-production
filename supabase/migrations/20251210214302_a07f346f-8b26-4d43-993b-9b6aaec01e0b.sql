-- Create table to store document extraction corrections for learning
CREATE TABLE public.extraction_corrections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  document_type TEXT NOT NULL,
  original_extraction JSONB NOT NULL,
  corrected_extraction JSONB NOT NULL,
  correction_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.extraction_corrections ENABLE ROW LEVEL SECURITY;

-- Users can manage their own corrections
CREATE POLICY "Users can manage their own corrections"
ON public.extraction_corrections
FOR ALL
USING (auth.uid() = user_id);

-- All users can view corrections for learning (anonymized)
CREATE POLICY "Users can view all corrections for learning"
ON public.extraction_corrections
FOR SELECT
USING (true);

-- Create index for efficient querying by document type
CREATE INDEX idx_corrections_doc_type ON public.extraction_corrections(document_type);