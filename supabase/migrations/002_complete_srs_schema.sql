-- ==============================================================================
-- EchoMind-AI: Migration 002 - Complete SRS Schema Alignment & Audit Support
-- Aligns live Supabase schema with docs/DATABASE_SCHEMA.md and types/database.ts
-- ==============================================================================

-- 1. Create missing tables: users, caregiver_patients, audit_logs
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone_number TEXT,
    avatar_url TEXT,
    role user_role_enum NOT NULL DEFAULT 'caregiver',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.caregiver_patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    caregiver_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    caregiver_email TEXT,
    caregiver_name TEXT,
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    permission care_permission_enum NOT NULL DEFAULT 'editor',
    relationship_to_patient TEXT NOT NULL,
    is_primary_contact BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.patient_profiles(id) ON DELETE SET NULL,
    actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    actor_email TEXT,
    action TEXT NOT NULL,
    table_name TEXT NOT NULL,
    record_id UUID,
    previous_state JSONB,
    new_state JSONB,
    ip_address TEXT,
    user_agent TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Add missing columns to existing tables so frontend/backend types match
ALTER TABLE public.notifications
    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'system',
    ADD COLUMN IF NOT EXISTS action_url TEXT,
    ADD COLUMN IF NOT EXISTS snapshot_thumbnail_url TEXT;

UPDATE public.notifications
SET
    category = COALESCE(NULLIF(category, 'system'), CASE WHEN unrecognized_image_url IS NOT NULL THEN 'unrecognized_scan' ELSE 'system' END),
    action_url = COALESCE(action_url, CASE WHEN unrecognized_image_url IS NOT NULL THEN '/caregiver/entities/enroll' ELSE NULL END),
    snapshot_thumbnail_url = COALESCE(snapshot_thumbnail_url, unrecognized_image_url);

ALTER TABLE public.recommendation_history
    ADD COLUMN IF NOT EXISTS recommended_memory_id UUID REFERENCES public.memory_items(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS score_breakdown JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS context_time_of_day TEXT DEFAULT 'morning',
    ADD COLUMN IF NOT EXISTS was_viewed BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- Make legacy columns in recommendation_history nullable if present
DO $$ BEGIN
    ALTER TABLE public.recommendation_history ALTER COLUMN memory_id DROP NOT NULL;
EXCEPTION WHEN undefined_column OR others THEN null; END $$;

DO $$ BEGIN
    ALTER TABLE public.recommendation_history ALTER COLUMN score_assigned DROP NOT NULL;
EXCEPTION WHEN undefined_column OR others THEN null; END $$;

ALTER TABLE public.consent_records
    ADD COLUMN IF NOT EXISTS consenting_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS ip_address TEXT,
    ADD COLUMN IF NOT EXISTS document_signature_url TEXT;

ALTER TABLE public.patient_profiles
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.entities
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.memory_items
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.reminders
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

-- 3. Indexes for performance (docs/DATABASE_SCHEMA.md Section 3)
CREATE INDEX IF NOT EXISTS idx_entities_patient ON public.entities(patient_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_memory_items_patient ON public.memory_items(patient_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_memory_items_event_date ON public.memory_items(event_date);
CREATE INDEX IF NOT EXISTS idx_memory_items_featured ON public.memory_items(patient_id, is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_entity_memories_entity ON public.entity_memories(entity_id);
CREATE INDEX IF NOT EXISTS idx_entity_memories_memory ON public.entity_memories(memory_id);
CREATE INDEX IF NOT EXISTS idx_interaction_history_patient_time ON public.interaction_history(patient_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_patient ON public.audit_logs(patient_id, timestamp DESC);

-- 4. Enable RLS on newly added tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caregiver_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 5. Policies for newly added & previously uncovered tables
DO $$ BEGIN
    CREATE POLICY "Public Access Users" ON public.users FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Access Caregiver Patients" ON public.caregiver_patients FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Access Audit Logs" ON public.audit_logs FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Access Memory Tags" ON public.memory_tags FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Access Memory Item Tags" ON public.memory_item_tags FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Access Recommendation History" ON public.recommendation_history FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Allow update & delete on storage objects so Right to be Forgotten and cleanup work
DO $$ BEGIN
    CREATE POLICY "Public Manage Photos" ON storage.objects FOR ALL USING (bucket_id = 'patient-media-photos');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Manage Audio" ON storage.objects FOR ALL USING (bucket_id = 'patient-media-audio');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 6. Helper RPC to increment memory view_count atomically
CREATE OR REPLACE FUNCTION public.increment_memory_view(m_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE public.memory_items
    SET view_count = view_count + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = m_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Seed initial Care Circle & Consent Records for Arthur Pendelton
INSERT INTO public.caregiver_patients (id, caregiver_email, caregiver_name, patient_id, permission, relationship_to_patient, is_primary_contact)
VALUES
    ('11111111-cccc-1111-1111-111111111111', 'sarah.jenkins@family.echomind.org', 'Sarah Jenkins', 'a1111111-1111-1111-1111-111111111111', 'primary_admin', 'Daughter (Primary Guardian)', true),
    ('22222222-cccc-2222-2222-222222222222', 'david.p@family.echomind.org', 'David Pendelton', 'a1111111-1111-1111-1111-111111111111', 'editor', 'Son', false),
    ('33333333-cccc-3333-3333-333333333333', 'rachel.adams@hospicecare.org', 'Nurse Rachel Adams, RN', 'a1111111-1111-1111-1111-111111111111', 'viewer_healthcare', 'Visiting Memory Care Nurse', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.consent_records (id, patient_id, consenting_name, legal_relationship, consent_version, facial_biometrics_permitted, voice_recording_permitted, media_analysis_permitted)
VALUES
    ('11111111-dddd-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Sarah Jenkins', 'Power of Attorney / Daughter', 'v1.0-academic', true, true, true)
ON CONFLICT (id) DO NOTHING;

