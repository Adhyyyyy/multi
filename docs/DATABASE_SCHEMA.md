# EchoMind-AI: Relational Database Schema & Data Architecture

**Document Reference:** Database Design Specification based on `SRS/multisrs.pdf` Section 2.1, Section 3, and Appendix A  
**Target Platform:** Supabase PostgreSQL 15+  
**Generated Date:** 2026-11-05  
**Version:** 1.0.0-academic  
**Status:** Approved Schema Blueprint

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ PATIENT_PROFILES : "manages/belongs to"
    USERS ||--o{ CAREGIVER_PATIENTS : "assigned role"
    PATIENT_PROFILES ||--o{ CAREGIVER_PATIENTS : "care circle"
    PATIENT_PROFILES ||--o{ CONSENT_RECORDS : "holds consent"
    PATIENT_PROFILES ||--o{ ENTITIES : "recognizes"
    ENTITIES ||--o{ REFERENCE_IMAGES : "visual references"
    PATIENT_PROFILES ||--o{ MEMORY_ITEMS : "owns memories"
    MEMORY_ITEMS ||--o{ ENTITY_MEMORIES : "linked with"
    ENTITIES ||--o{ ENTITY_MEMORIES : "appears in"
    MEMORY_ITEMS ||--o{ MEMORY_TAG_JUNCTION : "tagged with"
    MEMORY_TAGS ||--o{ MEMORY_TAG_JUNCTION : "categorizes"
    PATIENT_PROFILES ||--o{ TIMELINES : "life stages"
    TIMELINES ||--o{ MEMORY_ITEMS : "contains"
    PATIENT_PROFILES ||--o{ REMINDERS : "schedules"
    PATIENT_PROFILES ||--o{ INTERACTION_HISTORY : "logs reactions"
    MEMORY_ITEMS ||--o{ INTERACTION_HISTORY : "evaluated in"
    PATIENT_PROFILES ||--o{ RECOMMENDATION_HISTORY : "receives"
    PATIENT_PROFILES ||--o{ NOTIFICATIONS : "generates alerts"
    USERS ||--o{ NOTIFICATIONS : "delivered to"
    USERS ||--o{ AUDIT_LOGS : "performs action"
```

---

## 2. Table Specifications & Schema Definitions

### 2.1 Enumerations
```sql
-- User and Caregiver Roles
CREATE TYPE user_role_enum AS ENUM (
    'administrator',
    'caregiver',
    'healthcare_provider',
    'patient'
);

-- Permission levels within a specific patient's care circle
CREATE TYPE care_permission_enum AS ENUM (
    'primary_admin',
    'editor',
    'viewer_healthcare'
);

-- Entity classification types
CREATE TYPE entity_type_enum AS ENUM (
    'person_face',
    'personal_object',
    'photograph_heirloom'
);

-- Media types for memory assets
CREATE TYPE media_type_enum AS ENUM (
    'photo',
    'video',
    'audio_voice_note',
    'text_narrative'
);

-- Sentiment / Emotional valence
CREATE TYPE sentiment_enum AS ENUM (
    'joyful',
    'comforting',
    'nostalgic',
    'proud',
    'neutral'
);

-- Notification Priority
CREATE TYPE notification_priority_enum AS ENUM (
    'low',
    'normal',
    'high',
    'urgent'
);
```

---

### 2.2 Core Tables DDL

#### 1. `users` (System & Application Users)
```sql
CREATE TABLE public.users (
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
```

#### 2. `patient_profiles` (Alzheimer's Patient Profiles)
```sql
CREATE TABLE public.patient_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    preferred_name TEXT,
    date_of_birth DATE,
    diagnosis_stage TEXT DEFAULT 'mild', -- e.g. mild, moderate
    notes TEXT,
    room_number TEXT,
    device_passcode TEXT, -- optional low-friction kiosk pin
    kiosk_device_token TEXT UNIQUE, -- token for auto-login on patient tablet
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 3. `caregiver_patients` (Care Circle & Access Permissions)
```sql
CREATE TABLE public.caregiver_patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    caregiver_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    permission care_permission_enum NOT NULL DEFAULT 'editor',
    relationship_to_patient TEXT NOT NULL, -- e.g. 'Daughter', 'Spouse', 'Primary Nurse'
    is_primary_contact BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(caregiver_id, patient_id)
);
```

#### 4. `consent_records` (Informed Consent for Biometrics & Data)
```sql
CREATE TABLE public.consent_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    consenting_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    legal_relationship TEXT NOT NULL, -- e.g. 'Self', 'Power of Attorney', 'Legal Guardian'
    consent_version TEXT NOT NULL DEFAULT 'v1.0-academic',
    facial_biometrics_permitted BOOLEAN NOT NULL DEFAULT TRUE,
    voice_recording_permitted BOOLEAN NOT NULL DEFAULT TRUE,
    media_analysis_permitted BOOLEAN NOT NULL DEFAULT TRUE,
    consent_signed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    revoked_at TIMESTAMPTZ,
    ip_address TEXT,
    document_signature_url TEXT
);
```

#### 5. `entities` (Recognizable Persons, Objects, Photographs)
```sql
CREATE TABLE public.entities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    entity_type entity_type_enum NOT NULL DEFAULT 'person_face',
    name TEXT NOT NULL, -- e.g. "Sarah Jenkins", "Wedding Ring", "Grandmother's Watch"
    relationship_label TEXT, -- e.g. "Daughter", "Beloved Heirloom"
    biographical_summary TEXT, -- e.g. "Lives in Boston, has two children, visits every Sunday"
    preferred_prompt_text TEXT, -- e.g. "Here is your daughter Sarah. She loves gardening with you."
    face_descriptor FLOAT8[], -- 128-dimensional embedding array
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 6. `reference_images` (Reference Enrollment Photos)
```sql
CREATE TABLE public.reference_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    is_primary_thumbnail BOOLEAN NOT NULL DEFAULT FALSE,
    bounding_box JSONB, -- { x: 0.1, y: 0.1, width: 0.3, height: 0.4 }
    extracted_embedding FLOAT8[], -- Optional per-image embedding vector
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 7. `timelines` (Life Stages & Milestone Groupings)
```sql
CREATE TABLE public.timelines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL, -- e.g. "Childhood in Vermont", "College & Early Career", "Family Years"
    description TEXT,
    era_start_year INT,
    era_end_year INT,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 8. `memory_items` (Core Autobiographical Multimedia Assets)
```sql
CREATE TABLE public.memory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    timeline_id UUID REFERENCES public.timelines(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    media_type media_type_enum NOT NULL DEFAULT 'photo',
    media_url TEXT NOT NULL,
    thumbnail_url TEXT,
    storage_path TEXT NOT NULL,
    audio_narration_url TEXT, -- caregiver voice recording playback
    narrative_caption TEXT, -- storytelling prose displayed on screen
    event_date DATE, -- approximate historical date
    event_location TEXT, -- e.g. "Lake Tahoe, California"
    sentiment sentiment_enum NOT NULL DEFAULT 'comforting',
    is_featured BOOLEAN NOT NULL DEFAULT FALSE, -- caregiver priority pin
    priority_weight INT NOT NULL DEFAULT 0, -- recommendation weight boost
    is_distressing BOOLEAN NOT NULL DEFAULT FALSE, -- safety flag (NFR-SAF-01)
    view_count INT NOT NULL DEFAULT 0,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    deleted_at TIMESTAMPTZ -- Soft delete
);
```

#### 9. `entity_memories` (Junction: Entities <-> Memory Items)
```sql
CREATE TABLE public.entity_memories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
    memory_id UUID NOT NULL REFERENCES public.memory_items(id) ON DELETE CASCADE,
    significance_notes TEXT, -- e.g. "Sarah caught her first fish here"
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(entity_id, memory_id)
);
```

#### 10. `memory_tags` & `memory_item_tags` (Categories & Tags)
```sql
CREATE TABLE public.memory_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL, -- e.g. "Travel", "Holidays", "Pets", "Music", "Garden"
    color_hex TEXT DEFAULT '#C85A32',
    UNIQUE(patient_id, name)
);

CREATE TABLE public.memory_item_tags (
    memory_id UUID NOT NULL REFERENCES public.memory_items(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES public.memory_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (memory_id, tag_id)
);
```

#### 11. `reminders` (Caregiver Configured Daily Routine Prompts)
```sql
CREATE TABLE public.reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    associated_memory_id UUID REFERENCES public.memory_items(id) ON DELETE SET NULL,
    title TEXT NOT NULL, -- e.g. "Morning Tea & Breakfast", "Daughter Sarah Call"
    prompt_message TEXT NOT NULL,
    scheduled_time TIME NOT NULL, -- e.g. '09:00:00'
    recurrence_days INT[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}', -- 0=Sun, 6=Sat
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 12. `interaction_history` (Patient Engagement Telemetry)
```sql
CREATE TABLE public.interaction_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    memory_id UUID REFERENCES public.memory_items(id) ON DELETE SET NULL,
    triggered_by_entity_id UUID REFERENCES public.entities(id) ON DELETE SET NULL,
    interaction_type TEXT NOT NULL, -- 'face_scan', 'voice_query', 'touch_tap', 'scheduled_prompt'
    duration_seconds INT NOT NULL DEFAULT 0,
    voice_audio_played BOOLEAN NOT NULL DEFAULT FALSE,
    patient_response_transcript TEXT,
    perceived_engagement_score INT DEFAULT 3, -- 1 to 5 scale
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 13. `recommendation_history` (Engine Recommendations & Outcomes)
```sql
CREATE TABLE public.recommendation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    recommended_memory_id UUID NOT NULL REFERENCES public.memory_items(id) ON DELETE CASCADE,
    score_breakdown JSONB NOT NULL, -- { entityMatch: 0.8, timeScore: 0.9, novelty: 0.7 }
    context_time_of_day TEXT NOT NULL, -- 'morning', 'afternoon', 'evening'
    was_viewed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 14. `notifications` (Caregiver In-App Alerts)
```sql
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
    priority notification_priority_enum NOT NULL DEFAULT 'normal',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    category TEXT NOT NULL, -- 'unrecognized_scan', 'inactivity_alert', 'routine_missed'
    action_url TEXT,
    snapshot_thumbnail_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

#### 15. `audit_logs` (Tamper-evident Security & Privacy Trail)
```sql
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.patient_profiles(id) ON DELETE SET NULL,
    actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL, -- 'CREATE_MEMORY', 'EDIT_METADATA', 'DELETE_PATIENT', 'VIEW_BIOMETRICS'
    table_name TEXT NOT NULL,
    record_id UUID,
    previous_state JSONB,
    new_state JSONB,
    ip_address TEXT,
    user_agent TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
```

---

## 3. Indexes & Performance Optimization

```sql
-- Fast lookup for patient entities and memories
CREATE INDEX idx_entities_patient ON public.entities(patient_id) WHERE is_active = TRUE;
CREATE INDEX idx_memory_items_patient ON public.memory_items(patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_memory_items_event_date ON public.memory_items(event_date);
CREATE INDEX idx_memory_items_featured ON public.memory_items(patient_id, is_featured) WHERE is_featured = TRUE;

-- Fast join on entity memories
CREATE INDEX idx_entity_memories_entity ON public.entity_memories(entity_id);
CREATE INDEX idx_entity_memories_memory ON public.entity_memories(memory_id);

-- Interaction history time-series lookups
CREATE INDEX idx_interaction_history_patient_time ON public.interaction_history(patient_id, recorded_at DESC);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read) WHERE is_read = FALSE;

-- Audit logs by patient
CREATE INDEX idx_audit_logs_patient ON public.audit_logs(patient_id, timestamp DESC);
```

---

## 4. Row-Level Security (RLS) Policy Specifications

```sql
-- Enable RLS across all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caregiver_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interaction_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to verify caregiver access to patient
CREATE OR REPLACE FUNCTION public.can_access_patient(p_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.caregiver_patients cp
        WHERE cp.patient_id = p_id
        AND cp.caregiver_id = auth.uid()
    ) OR EXISTS (
        SELECT 1 FROM public.users u
        WHERE u.id = auth.uid()
        AND u.role = 'administrator'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Policies for memory_items
CREATE POLICY "Caregivers can view memories of assigned patients"
    ON public.memory_items FOR SELECT
    USING (public.can_access_patient(patient_id));

CREATE POLICY "Caregivers with editor permission can insert memories"
    ON public.memory_items FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.caregiver_patients cp
            WHERE cp.patient_id = memory_items.patient_id
            AND cp.caregiver_id = auth.uid()
            AND cp.permission IN ('primary_admin', 'editor')
        )
    );

CREATE POLICY "Caregivers can update memories"
    ON public.memory_items FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.caregiver_patients cp
            WHERE cp.patient_id = memory_items.patient_id
            AND cp.caregiver_id = auth.uid()
            AND cp.permission IN ('primary_admin', 'editor')
        )
    );
```

