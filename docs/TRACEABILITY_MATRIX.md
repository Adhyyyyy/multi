# EchoMind-AI: Requirements Traceability Matrix (RTM)

**Document Reference:** Traceability baseline derived from `SRS/multisrs.pdf`  
**Generated Date:** 2026-12-03  
**Version:** 1.2.0-academic  
**Current Status:** All 31 Functional Requirements & Core NFRs Implemented and Verified Against Live Supabase (`002_complete_srs_schema.sql` Applied)

---

## 1. Traceability Summary Overview

| Module Group | Requirement IDs | Total Reqs | Status | Target Module |
| :--- | :--- | :--- | :--- | :--- |
| **Face & Object Recognition** | FR-FRM-01 to FR-FRM-06 | 6 | IMPLEMENTED | `lib/ai/vision-models.ts`, `lib/ai/face-recognition.ts`, `app/caregiver/entities`, `app/patient` |
| **Voice Interaction** | FR-VIM-01 to FR-VIM-06 | 6 | IMPLEMENTED | `lib/ai/voice-intents.ts`, `app/patient/page.tsx` |
| **Personalized Memory Management**| FR-MCM-01 to FR-MCM-06 | 6 | IMPLEMENTED | `lib/services/memory-service.ts`, `app/caregiver/memories`, `app/caregiver/timelines` |
| **Intelligent Recommendation** | FR-REC-01 to FR-REC-04 | 4 | IMPLEMENTED | `app/api/recommendations/route.ts`, `app/api/interactions/route.ts`, `app/patient/page.tsx` |
| **Caregiver Dashboard** | FR-CGD-01 to FR-CGD-05 | 5 | IMPLEMENTED | `app/caregiver/*`, `components/dashboard/CaregiverHeader.tsx` |
| **Authentication & Profiles** | FR-AUT-01 to FR-AUT-04 | 4 | IMPLEMENTED | `app/auth/login`, `app/auth/reset-password`, `app/api/auth/kiosk-pair`, `utils/supabase/middleware.ts` |
| **Non-Functional Requirements** | NFR-PRF, NFR-SAF, NFR-SEC, NFR-ACC, NFR-REL, NFR-MNT, NFR-SCL | 18 | IMPLEMENTED | `lib/offline/memory-cache.ts`, `lib/services/audit-service.ts`, `app/api/patient/forget`, `app/*` |
| **Appendices & Ethics** | APP-DB-01, APP-DB-02, APP-ETH-01, APP-ETH-02 | 4 | IMPLEMENTED | `supabase/migrations/002_complete_srs_schema.sql`, `docs/*`, `app/*` |

---

## 2. Functional Requirements Traceability Matrix

| Req ID | Requirement Description | Implementation Module | Implemented Behavior | Acceptance Criteria | Test Case ID | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-FRM-01** | Capture live video/image input from device camera for recognition. | `app/patient/page.tsx` | WebRTC live camera stream with frame capture canvas. | Video stream or frame snapshot extracted on trigger without memory leaks. | `TC-FRM-01` | IMPLEMENTED |
| **FR-FRM-02** | Detect and recognize registered faces with ≥90% target accuracy under normal lighting. | `lib/ai/vision-models.ts`, `lib/ai/face-recognition.ts`, `public/models/` | `@vladmandic/face-api` 128D face descriptors matched via Euclidean/Cosine distance (`<= 0.42`). | Registered face identified with distance threshold and confidence readout. | `TC-FRM-02` | IMPLEMENTED |
| **FR-FRM-03** | Recognize registered personal objects and heirloom photographs using image analysis. | `lib/ai/vision-models.ts`, `app/patient/page.tsx`, `app/caregiver/entities/enroll` | MobileNet V2 (`@tensorflow-models/mobilenet`) 128D pooled embeddings + Cosine matching. | Enrolled personal object matched by visual features. | `TC-FRM-03` | IMPLEMENTED |
| **FR-FRM-04** | Associate each recognized entity with its corresponding memory collection. | `lib/services/memory-service.ts`, `app/api/recognition/match-face/route.ts` | Relational `entity_memories` join returning linked memories on recognition. | Recognizing an entity displays its linked memories. | `TC-FRM-04` | IMPLEMENTED |
| **FR-FRM-05** | Allow caregivers to register/enroll new faces and objects with reference images and labels. | `app/caregiver/entities/enroll/page.tsx`, `app/caregiver/entities/page.tsx` | Photo upload, webcam snapshot, real 128D extraction, consent logging, and batch re-index tool. | Entity stored with 128D descriptor, biographical context, and prompt. | `TC-FRM-05` | IMPLEMENTED |
| **FR-FRM-06** | Gracefully handle unrecognized faces/objects by prompting caregiver rather than failing silently. | `app/api/recognition/match-face/route.ts`, `components/dashboard/CaregiverHeader.tsx` | Calm neutral kiosk state; snapshot uploaded and logged to caregiver notifications. | Patient sees calm neutral screen; caregiver receives alert. | `TC-FRM-06` | IMPLEMENTED |
| **FR-VIM-01** | Convert patient speech to text using an automatic speech recognition (ASR) engine. | `app/patient/page.tsx` | Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) transcription. | Spoken English input transcribed into text query. | `TC-VIM-01` | IMPLEMENTED |
| **FR-VIM-02** | Interpret patient intent using NLP to identify requested memories or actions. | `lib/ai/voice-intents.ts` | Context-aware intent classifier (`RECALL_PERSON`, `RECALL_EVENT`, `PLAY_VOICE`, `NEXT_MEMORY`, `PREV_MEMORY`, `REPEAT_CLARIFY`). | Query resolves dynamically against active memory & entities. | `TC-VIM-02` | IMPLEMENTED |
| **FR-VIM-03** | Generate spoken responses using TTS in a natural, calm, and clear voice. | `app/patient/page.tsx` | `speechSynthesis` tuned to pitch `0.95`, rate `0.85`, adjustable volume (`0.5/0.8/1.0`). | Synthesized audio speaks calm memory narration. | `TC-VIM-03` | IMPLEMENTED |
| **FR-VIM-04** | Allow patients to play back familiar recorded voices associated with a memory. | `app/patient/page.tsx` | `HTMLAudioElement` playback of `audio_narration_url` with TTS fallback. | Family voice recordings play when attached to memory. | `TC-VIM-04` | IMPLEMENTED |
| **FR-VIM-05** | Provide guided verbal memory prompts to encourage recall (gentle follow-up questions). | `lib/ai/voice-intents.ts`, `app/patient/page.tsx` | Open-ended `buildGuidedRecallPrompt()` spoken and shown after playback/intent. | System asks gentle follow-up recall questions. | `TC-VIM-05` | IMPLEMENTED |
| **FR-VIM-06** | Support repeat/clarify voice commands for patients who may not understand the first time. | `app/patient/page.tsx`, `lib/ai/voice-intents.ts` | "Repeat That" button and spoken repeat intent replaying last explanation calmly. | Utterance repeated gently upon button tap or voice command. | `TC-VIM-06` | IMPLEMENTED |
| **FR-MCM-01** | Allow caregivers to upload photos, videos, and voice recordings linked to person, object, or event. | `app/caregiver/memories/new/page.tsx`, `lib/services/storage-service.ts` | Upload photos, videos (`.mp4`/`.webm`), and audio notes to Supabase Storage + `entity_memories`. | Memory item and attachments persisted with preview. | `TC-MCM-01` | IMPLEMENTED |
| **FR-MCM-02** | Organize memory content into chronological timelines representing life events. | `app/caregiver/timelines/page.tsx`, `lib/services/timeline-service.ts` | Chronological rails ordered by date with New Timeline Era creator. | Memories ordered chronologically within life chapters. | `TC-MCM-02` | IMPLEMENTED |
| **FR-MCM-03** | Allow caregivers to tag, label, and annotate memory items (relationship, date, location, description). | `app/caregiver/memories/new/page.tsx`, `lib/services/memory-service.ts` | Title, date, location, sentiment, caption, multi-entity links, and `memory_tags`. | Metadata & tags persisted in PostgreSQL. | `TC-MCM-03` | IMPLEMENTED |
| **FR-MCM-04** | Allow caregivers to edit or remove memory content and metadata. | `app/caregiver/memories/page.tsx`, `lib/services/memory-service.ts` | Edit Metadata modal (`updateMemory`) and soft delete (`deleted_at`) with Undo (`restoreMemory`). | Caregiver edits/removes memories with undo support. | `TC-MCM-04` | IMPLEMENTED |
| **FR-MCM-05** | Store all memory content securely with access restricted to authorized users. | `utils/supabase/middleware.ts`, `docs/DATABASE_SCHEMA.md` | Caregiver route authentication + RBAC guard; production RLS policies defined in schema docs. | Unauthenticated `/caregiver` requests redirected to `/auth/login`. | `TC-MCM-05` | IMPLEMENTED |
| **FR-MCM-06** | Support grouping of memories by person, category, or event for structured retrieval. | `app/caregiver/memories/page.tsx`, `app/api/memories/route.ts` | Search query, linked-entity filter, and `#tag` category filter. | Caregiver filters library by person, tag, or keyword. | `TC-MCM-06` | IMPLEMENTED |
| **FR-REC-01** | Recommend relevant memories based on recognized face/object and contextual information. | `app/api/recommendations/route.ts`, `app/patient/page.tsx` | Context scoring using `entityId`, `timeOfDay`, and caregiver weights. | Relevant memories prioritized by context and recognition. | `TC-REC-01` | IMPLEMENTED |
| **FR-REC-02** | Present memories as a narrative sequence (multimedia storytelling) rather than an unordered list. | `app/patient/page.tsx` | Single-focus narrative vignette player (Era/Location -> Media -> Story -> Audio -> Prompt). | Memories present cleanly one vignette at a time. | `TC-REC-02` | IMPLEMENTED |
| **FR-REC-03** | Adapt recommendations over time based on patient engagement and interaction history. | `app/api/interactions/route.ts`, `app/api/recommendations/route.ts` | Logs `interaction_history` dwell/audio/voice telemetry and adapts recommendation scores. | Engagement boosts relevant items while avoiding immediate repeats. | `TC-REC-03` | IMPLEMENTED |
| **FR-REC-04** | Allow caregivers to manually prioritize or feature specific memories in recommendations. | `app/caregiver/memories/page.tsx`, `app/api/recommendations/route.ts` | `is_featured` toggle persisted to Supabase and weighted `+50` in scoring. | Pinning promotes memory to top of story deck. | `TC-REC-04` | IMPLEMENTED |
| **FR-CGD-01** | Provide dashboard to manage patient profiles, memory content, and enrolled faces/objects. | `app/caregiver/page.tsx`, `components/dashboard/CaregiverSidebar.tsx` | Unified dashboard loading live patient, memories, entities, and routines. | Live overview of active patient and catalog metrics. | `TC-CGD-01` | IMPLEMENTED |
| **FR-CGD-02** | Display patient engagement summaries, including memories accessed and interaction frequency. | `app/caregiver/analytics/page.tsx`, `app/api/interactions/route.ts` | Live aggregation of 7-day interactions, dwell duration, modalities, and entity hits. | Dynamic analytics hydrated from `interaction_history` & `memory_items`. | `TC-CGD-02` | IMPLEMENTED |
| **FR-CGD-03** | Configure reminder schedules and prompts alongside memory content. | `app/caregiver/reminders/page.tsx`, `lib/services/reminder-service.ts`, `app/patient/page.tsx` | Full CRUD persisted to `reminders` with memory linking and patient kiosk prompt trigger. | Scheduled prompts persist and surface on patient kiosk. | `TC-CGD-03` | IMPLEMENTED |
| **FR-CGD-04** | Allow multiple caregivers to be associated with single patient profile with configurable permissions. | `app/caregiver/care-circle/page.tsx`, `lib/services/care-circle-service.ts` | Live `caregiver_patients` management (`primary_admin`, `editor`, `viewer_healthcare`). | Care circle members invited and roles assigned. | `TC-CGD-04` | IMPLEMENTED |
| **FR-CGD-05** | Notify caregivers of unrecognized faces/objects or low engagement patterns. | `components/dashboard/CaregiverHeader.tsx`, `app/api/recognition/match-face/route.ts` | In-app notification drawer backed by `notifications` table. | Unrecognized scans insert alerts and show unread badge. | `TC-CGD-05` | IMPLEMENTED |
| **FR-AUT-01** | Require caregiver/administrator login via secure authentication. | `app/auth/login/page.tsx`, `utils/supabase/middleware.ts` | Supabase Auth `signInWithPassword` + middleware redirect guard + explicit evaluation mode. | Caregiver portal protected against unauthenticated access. | `TC-AUT-01` | IMPLEMENTED |
| **FR-AUT-02** | Support simplified, low-friction access for patients (auto-login, dedicated device token). | `app/api/auth/kiosk-pair/route.ts`, `app/auth/login/page.tsx` | Validates `kiosk_device_token` and sets httpOnly `echomind_kiosk_patient` cookie. | Valid token pairs kiosk; invalid token rejected (401). | `TC-AUT-02` | IMPLEMENTED |
| **FR-AUT-03** | Support role-based access control distinguishing patient, caregiver, healthcare, admin. | `utils/supabase/middleware.ts`, `app/auth/login/page.tsx` | Middleware blocks `viewer_healthcare` from mutation routes (`/memories/new`, `/entities/enroll`). | Role separation enforced across routes. | `TC-AUT-03` | IMPLEMENTED |
| **FR-AUT-04** | Allow caregivers to reset credentials through a secure recovery mechanism. | `app/auth/login/page.tsx`, `app/auth/reset-password/page.tsx` | `resetPasswordForEmail` + dedicated `/auth/reset-password` update flow. | Caregiver can request reset link and set new password. | `TC-AUT-04` | IMPLEMENTED |

---

## 3. Non-Functional Requirements Traceability Matrix

| Req ID | Category | Description | Implementation Status | Benchmark |
| :--- | :--- | :--- | :--- | :--- |
| **NFR-PRF-01** | Performance | Face/object recognition ≤2s under normal conditions. | IMPLEMENTED (Client-side TinyFaceDetector/SSD MobileNet V1 & MobileNet V2 alpha 0.5). | Latency ≤ 2000ms. |
| **NFR-PRF-02** | Performance | Voice query response ≤3s under normal network. | IMPLEMENTED (Local Web Speech API + synchronous `classifyVoiceIntent`). | Latency ≤ 3000ms. |
| **NFR-SAF-01** | Safety | Never present distressing content; immediate flagging. | IMPLEMENTED (`getMemories()` default `includeDistressing=false`, `/api/recommendations` filter, and `/patient` guard). | Instant suppression on kiosk. |
| **NFR-SAF-02** | Safety | Clear non-medical disclaimer visible. | IMPLEMENTED (Persistent banners on landing, login, patient kiosk, and caregiver footer). | Visible on all views. |
| **NFR-SEC-01** | Security | Encryption in transit (TLS 1.3) and at rest (AES-256). | IMPLEMENTED (Supabase HTTPS + encrypted Postgres/Storage). | A+ SSL grade. |
| **NFR-SEC-02** | Privacy | Explicit informed consent before storing biometric/media. | IMPLEMENTED (Consent checkbox writes `consent_records`; Care Circle displays signed consents). | Mandatory consent on file. |
| **NFR-SEC-03** | Audit | Tamper-evident access & mutation audit logs. | IMPLEMENTED (`lib/services/audit-service.ts` + `audit_logs` viewer in Care Circle). | Logged on CRUD & recognition. |
| **NFR-SEC-05** | Privacy | Permanent deletion ("Right to be Forgotten"). | IMPLEMENTED (`app/api/patient/forget/route.ts` + guarded Care Circle flow). | Cascades DB + Storage erasure. |
| **NFR-ACC-01** | Usability | Minimal training & voice-only operation supported. | IMPLEMENTED (Large 64px targets, voice commands, Repeat That). | Zero cognitive clutter. |
| **NFR-ACC-02** | Accessibility | Adjustable font size, contrast, volume (WCAG 2.1 AA). | IMPLEMENTED (`A / A+ / A++` font scaler + `Soft / Med / Loud` volume + >7:1 contrast). | WCAG AAA contrast. |
| **NFR-ACC-03** | Usability | Caregiver common tasks completed in ≤3 clicks. | IMPLEMENTED (Quick action buttons, streamlined upload & edit modals). | ≤ 3 clicks for common tasks. |
| **NFR-REL-02** | Reliability | Local offline caching during short network outages. | IMPLEMENTED (`lib/offline/memory-cache.ts` IndexedDB snapshot for patient kiosk). | Local fallback on network drop. |

---

## Patient Autonomy & Service Access Expansion (v1.3)

Guided by HCI & Digital Reminiscence Therapy research documented in `docs/PATIENT_ACCESS_ROADMAP.md`, `/patient` (`app/patient/page.tsx`) provides non-destructive patient self-service access across all autobiographical modules:

| SRS Requirement | Patient Module / Artifact | Implemented Capability |
|---|---|---|
| **FR-MCM-01 / 02 / 04** | `features/patient/PatientAlbumView.tsx` | Full Photo Album browse with person & era filtering (`is_distressing` hidden). |
| **FR-MCM-02 / 06** | `features/patient/PatientTimelineView.tsx` | Chronological Life Chapters viewer + "+ Add a Life Chapter" creation (`createTimeline`). |
| **FR-MCM-01 / 03 / VIM-03** | `features/patient/PatientAddMemoryWizard.tsx` & `lib/audio/voice-recorder.ts` | 3-step tap-to-start/tap-to-stop PhotoVoice memory & audio story creator (`TapVoiceRecorder`). |
| **FR-FRM-05 / MCM-01** | `features/patient/PatientPeopleView.tsx` | Loved Ones & Keepsakes browser, spoken bio cues, and self-service person/keepsake enrollment (`createEntity`). |
| **FR-REC-03** | `features/patient/PatientDayView.tsx` | Full "My Day" schedule view with "Listen" speech synthesis & "+ Add a Reminder" (`createReminder`). |
| **NFR-SAF-01 / SAF-02** | `app/patient/page.tsx`, `features/patient/*` | Strict exclusion of `is_distressing` items, caregiver-only destructive governance, and persistent non-clinical disclosure. |

