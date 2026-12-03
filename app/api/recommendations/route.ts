import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getMemories } from "@/lib/services/memory-service";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const timeOfDay = searchParams.get("timeOfDay") || "morning";
  const entityId = searchParams.get("entityId");
  const patientId = searchParams.get("patientId") || undefined;

  const allMemories = await getMemories(patientId, { includeDistressing: false });

  // Strict safety filter (NFR-SAF-01)
  const candidates = allMemories.filter((m) => !m.is_distressing);

  // Pull recent interaction history for adaptive scoring (FR-REC-03)
  let recentInteractions: Array<{
    memory_id: string | null;
    duration_seconds: number;
    voice_audio_played: boolean;
    perceived_engagement_score: number | null;
    recorded_at: string;
  }> = [];

  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { data } = await supabase
      .from("interaction_history")
      .select("memory_id, duration_seconds, voice_audio_played, perceived_engagement_score, recorded_at")
      .order("recorded_at", { ascending: false })
      .limit(50);

    if (data) recentInteractions = data;
  } catch {
    // Continue gracefully without telemetry
  }

  const nowMs = Date.now();

  const scored = candidates.map((memory) => {
    const caregiverPin = memory.is_featured ? 50 : 0;
    const priorityBoost = (memory.priority_weight || 0) * 2;
    const entityMatch =
      entityId && memory.linked_entities?.some((e) => e.id === entityId) ? 40 : 0;

    let timeScore = 0;
    if (timeOfDay === "morning" && (memory.sentiment === "comforting" || memory.sentiment === "joyful")) {
      timeScore = 15;
    } else if (timeOfDay === "afternoon" && (memory.sentiment === "proud" || memory.sentiment === "joyful")) {
      timeScore = 15;
    } else if (timeOfDay === "evening" && (memory.sentiment === "nostalgic" || memory.sentiment === "comforting")) {
      timeScore = 15;
    }

    // Adaptive history boost from past engagement
    const memoryInteractions = recentInteractions.filter((i) => i.memory_id === memory.id);
    const engagementBoost = Math.min(
      25,
      memoryInteractions.reduce((acc, item) => {
        const audioBonus = item.voice_audio_played ? 3 : 1;
        const scoreBonus = item.perceived_engagement_score || 3;
        return acc + audioBonus + scoreBonus;
      }, 0)
    );

    // Slight recency penalty if shown within the last 30 minutes so deck rotates smoothly
    const viewedVeryRecently = memoryInteractions.some(
      (i) => nowMs - new Date(i.recorded_at).getTime() < 30 * 60 * 1000
    );
    const noveltyAdjustment = viewedVeryRecently ? -10 : 5;

    const totalScore =
      caregiverPin + priorityBoost + entityMatch + timeScore + engagementBoost + noveltyAdjustment;

    return {
      ...memory,
      recommendationScore: totalScore,
      scoreBreakdown: {
        caregiverPin,
        priorityBoost,
        entityMatch,
        timeScore,
        engagementBoost,
        noveltyAdjustment,
      },
    };
  });

  scored.sort((a, b) => b.recommendationScore - a.recommendationScore);

  // Log top recommendation event for traceability (non-blocking)
  if (scored.length > 0 && scored[0].id.length === 36) {
    try {
      const cookieStore = await cookies();
      const supabase = createClient(cookieStore);
      await supabase.from("recommendation_history").insert({
        patient_id: scored[0].patient_id,
        recommended_memory_id: scored[0].id,
        memory_id: scored[0].id,
        score_assigned: scored[0].recommendationScore,
        score_breakdown: scored[0].scoreBreakdown,
        context_time_of_day: timeOfDay,
        was_viewed: false,
      });
    } catch {
      // Non-blocking history write
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      timeOfDay,
      total: scored.length,
      recommendations: scored,
    },
  });
}
