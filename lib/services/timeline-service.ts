import { createClient } from "@/lib/supabase/client";
import { Timeline } from "@/types/database";
import { MOCK_TIMELINES } from "@/lib/mock-data";
import { logAuditEvent } from "@/lib/services/audit-service";

/**
 * Fetches all timeline eras for a patient.
 * Falls back to MOCK_TIMELINES if table is empty or uninitialized.
 */
export async function getTimelines(patientId?: string): Promise<Timeline[]> {
  try {
    const supabase = createClient();
    let query = supabase
      .from("timelines")
      .select("*")
      .order("display_order", { ascending: true });

    if (patientId) {
      query = query.eq("patient_id", patientId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return MOCK_TIMELINES;
    }

    return data as Timeline[];
  } catch (err) {
    console.warn("[TimelineService] Error fetching timelines, using mock fallback:", err);
    return MOCK_TIMELINES;
  }
}

/**
 * Creates a new chronological life chapter / timeline era (FR-MCM-02).
 */
export async function createTimeline(payload: {
  patient_id: string;
  title: string;
  description?: string;
  era_start_year?: number | null;
  era_end_year?: number | null;
  display_order?: number;
}): Promise<Timeline | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("timelines")
      .insert({
        patient_id: payload.patient_id,
        title: payload.title,
        description: payload.description || null,
        era_start_year: payload.era_start_year ?? null,
        era_end_year: payload.era_end_year ?? null,
        display_order: payload.display_order ?? 10,
      })
      .select()
      .single();

    if (error || !data) {
      console.error("[TimelineService] Error creating timeline:", error?.message);
      return null;
    }

    await logAuditEvent({
      patientId: payload.patient_id,
      action: "CREATE_TIMELINE",
      tableName: "timelines",
      recordId: data.id,
      newState: { title: payload.title },
    });

    return data as Timeline;
  } catch (err) {
    console.error("[TimelineService] Exception creating timeline:", err);
    return null;
  }
}
