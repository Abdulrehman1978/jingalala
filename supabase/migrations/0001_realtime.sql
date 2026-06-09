-- Enable Realtime for engagements and document_requests

-- Check if publication exists, if not create it (Supabase usually manages this but just in case)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication
    WHERE pubname = 'supabase_realtime'
  ) THEN
    CREATE PUBLICATION supabase_realtime FOR ALL TABLES;
  END IF;
END $$;

-- Add specific tables to the realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE engagements;
ALTER PUBLICATION supabase_realtime ADD TABLE document_requests;
