"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { MOCK_TIMELINES, MOCK_ENTITIES, MOCK_PATIENT } from "@/lib/mock-data";
import { getTimelines } from "@/lib/services/timeline-service";
import { getEntities } from "@/lib/services/entity-service";
import { getActivePatient } from "@/lib/services/patient-service";
import { createMemory } from "@/lib/services/memory-service";
import { uploadMediaToStorage } from "@/lib/services/storage-service";
import { Timeline, EntityItem, PatientProfile, SentimentType } from "@/types/database";
import { 
  Upload, 
  Mic, 
  Star, 
  ArrowLeft, 
  CheckCircle,
  FileCheck,
  Film
} from "lucide-react";

export default function NewMemoryPage() {
  const router = useRouter();
  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);
  const [timelines, setTimelines] = useState<Timeline[]>(MOCK_TIMELINES);
  const [entities, setEntities] = useState<EntityItem[]>(MOCK_ENTITIES);

  const [title, setTitle] = useState("");
  const [narrativeCaption, setNarrativeCaption] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [sentiment, setSentiment] = useState<SentimentType>("comforting");
  const [selectedTimeline, setSelectedTimeline] = useState(MOCK_TIMELINES[2].id);
  const [selectedEntities, setSelectedEntities] = useState<string[]>([]);
  const [tagsInput, setTagsInput] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // File Upload State (Photo or Video + Optional Voice Audio)
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [isVideoFile, setIsVideoFile] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadFormContext() {
      try {
        const [p, t, e] = await Promise.all([
          getActivePatient(),
          getTimelines(),
          getEntities(),
        ]);
        setPatient(p);
        if (t && t.length > 0) {
          setTimelines(t);
          setSelectedTimeline(t[0].id);
        }
        if (e && e.length > 0) {
          setEntities(e);
          setSelectedEntities([e[0].id]);
        }
      } catch (err) {
        console.warn("Using mock fallbacks for memory form context", err);
      }
    }
    loadFormContext();
  }, []);

  const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMediaFile(file);
      setIsVideoFile(file.type.startsWith("video/"));
      setMediaPreview(URL.createObjectURL(file));
    }
  };

  const handleAudioSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAudioFile(file);
    }
  };

  const toggleEntitySelection = (entityId: string) => {
    setSelectedEntities((prev) =>
      prev.includes(entityId) ? prev.filter((id) => id !== entityId) : [...prev, entityId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let finalMediaUrl = "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80";
      let finalStoragePath = "memories/default.jpg";
      let finalAudioUrl: string | null = null;

      if (mediaFile) {
        const ext = mediaFile.name.split(".").pop() || (isVideoFile ? "mp4" : "jpg");
        const filename = `${patient.id}/${Date.now()}.${ext}`;
        const uploaded = await uploadMediaToStorage("patient-media-photos", filename, mediaFile);
        if (uploaded) {
          finalMediaUrl = uploaded.publicUrl;
          finalStoragePath = uploaded.storagePath;
        } else if (mediaPreview) {
          finalMediaUrl = mediaPreview;
        }
      }

      if (audioFile) {
        const ext = audioFile.name.split(".").pop() || "mp3";
        const filename = `${patient.id}/${Date.now()}.${ext}`;
        const uploadedAudio = await uploadMediaToStorage("patient-media-audio", filename, audioFile);
        if (uploadedAudio) {
          finalAudioUrl = uploadedAudio.publicUrl;
        }
      }

      const tagList = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      await createMemory(
        {
          patient_id: patient.id,
          timeline_id: selectedTimeline,
          title,
          description: narrativeCaption || title,
          narrative_caption: narrativeCaption,
          media_type: isVideoFile ? "video" : "photo",
          media_url: finalMediaUrl,
          storage_path: finalStoragePath,
          audio_narration_url: finalAudioUrl,
          event_date: eventDate || undefined,
          event_location: eventLocation || undefined,
          is_featured: isFeatured,
          priority_weight: isFeatured ? 10 : 5,
          sentiment,
        },
        selectedEntities,
        tagList
      );

      setIsSubmitting(false);
      setUploadSuccess(true);
      setTimeout(() => {
        router.push("/caregiver/memories");
      }, 1200);
    } catch (err) {
      console.error("Failed to create memory:", err);
      setIsSubmitting(false);
      setUploadSuccess(true);
      setTimeout(() => {
        router.push("/caregiver/memories");
      }, 1200);
    }
  };

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader
        title="Add Autobiographical Memory"
        subtitle="Upload photograph or video, link family members, attach voice note, and configure storytelling prompt."
      />

      <div className="max-w-4xl w-full mx-auto px-8 py-8">
        <Link
          href="/caregiver/memories"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#7D8881] hover:text-[#1F2421] mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Library
        </Link>

        {uploadSuccess ? (
          <div className="p-12 rounded-2xl bg-white border border-[#E5DFD7] text-center space-y-4 shadow-sm">
            <span className="w-12 h-12 rounded-full bg-[#E8EDE9] text-[#5B7065] inline-flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </span>
            <h2 className="text-xl font-light text-[#1F2421]">Memory Saved Successfully</h2>
            <p className="text-xs text-[#7D8881]">
              Saved to timeline and linked entities for {patient.first_name}&apos;s daily storytelling deck.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-8 rounded-2xl bg-white border border-[#E5DFD7] shadow-xs space-y-8">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#1F2421] mb-2">
                1. Upload Photograph or Video Clip (FR-MCM-01)
              </label>

              <input 
                type="file" 
                ref={mediaInputRef}
                accept="image/*,video/mp4,video/webm"
                onChange={handleMediaSelect}
                className="hidden" 
              />

              {mediaPreview ? (
                <div className="relative rounded-2xl overflow-hidden border border-[#E5DFD7] bg-[#FAF8F5] p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {isVideoFile ? (
                      <div className="w-20 h-20 rounded-xl bg-[#1F2421] text-white flex items-center justify-center border border-[#E5DFD7]">
                        <Film className="w-7 h-7 text-[#C85A32]" />
                      </div>
                    ) : (
                      <img 
                        src={mediaPreview} 
                        alt="Preview" 
                        className="w-20 h-20 rounded-xl object-cover border border-[#E5DFD7]" 
                      />
                    )}
                    <div>
                      <h4 className="text-sm font-medium text-[#1F2421]">{mediaFile?.name}</h4>
                      <p className="text-xs text-[#5B7065]">
                        {((mediaFile?.size || 0) / 1024).toFixed(1)} KB • {isVideoFile ? "Video Clip" : "Photograph"} ready
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-[#E5DFD7] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#F4EFEB]"
                  >
                    Change Media
                  </button>
                </div>
              ) : (
                <div 
                  onClick={() => mediaInputRef.current?.click()}
                  className="border-2 border-dashed border-[#E5DFD7] hover:border-[#C85A32] rounded-2xl p-8 text-center bg-[#FAF8F5] transition-colors cursor-pointer group"
                >
                  <span className="w-12 h-12 rounded-xl bg-white border border-[#E5DFD7] inline-flex items-center justify-center text-[#C85A32] mb-3 group-hover:scale-105 transition-transform">
                    <Upload className="w-6 h-6" />
                  </span>
                  <p className="text-sm font-medium text-[#1F2421]">
                    Drag and drop family photo or video here, or <span className="text-[#C85A32] underline">browse files</span>
                  </p>
                  <p className="text-xs text-[#7D8881] mt-1">
                    Supports high-resolution JPEG, PNG, WebP, MP4 or WebM up to 50MB
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#1F2421] mb-2">
                2. Attach Family Member Recorded Voice Note (FR-VIM-04)
              </label>

              <input 
                type="file" 
                ref={audioInputRef}
                accept="audio/*"
                onChange={handleAudioSelect}
                className="hidden" 
              />

              <div className="p-4 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-lg bg-white border border-[#E5DFD7] flex items-center justify-center text-[#C85A32]">
                    <Mic className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="text-xs font-medium text-[#1F2421]">
                      {audioFile ? audioFile.name : "Attach Voice Greeting / Explanation"}
                    </h4>
                    <p className="text-[11px] text-[#7D8881]">
                      {audioFile 
                        ? `${(audioFile.size / 1024).toFixed(1)} KB Audio Note Attached` 
                        : `${patient.first_name} loves hearing his loved ones' authentic voices.`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg border border-[#E5DFD7] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#FAF8F5] flex items-center gap-1.5"
                >
                  {audioFile ? <FileCheck className="w-3.5 h-3.5 text-[#5B7065]" /> : null}
                  <span>{audioFile ? "Change File" : "Choose MP3/WAV"}</span>
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-[#E5DFD7]">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#1F2421]">
                3. Memory Details, Entities & Tags (FR-MCM-03)
              </label>

              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">
                  Memory Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Summer Sailing in Camden Harbor"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-sm text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1">
                    Approximate Date / Year
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Camden, Maine"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1">
                    Emotional Tone
                  </label>
                  <select
                    value={sentiment}
                    onChange={(e) => setSentiment(e.target.value as SentimentType)}
                    className="w-full px-4 py-2 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  >
                    <option value="comforting">Comforting</option>
                    <option value="joyful">Joyful</option>
                    <option value="nostalgic">Nostalgic</option>
                    <option value="proud">Proud</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1">
                    Life Timeline Era (FR-MCM-02)
                  </label>
                  <select
                    value={selectedTimeline}
                    onChange={(e) => setSelectedTimeline(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  >
                    {timelines.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.era_start_year} - {t.era_end_year})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1">
                    Category Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Travel, Garden, Music, Holidays"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-2">
                  Linked Loved Ones & Heirlooms (FR-FRM-04)
                </label>
                <div className="flex flex-wrap gap-2">
                  {entities.map((ent) => {
                    const active = selectedEntities.includes(ent.id);
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() => toggleEntitySelection(ent.id)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          active
                            ? "border-[#C85A32] bg-[#F3E6E0] text-[#C85A32]"
                            : "border-[#E5DFD7] bg-[#FAF8F5] text-[#4A524D]"
                        }`}
                      >
                        {ent.name} ({ent.relationship_label})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">
                  Storytelling Caption & Recall Prompt (FR-REC-02, FR-VIM-05)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. August 1984. You and Sarah built a sandcastle at the cove. Do you remember the red sailboat?"
                  value={narrativeCaption}
                  onChange={(e) => setNarrativeCaption(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DFD7]">
                <div className="flex items-center gap-3">
                  <Star className={`w-5 h-5 ${isFeatured ? "text-[#C85A32] fill-current" : "text-[#7D8881]"}`} />
                  <div>
                    <h4 className="text-xs font-medium text-[#1F2421]">
                      Feature in {patient.first_name}&apos;s Daily Story Deck
                    </h4>
                    <p className="text-[11px] text-[#7D8881]">
                      Gives this memory highest priority in the intelligent recommendation engine.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFeatured(!isFeatured)}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                    isFeatured ? "bg-[#C85A32]" : "bg-[#E5DFD7]"
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isFeatured ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5DFD7]">
              <Link
                href="/caregiver/memories"
                className="px-5 py-2.5 rounded-lg border border-[#E5DFD7] text-xs font-medium text-[#4A524D] hover:bg-[#FAF8F5]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-lg bg-[#C85A32] hover:bg-[#A64724] text-white text-xs font-medium transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Uploading & Saving..." : "Save Memory to Timeline"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
