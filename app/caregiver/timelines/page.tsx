"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { MOCK_TIMELINES, MOCK_MEMORIES, MOCK_PATIENT } from "@/lib/mock-data";
import { getTimelines, createTimeline } from "@/lib/services/timeline-service";
import { getMemories } from "@/lib/services/memory-service";
import { getActivePatient } from "@/lib/services/patient-service";
import { Timeline, MemoryItem, PatientProfile } from "@/types/database";
import { Plus, X } from "lucide-react";

export default function TimelinesPage() {
  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);
  const [timelines, setTimelines] = useState<Timeline[]>(MOCK_TIMELINES);
  const [memories, setMemories] = useState<MemoryItem[]>(MOCK_MEMORIES);
  const [showNewEraModal, setShowNewEraModal] = useState(false);

  const [eraTitle, setEraTitle] = useState("");
  const [eraDesc, setEraDesc] = useState("");
  const [eraStart, setEraStart] = useState("1980");
  const [eraEnd, setEraEnd] = useState("1990");
  const [isCreating, setIsCreating] = useState(false);

  const loadData = async () => {
    try {
      const [p, liveTimelines, liveMemories] = await Promise.all([
        getActivePatient(),
        getTimelines(),
        getMemories(undefined, { includeDistressing: true }),
      ]);
      setPatient(p);
      if (liveTimelines && liveTimelines.length > 0) setTimelines(liveTimelines);
      if (liveMemories && liveMemories.length > 0) setMemories(liveMemories);
    } catch (err) {
      console.warn("Using mock fallbacks for timelines", err);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  const handleCreateEra = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    await createTimeline({
      patient_id: patient.id,
      title: eraTitle,
      description: eraDesc,
      era_start_year: eraStart ? Number(eraStart) : null,
      era_end_year: eraEnd ? Number(eraEnd) : null,
      display_order: timelines.length + 1,
    });
    setIsCreating(false);
    setShowNewEraModal(false);
    setEraTitle("");
    setEraDesc("");
    await loadData();
  };

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader
        title="Life Story Chronological Timelines"
        subtitle="Organize autobiographical milestones into coherent life chapters (FR-MCM-02)."
        actionButton={{
          label: "New Memory",
          href: "/caregiver/memories/new"
        }}
      />

      <div className="max-w-5xl w-full mx-auto px-8 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <p className="text-xs text-[#7D8881]">
            Chronological chapters for {patient.first_name} {patient.last_name}
          </p>
          <button
            onClick={() => setShowNewEraModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5DFD7] bg-white hover:border-[#C85A32] text-xs font-medium text-[#1F2421] transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#C85A32]" />
            <span>New Timeline Era</span>
          </button>
        </div>

        <div className="relative border-l-2 border-[#E5DFD7] ml-4 md:ml-8 pl-8 md:pl-12 space-y-12">
          {timelines.map((era, index) => {
            const eraMemories = memories
              .filter((m) => m.timeline_id === era.id)
              .sort((a, b) => (a.event_date || "").localeCompare(b.event_date || ""));

            return (
              <div key={era.id} className="relative group">
                <div className="absolute -left-[41px] md:-left-[57px] top-1.5 w-6 h-6 rounded-full bg-[#FAF8F5] border-4 border-[#C85A32] group-hover:scale-110 transition-transform" />

                <div className="p-6 md:p-8 rounded-2xl bg-white border border-[#E5DFD7] shadow-xs mb-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
                    <span className="text-xs font-mono font-medium text-[#C85A32] bg-[#F3E6E0] px-3 py-1 rounded-full">
                      {era.era_start_year} — {era.era_end_year}
                    </span>
                    <span className="text-xs text-[#7D8881]">
                      Chapter {index + 1} of {timelines.length}
                    </span>
                  </div>

                  <h2 className="text-2xl font-light text-[#1F2421] mb-2">
                    {era.title}
                  </h2>
                  <p className="text-xs text-[#4A524D] leading-relaxed max-w-2xl">
                    {era.description}
                  </p>
                </div>

                {eraMemories.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-2">
                    {eraMemories.map((mem) => (
                      <div
                        key={mem.id}
                        className="p-4 rounded-xl border border-[#E5DFD7] bg-white flex items-center gap-4 hover:border-[#C85A32]/40 transition-colors"
                      >
                        <div className="w-16 h-16 rounded-lg bg-[#FAF8F5] border border-[#E5DFD7] overflow-hidden shrink-0">
                          {/* eslint-disable-next-js/next-no-html-link-for-pages */}
                          <img
                            src={mem.media_url}
                            alt={mem.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="overflow-hidden">
                          <span className="text-[10px] font-mono text-[#7D8881] block">
                            {mem.event_date ? new Date(mem.event_date).getFullYear() : "Past Era"} • {mem.event_location}
                          </span>
                          <h4 className="text-xs font-medium text-[#1F2421] truncate mb-0.5">
                            {mem.title}
                          </h4>
                          <p className="text-[11px] text-[#4A524D] line-clamp-1">
                            {mem.narrative_caption}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 ml-2 rounded-xl border border-dashed border-[#E5DFD7] text-center text-xs text-[#7D8881]">
                    No memories attached to this life chapter yet.{" "}
                    <Link href="/caregiver/memories/new" className="text-[#C85A32] underline">
                      Add a memory
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {showNewEraModal && (
        <div className="fixed inset-0 bg-[#1F2421]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateEra}
            className="bg-white rounded-2xl border border-[#E5DFD7] max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5DFD7]">
              <h3 className="text-base font-medium text-[#1F2421]">Create New Life Timeline Era</h3>
              <button
                type="button"
                onClick={() => setShowNewEraModal(false)}
                className="p-1 text-[#7D8881] hover:text-[#1F2421]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">Chapter Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Retirement Travels in Europe"
                value={eraTitle}
                onChange={(e) => setEraTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Start Year</label>
                <input
                  type="number"
                  value={eraStart}
                  onChange={(e) => setEraStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">End Year</label>
                <input
                  type="number"
                  value={eraEnd}
                  onChange={(e) => setEraEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">Description</label>
              <textarea
                rows={2}
                value={eraDesc}
                onChange={(e) => setEraDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewEraModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#4A524D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-medium disabled:opacity-50"
              >
                {isCreating ? "Saving..." : "Save Era"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
