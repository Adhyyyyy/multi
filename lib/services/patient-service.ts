import { createClient } from "@/lib/supabase/client";
import { PatientProfile } from "@/types/database";
import { MOCK_PATIENT } from "@/lib/mock-data";

/**
 * Fetches the active patient profile.
 * Falls back to MOCK_PATIENT if database table is empty or uninitialized.
 */
export async function getActivePatient(): Promise<PatientProfile> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('patient_profiles')
      .select('*')
      .eq('is_active', true)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return MOCK_PATIENT;
    }

    return data as PatientProfile;
  } catch (err) {
    console.warn('[PatientService] Error fetching patient profile, using mock fallback:', err);
    return MOCK_PATIENT;
  }
}

