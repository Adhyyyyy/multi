# EchoMind-AI: Patient Empowerment Research, Access Audit & Roadmap

**Baseline Reference:** [`SRS/multisrs.pdf`](../SRS/multisrs.pdf) | [`docs/REQUIREMENTS.md`](./REQUIREMENTS.md)  
**Generated Date:** 2026-12-03  
**Scope:** Non-clinical assistive UX & patient self-service access expansion

---

## 1. HCI & Digital Reminiscence Research Findings

Research on Digital Reminiscence Therapy (DRT), PhotoVoice creation, and touch-tablet accessibility for mild-to-moderate Alzheimer's disease highlights four essential design rules:

1. **Self-Directed Exploration over Linear-Only Loops**: Forcing users to click "Next" sequentially hides most of their life story. Patients benefit from exploring their full photo album, jumping between life chapters (timelines), and tapping loved ones directly.
2. **Patient Co-Creation (PhotoVoice)**: Individuals with mild-to-moderate memory impairment retain emotional agency and self-identity when they can capture a moment and record their own voice reflection directly on their tablet.
3. **One Job Per Screen & Tap-to-Record (Never Press-and-Hold)**: Multi-field forms and press-and-hold gestures cause motor and cognitive strain. Creation flows should use 3 linear micro-steps (*Photo → Tap-to-Start / Tap-to-Stop Voice → Save*) with immediate visual + spoken confirmation.
4. **Error-Proof Autonomy**: Patients should be able to **view everything** (except caregiver-flagged distressing items per `NFR-SAF-01`) and **add** memories, voice notes, loved ones, and reminders—while destructive deletion, distress flags, and care-circle permission edits remain protected inside Caregiver Mode.

---

## 2. Service Access Parity Matrix (Caregiver vs. Patient)

| Capability | Caregiver Portal | Patient View (Before) | Patient View (Expanded Target) |
| :--- | :--- | :--- | :--- |
| **Story Presentation** | Featured preview | Single Next/Prev carousel | Story View + quick jumps from any view |
| **Browse Full Memory Album** | Search & filter grid | Not available | Large visual Album Grid + person/chapter filters |
| **Chronological Life Timeline** | Full era view & create | Not available | Interactive Life Chapters timeline |
| **Loved Ones & Keepsakes** | View & enroll | Only 3 quick-test chips | Full Loved Ones directory + bio audio + Add Person/Keepsake |
| **Daily Routines / Schedule** | Full list, add, toggle | Single header pill | Full "My Day" schedule + Listen + Add Reminder |
| **Add Memory & Voice Recording** | Multi-field upload form | Not available | 3-step PhotoVoice wizard (Camera/Upload + live `MediaRecorder` voice) |
| **Destructive / Safety Controls** | Soft delete, distress flag, RBAC, Right to be Forgotten | Protected | Protected in Caregiver Portal (`NFR-SAF-01`, `NFR-SEC-05`) |

---

## 3. Implementation Roadmap & Timeline

```mermaid
flowchart LR
    A["Step 1: Audio Capture Utility<br/>(Tap-to-Record MediaRecorder)"] --> B["Step 2: Patient Views<br/>(Album, Timeline, People, My Day)"]
    B --> C["Step 3: 3-Step PhotoVoice &<br/>Patient Enrollment Wizards"]
    C --> D["Step 4: Calm Bottom/Top Hub<br/>Navigation Integration"]
    D --> E["Step 5: Lint, Typecheck &<br/>End-to-End Verification"]
```

| Phase | Deliverable | Target Modules | Verification |
| :--- | :--- | :--- | :--- |
| **Step 1** | Tap-to-record `MediaRecorder` helper | `lib/audio/voice-recorder.ts` | Clean start/stop/preview blob capture |
| **Step 2** | Modular patient read views (Album, Life Chapters, Loved Ones, My Day) | `features/patient/PatientAlbumView.tsx`, `PatientTimelineView.tsx`, `PatientPeopleView.tsx`, `PatientDayView.tsx` | All live Supabase records visible & filterable; `is_distressing` strictly excluded |
| **Step 3** | Patient creation wizards (3-step PhotoVoice memory + Add Person/Keepsake + Add Reminder) | `features/patient/PatientAddMemoryWizard.tsx`, `PatientPeopleView.tsx`, `PatientDayView.tsx` | Uploads to Supabase Storage, extracts 128D embeddings, persists to PostgreSQL & audit logs |
| **Step 4** | Unified 6-tab accessible hub (`>= 64px` touch targets, icon + literal text labels) | `app/patient/page.tsx` | Zero cognitive clutter; 1-tap switching + voice feedback |
| **Step 5** | Full typecheck, lint & endpoint verification | `scripts/verify-milestones.mjs`, `docs/TRACEABILITY_MATRIX.md` | `tsc --noEmit`, `npm run lint`, `npm run verify` |
