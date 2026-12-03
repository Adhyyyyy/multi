"use client";

import { useState } from "react";
import { EntityItem, MemoryItem, Timeline } from "@/types/database";
import { Plus, Volume2, PlayCircle, Search } from "lucide-react";

interface PatientAlbumViewProps {
  memories: MemoryItem[];
  entities: EntityItem[];
  timelines: Timeline[];
  initialEntityFilter?: string;
  onSelectMemory: (memoryId: string) => void;
  onAddMemory: () => void;
}

export function PatientAlbumView({
  memories,
  entities,
  timelines,
  initialEntityFilter = "all",
  onSelectMemory,
  onAddMemory,
}: PatientAlbumViewProps) {
  const [selectedEntityId, setSelectedEntityId] = useState<string>(initialEntityFilter);
  const [selectedTimelineId, setSelectedTimelineId] = useState<string>("all");
  const [searchText, setSearchText] = useState("");

  const filtered = memories.filter((mem) => {
    if (mem.is_distressing) return false;
    const matchesEntity =
      selectedEntityId === "all" ||
      mem.linked_entities?.some((e) => e.id === selectedEntityId);
    const matchesEra =
      selectedTimelineId === "all" || mem.timeline_id === selectedTimelineId;
    const matchesSearch =
      !searchText.trim() ||
      mem.title.toLowerCase().includes(searchText.toLowerCase()) ||
      (mem.event_location || "").toLowerCase().includes(searchText.toLowerCase());

    return matchesEntity && matchesEra && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl md:text-3xl text-[#23201D]">
            My Family Photo Album
          </h2>
          <p className="text-sm text-[#524B44] mt-1">
            Tap any photo to open its story and listen.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddMemory}
          className="h-16 px-6 rounded-2xl bg-[#C45B38] hover:bg-[#A94B2B] text-[#FFFCF8] text-base font-medium flex items-center justify-center gap-2.5 shadow-sm transition-colors shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>Add a Memory</span>
        </button>
      </div>

      {/* Simple Large Filter Pills */}
      <div className="p-4 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#847B71] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Find a photo by name or place..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#FAF6F0] border border-[#E6DDD0] text-sm text-[#23201D] focus:outline-hidden focus:border-[#C45B38]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedEntityId("all")}
            className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
              selectedEntityId === "all"
                ? "bg-[#23201D] text-[#FFFCF8] border-[#23201D]"
                : "bg-[#FAF6F0] text-[#524B44] border-[#E6DDD0] hover:border-[#C45B38]"
            }`}
          >
            Everyone
          </button>
          {entities.map((ent) => (
            <button
              key={ent.id}
              type="button"
              onClick={() => setSelectedEntityId(ent.id)}
              className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                selectedEntityId === ent.id
                  ? "bg-[#C45B38] text-[#FFFCF8] border-[#C45B38]"
                  : "bg-[#FAF6F0] text-[#524B44] border-[#E6DDD0] hover:border-[#C45B38]"
              }`}
            >
              {ent.name.split(" ")[0]}
            </button>
          ))}
        </div>

        {timelines.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1 border-t border-[#EFE8DD]">
            <button
              type="button"
              onClick={() => setSelectedTimelineId("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                selectedTimelineId === "all"
                  ? "bg-[#536B5E] text-[#FFFCF8] border-[#536B5E]"
                  : "bg-[#FAF6F0] text-[#524B44] border-[#E6DDD0]"
              }`}
            >
              All Life Chapters
            </button>
            {timelines.map((era) => (
              <button
                key={era.id}
                type="button"
                onClick={() => setSelectedTimelineId(era.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  selectedTimelineId === era.id
                    ? "bg-[#536B5E] text-[#FFFCF8] border-[#536B5E]"
                    : "bg-[#FAF6F0] text-[#524B44] border-[#E6DDD0]"
                }`}
              >
                {era.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Album Photo Cards */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] text-center space-y-3">
          <p className="font-serif-editorial text-xl text-[#23201D]">
            No memories match this filter yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedEntityId("all");
              setSelectedTimelineId("all");
              setSearchText("");
            }}
            className="px-5 py-2.5 rounded-full bg-[#F3ECE2] text-sm font-medium text-[#23201D]"
          >
            Show All Memories
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((mem) => (
            <button
              key={mem.id}
              type="button"
              onClick={() => onSelectMemory(mem.id)}
              className="group text-left rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] hover:border-[#C45B38] p-3 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="aspect-4/3 rounded-2xl overflow-hidden bg-[#F3ECE2] relative mb-3">
                  {mem.media_type === "video" ? (
                    <div className="w-full h-full bg-[#23201D] flex items-center justify-center text-[#FFFCF8]">
                      <PlayCircle className="w-12 h-12 text-[#F6E9E2]" />
                    </div>
                  ) : (
                    /* eslint-disable-next-js/next-no-html-link-for-pages */
                    <img
                      src={mem.media_url}
                      alt={mem.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  {mem.audio_narration_url && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#23201D]/80 text-[#FFFCF8] text-[11px] font-medium flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-[#F6E9E2]" />
                      Voice
                    </span>
                  )}
                </div>

                <div className="px-2 pb-2 space-y-1">
                  <span className="text-xs text-[#847B71] block">
                    {mem.event_date ? new Date(mem.event_date).getFullYear() : "Cherished"} •{" "}
                    {mem.event_location || "Family Album"}
                  </span>
                  <h3 className="font-serif-editorial text-lg text-[#23201D] group-hover:text-[#C45B38] transition-colors line-clamp-1">
                    {mem.title}
                  </h3>
                  <p className="text-xs text-[#524B44] line-clamp-2 leading-relaxed">
                    {mem.narrative_caption || mem.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
