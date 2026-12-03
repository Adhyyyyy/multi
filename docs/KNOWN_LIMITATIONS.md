# EchoMind-AI: Known Limitations & Technical Scope Boundaries

**Document Reference:** Scope Boundaries & Academic Engineering Constraints derived from `SRS/multisrs.pdf`  
**Generated Date:** 2026-11-05  
**Version:** 1.0.0-academic  
**Status:** Canonical Project Disclosures

---

## 1. Academic Scope vs. Commercial Healthcare Distinction

EchoMind-AI is an **academic multimedia research project** developed at the Division of Information Technology, Cochin University College of Engineering Kuttanad. It is engineered to demonstrate the feasibility and human-computer interaction (HCI) benefits of combining computer vision, conversational voice interfaces, and personalized multimedia memory reconstruction for individuals with memory impairment.

> [!IMPORTANT]
> **Explicit Non-Medical Disclaimer (SRS Section 1.4 & 5.2):**
> EchoMind-AI is **not** a certified medical diagnostic system, therapeutic medical device, or emergency clinical response apparatus. It does not diagnose cognitive diseases, prescribe clinical regimens, or replace certified healthcare professionals, nurses, or licensed family caregivers.

---

## 2. Computer Vision & Recognition Limitations

1. **Environmental Lighting Sensitivity (FR-FRM-02)**:
   - Target accuracy of $\ge 90\%$ is benchmarked under **normal indoor lighting conditions** (300 to 500 lux).
   - In extreme low-light environments (<100 lux) or high-glare direct backlighting, facial feature detection confidence may degrade below threshold.
2. **Facial Aging and Significant Appearance Changes**:
   - The 128-dimensional facial embedding model matches faces against enrolled reference images. Rapid changes in appearance (e.g., dramatic weight change, new heavy eyewear, thick facial hair) may require caregiver re-enrollment with updated photos.
3. **Personal Object Recognition Bounds (FR-FRM-03)**:
   - Personal object recognition operates through reference feature matching and image classification. It is designed to recognize a curated set of familiar items (e.g., specific jewelry, photo frames, heirloom clocks, mugs) rather than acting as an open-world general object detector.
4. **Camera Hardware Differences**:
   - Recognition latency and accuracy rely on standard consumer webcams (minimum 720p resolution, 30fps). Low-quality legacy webcams with optical blur may introduce recognition delays.

---

## 3. Voice Interaction & Speech Processing Limitations

1. **Browser Web Speech API Variability (FR-VIM-01, FR-VIM-03)**:
   - Client-side Automatic Speech Recognition (ASR) leverages the HTML5 Web Speech API (`webkitSpeechRecognition`). Recognition accuracy depends on browser vendor engines (e.g., Google Chrome speech servers). In network-restricted or privacy-hardened browsers, fallback ASR services must be configured.
2. **Acoustic Environment & Speech Impairments**:
   - Background ambient noise typical in institutional care facilities (televisions, chatter, medical machinery) can interfere with speech boundary detection.
   - Patients with advanced dysarthria, severe slurring, or non-verbal conditions will require touch-first interaction rather than pure voice navigation.
3. **Conversational Depth & Intent Scope (FR-VIM-02)**:
   - The NLP intent classifier is optimized specifically for memory recall, family relationship queries, daily routine prompts, and audio playback. It is deliberately constrained from open-ended unbounded medical or philosophical discourse to avoid confusing the patient.

---

## 4. Offline & Connectivity Limitations

1. **Partial Offline Operation (NFR-REL-02)**:
   - The system implements client caching (Service Worker & IndexedDB) allowing the Patient Kiosk to display previously cached memories, daily schedule cards, and stored voice clips during short network interruptions.
   - However, **new face enrollments**, **cloud-based vector synchronization**, and **real-time caregiver notifications** require active network connectivity.
2. **Bandwidth in Elder-Care Environments (SRS Section 2.5)**:
   - While image assets are optimized into WebP format with responsive thumbnail sizing, initial synchronization of high-resolution video clips requires adequate local Wi-Fi bandwidth.

---

## 5. Privacy, Biometrics & Ethical Safeguards

1. **Biometric Vector Storage (NFR-SEC-01, NFR-SEC-02, Appendix B)**:
   - Face data is stored as mathematical embedding vectors (128 floating-point numbers). The system avoids unencrypted biometric exposure.
   - Digital consent records (`consent_records`) signed by legal guardians or patients are mandatory before biometric scanning is activated.
2. **Permanent Purge Capability ("Right to be Forgotten", NFR-SEC-05)**:
   - Upon caregiver request, all patient profiles, media files, facial descriptors, and historical telemetry are permanently deleted from database and cloud storage buckets.

---

## 6. Out-of-Scope Roadmap Features (SRS Appendix C)

The following features are explicitly cataloged in Appendix C of the SRS as future enhancements and are **strictly excluded** from the current academic demonstration baseline:
1. Direct integration with smart wearable health monitors (e.g., Apple Watch, Fitbit heart-rate and sleep sensors).
2. Multilingual conversational speech interaction across multiple regional languages.
3. Longitudinal predictive analytics for detecting algorithmic cognitive decline rates.

