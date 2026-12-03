import { createClient } from "@/lib/supabase/client";
import { CarePermission, ConsentRecord } from "@/types/database";
import { logAuditEvent } from "@/lib/services/audit-service";

export interface CareCircleMemberRow {
  id: string;
  patient_id: string;
  caregiver_name: string;
  caregiver_email: string;
  relationship_to_patient: string;
  permission: CarePermission;
  is_primary_contact: boolean;
  created_at: string;
}

const FALLBACK_MEMBERS: CareCircleMemberRow[] = [
  {
    id: "11111111-cccc-1111-1111-111111111111",
    patient_id: "a1111111-1111-1111-1111-111111111111",
    caregiver_name: "Sarah Jenkins",
    caregiver_email: "sarah.jenkins@family.echomind.org",
    relationship_to_patient: "Daughter (Primary Guardian)",
    permission: "primary_admin",
    is_primary_contact: true,
    created_at: "2026-01-15T09:00:00Z",
  },
  {
    id: "22222222-cccc-2222-2222-222222222222",
    patient_id: "a1111111-1111-1111-1111-111111111111",
    caregiver_name: "David Pendelton",
    caregiver_email: "david.p@family.echomind.org",
    relationship_to_patient: "Son",
    permission: "editor",
    is_primary_contact: false,
    created_at: "2026-01-16T09:00:00Z",
  },
  {
    id: "33333333-cccc-3333-3333-333333333333",
    patient_id: "a1111111-1111-1111-1111-111111111111",
    caregiver_name: "Nurse Rachel Adams, RN",
    caregiver_email: "rachel.adams@hospicecare.org",
    relationship_to_patient: "Visiting Memory Care Nurse",
    permission: "viewer_healthcare",
    is_primary_contact: false,
    created_at: "2026-01-18T09:00:00Z",
  },
];

export async function getCareCircleMembers(patientId?: string): Promise<CareCircleMemberRow[]> {
  try {
    const supabase = createClient();
    let query = supabase
      .from("caregiver_patients")
      .select("*")
      .order("is_primary_contact", { ascending: false });

    if (patientId) query = query.eq("patient_id", patientId);

    const { data, error } = await query;
    if (error || !data || data.length === 0) return FALLBACK_MEMBERS;
    return data as CareCircleMemberRow[];
  } catch {
    return FALLBACK_MEMBERS;
  }
}

export async function inviteCareCircleMember(payload: {
  patient_id: string;
  caregiver_name: string;
  caregiver_email: string;
  relationship_to_patient: string;
  permission: CarePermission;
}): Promise<CareCircleMemberRow | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("caregiver_patients")
      .insert({
        patient_id: payload.patient_id,
        caregiver_name: payload.caregiver_name,
        caregiver_email: payload.caregiver_email,
        relationship_to_patient: payload.relationship_to_patient,
        permission: payload.permission,
        is_primary_contact: false,
      })
      .select()
      .single();

    if (error || !data) return null;

    await logAuditEvent({
      patientId: payload.patient_id,
      action: "INVITE_CAREGIVER",
      tableName: "caregiver_patients",
      recordId: data.id,
      newState: { email: payload.caregiver_email, permission: payload.permission },
    });

    return data as CareCircleMemberRow;
  } catch {
    return null;
  }
}

export async function getConsentRecords(patientId?: string): Promise<Array<ConsentRecord & { consenting_name?: string }>> {
  try {
    const supabase = createClient();
    let query = supabase
      .from("consent_records")
      .select("*")
      .order("consent_signed_at", { ascending: false });

    if (patientId) query = query.eq("patient_id", patientId);

    const { data, error } = await query;
    if (error || !data) return [];
    return data as Array<ConsentRecord & { consenting_name?: string }>;
  } catch {
    return [];
  }
}

