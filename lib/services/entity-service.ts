import { createClient } from "@/lib/supabase/client";
import { EntityItem } from "@/types/database";
import { MOCK_ENTITIES } from "@/lib/mock-data";
import { logAuditEvent } from "@/lib/services/audit-service";

/**
 * Fetches enrolled entities (loved ones & heirloom objects) with reference images.
 * Falls back to MOCK_ENTITIES if database is empty or uninitialized.
 */
export async function getEntities(patientId?: string): Promise<EntityItem[]> {
  try {
    const supabase = createClient();
    let query = supabase
      .from("entities")
      .select("*, reference_images(*)")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (patientId) {
      query = query.eq("patient_id", patientId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return MOCK_ENTITIES;
    }

    return data as EntityItem[];
  } catch (err) {
    console.warn("[EntityService] Error fetching entities, using mock fallback:", err);
    return MOCK_ENTITIES;
  }
}

/**
 * Creates an entity record, links reference images, records informed consent (NFR-SEC-02), and audits.
 */
export async function createEntity(
  entity: Partial<EntityItem>,
  referenceImageUrls: string | string[] = [],
  consentInfo?: { consentingName: string; legalRelationship: string }
): Promise<EntityItem | null> {
  try {
    const supabase = createClient();
    const { reference_images: _ri, ...dbEntity } = entity;
    void _ri;

    const { data: entityData, error: entityError } = await supabase
      .from("entities")
      .insert({
        ...dbEntity,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (entityError || !entityData) {
      console.error("[EntityService] Error inserting entity:", entityError?.message);
      return null;
    }

    const urls = Array.isArray(referenceImageUrls)
      ? referenceImageUrls.filter(Boolean)
      : referenceImageUrls
      ? [referenceImageUrls]
      : [];

    if (urls.length > 0) {
      await supabase.from("reference_images").insert(
        urls.map((url, idx) => ({
          entity_id: entityData.id,
          image_url: url,
          storage_path: `references/${entityData.id}_${idx}.jpg`,
          is_primary_thumbnail: idx === 0,
          extracted_embedding: entity.face_descriptor || null,
          created_at: new Date().toISOString(),
        }))
      );
    }

    if (consentInfo && entityData.patient_id) {
      await supabase.from("consent_records").insert({
        patient_id: entityData.patient_id,
        consenting_name: consentInfo.consentingName,
        legal_relationship: consentInfo.legalRelationship,
        consent_version: "v1.0-academic",
        facial_biometrics_permitted: true,
        voice_recording_permitted: true,
        media_analysis_permitted: true,
      });
    }

    await logAuditEvent({
      patientId: entityData.patient_id,
      action: "ENROLL_ENTITY",
      tableName: "entities",
      recordId: entityData.id,
      newState: {
        name: entityData.name,
        entity_type: entityData.entity_type,
        has_descriptor: Boolean(entity.face_descriptor?.length),
      },
    });

    return entityData as EntityItem;
  } catch (err) {
    console.error("[EntityService] Exception creating entity:", err);
    return null;
  }
}

/**
 * Updates an entity's 128D face or object embedding vector (e.g. during re-indexing).
 */
export async function updateEntityDescriptor(
  entityId: string,
  descriptor: number[],
  patientId?: string
): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("entities")
      .update({
        face_descriptor: descriptor,
        updated_at: new Date().toISOString(),
      })
      .eq("id", entityId);

    if (!error) {
      await logAuditEvent({
        patientId,
        action: "UPDATE_ENTITY_DESCRIPTOR",
        tableName: "entities",
        recordId: entityId,
        newState: { descriptor_length: descriptor.length },
      });
    }

    return !error;
  } catch (err) {
    console.warn("[EntityService] Error updating descriptor:", err);
    return false;
  }
}
