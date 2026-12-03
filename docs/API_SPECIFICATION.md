# EchoMind-AI: API Specification & Interface Contracts

**Document Reference:** API Specification derived from `SRS/multisrs.pdf` Section 3 & Section 4.4  
**Protocol:** HTTPS / REST with JSON Payloads (WebSocket/SSE for Realtime Alerts)  
**Authentication:** Bearer JWT (Supabase Auth) / Device Token for Kiosk  
**Generated Date:** 2026-11-05  
**Version:** 1.0.0-academic  
**Status:** Canonical API Contract

---

## 1. Authentication & Security Headers

All protected endpoints require either an Authorization Header with a Supabase JWT or a dedicated Patient Device Header:

```http
Authorization: Bearer <supabase_jwt_token>
X-Patient-Device-Token: <kiosk_device_token> (For patient kiosk endpoints)
Content-Type: application/json
```

Standard Error Envelope:
```json
{
  "success": false,
  "error": {
    "code": "ENTITY_NOT_FOUND",
    "message": "The requested entity could not be found.",
    "timestamp": "2026-11-05T06:30:00Z"
  }
}
```

---

## 2. Face & Object Recognition Endpoints

### 2.1 Match Face Vector
Matches a 128-dimensional embedding vector extracted on client camera snapshot against the patient's enrolled entities.

- **Method**: `POST`
- **Route**: `/api/recognition/match-face`
- **Auth**: Caregiver JWT or Patient Device Token
- **Request Body**:
```json
{
  "patientId": "a1b2c3d4-e5f6-7890-1234-56789abcdef0",
  "faceDescriptor": [0.045, -0.123, 0.089, ... 128 floats ...],
  "confidence": 0.94,
  "snapshotBase64": "data:image/jpeg;base64,..."
}
```
- **Response `200 OK` (Match Found)**:
```json
{
  "success": true,
  "data": {
    "matched": true,
    "confidenceScore": 0.94,
    "distance": 0.28,
    "entity": {
      "id": "e9876543-21ba-4321-fedc-ba9876543210",
      "name": "Sarah Jenkins",
      "relationshipLabel": "Daughter",
      "biographicalSummary": "Sarah is your eldest daughter. She lives in Boston and visits every Sunday.",
      "preferredPromptText": "Here is your daughter Sarah. She loves baking with you."
    },
    "storyCollection": {
      "primaryMemory": {
        "id": "m1111111-2222-3333-4444-555555555555",
        "title": "Summer Garden in Maine",
        "mediaUrl": "https://cdn.echomind.ai/photos/maine-garden.webp",
        "audioNarrationUrl": "https://cdn.echomind.ai/audio/sarah-greeting.mp3",
        "narrativeCaption": "Sarah helping you plant hydrangeas in July 2018.",
        "eventDate": "2018-07-14",
        "followUpPrompt": "Do you remember how much Sarah loved the purple blossoms?"
      },
      "relatedMemoriesCount": 6
    }
  }
}
```
- **Response `200 OK` (No Match - Graceful Handling)**:
```json
{
  "success": true,
  "data": {
    "matched": false,
    "message": "Entity not recognized. Caregiver notified for enrollment.",
    "loggedAlertId": "notif-99887766"
  }
}
```

### 2.2 Enroll Entity (Face or Object)
Enrolls a new person or heirloom object with reference images and descriptors.

- **Method**: `POST`
- **Route**: `/api/recognition/enroll`
- **Auth**: Caregiver JWT (Permission: `primary_admin` or `editor`)
- **Request Body**:
```json
{
  "patientId": "a1b2c3d4-e5f6-7890-1234-56789abcdef0",
  "entityType": "person_face",
  "name": "Robert Miller",
  "relationshipLabel": "Brother",
  "biographicalSummary": "Your younger brother who served in the Navy.",
  "preferredPromptText": "Here is your brother Robert. You grew up together in Ohio.",
  "faceDescriptor": [0.012, 0.045, ... 128 floats ...],
  "referenceImageStoragePaths": [
    "enrollments/robert-1.webp",
    "enrollments/robert-2.webp"
  ]
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "data": {
    "entityId": "ent-robert-12345",
    "enrolledAt": "2026-11-05T06:35:00Z"
  }
}
```

---

## 3. Voice Interaction & Storytelling Endpoints

### 3.1 Conversational Intent & Story Prompt
Interprets patient speech query or requests a guided story prompt.

- **Method**: `POST`
- **Route**: `/api/voice/intent`
- **Auth**: Patient Device Token or Caregiver JWT
- **Request Body**:
```json
{
  "patientId": "a1b2c3d4-e5f6-7890-1234-56789abcdef0",
  "speechTranscript": "Who is Sarah? Can you tell me more about her?",
  "activeMemoryId": "m1111111-2222-3333-4444-555555555555"
}
```
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "intent": "RECALL_PERSON",
    "targetEntityName": "Sarah",
    "spokenResponse": "Sarah is your daughter. She was born in 1974. She recorded a special message for you.",
    "audioClipUrl": "https://cdn.echomind.ai/audio/sarah-greeting.mp3",
    "suggestedAction": "PLAY_FAMILY_AUDIO",
    "clarificationPrompt": "Would you like to hear Sarah's voice now?"
  }
}
```

---

## 4. Memory Management & Timelines Endpoints

### 4.1 List Memories with Filtering
- **Method**: `GET`
- **Route**: `/api/memories?patientId={id}&category={tag}&entityId={id}&sort=chronological`
- **Auth**: Caregiver JWT
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "total": 42,
    "items": [
      {
        "id": "mem-001",
        "title": "Wedding in Newport",
        "mediaType": "photo",
        "mediaUrl": "https://cdn.echomind.ai/photos/wedding.webp",
        "thumbnailUrl": "https://cdn.echomind.ai/photos/wedding-thumb.webp",
        "eventDate": "1968-06-22",
        "eventLocation": "Newport, Rhode Island",
        "isFeatured": true,
        "sentiment": "joyful",
        "tags": ["Wedding", "Family", "Milestones"],
        "linkedEntities": [
          { "id": "ent-spouse", "name": "Arthur Jenkins", "relationship": "Husband" }
        ]
      }
    ]
  }
}
```

### 4.2 Create / Upload Memory Item
- **Method**: `POST`
- **Route**: `/api/memories`
- **Auth**: Caregiver JWT
- **Request Body**:
```json
{
  "patientId": "a1b2c3d4-e5f6-7890-1234-56789abcdef0",
  "timelineId": "time-001",
  "title": "Vacation in Lake Tahoe",
  "description": "Our summer road trip camping by the lake.",
  "mediaType": "photo",
  "mediaStoragePath": "memories/tahoe.webp",
  "audioNarrationStoragePath": "audio/tahoe-narration.mp3",
  "narrativeCaption": "Camping with the whole family by the blue water.",
  "eventDate": "1982-08-15",
  "eventLocation": "Lake Tahoe, CA",
  "sentiment": "joyful",
  "isFeatured": true,
  "entityIds": ["ent-sarah", "ent-arthur"],
  "tagNames": ["Travel", "Outdoors"]
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "data": {
    "memoryId": "mem-tahoe-002",
    "createdAt": "2026-11-05T06:40:00Z"
  }
}
```

### 4.3 Update / Delete Memory
- **Method**: `PATCH /api/memories/{memoryId}` (Updates title, description, tags, is_distressing flag)
- **Method**: `DELETE /api/memories/{memoryId}` (Soft delete or permanent purge with audit log)

---

## 5. Intelligent Recommendations Endpoint

### 5.1 Get Contextual Memory Recommendations
- **Method**: `GET`
- **Route**: `/api/recommendations?patientId={id}&timeOfDay=morning&limit=5`
- **Auth**: Patient Device Token or Caregiver JWT
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "context": {
      "timeOfDay": "morning",
      "activeRoutine": "Morning Tea & Breakfast",
      "recentlyViewedEntityIds": []
    },
    "recommendations": [
      {
        "memoryId": "mem-001",
        "title": "Breakfast on the Veranda",
        "mediaUrl": "https://cdn.echomind.ai/photos/veranda.webp",
        "audioUrl": "https://cdn.echomind.ai/audio/birds.mp3",
        "storyNarrative": "A warm morning tea in the garden.",
        "scoreBreakdown": {
          "timeMatch": 0.95,
          "caregiverPriority": 1.0,
          "engagementWeight": 0.8
        }
      }
    ]
  }
}
```

---

## 6. Caregiver Dashboard Analytics & Reminders

### 6.1 Patient Engagement Summary
- **Method**: `GET`
- **Route**: `/api/analytics/engagement?patientId={id}&days=7`
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "totalSessions": 18,
    "averageSessionMinutes": 12.4,
    "topRecognizedEntities": [
      { "name": "Sarah Jenkins", "scans": 14 },
      { "name": "Wedding Ring", "scans": 6 }
    ],
    "interactionTypesBreakdown": {
      "faceScan": 65,
      "voiceQuery": 25,
      "touchNavigation": 10
    },
    "engagementTrend": "stable"
  }
}
```

### 6.2 Reminders API
- `GET /api/reminders?patientId={id}`: List scheduled prompts.
- `POST /api/reminders`: Create reminder with time, days, memory link, and prompt message.
- `PATCH /api/reminders/{id}`: Toggle active status or update time.
- `DELETE /api/reminders/{id}`: Remove reminder.

