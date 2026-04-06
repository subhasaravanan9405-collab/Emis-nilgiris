
-- Create storage bucket for verification documents
INSERT INTO storage.buckets (id, name, public) VALUES ('verification-docs', 'verification-docs', true);

-- Storage RLS policies
CREATE POLICY "Allow public read on verification-docs" ON storage.objects FOR SELECT USING (bucket_id = 'verification-docs');
CREATE POLICY "Allow public insert on verification-docs" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'verification-docs');

-- Notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  student_id TEXT REFERENCES public.students(id),
  student_name TEXT,
  emis_id TEXT,
  school_name TEXT,
  taluk TEXT,
  risk_level TEXT,
  risk_score INTEGER,
  target_role TEXT NOT NULL,
  target_taluk TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  link_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on notifications" ON public.notifications FOR SELECT USING (true);
CREATE POLICY "Allow insert on notifications" ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update on notifications" ON public.notifications FOR UPDATE USING (true) WITH CHECK (true);

-- Verification documents table
CREATE TABLE public.verification_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id TEXT NOT NULL REFERENCES public.students(id),
  verification_type TEXT NOT NULL,
  file_url TEXT,
  file_name TEXT,
  comments TEXT,
  submitted_by TEXT NOT NULL,
  submitted_school TEXT,
  submitted_taluk TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on verification_documents" ON public.verification_documents FOR SELECT USING (true);
CREATE POLICY "Allow insert on verification_documents" ON public.verification_documents FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update on verification_documents" ON public.verification_documents FOR UPDATE USING (true) WITH CHECK (true);

-- Intervention actions table
CREATE TABLE public.intervention_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id TEXT NOT NULL REFERENCES public.students(id),
  action_type TEXT NOT NULL,
  action_by TEXT NOT NULL,
  action_role TEXT NOT NULL,
  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'Action Initiated',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.intervention_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on intervention_actions" ON public.intervention_actions FOR SELECT USING (true);
CREATE POLICY "Allow insert on intervention_actions" ON public.intervention_actions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update on intervention_actions" ON public.intervention_actions FOR UPDATE USING (true) WITH CHECK (true);

-- Add case_status column to interventions table
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS case_status TEXT NOT NULL DEFAULT 'High Risk Detected';

-- Allow updates on interventions
CREATE POLICY "Allow update on interventions" ON public.interventions FOR UPDATE USING (true) WITH CHECK (true);
