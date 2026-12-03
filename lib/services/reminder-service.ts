import { createClient } from "@/lib/supabase/client";
import { Reminder } from "@/types/database";
import { MOCK_REMINDERS } from "@/lib/mock-data";
import { logAuditEvent } from "@/lib/services/audit-service";

/**
 * Fetches reminders and scheduled routine prompts for a patient.
 * Falls back to MOCK_REMINDERS if table is empty or uninitialized.
 */
export async function getReminders(patientId?: string): Promise<Reminder[]> {
  try {
    const supabase = createClient();
    let query = supabase
      .from("reminders")
      .select("*")
      .order("scheduled_time", { ascending: true });

    if (patientId) {
      query = query.eq("patient_id", patientId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return MOCK_REMINDERS;
    }

    return data as Reminder[];
  } catch (err) {
    console.warn("[ReminderService] Error fetching reminders, using mock fallback:", err);
    return MOCK_REMINDERS;
  }
}

/**
 * Creates a scheduled daily routine prompt in Supabase (FR-CGD-03).
 */
export async function createReminder(payload: {
  patient_id: string;
  title: string;
  prompt_message: string;
  scheduled_time: string;
  associated_memory_id?: string | null;
  recurrence_days?: number[];
}): Promise<Reminder | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("reminders")
      .insert({
        patient_id: payload.patient_id,
        title: payload.title,
        prompt_message: payload.prompt_message,
        scheduled_time: payload.scheduled_time,
        associated_memory_id: payload.associated_memory_id || null,
        recurrence_days: payload.recurrence_days || [0, 1, 2, 3, 4, 5, 6],
        is_active: true,
      })
      .select()
      .single();

    if (error || !data) {
      console.error("[ReminderService] Error creating reminder:", error?.message);
      return null;
    }

    await logAuditEvent({
      patientId: payload.patient_id,
      action: "CREATE_REMINDER",
      tableName: "reminders",
      recordId: data.id,
      newState: { title: payload.title, scheduled_time: payload.scheduled_time },
    });

    return data as Reminder;
  } catch (err) {
    console.error("[ReminderService] Exception creating reminder:", err);
    return null;
  }
}

/**
 * Toggles a reminder's active status.
 */
export async function toggleReminderActive(id: string, isActive: boolean): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("reminders")
      .update({ is_active: isActive })
      .eq("id", id);

    return !error;
  } catch (err) {
    console.warn("[ReminderService] Error toggling reminder status:", err);
    return false;
  }
}

/**
 * Deletes a reminder from Supabase (FR-CGD-03).
 */
export async function deleteReminder(id: string, patientId?: string): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase.from("reminders").delete().eq("id", id);

    if (!error) {
      await logAuditEvent({
        patientId,
        action: "DELETE_REMINDER",
        tableName: "reminders",
        recordId: id,
      });
    }

    return !error;
  } catch (err) {
    console.warn("[ReminderService] Error deleting reminder:", err);
    return false;
  }
}
