<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# EchoMind-AI: AI Agent Directives & Permanent Project Instructions

**Project:** EchoMind-AI (AI-Powered Multimedia Memory Reconstruction System for Alzheimer's Patients)  
**Baseline Specification:** `SRS/multisrs.pdf` (Division of Information Technology, CUCEK)  
**Canonical Documentation:** Located in `docs/`  
**Current Status:** Milestone 1 Scaffolding In Progress

---

## 1. Core Mission & Scope Boundaries

EchoMind-AI is an **academic multimedia research project** strictly governed by `SRS/multisrs.pdf`. Its objective is to assist individuals living with Alzheimer's disease and memory impairment to reconnect with autobiographical memories through computer vision, natural conversational voice interactions, and structured multimedia storytelling.

> [!CAUTION]
> **Strict Medical Disclaimer (SRS Section 1.4 & 5.2):**
> EchoMind-AI is **not** a certified medical diagnostic device. Under no circumstances should any agent describe, market, or implement clinical diagnostic tools, medical treatment planning, or direct clinical decision-making.

---

## 2. Fundamental Operating Rules for Agents

### 2.1 User Guidance Rule
- **Never unilaterally write or deploy application code or execute terminal commands without explicit user permission and confirmation.**
- Guide the user with step-by-step instructions, clear command explanations, and reviewable code snippets.
- Empower the user to run commands manually or grant explicit consent before performing modifications.

### 2.2 Strict Fidelity to the SRS
- All functional capabilities must strictly trace to the 31 functional requirements:
  - Face & Object Recognition: `FR-FRM-01` to `FR-FRM-06`
  - Voice Interaction: `FR-VIM-01` to `FR-VIM-06`
  - Personalized Memory Management: `FR-MCM-01` to `FR-MCM-06`
  - Intelligent Multimedia Recommendation: `FR-REC-01` to `FR-REC-04`
  - Caregiver Dashboard: `FR-CGD-01` to `FR-CGD-05`
  - User Authentication & Profiles: `FR-AUT-01` to `FR-AUT-04`
- Never fabricate features or requirements outside `SRS/multisrs.pdf`.
- Out-of-scope features (wearables, longitudinal predictive decline, multi-lingual speech) from Appendix C must remain out of scope for the academic baseline.

### 2.3 Simplicity & Academic Pragmatism
- Do not introduce over-engineered enterprise microservices, Kubernetes, Kafka, or distributed service meshes.
- Rely on standard modern web technologies: Next.js App Router, React, TypeScript, Tailwind CSS, and Supabase (PostgreSQL, Auth, Storage).

---

## 3. Technology Stack & Directory Conventions

- **Framework**: Next.js (App Router, Server Components & Route Handlers)
- **Language**: TypeScript (strict typing enabled)
- **Styling**: Tailwind CSS (configured with the Warm Ivory / Terracotta editorial tokens)
- **Backend / DB**: Supabase PostgreSQL 15+ (with Row-Level Security)
- **Authentication**: Supabase Auth (Caregiver PKCE / Patient Kiosk Device Token)
- **Object Storage**: Supabase Storage buckets (Photos, Audio voice notes, Videos)
- **Computer Vision**: Browser WebRTC + `face-api.js` (TensorFlow.js 128D embeddings)
- **Speech & Audio**: HTML5 Web Speech API (`webkitSpeechRecognition` & `speechSynthesis`)

### Directory Structure Blueprint:
```
EchoMind-AI/
├── SRS/
│   └── multisrs.pdf               # Original canonical academic SRS
├── docs/
│   ├── REQUIREMENTS.md           # 31 FRs, 18 NFRs, interfaces & constraints
│   ├── TRACEABILITY_MATRIX.md    # Full requirement-to-test mapping
│   ├── SYSTEM_ARCHITECTURE.md    # 4-layer system design & sequence flows
│   ├── DATABASE_SCHEMA.md        # Relational schema DDL & RLS policies
│   ├── API_SPECIFICATION.md      # REST API contracts & JSON payloads
│   ├── DEVELOPMENT_PLAN.md       # Milestone-by-milestone implementation plan
│   ├── TEST_CASES.md             # 49 formal test cases
│   ├── KNOWN_LIMITATIONS.md      # Academic boundaries & non-medical disclosures
│   └── UI_UX_DESIGN_SYSTEM.md    # Editorial tokens, typography & accessible UX
├── app/                          # Next.js App Router
├── lib/                          # Shared utilities, Supabase clients, AI logic
├── features/                     # Domain modules (recognition, voice, memory, dashboard)
├── AGENTS.md                     # Permanent agent operating directives
└── README.md                     # Public project overview & developer setup
```

---

## 4. UI/UX Art Direction Rules

- **Design Tone**: Award-quality editorial minimalism inspired by museum monographs and photo monograph archives.
- **Palette**:
  - Background: Warm Ivory (`#FAF8F5`)
  - Typography: Dark Graphite (`#1F2421`)
  - Accent: Restrained Terracotta (`#C85A32`)
  - Surface: Soft Cream (`#F4EFEB`)
  - Borders: Thin Light Sand (`#E5DFD7`)
- **Patient Interface Requirements**:
  - Voice-first interaction with calm ambient feedback.
  - Large touch targets ($\ge 64\text{px}$).
  - High-contrast visuals (WCAG AAA contrast $\ge 7:1$).
  - Simple playback controls for authentic family voice recordings.
  - Zero cognitive overload; no clinical error popups.
- **Caregiver Dashboard Requirements**:
  - High-efficiency curatorial interface.
  - 3-click rule for common actions (upload, tag, timeline placement).
  - Clear engagement summaries, notification drawer, and care circle management.
