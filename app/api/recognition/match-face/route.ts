import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { findBestFaceMatch } from "@/lib/ai/face-recognition";
import { getEntities } from "@/lib/services/entity-service";
import { getMemories } from "@/lib/services/memory-service";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      faceDescriptor,
      mode = "face",
      snapshotUrl,
      patientId,
    } = body;

    if (!faceDescriptor || !Array.isArray(faceDescriptor)) {
      return NextResponse.json(
        { success: false, error: "Missing or invalid faceDescriptor array" },
        { status: 400 }
      );
    }

    const [entities, memories] = await Promise.all([
      getEntities(patientId),
      getMemories(patientId, { includeDistressing: false }),
    ]);

    const matchMode = mode === "object" ? "object" : "face";
    const matchResult = findBestFaceMatch(faceDescriptor, entities, undefined, matchMode);

    if (matchResult.matched && matchResult.entityId) {
      const matchedEntity = entities.find((e) => e.id === matchResult.entityId);
      const associatedMemories = memories.filter((m) =>
        m.linked_entities?.some((e) => e.id === matchResult.entityId)
      );

      // Log successful recognition interaction (FR-REC-03)
      try {
        const cookieStore = await cookies();
        const supabase = createClient(cookieStore);
        await supabase.from("interaction_history").insert({
          patient_id: patientId || matchedEntity?.patient_id || "a1111111-1111-1111-1111-111111111111",
          memory_id: associatedMemories[0]?.id || null,
          triggered_by_entity_id: matchResult.entityId,
          interaction_type: "face_scan",
          duration_seconds: 0,
          voice_audio_played: false,
          perceived_engagement_score: 4,
        });
      } catch {
        // Non-blocking telemetry
      }

      return NextResponse.json({
        success: true,
        data: {
          matched: true,
          confidence: matchResult.confidence,
          distance: matchResult.distance,
          entity: matchedEntity || {
            id: matchResult.entityId,
            name: matchResult.entityName,
            entity_type: matchResult.entityType,
            relationship_label: matchResult.relationshipLabel,
          },
          associatedMemory: associatedMemories[0] || null,
          associatedMemories,
        },
      });
    }

    // Unrecognized face/object detected (FR-FRM-06, FR-CGD-05) -> Log alert into Supabase
    try {
      const cookieStore = await cookies();
      const supabase = createClient(cookieStore);
      const timestampLabel = new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });

      const payload: Record<string, unknown> = {
        patient_id: patientId || "a1111111-1111-1111-1111-111111111111",
        title: matchMode === "object" ? "Unrecognized Object Scanned" : "Unrecognized Visitor Detected",
        message: `Kiosk camera scanned an unrecognized ${matchMode} at ${timestampLabel}. Click to enroll into care circle.`,
        priority: "normal",
        is_read: false,
        unrecognized_image_url: snapshotUrl || null,
        category: "unrecognized_scan",
        action_url: "/caregiver/entities/enroll",
        snapshot_thumbnail_url: snapshotUrl || null,
      };

      const { error: insertErr } = await supabase.from("notifications").insert(payload);
      if (insertErr) {
        // Fallback if migration 002 columns are not yet applied in Supabase
        await supabase.from("notifications").insert({
          patient_id: payload.patient_id,
          title: payload.title,
          message: payload.message,
          priority: "normal",
          is_read: false,
          unrecognized_image_url: snapshotUrl || null,
        });
      }
    } catch (logErr) {
      console.warn("Could not log unrecognized notification:", logErr);
    }

    return NextResponse.json({
      success: true,
      data: {
        matched: false,
        confidence: matchResult.confidence,
        distance: matchResult.distance,
        message: "Unrecognized face or object. Logged to caregiver enrollment queue.",
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: (error as Error)?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
