
-- Users table
CREATE TABLE public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('deo', 'beo', 'headmaster', 'teacher', 'data_entry')),
  email TEXT NOT NULL,
  block TEXT,
  school TEXT
);

-- Schools table
CREATE TABLE public.schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  block TEXT NOT NULL CHECK (block IN ('Ooty', 'Coonoor', 'Gudalur', 'Pandalur', 'Kotagiri', 'Kundah')),
  type TEXT NOT NULL CHECK (type IN ('GHSS', 'GHS', 'Tribal', 'Panchayat')),
  total_students INTEGER NOT NULL DEFAULT 0,
  total_teachers INTEGER NOT NULL DEFAULT 0,
  transport_availability BOOLEAN NOT NULL DEFAULT false,
  infrastructure_score INTEGER NOT NULL DEFAULT 0
);

-- Students table
CREATE TABLE public.students (
  id TEXT PRIMARY KEY,
  emis_id TEXT NOT NULL,
  name TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female')),
  dob TEXT NOT NULL,
  age INTEGER NOT NULL,
  community TEXT NOT NULL CHECK (community IN ('SC', 'ST', 'BC', 'MBC', 'OC')),
  tribal_status BOOLEAN NOT NULL DEFAULT false,
  address TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  class INTEGER NOT NULL CHECK (class IN (10, 11, 12)),
  section TEXT NOT NULL,
  previous_year_result TEXT NOT NULL CHECK (previous_year_result IN ('Pass', 'Fail')),
  current_marks_percentage INTEGER NOT NULL,
  failed_subjects_count INTEGER NOT NULL DEFAULT 0,
  school_id TEXT NOT NULL REFERENCES public.schools(id),
  school_name TEXT NOT NULL,
  block TEXT NOT NULL,
  total_working_days INTEGER NOT NULL DEFAULT 220,
  present_days INTEGER NOT NULL,
  attendance_percentage INTEGER NOT NULL,
  parent_occupation TEXT NOT NULL,
  parent_income_category TEXT NOT NULL CHECK (parent_income_category IN ('BPL', 'LIG', 'MIG', 'HIG')),
  single_parent BOOLEAN NOT NULL DEFAULT false,
  siblings INTEGER NOT NULL DEFAULT 0,
  distance_from_school INTEGER NOT NULL,
  transport_facility BOOLEAN NOT NULL DEFAULT false,
  dropout_flag BOOLEAN NOT NULL DEFAULT false,
  dropout_reason TEXT,
  continuation_status TEXT NOT NULL CHECK (continuation_status IN ('Continuing', 'Discontinued', 'Unknown', 'Transferred')),
  continuation_probability INTEGER NOT NULL,
  risk_score INTEGER NOT NULL,
  risk_category TEXT NOT NULL CHECK (risk_category IN ('Low', 'Medium', 'High')),
  risk_factors TEXT[] NOT NULL DEFAULT '{}'
);

-- Interventions table
CREATE TABLE public.interventions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES public.students(id),
  date TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Counseling', 'Home Visit', 'Scheme Enrollment', 'Transport Assistance', 'Alert')),
  notes TEXT NOT NULL,
  officer TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Completed'))
);

-- Risk predictions table
CREATE TABLE public.risk_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id TEXT,
  dropout_probability NUMERIC NOT NULL DEFAULT 0,
  risk_category TEXT NOT NULL CHECK (risk_category IN ('Low', 'Medium', 'High')),
  risk_explanation TEXT NOT NULL DEFAULT '',
  feature_importance JSONB NOT NULL DEFAULT '[]',
  model_accuracy NUMERIC NOT NULL DEFAULT 0,
  precision_val NUMERIC NOT NULL DEFAULT 0,
  recall NUMERIC NOT NULL DEFAULT 0
);

-- Allow public read access (no auth required for this dataset)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on users" ON public.users FOR SELECT USING (true);
CREATE POLICY "Allow public read on schools" ON public.schools FOR SELECT USING (true);
CREATE POLICY "Allow public read on students" ON public.students FOR SELECT USING (true);
CREATE POLICY "Allow public read on interventions" ON public.interventions FOR SELECT USING (true);
CREATE POLICY "Allow public read on risk_predictions" ON public.risk_predictions FOR SELECT USING (true);

-- Allow inserts for seeding (service role will bypass RLS anyway, but just in case)
CREATE POLICY "Allow insert on users" ON public.users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow insert on schools" ON public.schools FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow insert on students" ON public.students FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow insert on interventions" ON public.interventions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow insert on risk_predictions" ON public.risk_predictions FOR INSERT WITH CHECK (true);
