import { PatientProfile, EntityItem, MemoryItem, Timeline, Reminder, NotificationItem } from "@/types/database";

export const MOCK_PATIENT: PatientProfile = {
  id: "patient-arthur-001",
  first_name: "Arthur",
  last_name: "Pendelton",
  preferred_name: "Artie",
  date_of_birth: "1948-04-12",
  diagnosis_stage: "Mild Cognitive Impairment (Early Alzheimer's)",
  notes: "Responds exceptionally well to big band jazz, garden photography, and daughter Sarah's voice notes.",
  room_number: "Suite 104",
  kiosk_device_token: "kiosk-device-artie-2026",
  avatar_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
  is_active: true,
  created_at: "2026-01-15T09:00:00Z",
  updated_at: "2026-11-05T12:00:00Z"
};

export const MOCK_ENTITIES: EntityItem[] = [
  {
    id: "entity-sarah-01",
    patient_id: "patient-arthur-001",
    entity_type: "person_face",
    name: "Sarah Jenkins",
    relationship_label: "Daughter",
    biographical_summary: "Your eldest daughter. She is an architect in Boston and visits every Sunday afternoon.",
    preferred_prompt_text: "Here is your daughter Sarah. She loves gardening and baking sourdough with you.",
    face_descriptor: Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.1) * 0.1),
    is_active: true,
    created_at: "2026-01-16T10:00:00Z",
    updated_at: "2026-11-05T12:00:00Z",
    reference_images: [
      {
        id: "ref-sarah-1",
        entity_id: "entity-sarah-01",
        image_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80",
        storage_path: "references/sarah-1.webp",
        is_primary_thumbnail: true,
        created_at: "2026-01-16T10:00:00Z"
      }
    ]
  },
  {
    id: "entity-maya-02",
    patient_id: "patient-arthur-001",
    entity_type: "person_face",
    name: "Maya Jenkins",
    relationship_label: "Granddaughter",
    biographical_summary: "Your 9-year-old granddaughter. She plays violin and loves feeding the ducks at the pond with you.",
    preferred_prompt_text: "This is Maya, your granddaughter. Remember when you helped her build a birdhouse?",
    face_descriptor: Array.from({ length: 128 }, (_, i) => Math.cos(i * 0.1) * 0.1),
    is_active: true,
    created_at: "2026-01-16T10:15:00Z",
    updated_at: "2026-11-05T12:00:00Z",
    reference_images: [
      {
        id: "ref-maya-1",
        entity_id: "entity-maya-02",
        image_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80",
        storage_path: "references/maya-1.webp",
        is_primary_thumbnail: true,
        created_at: "2026-01-16T10:15:00Z"
      }
    ]
  },
  {
    id: "entity-watch-03",
    patient_id: "patient-arthur-001",
    entity_type: "personal_object",
    name: "1954 Vintage Gold Omega Watch",
    relationship_label: "Heirloom Timepiece",
    biographical_summary: "Given to you by your father upon graduating college in 1970. You wound it every morning.",
    preferred_prompt_text: "This is your father's gold Omega watch. You wore it on your wedding day in Newport.",
    face_descriptor: null,
    is_active: true,
    created_at: "2026-02-01T14:00:00Z",
    updated_at: "2026-11-05T12:00:00Z",
    reference_images: [
      {
        id: "ref-watch-1",
        entity_id: "entity-watch-03",
        image_url: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80",
        storage_path: "references/watch-1.webp",
        is_primary_thumbnail: true,
        created_at: "2026-02-01T14:00:00Z"
      }
    ]
  }
];

export const MOCK_TIMELINES: Timeline[] = [
  {
    id: "time-1",
    patient_id: "patient-arthur-001",
    title: "Childhood in Vermont",
    description: "Growing up near the maple farms and Green Mountains.",
    era_start_year: 1948,
    era_end_year: 1964,
    display_order: 1,
    created_at: "2026-01-16T09:00:00Z"
  },
  {
    id: "time-2",
    patient_id: "patient-arthur-001",
    title: "University & Naval Service",
    description: "Years in Boston and Pacific naval voyages.",
    era_start_year: 1965,
    era_end_year: 1972,
    display_order: 2,
    created_at: "2026-01-16T09:05:00Z"
  },
  {
    id: "time-3",
    patient_id: "patient-arthur-001",
    title: "Family & The Maine Cottage",
    description: "Marriage to Eleanor, raising Sarah, and summer sailing.",
    era_start_year: 1974,
    era_end_year: 2005,
    display_order: 3,
    created_at: "2026-01-16T09:10:00Z"
  },
  {
    id: "time-4",
    patient_id: "patient-arthur-001",
    title: "Golden Years & Grandchildren",
    description: "Woodworking, gardening, and peaceful days with family.",
    era_start_year: 2006,
    era_end_year: 2026,
    display_order: 4,
    created_at: "2026-01-16T09:15:00Z"
  }
];

export const MOCK_MEMORIES: MemoryItem[] = [
  {
    id: "mem-01",
    patient_id: "patient-arthur-001",
    timeline_id: "time-3",
    title: "Summer Afternoon on Lake Tahoe",
    description: "Our wooden rowboat trip during the July heatwave. Sarah caught her very first sunfish.",
    media_type: "photo",
    media_url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    thumbnail_url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80",
    storage_path: "memories/lake-tahoe-1982.webp",
    audio_narration_url: "/audio/family-greeting-demo.mp3",
    narrative_caption: "July 1982. You and Eleanor packed a wicker picnic basket. Sarah wore her red sunhat.",
    event_date: "1982-07-18",
    event_location: "Lake Tahoe, California",
    sentiment: "joyful",
    is_featured: true,
    priority_weight: 10,
    is_distressing: false,
    view_count: 14,
    tags: ["Family", "Travel", "Summer", "Boating"],
    created_at: "2026-01-17T11:00:00Z",
    updated_at: "2026-11-05T12:00:00Z",
    linked_entities: [MOCK_ENTITIES[0]]
  },
  {
    id: "mem-02",
    patient_id: "patient-arthur-001",
    timeline_id: "time-4",
    title: "Planting Sunflowers with Maya",
    description: "Maya insisted on planting giant mammoth sunflowers along the cedar fence.",
    media_type: "photo",
    media_url: "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=1200&q=80",
    thumbnail_url: "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=400&q=80",
    storage_path: "memories/sunflowers-maya.webp",
    audio_narration_url: "/audio/maya-sunflowers.mp3",
    narrative_caption: "Spring 2021. Maya got yellow pollen all over her nose. You both laughed for hours.",
    event_date: "2021-05-14",
    event_location: "Backyard Garden, Vermont",
    sentiment: "comforting",
    is_featured: true,
    priority_weight: 9,
    is_distressing: false,
    view_count: 22,
    tags: ["Maya", "Garden", "Spring"],
    created_at: "2026-01-18T14:30:00Z",
    updated_at: "2026-11-05T12:00:00Z",
    linked_entities: [MOCK_ENTITIES[1]]
  },
  {
    id: "mem-03",
    patient_id: "patient-arthur-001",
    timeline_id: "time-2",
    title: "Commissioning Day in Newport",
    description: "Your naval officer commissioning ceremony with your parents standing proud.",
    media_type: "photo",
    media_url: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=1200&q=80",
    thumbnail_url: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=400&q=80",
    storage_path: "memories/commissioning-1970.webp",
    audio_narration_url: null,
    narrative_caption: "June 1970. Your father handed you his gold Omega watch that morning.",
    event_date: "1970-06-12",
    event_location: "Naval Station Newport, Rhode Island",
    sentiment: "proud",
    is_featured: false,
    priority_weight: 5,
    is_distressing: false,
    view_count: 8,
    tags: ["Military", "Milestones", "Father"],
    created_at: "2026-01-20T16:00:00Z",
    updated_at: "2026-11-05T12:00:00Z",
    linked_entities: [MOCK_ENTITIES[2]]
  }
];

export const MOCK_REMINDERS: Reminder[] = [
  {
    id: "rem-1",
    patient_id: "patient-arthur-001",
    associated_memory_id: "mem-01",
    title: "Morning Earl Grey Tea & Fresh Air",
    prompt_message: "Good morning Arthur! It's time for warm Earl Grey tea on the veranda.",
    scheduled_time: "08:30:00",
    recurrence_days: [0, 1, 2, 3, 4, 5, 6],
    is_active: true,
    created_at: "2026-01-22T08:00:00Z"
  },
  {
    id: "rem-2",
    patient_id: "patient-arthur-001",
    associated_memory_id: "mem-02",
    title: "Sunday Call with Sarah & Maya",
    prompt_message: "Sarah and Maya will be calling at 2:00 PM today!",
    scheduled_time: "14:00:00",
    recurrence_days: [0],
    is_active: true,
    created_at: "2026-01-22T08:15:00Z"
  }
];

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    user_id: "user-sarah-caregiver",
    patient_id: "patient-arthur-001",
    priority: "normal",
    title: "Unrecognized Visitor Scanned",
    message: "A visitor face was presented to Arthur's tablet at 11:20 AM. Click to review and enroll.",
    category: "unrecognized_scan",
    action_url: "/caregiver/entities/enroll",
    snapshot_thumbnail_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
    is_read: false,
    created_at: "2026-11-05T11:20:00Z"
  },
  {
    id: "notif-2",
    user_id: "user-sarah-caregiver",
    patient_id: "patient-arthur-001",
    priority: "low",
    title: "High Engagement Recorded",
    message: "Arthur spent 14 minutes enjoying the 'Planting Sunflowers' memory this morning.",
    category: "system",
    is_read: true,
    created_at: "2026-11-05T09:45:00Z"
  }
];
