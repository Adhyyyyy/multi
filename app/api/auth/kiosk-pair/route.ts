import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { MOCK_PATIENT } from "@/lib/mock-data";

/**
 * Validates a dedicated room tablet's kiosk device token against `patient_profiles` (FR-AUT-02).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = String(body?.kioskToken || "").trim();

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Kiosk device token is required." },
        { status: 400 }
      );
    }

    let matchedPatient: {
      id: string;
      first_name: string;
      last_name: string;
      room_number?: string | null;
    } | null = null;

    try {
      const cookieStore = await cookies();
      const supabase = createClient(cookieStore);

      const { data: patient, error } = await supabase
        .from("patient_profiles")
        .select("id, first_name, last_name, preferred_name, room_number, kiosk_device_token")
        .eq("kiosk_device_token", token)
        .eq("is_active", true)
        .maybeSingle();

      if (!error && patient) {
        matchedPatient = patient;
      } else if (error && token === MOCK_PATIENT.kiosk_device_token) {
        // Offline / unreachable Supabase fallback for seeded academic kiosk token
        matchedPatient = MOCK_PATIENT;
      }
    } catch {
      if (token === MOCK_PATIENT.kiosk_device_token) {
        matchedPatient = MOCK_PATIENT;
      }
    }

    if (!matchedPatient) {
      return NextResponse.json(
        { success: false, error: "Unrecognized or inactive kiosk device token." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      success: true,
      data: {
        patientId: matchedPatient.id,
        patientName: `${matchedPatient.first_name} ${matchedPatient.last_name}`,
        roomNumber: matchedPatient.room_number || "Room 204-B",
      },
    });

    res.cookies.set("echomind_kiosk_patient", matchedPatient.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return res;
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: (err as Error)?.message || "Pairing failed" },
      { status: 500 }
    );
  }
}
