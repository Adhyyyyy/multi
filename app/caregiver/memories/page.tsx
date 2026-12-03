"use client";

import { useState, useEffect } from "react";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { MOCK_MEMORIES, MOCK_ENTITIES, MOCK_TIMELINES } from "@/lib/mock-data";
import {
  getMemories,
  toggleMemoryFeatured,
  toggleMemoryDistressing,
  updateMemory,
  softDeleteMemory,
  restoreMemory,
} from "@/lib/services/memory-service";
import { getEntities } from "@/lib/services/entity-service";
import { getTimelines } from "@/lib/services/timeline-service";
import { MemoryItem, EntityItem, Timeline, SentimentType } from "@/types/database";
import { 
  Search, 
  Filter, 
  Star, 
  ShieldAlert, 
  Volume2, 
  MapPin, 
  CheckCircle2,
  Pencil,
  Trash2,
  X,
  RotateCcw
} from "lucide-react";

export default function MemoryLibraryPage() {
  const [memories, setMemories] = useState<MemoryItem[]>(MOCK_MEMORIES);
  const [entities, setEntities] = useState<EntityItem[]>(MOCK_ENTITIES);
  const [timelines, setTimelines] = useState<Timeline[]>(MOCK_TIMELINES);
  const [selectedEntity, setSelectedEntity] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);
  const [undoMemoryId, setUndoMemoryId] = useState<string | null>(null);

  // Edit Modal State (FR-MCM-04)
  const [editingMemory, setEditingMemory] = useState<MemoryItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTimelineId, setEditTimelineId] = useState("");
  const [editSentiment, setEditSentiment] = useState<SentimentType>("comforting");
  const [editEntityIds, setEditEntityIds] = useState<string[]>([]);
  const [editTags, setEditTags] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const loadData = async () => {
    try {
      const [liveMemories, liveEntities, liveTimelines] = await Promise.all([
        getMemories(undefined, { includeDistressing: true }),
        getEntities(),
        getTimelines(),
      ]);
      if (liveMemories && liveMemories.length > 0) setMemories(liveMemories);
      if (liveEntities && liveEntities.length > 0) setEntities(liveEntities);
      if (liveTimelines && liveTimelines.length > 0) setTimelines(liveTimelines);
    } catch (err) {
      console.warn("Failed to load live memories, using fallback", err);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  const showNotification = (msg: string, undoId: string | null = null) => {
    setNotificationMsg(msg);
    setUndoMemoryId(undoId);
    setTimeout(() => {
      setNotificationMsg(null);
      setUndoMemoryId(null);
    }, 4500);
  };

  const toggleFeatured = async (id: string) => {
    const memory = memories.find((m) => m.id === id);
    if (!memory) return;
    const nextVal = !memory.is_featured;

    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, is_featured: nextVal } : m))
    );
    showNotification(nextVal ? "Memory marked as featured for daily story deck" : "Memory unfeatured");
    await toggleMemoryFeatured(id, nextVal, memory.patient_id);
  };

  const toggleDistressing = async (id: string) => {
    const memory = memories.find((m) => m.id === id);
    if (!memory) return;
    const nextVal = !memory.is_distressing;

    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, is_distressing: nextVal } : m))
    );
    showNotification(
      nextVal
        ? "Memory flagged as distressing: Immediately hidden from patient kiosk"
        : "Distress flag removed"
    );
    await toggleMemoryDistressing(id, nextVal, memory.patient_id);
  };

  const openEditModal = (mem: MemoryItem) => {
    setEditingMemory(mem);
    setEditTitle(mem.title);
    setEditCaption(mem.narrative_caption || mem.description);
    setEditLocation(mem.event_location || "");
    setEditDate(mem.event_date ? mem.event_date.slice(0, 10) : "");
    setEditTimelineId(mem.timeline_id || "");
    setEditSentiment(mem.sentiment);
    setEditEntityIds((mem.linked_entities || []).map((e) => e.id));
    setEditTags((mem.tags || []).join(", "));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMemory) return;
    setIsSavingEdit(true);

    const parsedTags = editTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    await updateMemory(
      editingMemory.id,
      {
        title: editTitle,
        description: editCaption,
        narrative_caption: editCaption,
        event_location: editLocation || null,
        event_date: editDate || null,
        timeline_id: editTimelineId || null,
        sentiment: editSentiment,
      },
      editEntityIds,
      parsedTags
    );

    setIsSavingEdit(false);
    setEditingMemory(null);
    showNotification("Memory metadata updated");
    await loadData();
  };

  const handleSoftDelete = async (mem: MemoryItem) => {
    setMemories((prev) => prev.filter((m) => m.id !== mem.id));
    showNotification(`Moved "${mem.title}" to trash`, mem.id);
    await softDeleteMemory(mem.id, mem.patient_id);
  };

  const handleUndoDelete = async () => {
    if (!undoMemoryId) return;
    const id = undoMemoryId;
    setUndoMemoryId(null);
    setNotificationMsg(null);
    await restoreMemory(id);
    await loadData();
    showNotification("Memory restored");
  };

  const allTags = Array.from(
    new Set(memories.flatMap((m) => m.tags || []))
  ).sort();

  const filteredMemories = memories.filter((mem) => {
    const matchesSearch =
      mem.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mem.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (mem.event_location && mem.event_location.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesEntity =
      selectedEntity === "all" ||
      mem.linked_entities?.some((e) => e.id === selectedEntity);

    const matchesTag =
      selectedTag === "all" ||
      mem.tags?.includes(selectedTag);

    return matchesSearch && matchesEntity && matchesTag;
  });

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader
        title="Personalized Memory Library"
        subtitle="Curate autobiographical photos, videos, voice notes, tags, and recommendation weights."
        actionButton={{
          label: "New Memory",
          href: "/caregiver/memories/new"
        }}
      />

      {notificationMsg && (
        <div className="max-w-6xl mx-auto px-8 mt-4">
          <div className="p-3.5 rounded-xl bg-[#1F2421] text-white text-xs flex items-center justify-between gap-2 shadow-lg animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#5B7065]" />
              <span>{notificationMsg}</span>
            </div>
            {undoMemoryId && (
              <button
                onClick={handleUndoDelete}
                className="px-2.5 py-1 rounded-lg bg-[#C85A32] text-white font-medium flex items-center gap-1 hover:bg-[#A64724]"
              >
                <RotateCcw className="w-3 h-3" /> Undo
              </button>
            )}
          </div>
        </div>
      )}

      <div className="max-w-6xl w-full mx-auto px-8 py-8 space-y-6">
        <div className="p-4 rounded-xl bg-white border border-[#E5DFD7] flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#7D8881] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title, story, location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <span className="text-xs text-[#7D8881] flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" /> Filter by:
            </span>

            <select
              value={selectedEntity}
              onChange={(e) => setSelectedEntity(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
            >
              <option value="all">All Loved Ones & Heirlooms</option>
              {entities.map((ent) => (
                <option key={ent.id} value={ent.id}>
                  {ent.name} ({ent.relationship_label})
                </option>
              ))}
            </select>

            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
            >
              <option value="all">All Categories / Tags</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMemories.map((mem) => (
            <div
              key={mem.id}
              className={`rounded-2xl border bg-white overflow-hidden transition-all shadow-xs hover:shadow-md flex flex-col justify-between ${
                mem.is_distressing
                  ? "border-red-300 opacity-70 bg-red-50/20"
                  : "border-[#E5DFD7]"
              }`}
            >
              <div>
                <div className="aspect-16/10 relative overflow-hidden bg-[#E5DFD7]">
                  {mem.media_type === "video" ? (
                    <video
                      src={mem.media_url}
                      className="w-full h-full object-cover"
                      controls
                    />
                  ) : (
                    /* eslint-disable-next-js/next-no-html-link-for-pages */
                    <img
                      src={mem.media_url}
                      alt={mem.title}
                      className="w-full h-full object-cover"
                    />
                  )}

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                    <span className="px-2.5 py-1 rounded-md bg-[#FAF8F5]/90 backdrop-blur-xs text-[#1F2421] text-[10px] font-mono font-medium border border-[#E5DFD7]">
                      {mem.event_date ? new Date(mem.event_date).getFullYear() : "Past Era"}
                    </span>

                    <div className="flex items-center gap-1.5 pointer-events-auto">
                      <button
                        onClick={() => toggleFeatured(mem.id)}
                        className={`p-1.5 rounded-md backdrop-blur-xs transition-colors ${
                          mem.is_featured
                            ? "bg-[#C85A32] text-white shadow-xs"
                            : "bg-[#FAF8F5]/90 text-[#7D8881] hover:text-[#C85A32]"
                        }`}
                        title={mem.is_featured ? "Featured in daily recommendations" : "Pin as featured"}
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </button>

                      <button
                        onClick={() => toggleDistressing(mem.id)}
                        className={`p-1.5 rounded-md backdrop-blur-xs transition-colors ${
                          mem.is_distressing
                            ? "bg-red-600 text-white"
                            : "bg-[#FAF8F5]/90 text-[#7D8881] hover:text-red-600"
                        }`}
                        title={mem.is_distressing ? "Hidden from patient" : "Flag distressing memory"}
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {mem.audio_narration_url && (
                    <div className="absolute bottom-3 left-3 px-2 py-1 rounded-md bg-[#1F2421]/80 backdrop-blur-xs text-white text-[10px] font-medium flex items-center gap-1.5">
                      <Volume2 className="w-3 h-3 text-[#C85A32]" />
                      <span>Family Audio Attached</span>
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-2 text-[11px] text-[#7D8881] mb-1.5">
                    {mem.event_location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#C85A32]" />
                        {mem.event_location}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-medium text-[#1F2421] mb-1.5">
                    {mem.title}
                  </h3>

                  <p className="text-xs text-[#4A524D] leading-relaxed mb-3 line-clamp-3">
                    {mem.narrative_caption}
                  </p>

                  {mem.linked_entities && mem.linked_entities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {mem.linked_entities.map((ent) => (
                        <span
                          key={ent.id}
                          className="px-2 py-0.5 rounded-md bg-[#F3E6E0] text-[#C85A32] text-[10px] font-medium"
                        >
                          {ent.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {mem.tags && mem.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {mem.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E5DFD7] text-[10px] text-[#7D8881]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 py-3 border-t border-[#E5DFD7] bg-[#FAF8F5] flex items-center justify-between text-xs text-[#7D8881]">
                <span>Viewed {mem.view_count} times</span>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-medium text-[#5B7065] capitalize">
                    {mem.sentiment}
                  </span>
                  <button
                    onClick={() => openEditModal(mem)}
                    className="p-1 text-[#7D8881] hover:text-[#C85A32] transition-colors"
                    title="Edit Memory Metadata"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleSoftDelete(mem)}
                    className="p-1 text-[#7D8881] hover:text-red-600 transition-colors"
                    title="Remove Memory"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Metadata Modal (FR-MCM-04) */}
      {editingMemory && (
        <div className="fixed inset-0 bg-[#1F2421]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl border border-[#E5DFD7] max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5DFD7]">
              <h3 className="text-base font-medium text-[#1F2421]">Edit Memory Metadata</h3>
              <button
                type="button"
                onClick={() => setEditingMemory(null)}
                className="p-1 text-[#7D8881] hover:text-[#1F2421]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">Title</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Date</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Location</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Timeline Era</label>
                <select
                  value={editTimelineId}
                  onChange={(e) => setEditTimelineId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                >
                  <option value="">Unassigned</option>
                  {timelines.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Sentiment</label>
                <select
                  value={editSentiment}
                  onChange={(e) => setEditSentiment(e.target.value as SentimentType)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                >
                  <option value="comforting">Comforting</option>
                  <option value="joyful">Joyful</option>
                  <option value="nostalgic">Nostalgic</option>
                  <option value="proud">Proud</option>
                  <option value="neutral">Neutral</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">
                Storytelling Caption
              </label>
              <textarea
                rows={3}
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">
                Linked Loved Ones & Heirlooms
              </label>
              <div className="flex flex-wrap gap-1.5">
                {entities.map((ent) => {
                  const active = editEntityIds.includes(ent.id);
                  return (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() =>
                        setEditEntityIds((prev) =>
                          prev.includes(ent.id)
                            ? prev.filter((id) => id !== ent.id)
                            : [...prev, ent.id]
                        )
                      }
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-medium ${
                        active
                          ? "border-[#C85A32] bg-[#F3E6E0] text-[#C85A32]"
                          : "border-[#E5DFD7] bg-[#FAF8F5] text-[#4A524D]"
                      }`}
                    >
                      {ent.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E5DFD7]">
              <button
                type="button"
                onClick={() => setEditingMemory(null)}
                className="px-4 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#4A524D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="px-5 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-medium disabled:opacity-50"
              >
                {isSavingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
