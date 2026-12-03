# EchoMind-AI: Phased Academic Development Plan

**Project:** EchoMind-AI (Academic Multimedia System for Alzheimer's Patients)  
**Baseline Reference:** `SRS/multisrs.pdf`  
**Generated Date:** 2026-11-05  
**Version:** 1.0.0-academic  
**Status:** Canonical Implementation Roadmap

---

## 1. Development Methodology & Cadence

EchoMind-AI follows an iterative, milestone-driven development strategy designed specifically for academic software engineering standards (IEEE 830-1998 / ISO/IEC/IEEE 29148:2018). Each milestone produces an independently testable, demonstrable subsystem that builds toward a cohesive multimedia kiosk and dashboard experience.

```mermaid
flowchart LR
    M0["M0: Setup & Blueprints<br/>(COMPLETED)"] --> M1["M1: Database & Auth Foundation"]
    M1 --> M2["M2: Caregiver Media Library"]
    M2 --> M3["M3: AI Vision & Enrollment"]
    M3 --> M4["M4: Voice & Storytelling"]
    M4 --> M5["M5: Recommendation Engine"]
    M5 --> M6["M6: Patient Kiosk UI"]
    M6 --> M7["M7: Verification & Final Demo"]
```

---

## 2. Detailed Milestone Breakdown

### Milestone 0: Architecture, SRS Ingestion & Blueprints (Current Milestone)
- **Objective**: Establish the canonical project foundation strictly derived from `SRS/multisrs.pdf`.
- **Deliverables**:
  - `REQUIREMENTS.md` (All 31 FRs and 18 NFRs documented)
  - `TRACEABILITY_MATRIX.md` (Requirements-to-test mapping)
  - `SYSTEM_ARCHITECTURE.md` (4-layer system design)
  - `DATABASE_SCHEMA.md` (Complete relational PostgreSQL DDL)
  - `API_SPECIFICATION.md` (REST contract)
  - `DEVELOPMENT_PLAN.md` (This document)
  - `TEST_CASES.md` (Verification test suite)
  - `KNOWN_LIMITATIONS.md` (Academic scope boundaries)
  - `UI_UX_DESIGN_SYSTEM.md` (Design tokens & visual direction)
  - `AGENTS.md` & `README.md`
- **Gate Criteria**: Verification that all 31 FRs and NFRs are mapped without fabrication or omission.

---

### Milestone 1: Project Scaffold, Database & Authentication Foundation
- **Objective**: Setup Next.js 14/15 App Router scaffold, Tailwind CSS configuration, Supabase PostgreSQL schema, and Role-Based Access Control.
- **Tasks**:
  1. Configure TypeScript, Tailwind CSS with warm ivory / terracotta design tokens, and Lucide icons.
  2. Execute SQL schema migrations on Supabase (15 tables, enums, indexes, and RLS policies).
  3. Implement Supabase Auth (caregiver email/password login, password recovery).
  4. Implement patient kiosk auto-login / device pairing token handler.
  5. Setup `audit_logs` service and error boundary framework.
- **SRS Requirements Met**: `FR-AUT-01`, `FR-AUT-02`, `FR-AUT-03`, `FR-AUT-04`, `NFR-SEC-01`, `NFR-SEC-03`, `Appendix A.2`.
- **Exit Verification**: Caregiver can log in, switch patients, and patient tablet authenticates via device token.

---

### Milestone 2: Caregiver Dashboard & Media Collection Management
- **Objective**: Provide caregivers with tools to upload, tag, and structure multimedia memories into chronological timelines.
- **Tasks**:
  1. Build Caregiver Layout with editorial navigation (Patient Switcher, Library, Timelines, Care Circle).
  2. Implement multi-file media uploader (images, audio narration files, videos) connected to Supabase Storage.
  3. Build Memory Management Table with inline tagging, sentiment labeling, and filtering.
  4. Implement Chronological Timeline Builder with life-stage clustering.
  5. Implement Consent Record Gate (verifying consent before enabling upload/face features).
  6. Implement safety flagging (`is_distressing`) and soft deletion with undo.
- **SRS Requirements Met**: `FR-MCM-01`, `FR-MCM-02`, `FR-MCM-03`, `FR-MCM-04`, `FR-MCM-05`, `FR-MCM-06`, `FR-CGD-01`, `FR-CGD-04`, `NFR-SAF-01`, `NFR-SEC-02`.
- **Exit Verification**: Caregiver can upload a photo, link a family audio voice note, assign it to a 1970s timeline, and tag "Sarah".

---

### Milestone 3: AI Vision Engine (Face & Object Recognition)
- **Objective**: Implement camera stream ingestion, face detection/embedding matching, personal object recognition, and enrollment workflows.
- **Tasks**:
  1. Integrate HTML5 / WebRTC camera capture component (`CameraFeed.tsx`).
  2. Set up `face-api.js` / lightweight embedding model for 128D face descriptor extraction.
  3. Build Caregiver Face & Object Enrollment Modal with live bounding-box verification.
  4. Implement `/api/recognition/match-face` computing Cosine distance against database vectors ($\le 0.42$ threshold).
  5. Implement graceful unrecognized scan handler triggering notifications to the caregiver queue (`FR-FRM-06`, `FR-CGD-05`).
- **SRS Requirements Met**: `FR-FRM-01`, `FR-FRM-02`, `FR-FRM-03`, `FR-FRM-04`, `FR-FRM-05`, `FR-FRM-06`, `FR-CGD-05`, `NFR-PRF-01`.
- **Exit Verification**: Presenting an enrolled face to the webcam triggers an entity match within 2.0 seconds with $\ge 90\%$ accuracy.

---

### Milestone 4: Voice Interaction & Multimedia Storytelling Engine
- **Objective**: Deliver bidirectional natural speech communication, familiar voice playback, and structured multimedia narratives.
- **Tasks**:
  1. Implement Web Speech API hook for Automatic Speech Recognition (`webkitSpeechRecognition`).
  2. Implement Speech Synthesis Hook tuned for calm, soothing vocal cadence (pitch: 0.95, rate: 0.85).
  3. Build conversational intent handler (`RECALL_PERSON`, `RECALL_EVENT`, `REPEAT_CLARIFY`).
  4. Build `NarrativeSequencePlayer` presenting structured storytelling vignettes (visual + audio note + open-ended recall prompt).
  5. Implement familiar voice audio player for authentic family recordings.
- **SRS Requirements Met**: `FR-VIM-01`, `FR-VIM-02`, `FR-VIM-03`, `FR-VIM-04`, `FR-VIM-05`, `FR-VIM-06`, `FR-REC-02`, `NFR-PRF-02`, `NFR-ACC-01`.
- **Exit Verification**: Patient says "Who is Maya?", system displays photo, plays Maya's recorded voice, and asks a gentle follow-up question within 3.0s.

---

### Milestone 5: Intelligent Recommendation & Routine Scheduling
- **Objective**: Implement context-aware memory scoring, daily reminder routines, and caregiver analytics.
- **Tasks**:
  1. Implement multi-factor recommendation engine combining recognized entity, time-of-day, caregiver priority, and novelty score.
  2. Implement Caregiver Priority Pinning (`is_featured`).
  3. Build Daily Reminder Scheduler pairing times of day with gentle prompt cards.
  4. Implement Caregiver Analytics view (weekly engagement trends, interaction frequency charts).
  5. Build notification center for unclassified camera scans and low-engagement warnings.
- **SRS Requirements Met**: `FR-REC-01`, `FR-REC-03`, `FR-REC-04`, `FR-CGD-02`, `FR-CGD-03`, `FR-CGD-05`.
- **Exit Verification**: Morning query yields morning breakfast memory; caregiver can pin an anniversary photo to appear first.

---

### Milestone 6: Accessible Patient Kiosk & Offline Resilience
- **Objective**: Finalize the large-format, voice-first Patient Kiosk interface and implement local caching for network drops.
- **Tasks**:
  1. Assemble full Patient Kiosk layout with ambient status indicators, passive camera scanner, and one-touch memory tiles.
  2. Implement WCAG 2.1 AA controls: dynamic font scale adjustment (up to 150%) and high-contrast toggle.
  3. Implement Service Worker / IndexedDB cache storing the patient's daily top 10 memories and essential voice prompts.
  4. Test tablet responsive layouts across Android and iOS viewports.
- **SRS Requirements Met**: `NFR-ACC-01`, `NFR-ACC-02`, `NFR-REL-02`, `NFR-MNT-02`, `FR-AUT-02`.
- **Exit Verification**: Patient kiosk remains navigable when network connection is severed.

---

### Milestone 7: End-to-End Verification, Security Audit & Academic Demonstration
- **Objective**: Execute all 31 functional test cases, verify non-functional performance benchmarks, and assemble demonstration artifacts.
- **Tasks**:
  1. Run automated and manual test suites (`TEST_CASES.md`).
  2. Execute performance latency benchmarks (recognition $\le 2s$, voice $\le 3s$).
  3. Validate informed consent and permanent data deletion ("Right to be Forgotten").
  4. Package sample academic seed dataset (realistic family memories, sample audio, demo entities).
- **SRS Requirements Met**: All FRs, NFRs, and Appendices.
- **Exit Verification**: Full live academic demonstration flow completed without errors.

