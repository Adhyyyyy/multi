-- EchoMind-AI: Supabase PostgreSQL Complete Schema
-- Canonical Specification: SRS/multisrs.pdf
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/bnexujparjhpcwrohiaj/sql

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Create Custom Enum Types
DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM ('administrator', 'caregiver', 'healthcare_provider', 'patient');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE care_permission_enum AS ENUM ('primary_admin', 'editor', 'viewer_healthcare');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE entity_type_enum AS ENUM ('person_face', 'personal_object', 'photograph_heirloom');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE media_type_enum AS ENUM ('photo', 'video', 'audio_voice_note', 'text_narrative');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE sentiment_enum AS ENUM ('joyful', 'comforting', 'nostalgic', 'proud', 'neutral');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_priority_enum AS ENUM ('low', 'normal', 'high', 'urgent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Core Relational Tables

-- Table 1: patient_profiles
CREATE TABLE IF NOT EXISTS public.patient_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    preferred_name TEXT,
    date_of_birth DATE,
    diagnosis_stage TEXT DEFAULT 'mild',
    notes TEXT,
    room_number TEXT,
    device_passcode TEXT,
    kiosk_device_token TEXT UNIQUE,
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 2: entities (Loved ones, familiar objects, heirlooms)
CREATE TABLE IF NOT EXISTS public.entities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    entity_type entity_type_enum NOT NULL DEFAULT 'person_face',
    name TEXT NOT NULL,
    relationship_label TEXT,
    biographical_summary TEXT,
    preferred_prompt_text TEXT,
    face_descriptor FLOAT8[],
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 3: reference_images (Face enrollment photos & reference assets)
CREATE TABLE IF NOT EXISTS public.reference_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    is_primary_thumbnail BOOLEAN NOT NULL DEFAULT FALSE,
    bounding_box JSONB,
    extracted_embedding FLOAT8[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 4: timelines (Life chapters & milestone groupings)
CREATE TABLE IF NOT EXISTS public.timelines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    era_start_year INT,
    era_end_year INT,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 5: memory_items (Autobiographical multimedia moments)
CREATE TABLE IF NOT EXISTS public.memory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    timeline_id UUID REFERENCES public.timelines(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    media_type media_type_enum NOT NULL DEFAULT 'photo',
    media_url TEXT NOT NULL,
    thumbnail_url TEXT,
    storage_path TEXT NOT NULL DEFAULT '',
    audio_narration_url TEXT,
    narrative_caption TEXT,
    event_date DATE,
    event_location TEXT,
    sentiment sentiment_enum NOT NULL DEFAULT 'comforting',
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    priority_weight INT NOT NULL DEFAULT 0,
    is_distressing BOOLEAN NOT NULL DEFAULT FALSE,
    view_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    deleted_at TIMESTAMPTZ
);

-- Table 6: entity_memories (Junction: Entities <-> Memories)
CREATE TABLE IF NOT EXISTS public.entity_memories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
    memory_id UUID NOT NULL REFERENCES public.memory_items(id) ON DELETE CASCADE,
    significance_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(entity_id, memory_id)
);

-- Table 7: memory_tags
CREATE TABLE IF NOT EXISTS public.memory_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color_hex TEXT DEFAULT '#C85A32',
    UNIQUE(patient_id, name)
);

-- Table 8: memory_item_tags
CREATE TABLE IF NOT EXISTS public.memory_item_tags (
    memory_id UUID NOT NULL REFERENCES public.memory_items(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES public.memory_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (memory_id, tag_id)
);

-- Table 9: reminders (Caregiver Daily Routine Prompts)
CREATE TABLE IF NOT EXISTS public.reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    associated_memory_id UUID REFERENCES public.memory_items(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    prompt_message TEXT NOT NULL,
    scheduled_time TIME NOT NULL,
    recurrence_days INT[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 10: interaction_history (Engagement Telemetry)
CREATE TABLE IF NOT EXISTS public.interaction_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    memory_id UUID REFERENCES public.memory_items(id) ON DELETE SET NULL,
    triggered_by_entity_id UUID REFERENCES public.entities(id) ON DELETE SET NULL,
    interaction_type TEXT NOT NULL,
    duration_seconds INT NOT NULL DEFAULT 0,
    voice_audio_played BOOLEAN NOT NULL DEFAULT FALSE,
    patient_response_transcript TEXT,
    perceived_engagement_score INT DEFAULT 3,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 11: recommendation_history
CREATE TABLE IF NOT EXISTS public.recommendation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    memory_id UUID NOT NULL REFERENCES public.memory_items(id) ON DELETE CASCADE,
    score_assigned FLOAT8 NOT NULL,
    heuristic_rationale TEXT,
    was_presented BOOLEAN NOT NULL DEFAULT FALSE,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 12: notifications (Caregiver alerts & unrecognized scans)
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    priority notification_priority_enum NOT NULL DEFAULT 'normal',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    unrecognized_image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 13: consent_records (Informed consent log)
CREATE TABLE IF NOT EXISTS public.consent_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    consenting_name TEXT NOT NULL,
    legal_relationship TEXT NOT NULL,
    consent_version TEXT NOT NULL DEFAULT 'v1.0-academic',
    facial_biometrics_permitted BOOLEAN NOT NULL DEFAULT TRUE,
    voice_recording_permitted BOOLEAN NOT NULL DEFAULT TRUE,
    media_analysis_permitted BOOLEAN NOT NULL DEFAULT TRUE,
    consent_signed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    revoked_at TIMESTAMPTZ
);

-- 4. Enable Row Level Security (RLS) on all tables
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reference_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_item_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interaction_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;

-- 5. Academic Development Policies (Permissive read and write for app client)
CREATE POLICY "Public Read Patient Profiles" ON public.patient_profiles FOR SELECT USING (true);
CREATE POLICY "Public Write Patient Profiles" ON public.patient_profiles FOR ALL USING (true);

CREATE POLICY "Public Read Entities" ON public.entities FOR SELECT USING (true);
CREATE POLICY "Public Write Entities" ON public.entities FOR ALL USING (true);

CREATE POLICY "Public Read Reference Images" ON public.reference_images FOR SELECT USING (true);
CREATE POLICY "Public Write Reference Images" ON public.reference_images FOR ALL USING (true);

CREATE POLICY "Public Read Timelines" ON public.timelines FOR SELECT USING (true);
CREATE POLICY "Public Write Timelines" ON public.timelines FOR ALL USING (true);

CREATE POLICY "Public Read Memories" ON public.memory_items FOR SELECT USING (true);
CREATE POLICY "Public Write Memories" ON public.memory_items FOR ALL USING (true);

CREATE POLICY "Public Read Entity Memories" ON public.entity_memories FOR SELECT USING (true);
CREATE POLICY "Public Write Entity Memories" ON public.entity_memories FOR ALL USING (true);

CREATE POLICY "Public Read Reminders" ON public.reminders FOR SELECT USING (true);
CREATE POLICY "Public Write Reminders" ON public.reminders FOR ALL USING (true);

CREATE POLICY "Public Read Notifications" ON public.notifications FOR SELECT USING (true);
CREATE POLICY "Public Write Notifications" ON public.notifications FOR ALL USING (true);

CREATE POLICY "Public Read Consent" ON public.consent_records FOR SELECT USING (true);
CREATE POLICY "Public Write Consent" ON public.consent_records FOR ALL USING (true);

CREATE POLICY "Public Read Interaction" ON public.interaction_history FOR SELECT USING (true);
CREATE POLICY "Public Write Interaction" ON public.interaction_history FOR ALL USING (true);

-- 6. Setup Supabase Storage Buckets for Multimedia
INSERT INTO storage.buckets (id, name, public) 
VALUES ('patient-media-photos', 'patient-media-photos', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('patient-media-audio', 'patient-media-audio', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies
DO $$ BEGIN
    CREATE POLICY "Public Access Photos" ON storage.objects FOR SELECT USING (bucket_id = 'patient-media-photos');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Upload Photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'patient-media-photos');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Access Audio" ON storage.objects FOR SELECT USING (bucket_id = 'patient-media-audio');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Upload Audio" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'patient-media-audio');
EXCEPTION WHEN duplicate_object THEN null; END $$;

