-- ==============================================================================
-- EchoMind-AI: Complete One-Click Supabase Database Setup & Seed
-- Canonical Spec: SRS/multisrs.pdf (CUCEK Division of Information Technology)
-- Paste this entire file into your Supabase SQL Editor and click 'RUN'
-- URL: https://supabase.com/dashboard/project/bnexujparjhpcwrohiaj/sql
-- ==============================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Create Custom Enum Types
DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM ('administrator', 'caregiver', 'healthcare_provider', 'patient');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE care_permission_enum AS ENUM ('primary_admin', 'editor', 'viewer_healthcare');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE entity_type_enum AS ENUM ('person_face', 'personal_object', 'photograph_heirloom');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE media_type_enum AS ENUM ('photo', 'video', 'audio_voice_note', 'text_narrative');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE sentiment_enum AS ENUM ('joyful', 'comforting', 'nostalgic', 'proud', 'neutral');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE notification_priority_enum AS ENUM ('low', 'normal', 'high', 'urgent');
EXCEPTION WHEN duplicate_object THEN null; END $$;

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
DO $$ BEGIN
    CREATE POLICY "Public Read Patient Profiles" ON public.patient_profiles FOR SELECT USING (true);
    CREATE POLICY "Public Write Patient Profiles" ON public.patient_profiles FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Entities" ON public.entities FOR SELECT USING (true);
    CREATE POLICY "Public Write Entities" ON public.entities FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Reference Images" ON public.reference_images FOR SELECT USING (true);
    CREATE POLICY "Public Write Reference Images" ON public.reference_images FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Timelines" ON public.timelines FOR SELECT USING (true);
    CREATE POLICY "Public Write Timelines" ON public.timelines FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Memories" ON public.memory_items FOR SELECT USING (true);
    CREATE POLICY "Public Write Memories" ON public.memory_items FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Entity Memories" ON public.entity_memories FOR SELECT USING (true);
    CREATE POLICY "Public Write Entity Memories" ON public.entity_memories FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Reminders" ON public.reminders FOR SELECT USING (true);
    CREATE POLICY "Public Write Reminders" ON public.reminders FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Notifications" ON public.notifications FOR SELECT USING (true);
    CREATE POLICY "Public Write Notifications" ON public.notifications FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Consent" ON public.consent_records FOR SELECT USING (true);
    CREATE POLICY "Public Write Consent" ON public.consent_records FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE POLICY "Public Read Interaction" ON public.interaction_history FOR SELECT USING (true);
    CREATE POLICY "Public Write Interaction" ON public.interaction_history FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 6. Setup Supabase Storage Buckets for Multimedia
INSERT INTO storage.buckets (id, name, public) 
VALUES ('patient-media-photos', 'patient-media-photos', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('patient-media-audio', 'patient-media-audio', true)
ON CONFLICT (id) DO NOTHING;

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

-- 7. Insert Initial Seed Data for Arthur Pendelton
INSERT INTO public.patient_profiles (
    id, first_name, last_name, preferred_name, date_of_birth, diagnosis_stage, notes, room_number, kiosk_device_token, avatar_url
) VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'Arthur',
    'Pendelton',
    'Artie',
    '1948-03-14',
    'Mild Alzheimer''s Stage 3',
    'Enjoys vintage classical jazz, gardening in Vermont, and 1960s road trips. Responds warmly to daughter Sarah''s voice.',
    'Room 204-B',
    'kiosk-device-artie-2026',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.timelines (id, patient_id, title, description, era_start_year, era_end_year, display_order)
VALUES
    ('b1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Childhood in Vermont', 'Growing up on the family apple orchard in Burlington, Vermont.', 1948, 1966, 1),
    ('b2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'University & Early Architecture', 'Studying architecture in Boston and working on early historic restoration projects.', 1966, 1978, 2),
    ('b3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'Family Years & Fatherhood', 'Raising Sarah and family trips across New England and Lake Tahoe.', 1978, 2005, 3),
    ('b4444444-4444-4444-4444-444444444444', 'a1111111-1111-1111-1111-111111111111', 'Grandchildren & Quiet Days', 'Retirement years with granddaughter Maya and cottage gardening.', 2005, 2026, 4)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.entities (id, patient_id, entity_type, name, relationship_label, biographical_summary, preferred_prompt_text)
VALUES
    ('c1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'person_face', 'Sarah Jenkins', 'Daughter', 'Your daughter Sarah is an architect living in Boston. She visits you every Sunday with lemon loaf.', 'This is your loving daughter Sarah. She visits you every Sunday with your favorite warm lemon cake.'),
    ('c2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'person_face', 'Maya Jenkins', 'Granddaughter (Age 14)', 'Maya is Sarah''s daughter. She plays the cello and loves showing you her watercolor paintings.', 'Here is Maya, your 14-year-old granddaughter. She loves playing the cello for you.'),
    ('c3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'photograph_heirloom', '1954 Vintage Omega Seamaster', 'Heirloom Watch', 'A stainless steel vintage watch gifted to Arthur by his father on his 18th birthday.', 'This is your father''s 1954 Omega watch. He gave it to you when you were 18.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.reference_images (id, entity_id, image_url, storage_path, is_primary_thumbnail)
VALUES
    ('d1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80', 'entities/sarah_face.jpg', true),
    ('d2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80', 'entities/maya_face.jpg', true),
    ('d3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80', 'entities/omega_watch.jpg', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.memory_items (
    id, patient_id, timeline_id, title, description, media_type, media_url, storage_path, audio_narration_url,
    narrative_caption, event_date, event_location, sentiment, is_featured, priority_weight, is_distressing, view_count
) VALUES
    (
        'e1111111-1111-1111-1111-111111111111',
        'a1111111-1111-1111-1111-111111111111',
        'b3333333-3333-3333-3333-333333333333',
        'Summer Fishing at Lake Tahoe',
        'Arthur and 6-year-old Sarah caught their first rainbow trout on the wooden dock under clear blue skies.',
        'photo',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
        'memories/lake_tahoe_1974.jpg',
        'https://actions.google.com/sounds/v1/water/lake_waves_gentle.ogg',
        'Do you remember this warm morning at Lake Tahoe? Sarah was six years old and so proud of catching her first fish with you.',
        '1974-07-18',
        'Lake Tahoe, California',
        'joyful',
        true,
        9,
        false,
        14
    ),
    (
        'e2222222-2222-2222-2222-222222222222',
        'a1111111-1111-1111-1111-111111111111',
        'b3333333-3333-3333-3333-333333333333',
        'Sarah''s High School Graduation',
        'Sarah in her dark green graduation gown, smiling with Arthur outside the Burlington High auditorium.',
        'photo',
        'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80',
        'memories/graduation_1982.jpg',
        'https://actions.google.com/sounds/v1/crowds/applause_medium.ogg',
        'Arthur, you were so radiant with pride at Sarah''s graduation day. She always says how much your support meant to her.',
        '1982-06-12',
        'Burlington, Vermont',
        'proud',
        true,
        8,
        false,
        9
    ),
    (
        'e3333333-3333-3333-3333-333333333333',
        'a1111111-1111-1111-1111-111111111111',
        'b1111111-1111-1111-1111-111111111111',
        'Autumn Harvest at the Orchard',
        'Vintage photo of Arthur picking McIntosh apples with his grandfather in the Vermont autumn sun.',
        'photo',
        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
        'memories/apple_orchard_1962.jpg',
        null,
        'The sweet crisp smell of Vermont autumn apples. You climbed the wooden ladder to get the highest red apples.',
        '1962-10-04',
        'Grand Isle, Vermont',
        'nostalgic',
        false,
        5,
        false,
        6
    ),
    (
        'e4444444-4444-4444-4444-444444444444',
        'a1111111-1111-1111-1111-111111111111',
        'b4444444-4444-4444-4444-444444444444',
        'Maya Learning Cello in the Garden',
        'Maya practicing Bach suites on the cedar porch while Arthur listens with his afternoon cup of chamomile tea.',
        'photo',
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
        'memories/maya_cello_2018.jpg',
        'https://actions.google.com/sounds/v1/instruments/cello_solo_gentle.ogg',
        'Listen to this gentle cello melody. Maya loved practicing on the warm cedar porch just for you.',
        '2018-05-22',
        'Burlington Cottage Garden',
        'comforting',
        true,
        10,
        false,
        21
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.entity_memories (entity_id, memory_id, significance_notes)
VALUES
    ('c1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', 'Sarah caught her first fish with her father Arthur.'),
    ('c1111111-1111-1111-1111-111111111111', 'e2222222-2222-2222-2222-222222222222', 'Sarah''s high school graduation.'),
    ('c2222222-2222-2222-2222-222222222222', 'e4444444-4444-4444-4444-444444444444', 'Granddaughter Maya performing on cello.')
ON CONFLICT (entity_id, memory_id) DO NOTHING;

INSERT INTO public.reminders (id, patient_id, associated_memory_id, title, prompt_message, scheduled_time, recurrence_days, is_active)
VALUES
    ('f1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'e3333333-3333-3333-3333-333333333333', 'Morning Tea & Gentle Stroll', 'Good morning Arthur. Let''s enjoy a warm cup of Earl Grey and see what beautiful memories we have today.', '09:00:00', '{0,1,2,3,4,5,6}', true),
    ('f2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', 'Afternoon Recall & Music Time', 'Good afternoon Artie. Would you like to hear Maya''s cello or look back at our trip to Lake Tahoe?', '14:30:00', '{0,1,2,3,4,5,6}', true),
    ('f3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', null, 'Evening Wind Down & Sarah Check-in', 'Time to relax in your favorite armchair. Sarah called earlier and sends all her love.', '19:00:00', '{0,1,2,3,4,5,6}', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.notifications (id, patient_id, title, message, priority, is_read, unrecognized_image_url)
VALUES
    ('11111111-aaaa-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Unrecognized Visitor Detected', 'Kiosk camera detected a visitor not yet enrolled in the care circle. Would you like to tag this person?', 'normal', false, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'),
    ('22222222-aaaa-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'High Engagement Alert', 'Arthur spent 12 calm minutes listening to Sarah''s graduation voice note with a positive engagement score.', 'low', true, null)
ON CONFLICT (id) DO NOTHING;

