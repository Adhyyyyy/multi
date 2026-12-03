# EchoMind-AI: Comprehensive Verification Test Cases

**Document Reference:** Verification Suite strictly derived from `SRS/multisrs.pdf`  
**Generated Date:** 2026-11-05  
**Version:** 1.0.0-academic  
**Status:** Verification Baseline Ready

---

## 1. Test Suite Summary

- **Functional Test Cases**: 31 test cases (`TC-FRM-01` to `TC-FRM-06`, `TC-VIM-01` to `TC-VIM-06`, `TC-MCM-01` to `TC-MCM-06`, `TC-REC-01` to `TC-REC-04`, `TC-CGD-01` to `TC-CGD-05`, `TC-AUT-01` to `TC-AUT-04`).
- **Non-Functional Test Cases**: 18 test cases (`TC-NFR-01` to `TC-NFR-18`).
- **Total Test Cases**: 49 standardized test specifications.

---

## 2. Face and Object Recognition Module (FR-FRM)

### TC-FRM-01: Live Camera Stream Acquisition
- **Requirement:** `FR-FRM-01`
- **Preconditions:** Patient kiosk device with connected USB or integrated webcam; browser media permissions granted.
- **Test Steps:**
  1. Open the Patient Kiosk view (`/patient`).
  2. Observe the camera status indicator in the top-right corner.
  3. Verify the video stream canvas is active in the background recognition loop.
- **Expected Result:** Camera initializes within 1.5s; video feed streams smoothly at ≥24 fps without frame tearing or browser memory leak.
- **Pass/Fail Criteria:** Pass if video element receives active MediaStream and continuously delivers frames to the inference buffer.

### TC-FRM-02: Enrolled Face Recognition Accuracy
- **Requirement:** `FR-FRM-02`
- **Preconditions:** Registered face entity "Sarah Jenkins" enrolled with reference embeddings; standard ambient room lighting (300–500 lux).
- **Test Steps:**
  1. Have the enrolled person (or high-resolution reference photo) position face 50–80cm from the camera.
  2. Allow system to capture 10 sequential scan cycles over 30 seconds.
  3. Record match outcomes and confidence scores.
- **Expected Result:** At least 9 out of 10 cycles correctly classify the subject as "Sarah Jenkins" with confidence score ≥0.90 (Cosine distance ≤0.42).
- **Pass/Fail Criteria:** Pass if recognition accuracy ≥90% under normal lighting.

### TC-FRM-03: Registered Personal Object & Heirloom Recognition
- **Requirement:** `FR-FRM-03`
- **Preconditions:** Personal object (e.g., grandfather's pocket watch or vintage photo print) enrolled in Caregiver Dashboard with reference images.
- **Test Steps:**
  1. Hold the enrolled object before the camera at a steady distance.
  2. Trigger object scan or observe automatic feature detection.
- **Expected Result:** System identifies the object with its registered name ("Grandfather's Watch") and displays the associated memory vignette.
- **Pass/Fail Criteria:** Pass if object is classified with correct entity ID.

### TC-FRM-04: Association of Recognized Entity with Memory Collection
- **Requirement:** `FR-FRM-04`
- **Preconditions:** Entity "Maya" linked to 3 photographs, 1 audio note, and 1 timeline entry.
- **Test Steps:**
  1. Present Maya's face to the camera.
  2. Observe system response on the patient screen upon successful recognition.
- **Expected Result:** System loads and displays Maya's linked memories (photographs, voice narration, timeline summary) instead of unrelated items.
- **Pass/Fail Criteria:** Pass if all retrieved media belongs to the recognized entity's collection.

### TC-FRM-05: Caregiver Face & Object Enrollment Flow
- **Requirement:** `FR-FRM-05`
- **Preconditions:** Caregiver authenticated with `editor` or `primary_admin` permission.
- **Test Steps:**
  1. Navigate to Caregiver Dashboard -> Entity Enrollment (`/caregiver/entities/new`).
  2. Upload 2 clear photos of family member "David".
  3. Enter name, relationship ("Son"), biographical note, and preferred voice prompt.
  4. Submit enrollment form.
- **Expected Result:** System extracts 128D facial embeddings, stores reference images in Supabase Storage, and registers new entity in PostgreSQL.
- **Pass/Fail Criteria:** Pass if new entity appears in the enrolled entity list and successfully matches subsequent camera scans.

### TC-FRM-06: Graceful Handling of Unrecognized Faces/Objects
- **Requirement:** `FR-FRM-06`
- **Preconditions:** Unregistered person stands before the camera.
- **Test Steps:**
  1. Present unregistered individual to the patient camera.
  2. Check patient screen interface for cognitive distress triggers.
  3. Log in to Caregiver Dashboard and check the Notification Center.
- **Expected Result:** Patient screen displays a gentle, neutral, reassuring interface (no error warnings or abrupt alerts). Caregiver Dashboard receives an alert: "Unrecognized person scanned at [Time]" with an option to enroll.
- **Pass/Fail Criteria:** Pass if no error is shown to patient and an alert is delivered to caregiver.

---

## 3. Voice Interaction Module (FR-VIM)

### TC-VIM-01: Automatic Speech Recognition (ASR)
- **Requirement:** `FR-VIM-01`
- **Preconditions:** Patient interface open; microphone enabled.
- **Test Steps:**
  1. Tap microphone or speak naturally: "Where did we go on vacation?"
  2. Observe the real-time transcription indicator.
- **Expected Result:** Utterance accurately transcribed into text within 1.0s of speech pause.
- **Pass/Fail Criteria:** Pass if transcript matches spoken phrase with word error rate (WER) <15%.

### TC-VIM-02: Patient Intent Classification (NLP)
- **Requirement:** `FR-VIM-02`
- **Preconditions:** Speech transcript input available: "Who is this in the picture?"
- **Test Steps:**
  1. Pass the phrase to the NLP intent classification engine.
  2. Verify intent output and extracted parameters.
- **Expected Result:** Intent classified as `RECALL_PERSON` or `QUERY_ACTIVE_MEMORY`.
- **Pass/Fail Criteria:** Pass if intent resolves correctly to trigger memory context explanation.

### TC-VIM-03: Calm & Natural Text-to-Speech (TTS)
- **Requirement:** `FR-VIM-03`
- **Preconditions:** System preparing to deliver spoken explanation.
- **Test Steps:**
  1. Trigger spoken response: "Good morning, Arthur. Today is Thursday."
  2. Evaluate audio pitch, rate, and vocal clarity.
- **Expected Result:** Voice speaks in a warm, unhurried, reassuring cadence without clipping or robotic distortion.
- **Pass/Fail Criteria:** Pass if voice plays back clearly with pitch between 0.9–1.0 and speech rate between 0.8–0.9.

### TC-VIM-04: Familiar Recorded Voice Playback
- **Requirement:** `FR-VIM-04`
- **Preconditions:** Memory item has an attached family voice recording (`.mp3`).
- **Test Steps:**
  1. Open memory item on Patient Kiosk.
  2. Click "Listen to Sarah" or speak "Play message".
- **Expected Result:** High-fidelity audio recording of family member Sarah plays through the speakers.
- **Pass/Fail Criteria:** Pass if recorded voice file plays cleanly with accessible audio controls.

### TC-VIM-05: Guided Verbal Recall Prompts
- **Requirement:** `FR-VIM-05`
- **Preconditions:** Memory vignette currently displayed on screen for 5 seconds.
- **Test Steps:**
  1. Allow storytelling sequencer to transition into prompt phase.
  2. Observe system voice prompt.
- **Expected Result:** System articulates a gentle open-ended question (e.g., "Do you remember the boat ride we took that summer?").
- **Pass/Fail Criteria:** Pass if prompt stimulates autobiographical recall without cognitive stress.

### TC-VIM-06: Clarification and Repeat Commands
- **Requirement:** `FR-VIM-06`
- **Preconditions:** System has just finished speaking a response.
- **Test Steps:**
  1. Say: "What did you say?" or "Please repeat that."
  2. Observe system response.
- **Expected Result:** System acknowledges request and repeats the explanation with simplified wording and slower cadence.
- **Pass/Fail Criteria:** Pass if previous message is repeated clearly upon voice command.

---

## 4. Personalized Memory Collection Management (FR-MCM)

### TC-MCM-01: Multimedia Asset Upload (Photos, Audio, Video)
- **Requirement:** `FR-MCM-01`
- **Preconditions:** Authenticated caregiver; valid JPEG, MP3, and MP4 files available.
- **Test Steps:**
  1. Open Caregiver Media Uploader.
  2. Select photo, attach voice note, and attach short video clip.
  3. Enter title "Summer in Maine" and submit.
- **Expected Result:** Assets uploaded to respective Supabase Storage buckets, thumbnails generated, and memory row persisted in DB.
- **Pass/Fail Criteria:** Pass if media files are retrievable via authenticated storage URLs.

### TC-MCM-02: Chronological Timeline Organization
- **Requirement:** `FR-MCM-02`
- **Preconditions:** Multiple memory items with dates spanning 1960–2020.
- **Test Steps:**
  1. Open Caregiver Timeline view (`/caregiver/timelines`).
  2. Verify ordering of events.
- **Expected Result:** Events ordered chronologically by `event_date` and grouped by life-stage milestones (e.g., Early Years, Career, Family).
- **Pass/Fail Criteria:** Pass if chronological ordering is strictly preserved.

### TC-MCM-03: Memory Tagging, Labeling & Annotations
- **Requirement:** `FR-MCM-03`
- **Preconditions:** Existing memory item.
- **Test Steps:**
  1. Edit memory item.
  2. Add tag "Travel", location "Paris, France", date "May 1985", and sentiment "nostalgic".
  3. Save changes.
- **Expected Result:** Metadata updated in `memory_items` and `memory_item_tags` tables immediately.
- **Pass/Fail Criteria:** Pass if tags and location are visible upon subsequent reload.

### TC-MCM-04: Edit and Soft-Delete Memory Content
- **Requirement:** `FR-MCM-04`
- **Preconditions:** Memory item present in library.
- **Test Steps:**
  1. Click "Delete" on memory item.
  2. Confirm soft-delete action.
  3. Verify item no longer appears in patient or caregiver queries.
- **Expected Result:** `deleted_at` timestamp populated; item excluded from active views; audit log entry recorded.
- **Pass/Fail Criteria:** Pass if memory is hidden from patient and reversible by caregiver.

### TC-MCM-05: Secure Memory Access Restricted to Authorized Users
- **Requirement:** `FR-MCM-05`
- **Preconditions:** Two separate caregiver accounts (Caregiver A assigned to Patient 1, Caregiver B assigned to Patient 2).
- **Test Steps:**
  1. Authenticate as Caregiver B.
  2. Attempt to query memories belonging to Patient 1 via API.
- **Expected Result:** Database returns HTTP 403 Forbidden or empty dataset via Row-Level Security.
- **Pass/Fail Criteria:** Pass if no unauthorized memory access is permitted.

### TC-MCM-06: Memory Grouping by Person, Category, and Event
- **Requirement:** `FR-MCM-06`
- **Preconditions:** Library containing diverse tagged memories.
- **Test Steps:**
  1. Select filter "Person: Sarah" in Caregiver Library.
  2. Switch filter to "Category: Holidays".
- **Expected Result:** View updates instantaneously to show only items matching the selected criteria.
- **Pass/Fail Criteria:** Pass if filter correctly groups items with zero extraneous records.

---

## 5. Intelligent Multimedia Recommendation Engine (FR-REC)

### TC-REC-01: Contextual Memory Recommendations (Entity & Time of Day)
- **Requirement:** `FR-REC-01`
- **Preconditions:** Morning time (8:30 AM); patient scans photo of daughter Sarah.
- **Test Steps:**
  1. Invoke `/api/recommendations` with patient ID and morning context.
  2. Review returned recommendation deck.
- **Expected Result:** Recommendations surface memories featuring Sarah with morning/breakfast contexts prioritized.
- **Pass/Fail Criteria:** Pass if recommendation score reflects entity match and temporal relevance.

### TC-REC-02: Structured Narrative Presentation (Storytelling Sequence)
- **Requirement:** `FR-REC-02`
- **Preconditions:** Memory recommendation selected for display.
- **Test Steps:**
  1. Launch story presentation.
  2. Monitor sequence progression.
- **Expected Result:** System presents memory as a multi-stage narrative: (1) Warm Context Title -> (2) Visual Vignette -> (3) Voice Narration -> (4) Gentle Question Prompt.
- **Pass/Fail Criteria:** Pass if memory displays as a narrative sequence rather than an unordered list.

### TC-REC-03: Adaptive Engagement Feedback Loop
- **Requirement:** `FR-REC-03`
- **Preconditions:** Patient interacts with "Childhood Garden" memory 5 times, spending >60 seconds each time.
- **Test Steps:**
  1. Log positive interaction history telemetry.
  2. Trigger recommendation calculation for subsequent sessions.
- **Expected Result:** Similar childhood and gardening memories gain higher priority scoring over unengaged topics.
- **Pass/Fail Criteria:** Pass if scoring weight adapts dynamically based on historical engagement.

### TC-REC-04: Caregiver Manual Priority Pinning
- **Requirement:** `FR-REC-04`
- **Preconditions:** Caregiver marks "Golden Wedding Anniversary" as `is_featured = TRUE`.
- **Test Steps:**
  1. Reload Patient Kiosk daily memory deck.
  2. Inspect top-ranked card.
- **Expected Result:** The featured anniversary memory appears in the first position of the daily recommendation deck.
- **Pass/Fail Criteria:** Pass if caregiver-pinned memory overrides default algorithmic sorting.

---

## 6. Caregiver Dashboard Module (FR-CGD)

### TC-CGD-01: Comprehensive Dashboard Oversight
- **Requirement:** `FR-CGD-01`
- **Preconditions:** Caregiver logged in with active patient profile.
- **Test Steps:**
  1. Visit `/caregiver`.
  2. Verify dashboard sections: Patient Banner, Engagement Stats, Quick Upload, Enrolled Entities, Timelines.
- **Expected Result:** All management sections load cohesively with real-time status data.
- **Pass/Fail Criteria:** Pass if caregiver can access all core management functions from one view.

### TC-CGD-02: Patient Engagement Summaries & Analytics
- **Requirement:** `FR-CGD-02`
- **Preconditions:** Interaction history records present for past 7 days.
- **Test Steps:**
  1. Open Engagement Analytics tab.
  2. Inspect charts for interaction frequency, memories viewed, and top recognized faces.
- **Expected Result:** Data visualized cleanly in accessible charts with clear summaries.
- **Pass/Fail Criteria:** Pass if charts accurately reflect underlying `interaction_history` database records.

### TC-CGD-03: Reminder Schedules & Memory-Linked Prompts
- **Requirement:** `FR-CGD-03`
- **Preconditions:** Caregiver setting daily 2:00 PM routine.
- **Test Steps:**
  1. Open Reminder Scheduler (`/caregiver/reminders`).
  2. Create reminder: "Afternoon Walk", 14:00, linked to garden photo.
  3. Save schedule.
- **Expected Result:** Schedule created; at 14:00 patient device displays reminder card accompanied by familiar garden photo.
- **Pass/Fail Criteria:** Pass if reminder triggers at scheduled time with linked memory asset.

### TC-CGD-04: Multi-Caregiver Association & Configurable Permissions
- **Requirement:** `FR-CGD-04`
- **Preconditions:** Primary caregiver account logged in.
- **Test Steps:**
  1. Open Care Circle settings (`/caregiver/settings/care-circle`).
  2. Invite secondary caregiver "Nurse Emily" with `viewer_healthcare` permission.
  3. Log in as Nurse Emily and attempt to delete a memory.
- **Expected Result:** Nurse Emily can view memories and analytics but is blocked from deleting content or changing settings.
- **Pass/Fail Criteria:** Pass if permission boundaries are strictly enforced.

### TC-CGD-05: Notifications for Unrecognized Scans & Low Engagement
- **Requirement:** `FR-CGD-05`
- **Preconditions:** Patient device registers 3 unrecognized face scans in a 24-hour period.
- **Test Steps:**
  1. Open Caregiver Notification Center.
  2. Inspect unread notifications.
- **Expected Result:** Notification badge indicates alert: "3 unrecognized scans detected. Review snapshots to enroll family members."
- **Pass/Fail Criteria:** Pass if alert is generated and displayed in real-time.

---

## 7. Authentication & Profile Management (FR-AUT)

### TC-AUT-01: Caregiver Secure Authentication
- **Requirement:** `FR-AUT-01`
- **Preconditions:** Registered caregiver user in Supabase Auth.
- **Test Steps:**
  1. Enter registered email and password at `/login`.
  2. Submit form.
- **Expected Result:** User authenticated, JWT issued, user redirected to Caregiver Dashboard.
- **Pass/Fail Criteria:** Pass if valid credentials log in and invalid credentials show clear error message.

### TC-AUT-02: Simplified Low-Friction Patient Access
- **Requirement:** `FR-AUT-02`
- **Preconditions:** Dedicated patient tablet paired with unique `kiosk_device_token`.
- **Test Steps:**
  1. Open `/patient` on tablet with stored device token.
- **Expected Result:** Application automatically loads patient interface without requiring email/password credentials.
- **Pass/Fail Criteria:** Pass if patient profile loads effortlessly in low-friction kiosk mode.

### TC-AUT-03: Role-Based Access Control (RBAC) Enforcement
- **Requirement:** `FR-AUT-03`
- **Preconditions:** Four test accounts: Admin, Caregiver, Healthcare Provider, Patient.
- **Test Steps:**
  1. Attempt to access `/caregiver/settings/system` with Healthcare Provider role.
  2. Attempt to access `/caregiver/memories/new` with Patient role.
- **Expected Result:** In both cases, middleware redirects to unauthorized view or dashboard root.
- **Pass/Fail Criteria:** Pass if unauthorized routes are strictly protected across all roles.

### TC-AUT-04: Secure Password Recovery Mechanism
- **Requirement:** `FR-AUT-04`
- **Preconditions:** Caregiver forgot password.
- **Test Steps:**
  1. Navigate to `/reset-password`.
  2. Enter registered email and submit.
  3. Follow received reset link and specify new password.
- **Expected Result:** Password reset email received; new password successfully updates authentication credentials.
- **Pass/Fail Criteria:** Pass if password recovery completes securely without session leaks.

---

## 8. Non-Functional Requirements (NFR) Test Cases

| Test Case ID | Target NFR | Test Procedure & Metric | Acceptance Benchmark |
| :--- | :--- | :--- | :--- |
| **TC-NFR-01** | `NFR-PRF-01` | Measure latency from webcam snapshot capture to face/object recognition response. | Elapsed time ≤ 2.0 seconds. |
| **TC-NFR-02** | `NFR-PRF-02` | Measure latency from end of patient speech to start of spoken audio response. | Elapsed time ≤ 3.0 seconds. |
| **TC-NFR-03** | `NFR-PRF-03` | Execute load simulation with 100 concurrent virtual patient queries against API. | Error rate 0%, p95 latency < 800ms. |
| **TC-NFR-04** | `NFR-SAF-01` | Flag a memory as `is_distressing = TRUE`; verify suppression on patient screen. | Flagged memory immediately omitted from patient view. |
| **TC-NFR-05** | `NFR-SAF-02` | Verify persistent display of non-medical disclaimer across all UI footers. | Disclaimer visible on Patient Kiosk, Landing, and Dashboard. |
| **TC-NFR-06** | `NFR-SEC-01` | Audit TLS cipher configuration and database encryption at rest. | TLS 1.3 enforced; S3 bucket encryption enabled (AES-256). |
| **TC-NFR-07** | `NFR-SEC-02` | Attempt face enrollment on patient without active `consent_records` row. | System blocks enrollment modal with consent requirement warning. |
| **TC-NFR-08** | `NFR-SEC-03` | Inspect `audit_logs` table after editing memory item metadata. | Audit record created with actor ID, timestamp, and field diff. |
| **TC-NFR-09** | `NFR-SEC-04` | Audit biometric storage to ensure only mathematical embeddings are queried. | No unencrypted biometric data exposed across public endpoints. |
| **TC-NFR-10** | `NFR-SEC-05` | Trigger "Purge Patient Account" in Caregiver Settings. | All patient rows, media files, and embeddings deleted permanently. |
| **TC-NFR-11** | `NFR-ACC-01` | Navigate through memory story using only voice commands ("Next", "Back", "Repeat"). | Complete story navigated hands-free without screen touch. |
| **TC-NFR-12** | `NFR-ACC-02` | Toggle High Contrast mode and font scaler up to 150%. | Contrast ratio ≥ 7:1; layout does not clip or overflow. |
| **TC-NFR-13** | `NFR-ACC-03` | Measure clicks required to upload photo, tag person, and save memory. | Total user clicks ≤ 3 from dashboard home. |
| **TC-NFR-14** | `NFR-REL-01` | Run 24-hour health probe on cloud deployment endpoints. | Availability ≥ 99.0% during test period. |
| **TC-NFR-15** | `NFR-REL-02` | Disconnect network on Patient Kiosk tablet while viewing memory deck. | Pre-cached memories and audio notes remain accessible. |
| **TC-NFR-16** | `NFR-MNT-01` | Verify decoupled code structure by stubbing AI vision module. | Core application builds and runs with mock vision provider. |
| **TC-NFR-17** | `NFR-MNT-02` | Open Patient Kiosk in Safari (iOS iPad) and Chrome (Android tablet). | Responsive layout renders consistently with full feature parity. |
| **TC-NFR-18** | `NFR-SCL-01` | Verify statelessness of Next.js server route handlers. | No shared server memory dependencies preventing horizontal scaling. |

