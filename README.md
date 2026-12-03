# EchoMind-AI: AI-Powered Multimedia Memory Reconstruction System

> **An Academic Multimedia Engineering Project for Alzheimer's Patients**  
> Prepared at the **Division of Information Technology, Cochin University College of Engineering Kuttanad**  
> Based strictly on the Software Requirements Specification (`SRS/multisrs.pdf`)

---

## 1. Project Overview

**EchoMind-AI** is an AI-powered multimedia cognitive support application specifically designed to assist individuals living with Alzheimer's disease and mild-to-moderate memory impairment. 

Unlike traditional reminder applications that provide only scheduled text alerts, EchoMind-AI actively stimulates autobiographical memory recall by:
- Recognizing familiar family faces, personal objects, and heirloom photographs via real-time camera input.
- Presenting associated life events through rich, personalized multimedia storytelling vignettes.
- Enabling natural, unhurried voice-based interactions with familiar recorded family voices.
- Offering caregivers a refined editorial dashboard to curate memory collections, organize chronological timelines, configure daily prompts, and monitor patient engagement.

> [!NOTE]
> **Academic Non-Medical Disclaimer**:  
> EchoMind-AI is an academic demonstration and research project. It is **not** a certified medical diagnostic device, clinical treatment planner, or emergency response system.

---

## 2. Core Functional Modules (Derived from SRS)

EchoMind-AI strictly implements all **31 Functional Requirements** defined in the SRS:

1. **Face & Object Recognition Module (`FR-FRM-01` to `FR-FRM-06`)**:
   - WebRTC live camera stream acquisition.
   - Facial detection and 128D embedding matching with $\ge 90\%$ target accuracy under normal lighting.
   - Recognition of registered personal objects and physical photographs.
   - Instant association of recognized entities with multimedia collections.
   - Caregiver face and object enrollment studio.
   - Graceful unrecognized handling prompting caregiver enrollment without patient distress.

2. **Voice Interaction Module (`FR-VIM-01` to `FR-VIM-06`)**:
   - Automatic Speech Recognition (ASR) via Web Speech API / Whisper.
   - Conversational intent classification and semantic slot extraction.
   - Natural, calm Text-to-Speech (TTS) with soothing vocal pacing.
   - Playback of authentic family voice recordings attached to memories.
   - Gentle guided memory recall prompts.
   - Spoken clarification and repeat commands ("What did you say?").

3. **Personalized Memory Collection Management (`FR-MCM-01` to `FR-MCM-06`)**:
   - Caregiver multimedia uploader (photos, audio voice notes, video clips).
   - Interactive chronological timeline builder by life era.
   - Rich tagging, relationship labeling, and location annotations.
   - Inline metadata editing and soft-delete capabilities.
   - Role-restricted secure storage with Row-Level Security (RLS).
   - Multi-criteria filtering by person, category, and life event.

4. **Intelligent Multimedia Recommendation Engine (`FR-REC-01` to `FR-REC-04`)**:
   - Contextual recommendations driven by visual triggers, time of day, and history.
   - Multi-stage storytelling sequence presentation (Title -> Visual -> Voice Narration -> Prompt).
   - Adaptive recommendation scoring based on patient engagement telemetry.
   - Caregiver priority pinning (`is_featured`).

5. **Caregiver Dashboard (`FR-CGD-01` to `FR-CGD-05`)**:
   - Unified overview of patient profiles, memory collections, and enrolled entities.
   - Weekly engagement analytics (interaction frequency, duration, top recognized loved ones).
   - Scheduled daily routines and memory-linked prompts.
   - Multi-caregiver care circle with role-based permissions (`primary_admin`, `editor`, `viewer_healthcare`).
   - In-app notification center for unrecognized scans and engagement drops.

6. **User Authentication & Profile Management (`FR-AUT-01` to `FR-AUT-04`)**:
   - Secure caregiver authentication via Supabase Auth with PKCE and recovery flows.
   - Low-friction patient tablet access via dedicated kiosk device tokens.
   - Role-Based Access Control (RBAC) protecting all endpoints and database queries.
   - Secure password recovery and account deletion ("Right to be Forgotten").

---

## 3. Technology Stack

- **Framework**: Next.js 14/15 (App Router, Server Actions, Route Handlers)
- **Frontend**: React, TypeScript, Tailwind CSS, Lucide Icons
- **Database**: Supabase PostgreSQL 15+ (with Row-Level Security)
- **Authentication**: Supabase Auth (Caregiver JWT & Kiosk Device Tokens)
- **Storage**: Supabase Object Storage (S3-compatible encrypted buckets)
- **Computer Vision**: Browser WebRTC + `face-api.js` (TensorFlow.js 128D embeddings)
- **Speech & Audio**: HTML5 Web Speech API (`webkitSpeechRecognition` & `speechSynthesis`) + HTML5 Audio

---

## 4. UI/UX Art Direction

EchoMind-AI employs an **editorial minimalism** visual aesthetic inspired by award-winning art monographs and museum archives:
- **Palette**: Warm Ivory (`#FAF8F5`), Deep Graphite (`#1F2421`), Restrained Terracotta (`#C85A32`), and Soft Cream (`#F4EFEB`).
- **Typography**: Inter Tight for clear, human, high-contrast readability.
- **Patient Kiosk**: Voice-first, large hitboxes ($\ge 64\text{px}$), soothing unhurried transitions, zero cognitive overload.
- **Caregiver Dashboard**: High-efficiency curatorial interface adhering to the 3-click productivity heuristic.
- **Accessibility**: Full WCAG 2.1 AA compliance with contrast ratios exceeding $7:1$ and dynamic font scaling up to $150\%$.

---

## 5. Project Documentation Index

Comprehensive project specifications are located in the [`docs/`](./docs) directory:

| Document | Purpose |
| :--- | :--- |
| [REQUIREMENTS.md](./docs/REQUIREMENTS.md) | Exhaustive catalog of all 31 Functional Requirements, 18 NFRs, and constraints. |
| [TRACEABILITY_MATRIX.md](./docs/TRACEABILITY_MATRIX.md) | Full matrix mapping each SRS requirement to module, test case, and status. |
| [SYSTEM_ARCHITECTURE.md](./docs/SYSTEM_ARCHITECTURE.md) | 4-layer architecture specification, component diagrams, and sequence flows. |
| [DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) | Complete PostgreSQL schema DDL, ER diagram, indexes, and RLS policies. |
| [API_SPECIFICATION.md](./docs/API_SPECIFICATION.md) | REST API endpoints, JSON payloads, authentication headers, and error codes. |
| [DEVELOPMENT_PLAN.md](./docs/DEVELOPMENT_PLAN.md) | Phased milestone roadmap from Milestone 0 to Milestone 7. |
| [TEST_CASES.md](./docs/TEST_CASES.md) | 49 formal test case specifications across all functional and non-functional areas. |
| [KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md) | Technical scope boundaries, hardware limits, and ethical disclosures. |
| [UI_UX_DESIGN_SYSTEM.md](./docs/UI_UX_DESIGN_SYSTEM.md) | Design tokens, color system, typography rules, and accessible interaction patterns. |
| [AGENTS.md](./AGENTS.md) | Permanent directives and guidelines for AI coding assistants. |

---

## 6. Setup & Verification Instructions

### Prerequisites
- Node.js 18.x or 20.x+
- npm or pnpm
- Modern browser (Google Chrome or Microsoft Edge recommended for HTML5 Web Speech and WebRTC camera access)
- Connected webcam and microphone for live recognition and voice testing

### Developer Setup
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (.env.local)
NEXT_PUBLIC_SUPABASE_URL=https://bnexujparjhpcwrohiaj.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_KDf-YJPxsAJEzlL_9gBydQ_zd_XaBR4

# 3. Database Schema & Storage Setup
# Execute supabase/full_setup.sql in your Supabase SQL Editor

# 4. Start local development server
npm run dev

# 5. Run automated milestone verification test suite
npm run verify
```

---

## 7. Project Team & Academic Credits

- **Prepared by**:
  - ADITH DILEEP A D [20423506]
  - ARCHANA M J [20423517]
  - GOKULDAS M [20423528]
  - HEMANTH P P [20423529]
  - JOEL JOHN JACOB [20423531]
- **Department**: Division of Information Technology
- **Institution**: Cochin University College of Engineering Kuttanad
- **Academic Year**: 2026

