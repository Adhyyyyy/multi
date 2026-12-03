import { NextRequest, NextResponse } from "next/server";
import { getMemories, createMemory } from "@/lib/services/memory-service";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patientId") || undefined;
  const entityId = searchParams.get("entityId");
  const query = searchParams.get("query")?.toLowerCase();

  let results = await getMemories(patientId);

  if (entityId) {
    results = results.filter((m) =>
      m.linked_entities?.some((e) => e.id === entityId)
    );
  }

  if (query) {
    results = results.filter(
      (m) =>
        m.title.toLowerCase().includes(query) ||
        m.description.toLowerCase().includes(query) ||
        (m.event_location && m.event_location.toLowerCase().includes(query))
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      total: results.length,
      items: results,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await createMemory({
      patient_id: body.patientId || "a1111111-1111-1111-1111-111111111111",
      timeline_id: body.timelineId || null,
      title: body.title,
      description: body.description || body.title,
      media_type: body.mediaType || "photo",
      media_url: body.mediaUrl || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      storage_path: body.storagePath || "memories/upload.webp",
      audio_narration_url: body.audioNarrationUrl || null,
      narrative_caption: body.narrativeCaption || body.description,
      event_date: body.eventDate || null,
      event_location: body.eventLocation || null,
      sentiment: body.sentiment || "comforting",
      is_featured: !!body.isFeatured,
      priority_weight: body.isFeatured ? 10 : 0,
      is_distressing: false,
    });

    return NextResponse.json({
      success: true,
      data: created,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: (error as Error)?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
