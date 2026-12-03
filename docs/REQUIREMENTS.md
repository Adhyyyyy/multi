# EchoMind-AI: Software Requirements Specification (Extracted & Consolidated)

**Document Reference:** Based strictly on `SRS/multisrs.pdf`  
**Originating Institution:** Division of Information Technology, Cochin University College of Engineering Kuttanad  
**Date:** July 2026 / Project Initialization 2026-11-05  
**Version:** 1.0.0-academic  
**Status:** Approved for Academic Implementation

---

## 1. Introduction & Executive Summary

### 1.1 Purpose
This document provides the canonical, consolidated requirements baseline for **EchoMind-AI**, an AI-powered multimedia memory reconstruction system designed to assist individuals living with Alzheimer's disease and mild-to-moderate memory impairment. The system functions as a cognitive support and engagement tool, actively stimulating autobiographical memory recall through computer vision, AI-assisted voice interaction, and structured multimedia narratives.

### 1.2 Document Conventions
- **FR**: Functional Requirement (unique identifier: `FR-[MODULE]-[NUMBER]`)
- **NFR**: Non-Functional Requirement (unique identifier: `NFR-[CATEGORY]-[NUMBER]`)
- **Keywords**:
  - `shall` / `must`: Mandatory requirement
  - `should`: Recommended requirement
  - `may`: Optional / design flexibility

### 1.3 Scope and Domain Boundaries
- **In Scope**:
  - Real-time face recognition of familiar individuals (family, caregivers, friends).
  - Personal object and physical photograph recognition via device camera.
  - Interactive voice conversations with speech-to-text (ASR) and text-to-speech (TTS).
  - Playback of familiar recorded voices linked to memories.
  - Personalized multimedia storytelling (structured chronological and thematic narrative sequences).
  - Caregiver content management (upload, tag, annotate, timeline curation, schedule reminders).
  - Intelligent contextual memory recommendations based on recognized entities, temporal context, and engagement history.
  - Caregiver analytics, notifications, and multi-caregiver role-based access control (RBAC).
- **Out of Scope (Explicit Medical Disclaimers)**:
  - EchoMind-AI is **not** a certified medical diagnostic device.
  - Excludes medical diagnosis, clinical decision-making, clinical treatment planning, or direct emergency health monitoring.
  - Appendix C future expansions (wearables, predictive cognitive decline models, multi-lingual engines) are excluded from the current baseline.

---

## 2. User Classes and Personas

| User Class | Description | Primary Needs & Constraints |
| :--- | :--- | :--- |
| **Patient (Primary User)** | Elderly individual with mild-to-moderate Alzheimer's disease or age-related memory impairment. | Minimal cognitive load, ultra-large touch targets (≥64px), high-contrast visuals, voice-first natural language interaction, calm and reassuring emotional pacing. |
| **Caregiver / Family Member** | Family member, primary guardian, or professional home caregiver. | Efficient content curation (≤3 clicks for common tasks), face/object enrollment, timeline building, engagement insights, notifications of unrecognized encounters. |
| **Healthcare Provider (Secondary User)** | Visiting nurse, physician, or occupational therapist. | Read-only access to cognitive stimulation reports, engagement summaries, and interaction history to observe cognitive trends. |
| **System Administrator** | Technical coordinator or institutional administrator. | User account management, role assignment, consent record auditing, data compliance, and system health monitoring. |

---

## 3. Complete Functional Requirements (31 Total)

### 3.1 Face and Object Recognition Module (FR-FRM: 6 Requirements)
Enables the system to capture video input, identify family members, personal objects, and heirloom photographs, and trigger corresponding memory experiences.

- **FR-FRM-01**: The system **shall** capture live video/image input from the device camera for recognition.
- **FR-FRM-02**: The system **shall** detect and recognize registered faces with a target accuracy of at least 90% under normal lighting conditions.
- **FR-FRM-03**: The system **shall** recognize registered personal objects and photographs using image analysis.
- **FR-FRM-04**: The system **shall** associate each recognized entity with its corresponding memory collection (photos, videos, audio, timeline).
- **FR-FRM-05**: The system **shall** allow caregivers to register/enroll new faces and objects with reference images and labels.
- **FR-FRM-06**: The system **shall** gracefully handle unrecognized faces/objects by prompting the caregiver to add new entries rather than failing silently.

### 3.2 Voice Interaction Module (FR-VIM: 6 Requirements)
Provides natural, AI-based bidirectional speech communication enabling the patient to ask questions, request memories, and receive gentle guided prompts.

- **FR-VIM-01**: The system **shall** convert patient speech to text using an automatic speech recognition (ASR) engine.
- **FR-VIM-02**: The system **shall** interpret patient intent using natural language processing to identify requested memories or actions.
- **FR-VIM-03**: The system **shall** generate spoken responses using text-to-speech (TTS) in a natural, calm, and clear voice.
- **FR-VIM-04**: The system **shall** allow patients to play back familiar recorded voices (e.g., family members) associated with a memory.
- **FR-VIM-05**: The system **shall** provide guided verbal memory prompts to encourage recall (e.g., asking gentle follow-up questions).
- **FR-VIM-06**: The system **shall** support repeat/clarify voice commands for patients who may not understand a response the first time.

### 3.3 Personalized Memory Collection Management (FR-MCM: 6 Requirements)
Provides caregivers with tools to securely upload, curate, tag, and structure multimedia memories for patients.

- **FR-MCM-01**: The system **shall** allow caregivers to upload photographs, videos, and voice recordings associated with a person, object, or event.
- **FR-MCM-02**: The system **shall** organize memory content into chronological timelines representing life events.
- **FR-MCM-03**: The system **shall** allow caregivers to tag, label, and annotate memory items (e.g., relationship, date, location, description).
- **FR-MCM-04**: The system **shall** allow caregivers to edit or remove memory content and metadata.
- **FR-MCM-05**: The system **shall** store all memory content securely with access restricted to authorized users.
- **FR-MCM-06**: The system **shall** support grouping of memories by person, category, or event for structured retrieval.

### 3.4 Intelligent Multimedia Recommendation Engine (FR-REC: 4 Requirements)
Adapts memory suggestions dynamically based on visual triggers, time of day, caregiver priorities, and historical engagement.

- **FR-REC-01**: The system **shall** recommend relevant memories based on the recognized face/object and contextual information (e.g., time of day, recent interactions).
- **FR-REC-02**: The system **shall** present memories as a narrative sequence (multimedia storytelling) rather than an unordered list.
- **FR-REC-03**: The system **shall** adapt recommendations over time based on patient engagement and interaction history.
- **FR-REC-04**: The system **shall** allow caregivers to manually prioritize or feature specific memories in recommendations.

### 3.5 Caregiver Dashboard (FR-CGD: 5 Requirements)
Provides caregivers with unified oversight over the patient's care circle, media library, schedules, and alerts.

- **FR-CGD-01**: The system **shall** provide caregivers with a dashboard to manage patient profiles, memory content, and enrolled faces/objects.
- **FR-CGD-02**: The system **shall** display patient engagement summaries, including memories accessed and interaction frequency.
- **FR-CGD-03**: The system **shall** allow caregivers to configure reminder schedules and prompts alongside memory content.
- **FR-CGD-04**: The system **shall** allow multiple caregivers to be associated with a single patient profile with configurable permission levels.
- **FR-CGD-05**: The system **shall** notify caregivers of unrecognized faces/objects or low engagement patterns.

### 3.6 User Authentication and Profile Management (FR-AUT: 4 Requirements)
Ensures security, privacy, and frictionless accessibility across different user profiles.

- **FR-AUT-01**: The system **shall** require caregiver/administrator login via secure authentication (e.g., email/password or OTP).
- **FR-AUT-02**: The system **shall** support simplified, low-friction access for patients (e.g., auto-login on a dedicated device, biometric face login).
- **FR-AUT-03**: The system **shall** support role-based access control distinguishing patient, caregiver, healthcare provider, and administrator roles.
- **FR-AUT-04**: The system **shall** allow caregivers to reset credentials through a secure recovery mechanism.

---

## 4. Non-Functional Requirements (NFRs)

### 4.1 Performance Requirements (NFR-PRF)
- **NFR-PRF-01**: Face/object recognition results **shall** be returned within 2 seconds of image capture under normal operating conditions.
- **NFR-PRF-02**: Voice queries **shall** receive a spoken response within 3 seconds under normal network conditions.
- **NFR-PRF-03**: The system **shall** support at least 100 concurrent patient sessions without significant performance degradation.

### 4.2 Safety Requirements (NFR-SAF)
- **NFR-SAF-01**: The system **shall** never present content that could cause confusion or distress; caregivers **shall** be able to flag and remove distressing content immediately.
- **NFR-SAF-02**: The system **shall** clearly indicate that it is not a substitute for medical supervision, diagnosis, or emergency response.

### 4.3 Security and Privacy Requirements (NFR-SEC)
- **NFR-SEC-01**: All personal data, including biometric face data, photographs, and voice recordings, **shall** be encrypted in transit (TLS 1.3) and at rest (AES-256).
- **NFR-SEC-02**: The system **shall** obtain explicit informed consent before storing or processing biometric or personal media data.
- **NFR-SEC-03**: Access to patient data **shall** be restricted based on role-based permissions and audited via tamper-evident access logs.
- **NFR-SEC-04**: The system **shall** comply with applicable data protection regulations governing health and biometric information (e.g., GDPR/HIPAA principles for academic research).
- **NFR-SEC-05**: The system **shall** allow caregivers/guardians to permanently delete a patient's data upon request ("Right to be Forgotten").

### 4.4 Usability and Accessibility Requirements (NFR-ACC)
- **NFR-ACC-01**: The patient interface **shall** require minimal training and support voice-only operation for users unable to use touch controls.
- **NFR-ACC-02**: Text size, visual contrast, and voice volume **shall** be independently adjustable to accommodate visual and hearing impairments (WCAG 2.1 AA compliance).
- **NFR-ACC-03**: The caregiver dashboard **shall** follow standard usability heuristics and require no more than 3 clicks to complete common content-management tasks.

### 4.5 Reliability and Availability Requirements (NFR-REL)
- **NFR-REL-01**: The system **shall** target 99% uptime for backend services during operational hours.
- **NFR-REL-02**: The system **shall** retain cached memory content locally on the patient device (via browser cache / IndexedDB) to remain partially functional during short network outages.

### 4.6 Maintainability and Portability Requirements (NFR-MNT)
- **NFR-MNT-01**: The system **shall** be built using modular components (recognition, voice, recommendation, storage) to allow independent updates and model improvements.
- **NFR-MNT-02**: The patient application **shall** be portable across major tablet operating systems (Android and iOS) via responsive web standards with a shared backend.

### 4.7 Scalability Requirements (NFR-SCL)
- **NFR-SCL-01**: The system architecture **shall** support horizontal scaling of AI inference and storage services as the number of patients and memory volume grows.

---

## 5. Appendices & Constraints Matrix

### 5.1 Appendix A: Database Requirements
- Structured metadata for every memory item: associated entity, date, location, description, tags, media type, sentiment notes.
- Comprehensive audit trail recording content additions, modifications, access events, and deletions.

### 5.2 Appendix B: Legal and Ethical Considerations
- Informed consent protocol before capturing any biometric or multimedia data.
- Clear non-clinical labeling on all views to prevent misinterpretation as diagnostic software.

### 5.3 Appendix C: Future Enhancements (Strictly Out of Scope for Baseline)
- Smart wearable integration (heart rate, movement, sleep tracking).
- Multilingual conversational speech interaction.
- Predictive cognitive decline scoring.

### 5.4 Operating Environment Constraints
- Tablet / touchscreen kiosk with front-facing camera and microphone.
- Modern evergreen browsers (Chrome, Edge, Firefox, Safari).
- Backend supporting Node.js/Python micro-tasks or serverless API endpoints with PostgreSQL and S3-compatible blob storage.

