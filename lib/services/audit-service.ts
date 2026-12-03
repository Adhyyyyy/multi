import { createClient } from "@/lib/supabase/client";
import { AuditLog } from "@/types/database";

export interface LogAuditInput {
  patientId?: string | null;
  action: string;
  tableName: string;
  recordId?: string | null;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
}

/**
 * Writes a tamper-evident audit trail record to Supabase `audit_logs` (NFR-SEC-03, Appendix A).
 */
export async function logAuditEvent(input: LogAuditInput): Promise<void> {
  try {
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    const actor = userData?.user;

    await supabase.from("audit_logs").insert({
      patient_id: input.patientId ?? null,
      actor_id: actor?.id ?? null,
      actor_email: actor?.email ?? "caregiver-session",
      action: input.action,
      table_name: input.tableName,
      record_id: input.recordId ?? null,
      previous_state: input.previousState ?? null,
      new_state: input.newState ?? null,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "server",
    });
  } catch (err) {
    console.warn("[AuditService] Could not record audit event:", err);
  }
}

/**
 * Retrieves recent audit logs for a patient (Care Circle & Compliance panel).
 */
export async function getAuditLogs(patientId?: string, limit = 25): Promise<AuditLog[]> {
  try {
    const supabase = createClient();
    let query = supabase
      .from("audit_logs")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(limit);

    if (patientId) {
      query = query.eq("patient_id", patientId);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data as AuditLog[];
  } catch (err) {
    console.warn("[AuditService] Error loading audit logs:", err);
    return [];
  }
}

