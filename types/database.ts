export type UserRole = 'administrator' | 'caregiver' | 'healthcare_provider' | 'patient';
export type CarePermission = 'primary_admin' | 'editor' | 'viewer_healthcare';
export type EntityType = 'person_face' | 'personal_object' | 'photograph_heirloom';
export type MediaType = 'photo' | 'video' | 'audio_voice_note' | 'text_narrative';
export type SentimentType = 'joyful' | 'comforting' | 'nostalgic' | 'proud' | 'neutral';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone_number?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PatientProfile {
  id: string;
  first_name: string;
  last_name: string;
  preferred_name?: string | null;
  date_of_birth?: string | null;
  diagnosis_stage?: string | null;
  notes?: string | null;
  room_number?: string | null;
  device_passcode?: string | null;
  kiosk_device_token?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaregiverPatient {
  id: string;
  caregiver_id: string;
  patient_id: string;
  permission: CarePermission;
  relationship_to_patient: string;
  is_primary_contact: boolean;
  created_at: string;
}

export interface ConsentRecord {
  id: string;
  patient_id: string;
  consenting_user_id: string;
  legal_relationship: string;
  consent_version: string;
  facial_biometrics_permitted: boolean;
  voice_recording_permitted: boolean;
  media_analysis_permitted: boolean;
  consent_signed_at: string;
  revoked_at?: string | null;
  ip_address?: string | null;
  document_signature_url?: string | null;
}

export interface EntityItem {
  id: string;
  patient_id: string;
  entity_type: EntityType;
  name: string;
  relationship_label?: string | null;
  biographical_summary?: string | null;
  preferred_prompt_text?: string | null;
  face_descriptor?: number[] | null;
  is_active: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  reference_images?: ReferenceImage[];
}

export interface ReferenceImage {
  id: string;
  entity_id: string;
  image_url: string;
  storage_path: string;
  is_primary_thumbnail: boolean;
  bounding_box?: { x: number; y: number; width: number; height: number } | null;
  extracted_embedding?: number[] | null;
  created_at: string;
}

export interface Timeline {
  id: string;
  patient_id: string;
  title: string;
  description?: string | null;
  era_start_year?: number | null;
  era_end_year?: number | null;
  display_order: number;
  created_at: string;
}

export interface MemoryItem {
  id: string;
  patient_id: string;
  timeline_id?: string | null;
  title: string;
  description: string;
  media_type: MediaType;
  media_url: string;
  thumbnail_url?: string | null;
  storage_path: string;
  audio_narration_url?: string | null;
  narrative_caption?: string | null;
  event_date?: string | null;
  event_location?: string | null;
  sentiment: SentimentType;
  is_featured: boolean;
  priority_weight: number;
  is_distressing: boolean;
  view_count: number;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  linked_entities?: EntityItem[];
  tags?: string[];
}

export interface EntityMemory {
  id: string;
  entity_id: string;
  memory_id: string;
  significance_notes?: string | null;
  created_at: string;
}

export interface MemoryTag {
  id: string;
  patient_id: string;
  name: string;
  color_hex?: string | null;
}

export interface Reminder {
  id: string;
  patient_id: string;
  associated_memory_id?: string | null;
  title: string;
  prompt_message: string;
  scheduled_time: string;
  recurrence_days: number[];
  is_active: boolean;
  created_by?: string | null;
  created_at: string;
}

export interface InteractionHistory {
  id: string;
  patient_id: string;
  memory_id?: string | null;
  triggered_by_entity_id?: string | null;
  interaction_type: 'face_scan' | 'voice_query' | 'touch_tap' | 'scheduled_prompt';
  duration_seconds: number;
  voice_audio_played: boolean;
  patient_response_transcript?: string | null;
  perceived_engagement_score?: number | null;
  recorded_at: string;
}

export interface RecommendationHistory {
  id: string;
  patient_id: string;
  recommended_memory_id: string;
  score_breakdown: Record<string, number>;
  context_time_of_day: 'morning' | 'afternoon' | 'evening';
  was_viewed: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  patient_id?: string | null;
  priority: NotificationPriority;
  title: string;
  message: string;
  category: 'unrecognized_scan' | 'inactivity_alert' | 'routine_missed' | 'system';
  action_url?: string | null;
  snapshot_thumbnail_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  patient_id?: string | null;
  actor_id?: string | null;
  action: string;
  table_name: string;
  record_id?: string | null;
  previous_state?: Record<string, unknown> | null;
  new_state?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  timestamp: string;
}

