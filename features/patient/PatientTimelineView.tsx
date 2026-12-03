"use client";

import { useState } from "react";
import { MemoryItem, Timeline } from "@/types/database";
import { createTimeline } from "@/lib/services/timeline-service";
import { Plus, BookOpen, X } from "lucide-react";

interface PatientTimelineViewProps {
  patientId: string;
  timelines: Timeline[];
  memories: MemoryItem[];
  onSelectMemory: (memoryId: string) => void;
  onAddMemoryInChapter: (timelineId: string) => void;
  onTimelineCreated: (timeline: Timeline) => void;
}

export function PatientTimelineView({
  patientId,
  timelines,
  memories,
  onSelectMemory,
  onAddMemoryInChapter,
  onTimelineCreated,
}: PatientTimelineViewProps) {
  const [showNewChapter, setShowNewChapter] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startYear, setStartYear] = useState("1980");
  const [endYear, setEndYear] = useState("1995");
  const [isSaving, setIsSaving] = useState(false);

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const created = await createTimeline({
      patient_id: patientId,
      title,
      description,
      era_start_year: startYear ? Number(startYear) : null,
      era_end_year: endYear ? Number(endYear) : null,
      display_order: timelines.length + 1,
    });
    setIsSaving(false);

    if (created) {
      onTimelineCreated(created);
    } else {
      onTimelineCreated({
        id: `time-${Date.now()}`,
        patient_id: patientId,
        title,
        description,
        era_start_year: startYear ? Number(startYear) : null,
        era_end_year: endYear ? Number(endYear) : null,
        display_order: timelines.length + 1,
        created_at: new Date().toISOString(),
      });
    }

    setShowNewChapter(false);
    setTitle("");
    setDescription("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl md:text-3xl text-[#23201D]">
            My Life Story Chapters
          </h2>
          <p className="text-sm text-[#524B44] mt-1">
            Walk through your memories chapter by chapter, in order through the years.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewChapter(true)}
          className="h-14 px-5 rounded-2xl bg-[#FFFCF8] border-2 border-[#E6DDD0] hover:border-[#C45B38] text-[#23201D] text-sm font-medium flex items-center gap-2 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-[#C45B38]" />
          <span>Add a Life Chapter</span>
        </button>
      </div>

      <div className="relative border-l-2 border-[#E6DDD0] ml-3 md:ml-6 pl-6 md:pl-10 space-y-8">
        {timelines.map((era, idx) => {
          const eraMemories = memories
            .filter((m) => !m.is_distressing && m.timeline_id === era.id)
            .sort((a, b) => (a.event_date || "").localeCompare(b.event_date || ""));

          return (
            <div key={era.id} className="relative space-y-4">
              <div className="absolute -left-[33px] md:-left-[49px] top-6 w-5 h-5 rounded-full bg-[#FAF6F0] border-4 border-[#C45B38]" />

              <div className="p-6 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-[#F6E9E2] text-[#C45B38] text-xs font-medium mb-2">
                    Chapter {idx + 1} • {era.era_start_year || "Earlier"} — {era.era_end_year || "Present"}
                  </span>
                  <h3 className="font-serif-editorial text-2xl text-[#23201D]">
                    {era.title}
                  </h3>
                  {era.description && (
                    <p className="text-sm text-[#524B44] mt-1">{era.description}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onAddMemoryInChapter(era.id)}
                  className="h-14 px-5 rounded-2xl bg-[#FAF6F0] border border-[#E6DDD0] hover:border-[#C45B38] text-sm font-medium text-[#C45B38] flex items-center gap-2 shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Memory Here</span>
                </button>
              </div>

              {eraMemories.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {eraMemories.map((mem) => (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => onSelectMemory(mem.id)}
                      className="text-left p-3.5 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0] hover:border-[#C45B38] flex items-center gap-4 transition-all shadow-xs"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#F3ECE2] shrink-0">
                        {/* eslint-disable-next-js/next-no-html-link-for-pages */}
                        <img
                          src={mem.media_url}
                          alt={mem.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-xs text-[#847B71] block">
                          {mem.event_date ? new Date(mem.event_date).getFullYear() : "Past"} •{" "}
                          {mem.event_location || "Memory"}
                        </span>
                        <h4 className="font-serif-editorial text-base text-[#23201D] truncate">
                          {mem.title}
                        </h4>
                        <p className="text-xs text-[#524B44] line-clamp-1 mt-0.5">
                          {mem.narrative_caption || mem.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-[#F3ECE2]/60 border border-[#E6DDD0] text-sm text-[#524B44] flex items-center gap-3">
                  <BookOpen className="w-4 h-4 text-[#847B71]" />
                  <span>No photos added to this chapter yet.</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showNewChapter && (
        <div className="fixed inset-0 bg-[#23201D]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateChapter}
            className="bg-[#FFFCF8] rounded-3xl border border-[#E6DDD0] max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DD]">
              <h3 className="font-serif-editorial text-xl text-[#23201D]">
                Add a Life Chapter
              </h3>
              <button
                type="button"
                onClick={() => setShowNewChapter(false)}
                className="p-2 text-[#847B71] hover:text-[#23201D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">
                Chapter Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Summer Holidays by the Lake"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#524B44] mb-1">From Year</label>
                <input
                  type="number"
                  value={startYear}
                  onChange={(e) => setStartYear(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524B44] mb-1">To Year</label>
                <input
                  type="number"
                  value={endYear}
                  onChange={(e) => setEndYear(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524B44] mb-1">Short Note</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What makes this chapter special?"
                className="w-full px-4 py-2.5 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowNewChapter(false)}
                className="flex-1 h-12 rounded-2xl border border-[#E6DDD0] text-sm font-medium text-[#524B44]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 h-12 rounded-2xl bg-[#C45B38] text-[#FFFCF8] text-sm font-medium disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Chapter"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
