# EchoMind-AI: System Architecture Specification

**Document Reference:** Architecture Blueprint based on `SRS/multisrs.pdf` Section 2.1, Section 4, & Section 5  
**Generated Date:** 2026-11-05  
**Version:** 1.0.0-academic  
**Status:** Approved Architecture

---

## 1. Architectural Philosophy and Design Principles

EchoMind-AI is architected as an academic-grade, modular, full-stack multimedia system. Rather than introducing unnecessary enterprise overhead (such as Kubernetes or distributed microservice meshes), the architecture leverages modern web primitives, serverless compute, and a centralized relational database with Row-Level Security (RLS).

Key design principles:
1. **Separation of Concerns**: Strict decoupling of Presentation, Application, AI/ML, and Data layers.
2. **Cognitive Accessibility First**: The Patient Presentation Layer is strictly voice-first and touch-simplified, while the Caregiver Layer is an editorial productivity environment.
3. **Hybrid AI Processing**: Edge/browser-native inference for low latency (WebCam, Web Speech API, client-side face detection) paired with serverless endpoints for heavy NLP and vector embeddings.
4. **Zero-Trust Data Protection**: End-to-end encryption, strict role-based access control, and complete audit logging for all patient autobiographical media.

---

## 2. The Four-Layer Architecture (SRS Section 2.1)

```mermaid
flowchart TD
    subgraph Layer1["1. PRESENTATION LAYER"]
        direction TB
        PI["Patient Interface (Tablet/Kiosk)<br/>• Voice-First Interaction<br/>• Ultra-large Touch Targets (≥64px)<br/>• Ambient High-Contrast Visuals<br/>• Accessible Storytelling Vignettes"]
        CD["Caregiver Dashboard (Web/Desktop/Mobile)<br/>• Editorial Curatorial Management<br/>• Entity Face/Object Enrollment<br/>• Chronological Timeline Builder<br/>• Engagement Analytics & Alerts"]
    end

    subgraph Layer2["2. APPLICATION LAYER (Next.js App Router & Server Handlers)"]
        direction TB
        SM["Session & Device Manager<br/>• Patient Auto-Login / Token<br/>• Caregiver PKCE Auth Flow"]
        RBAC["Access Control & RBAC<br/>• Role Verification<br/>• Care Circle Permissions"]
        STE["Storytelling Engine<br/>• Narrative Composition<br/>• Media Sequencer & Prompts"]
        REC["Recommendation Engine<br/>• Temporal & Entity Scoring<br/>• Engagement Feedback Loop"]
        NOTIF["Notification & Alert Hub<br/>• Unrecognized Entity Alerts<br/>• Inactivity Detection"]
    end

    subgraph Layer3["3. AI / ML LAYER"]
        direction TB
        FRM["Face & Object Recognition<br/>• WebRTC Camera Stream<br/>• Face-api.js / TF.js Embeddings<br/>• 128D Cosine Similarity Match<br/>• Object Feature Extraction"]
        VIM["Voice Interaction (ASR / TTS)<br/>• Web Speech API Recognition<br/>• SpeechSynthesis (Calm Pitch/Rate)<br/>• Audio Story Player (Family Voice)"]
        NLP["NLP & Conversational Intent<br/>• Semantic Intent Classifier<br/>• Story Vignette Prompt Generator<br/>• Clarification / Repeat Handler"]
    end

    subgraph Layer4["4. DATA LAYER (Supabase Infrastructure)"]
        direction TB
        PG["PostgreSQL Relational DB<br/>• Profiles, Roles, Caregivers<br/>• Entities (Faces/Objects/Embeddings)<br/>• Memory Items & Timelines<br/>• Interaction History & Audit Logs"]
        STORAGE["Supabase Object Storage (S3)<br/>• Encrypted Photos (Originals & Thumbs)<br/>• Voice Recordings & Audio Clips<br/>• Video Memories"]
        CACHE["Client Local Cache (IndexedDB / SW)<br/>• Offline Featured Memories<br/>• Essential Audio Prompts"]
    end

    PI <--> Layer2
    CD <--> Layer2
    Layer2 <--> Layer3
    Layer2 <--> Layer4
    Layer3 <--> Layer4
```

---

## 3. Detailed Layer Breakdown

### 3.1 Layer 1: Presentation Layer
The presentation layer is implemented using Next.js, React, and Tailwind CSS. It provides two purpose-built user interfaces:

1. **Patient Interface (`/patient` or `/kiosk`)**:
   - **Form Factor**: Optimized for 10" to 13" tablets (iPad, Galaxy Tab) mounted in landscape kiosk or table stands.
   - **Interaction Modality**: Voice-first with prominent visual mic indicator; single-tap navigation cards with large hitboxes (minimum 64x64px).
   - **Typography**: Inter Tight with elevated line heights and generous font scaling (base 20px up to 32px for headers).
   - **Aesthetics**: Warm ivory background (`#FAF8F5`), soft dark graphite typography (`#1F2421`), soothing organic terracotta accents (`#C85A32`). No cluttered menus or distracting widgets.
   - **Features**: Live camera preview for passive face/object scanning, voice prompt dialogue bar, full-screen memory storyteller with family voice playback.

2. **Caregiver Dashboard (`/caregiver`)**:
   - **Form Factor**: Responsive desktop, tablet, and mobile web.
   - **Design Style**: Premium editorial minimalism inspired by high-end curatorial tools (Awwwards-level visual standard).
   - **Features**:
     - *Patient Overview*: Care circle stats, engagement summaries, recent scans.
     - *Memory Library*: Grid and list views with multi-criteria filtering (person, category, era).
     - *Entity Enrollment*: Webcam/upload enrollment modal for faces and objects with embedding generation.
     - *Chronological Timeline Builder*: Interactive milestone manager.
     - *Reminder & Schedule Configurator*: Time-based prompts paired with memory vignettes.
     - *Care Circle & Permissions*: Management of primary caregivers, family editors, and read-only healthcare providers.
     - *Notification Center*: Alert drawer for unrecognized scans and activity drops.

---

### 3.2 Layer 2: Application Layer
Built upon Next.js App Router (Server Components, Server Actions, and REST Route Handlers):

- **Session Management (`lib/auth/session.ts`)**:
  - Handles secure session propagation.
  - Distinguishes standard caregiver sessions (JWT-based Supabase Auth) from patient kiosk sessions (managed through device-specific pairing tokens or local persistent session with cryptographic verification).
- **Access Control & RBAC (`middleware.ts` & `lib/auth/rbac.ts`)**:
  - Enforces 4 discrete roles: `administrator`, `primary_caregiver`, `secondary_caregiver` / `family_editor`, `healthcare_provider`, and `patient`.
  - Enforces database Row-Level Security (RLS) policies at the PostgreSQL layer so no data leaks even if an endpoint is queried directly.
- **Storytelling Engine (`features/storytelling/engine.ts`)**:
  - Assembles memory items into structured narrative sequences:
    1. *Context Hook*: "Here is your daughter Sarah..."
    2. *Primary Visual*: High-resolution heirloom photo or home video clip.
    3. *Audio Story*: Playback of recorded family voice note or warm synthetic narration.
    4. *Cognitive Stimulation Prompt*: Gentle, open-ended question ("Do you remember the cottage by the lake?").
- **Recommendation Engine (`lib/recommendation/engine.ts`)**:
  - Multi-factor heuristic scoring algorithm:
    $$\text{Score}(m) = w_1 \cdot \text{EntityMatch}(m) + w_2 \cdot \text{TimeRelevance}(m) + w_3 \cdot \text{CaregiverPriority}(m) + w_4 \cdot \text{Novelty}(m)$$
  - Entity match delivers instant relevance when a face or object is recognized.
  - Time relevance surfaces breakfast/morning routines in AM and calming reflections in PM.
  - Prioritizes caregiver-pinned memories (`is_featured`).
- **Audit Logging Subsystem (`lib/audit/logger.ts`)**:
  - Transparently records all data modifications (create, update, delete, view) with actor ID, patient ID, timestamp, and IP.

---

### 3.3 Layer 3: AI / ML Layer
The AI/ML layer uses a pragmatic, academic-grade hybrid model:

1. **Face & Object Recognition**:
   - **Face Detection & Embeddings**: Uses `face-api.js` (built on TensorFlow.js) utilizing SSD MobileNet V1 for face detection and a 128-dimensional embedding model.
   - **Matching Mechanism**: Calculated Euclidean / Cosine distance against enrolled reference vectors stored in PostgreSQL:
     $$\text{CosineDistance}(u, v) = 1 - \frac{u \cdot v}{\|u\|_2 \|v\|_2}$$
     Match threshold: distance $\le 0.42$ qualifies as a confident match ($\ge 90\%$ accuracy under normal lighting).
   - **Object Recognition**: Enrolled personal objects (e.g., favorite watch, wedding ring, family heirloom) are analyzed via feature descriptor vectors or client-side MobileNet / CLIP embedding comparison against caregiver reference samples.
   - **Graceful Unrecognized Handling**: When distance exceeds threshold, trigger an "unrecognized entity event" that logs the frame securely to the caregiver review queue without distressing the patient.

2. **Voice Interaction (ASR & TTS)**:
   - **Automatic Speech Recognition (ASR)**: Uses HTML5 Web Speech API (`webkitSpeechRecognition`) for immediate, zero-cost, low-latency streaming transcription directly in modern browsers. A fallback serverless Whisper API endpoint is available if browser ASR is unsupported.
   - **Text-to-Speech (TTS)**: Web Speech API `SpeechSynthesisUtterance` configured with voice pitch $0.95$ and rate $0.85$ for calm, unhurried cadence.
   - **Familiar Voice Playback**: Dedicated HTML5 audio channel for original family voice recordings (`.mp3` / `.wav`) prioritized over synthesized speech whenever available.

3. **NLP & Conversational Intent**:
   - Fast pattern & intent matching:
     - `RECALL_PERSON`: "Who is this?", "Who is Sarah?"
     - `RECALL_EVENT`: "Where did we go on vacation?", "Show me our wedding"
     - `CLARIFY_REPEAT`: "What did you say?", "Can you repeat that?"
     - `NAVIGATION`: "Next memory", "Stop", "Go back"
     - `AFFIRMATION`: "Yes, I remember", "Tell me more"
   - Rephrases responses smoothly and asks calming follow-up prompts to stimulate conversation without cognitive pressure.

---

### 3.4 Layer 4: Data Layer
Hosted on Supabase (PostgreSQL 15+ and S3-compatible Object Storage):

- **PostgreSQL Database**:
  - Relational schema managing user identities, patient profiles, caregiver permissions, consent declarations, entities, memory items, timelines, reminders, engagement metrics, and audit logs.
  - Foreign key constraints with cascading rules and indexed foreign keys for sub-10ms query response times.
- **Supabase Storage**:
  - Dedicated storage buckets:
    - `patient-media-photos`: Compressed WebP/JPEG images with auto-generated responsive thumbnails.
    - `patient-media-audio`: Voice notes and family recordings (`.mp3`, `.m4a`).
    - `patient-media-videos`: Short family video vignettes (`.mp4`, `.webm`).
    - `reference-enrollments`: Cropped reference images for face and object embeddings.
- **Client Cache (IndexedDB & Service Worker)**:
  - Stores the patient's daily memory deck and core voice assets locally in IndexedDB.
  - Ensures the patient kiosk continues to function even during transient Wi-Fi drops (NFR-REL-02).

---

## 4. End-to-End Interaction Sequences

### 4.1 Face Recognition to Memory Retrieval Flow

```mermaid
sequenceDiagram
    autonumber
    actor Patient
    participant Kiosk as Patient Kiosk (Browser)
    participant Cam as Camera Stream / WebRTC
    participant Vision as AI Vision Engine (face-api.js)
    participant API as Next.js API (/api/recognition)
    participant DB as Supabase PostgreSQL
    actor Caregiver

    Patient->>Cam: Approaches camera or holds photograph
    Cam->>Kiosk: Live frame buffer (30 fps)
    Kiosk->>Vision: Frame snapshot on face detection trigger
    Vision->>Vision: Extract 128D Face Descriptor
    Vision->>API: POST /api/recognition/match { embedding, patientId }
    API->>DB: Query enrolled entities & calculate vector distance
    alt Match Found (Cosine Distance <= 0.42)
        DB-->>API: Return Entity: "Maya (Granddaughter)"
        API->>DB: Fetch associated memory collection & active story
        DB-->>API: Memory items (Photo, Audio note, Story prompt)
        API-->>Kiosk: 200 OK { entity, memoryStory }
        Kiosk->>Patient: Display familiar photo + play family voice greeting
        Kiosk->>Patient: "This is Maya, your granddaughter. Remember when you planted sunflowers?"
    else No Match (Distance > 0.42)
        API->>DB: Log unrecognized scan event { patientId, snapshotThumbnail }
        DB-->>Caregiver: Trigger notification: "Unrecognized face scanned"
        API-->>Kiosk: 200 OK { match: null }
        Kiosk->>Patient: Display gentle ambient screen ("Hello, good afternoon.")
    end
```

---

## 5. Security, Privacy & Network Boundaries

1. **Network Boundary**:
   - All external communications are strictly HTTPS/WSS with TLS 1.3 encryption.
   - Strict Content Security Policy (CSP) blocking third-party tracking scripts or unapproved domains.
2. **Biometric Data Protection**:
   - Raw face images used for enrollment are stored in private S3 buckets accessible only via signed URLs.
   - Face recognition compares mathematical embeddings (128 floating-point numbers) rather than sending raw face imagery to third-party endpoints.
3. **Informed Consent Gate**:
   - The system strictly enforces that no face vector or media item can be stored or activated until a valid `consent_records` row is confirmed for the patient.
4. **Data Purge Capability ("Right to be Forgotten")**:
   - Caregivers can trigger a permanent patient data deletion request. The cascading deletion deletes the patient profile, entity vectors, media items, storage files, and access records immediately.

