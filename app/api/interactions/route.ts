import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get("patientId");
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    let intQuery = supabase
      .from("interaction_history")
      .select("*")
      .order("recorded_at", { ascending: false })
      .limit(200);

    if (patientId) {
      intQuery = intQuery.eq("patient_id", patientId);
    }

    const { data: interactions, error } = await intQuery;

    if (error) {
      return NextResponse.json({
        success: true,
        data: { interactions: [], total: 0 },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        interactions: interactions || [],
        total: interactions?.length || 0,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: (err as Error)?.message || "Failed to fetch interactions" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    const {
      patientId,
      memoryId,
      triggeredByEntityId,
      interactionType,
      durationSeconds = 0,
      voiceAudioPlayed = false,
      patientResponseTranscript = null,
      perceivedEngagementScore = 4,
    } = body;

    const { data, error } = await supabase
      .from("interaction_history")
      .insert({
        patient_id: patientId || "a1111111-1111-1111-1111-111111111111",
        memory_id: memoryId || null,
        triggered_by_entity_id: triggeredByEntityId || null,
        interaction_type: interactionType || "touch_tap",
        duration_seconds: durationSeconds,
        voice_audio_played: voiceAudioPlayed,
        patient_response_transcript: patientResponseTranscript,
        perceived_engagement_score: perceivedEngagementScore,
      })
      .select()
      .single();

    if (memoryId) {
      try {
        await supabase.rpc("increment_memory_view", { m_id: memoryId });
      } catch {
        // Ignore if RPC not yet applied
      }
    }

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: (err as Error)?.message || "Failed to record interaction" },
      { status: 500 }
    );
  }
}

