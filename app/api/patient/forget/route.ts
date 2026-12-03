import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

/**
 * Permanently erases a patient's profile, media storage objects, biometrics, and memories
 * in compliance with NFR-SEC-05 ("Right to be Forgotten").
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { patientId } = body;

    if (!patientId) {
      return NextResponse.json(
        { success: false, error: "Missing patientId" },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    // 1. Delete uploaded storage files in both buckets
    for (const bucket of ["patient-media-photos", "patient-media-audio"] as const) {
      const { data: files } = await supabase.storage.from(bucket).list(patientId);
      if (files && files.length > 0) {
        const paths = files.map((f) => `${patientId}/${f.name}`);
        await supabase.storage.from(bucket).remove(paths);
      }
    }

    // 2. Record audit log before cascading deletion
    await supabase.from("audit_logs").insert({
      patient_id: null,
      action: "DELETE_PATIENT_RIGHT_TO_BE_FORGOTTEN",
      table_name: "patient_profiles",
      record_id: patientId,
      new_state: { erased_at: new Date().toISOString() },
    });

    // 3. Cascade delete patient profile
    const { error } = await supabase
      .from("patient_profiles")
      .delete()
      .eq("id", patientId);

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: (err as Error)?.message || "Erasure failed" },
      { status: 500 }
    );
  }
}

