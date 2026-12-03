import { createClient } from "@/lib/supabase/client";
import { EntityItem, MemoryItem } from "@/types/database";
import { MOCK_MEMORIES } from "@/lib/mock-data";
import { logAuditEvent } from "@/lib/services/audit-service";

interface RawMemoryRow extends MemoryItem {
  entity_memories?: Array<{ entity: EntityItem | null }>;
  memory_item_tags?: Array<{ tag: { id: string; name: string } | null }>;
}

function normalizeMemoryRow(row: RawMemoryRow): MemoryItem {
  const linkedEntities = (row.entity_memories || [])
    .map((em) => em.entity)
    .filter((e): e is EntityItem => Boolean(e));

  const tags = (row.memory_item_tags || [])
    .map((mt) => mt.tag?.name)
    .filter((t): t is string => Boolean(t));

  const { entity_memories: _em, memory_item_tags: _mit, ...rest } = row;
  void _em;
  void _mit;

  return {
    ...rest,
    linked_entities: linkedEntities,
    tags,
  };
}

/**
 * Fetches all memories for a given patient with joined entities and tags.
 * Enforces NFR-SAF-01 by excluding distressing memories unless explicitly requested by caregiver UI.
 */
export async function getMemories(
  patientId?: string,
  options: { includeDistressing?: boolean } = {}
): Promise<MemoryItem[]> {
  const { includeDistressing = false } = options;

  try {
    const supabase = createClient();
    let query = supabase
      .from("memory_items")
      .select(
        "*, entity_memories(entity:entities(*)), memory_item_tags(tag:memory_tags(id, name))"
      )
      .is("deleted_at", null)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (!includeDistressing) {
      query = query.eq("is_distressing", false);
    }

    if (patientId) {
      query = query.eq("patient_id", patientId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return includeDistressing
        ? MOCK_MEMORIES
        : MOCK_MEMORIES.filter((m) => !m.is_distressing);
    }

    return (data as RawMemoryRow[]).map(normalizeMemoryRow);
  } catch (err) {
    console.warn("[MemoryService] Error fetching memories, using mock fallback:", err);
    return includeDistressing
      ? MOCK_MEMORIES
      : MOCK_MEMORIES.filter((m) => !m.is_distressing);
  }
}

async function syncEntityLinks(memoryId: string, entityIds: string[]) {
  const supabase = createClient();
  await supabase.from("entity_memories").delete().eq("memory_id", memoryId);

  const uniqueIds = Array.from(new Set(entityIds.filter(Boolean)));
  if (uniqueIds.length === 0) return;

  await supabase.from("entity_memories").insert(
    uniqueIds.map((entityId) => ({
      memory_id: memoryId,
      entity_id: entityId,
    }))
  );
}

async function syncMemoryTags(patientId: string, memoryId: string, tagNames: string[]) {
  const supabase = createClient();
  await supabase.from("memory_item_tags").delete().eq("memory_id", memoryId);

  const cleaned = Array.from(
    new Set(tagNames.map((t) => t.trim()).filter((t) => t.length > 0))
  );
  if (cleaned.length === 0) return;

  for (const name of cleaned) {
    const { data: existing } = await supabase
      .from("memory_tags")
      .select("id")
      .eq("patient_id", patientId)
      .eq("name", name)
      .maybeSingle();

    let tagId = existing?.id as string | undefined;

    if (!tagId) {
      const { data: inserted } = await supabase
        .from("memory_tags")
        .insert({ patient_id: patientId, name })
        .select("id")
        .single();
      tagId = inserted?.id;
    }

    if (tagId) {
      await supabase
        .from("memory_item_tags")
        .insert({ memory_id: memoryId, tag_id: tagId });
    }
  }
}

/**
 * Inserts a new autobiographical memory into Supabase along with entity links & tags.
 */
export async function createMemory(
  payload: Partial<MemoryItem>,
  linkedEntityIds: string[] = [],
  tagNames: string[] = []
): Promise<MemoryItem | null> {
  try {
    const supabase = createClient();
    const {
      linked_entities: _le,
      tags: _t,
      ...dbFields
    } = payload;
    void _le;
    void _t;

    const { data, error } = await supabase
      .from("memory_items")
      .insert({
        ...dbFields,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error || !data) {
      console.error("[MemoryService] Error creating memory in Supabase:", error?.message);
      return null;
    }

    if (linkedEntityIds.length > 0) {
      await syncEntityLinks(data.id, linkedEntityIds);
    }

    if (tagNames.length > 0 && data.patient_id) {
      await syncMemoryTags(data.patient_id, data.id, tagNames);
    }

    await logAuditEvent({
      patientId: data.patient_id,
      action: "CREATE_MEMORY",
      tableName: "memory_items",
      recordId: data.id,
      newState: { title: data.title, media_type: data.media_type },
    });

    return data as MemoryItem;
  } catch (err) {
    console.error("[MemoryService] Exception during memory creation:", err);
    return null;
  }
}

/**
 * Updates memory metadata, linked entities, and tags (FR-MCM-03, FR-MCM-04).
 */
export async function updateMemory(
  id: string,
  updates: Partial<MemoryItem>,
  linkedEntityIds?: string[],
  tagNames?: string[]
): Promise<MemoryItem | null> {
  try {
    const supabase = createClient();
    const {
      linked_entities: _le,
      tags: _t,
      id: _id,
      ...dbFields
    } = updates;
    void _le;
    void _t;
    void _id;

    const { data, error } = await supabase
      .from("memory_items")
      .update({
        ...dbFields,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !data) {
      console.error("[MemoryService] Error updating memory:", error?.message);
      return null;
    }

    if (linkedEntityIds !== undefined) {
      await syncEntityLinks(id, linkedEntityIds);
    }

    if (tagNames !== undefined && data.patient_id) {
      await syncMemoryTags(data.patient_id, id, tagNames);
    }

    await logAuditEvent({
      patientId: data.patient_id,
      action: "EDIT_METADATA",
      tableName: "memory_items",
      recordId: id,
      newState: dbFields as Record<string, unknown>,
    });

    return data as MemoryItem;
  } catch (err) {
    console.error("[MemoryService] Exception updating memory:", err);
    return null;
  }
}

/**
 * Soft-deletes a memory item by setting deleted_at (FR-MCM-04).
 */
export async function softDeleteMemory(id: string, patientId?: string): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("memory_items")
      .update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", id);

    if (!error) {
      await logAuditEvent({
        patientId,
        action: "DELETE_MEMORY",
        tableName: "memory_items",
        recordId: id,
      });
    }

    return !error;
  } catch (err) {
    console.warn("[MemoryService] Error soft-deleting memory:", err);
    return false;
  }
}

/**
 * Restores a soft-deleted memory item (Undo action, FR-MCM-04).
 */
export async function restoreMemory(id: string, patientId?: string): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("memory_items")
      .update({ deleted_at: null, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (!error) {
      await logAuditEvent({
        patientId,
        action: "RESTORE_MEMORY",
        tableName: "memory_items",
        recordId: id,
      });
    }

    return !error;
  } catch (err) {
    console.warn("[MemoryService] Error restoring memory:", err);
    return false;
  }
}

/**
 * Toggles the priority pinning (featured) flag on a memory item (FR-REC-04).
 */
export async function toggleMemoryFeatured(id: string, isFeatured: boolean, patientId?: string): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("memory_items")
      .update({ is_featured: isFeatured, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (!error) {
      await logAuditEvent({
        patientId,
        action: "TOGGLE_FEATURED",
        tableName: "memory_items",
        recordId: id,
        newState: { is_featured: isFeatured },
      });
    }

    return !error;
  } catch (err) {
    console.warn("[MemoryService] Error toggling featured status:", err);
    return false;
  }
}

/**
 * Toggles distress suppression flag on a memory item (NFR-SAF-01).
 */
export async function toggleMemoryDistressing(id: string, isDistressing: boolean, patientId?: string): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from("memory_items")
      .update({ is_distressing: isDistressing, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (!error) {
      await logAuditEvent({
        patientId,
        action: "TOGGLE_DISTRESS_FLAG",
        tableName: "memory_items",
        recordId: id,
        newState: { is_distressing: isDistressing },
      });
    }

    return !error;
  } catch (err) {
    console.warn("[MemoryService] Error toggling distressing status:", err);
    return false;
  }
}
