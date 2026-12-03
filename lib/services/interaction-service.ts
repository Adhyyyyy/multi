export interface RecordInteractionPayload {
  patientId: string;
  memoryId?: string | null;
  triggeredByEntityId?: string | null;
  interactionType: "face_scan" | "voice_query" | "touch_tap" | "scheduled_prompt";
  durationSeconds?: number;
  voiceAudioPlayed?: boolean;
  patientResponseTranscript?: string | null;
  perceivedEngagementScore?: number;
}

/**
 * Records a patient interaction event via /api/interactions (FR-REC-03, FR-CGD-02).
 */
export async function recordPatientInteraction(
  payload: RecordInteractionPayload
): Promise<void> {
  try {
    await fetch("/api/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn("[InteractionService] Could not log telemetry:", err);
  }
}

