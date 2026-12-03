"use client";

import { useState, useRef, useEffect } from "react";
import { EntityItem, MemoryItem, Timeline } from "@/types/database";
import { TapVoiceRecorder, RecordedAudioResult } from "@/lib/audio/voice-recorder";
import { uploadMediaToStorage } from "@/lib/services/storage-service";
import { createMemory } from "@/lib/services/memory-service";
import {
  Camera,
  Upload,
  Mic,
  Square,
  Volume2,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from "lucide-react";

interface PatientAddMemoryWizardProps {
  patientId: string;
  entities: EntityItem[];
  timelines: Timeline[];
  initialTimelineId?: string;
  onMemoryCreated: (memory: MemoryItem) => void;
  onCancel: () => void;
  onSpeakFeedback: (text: string) => void;
}

const DEFAULT_POSTCARD_URL =
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80";

export function PatientAddMemoryWizard({
  patientId,
  entities,
  timelines,
  initialTimelineId,
  onMemoryCreated,
  onCancel,
  onSpeakFeedback,
}: PatientAddMemoryWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Photo
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Step 2: Tap-to-Start / Tap-to-Stop Voice Story + Title
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudioResult | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [storyText, setStoryText] = useState("");
  const [selectedEntityIds, setSelectedEntityIds] = useState<string[]>([]);
  const [selectedTimelineId, setSelectedTimelineId] = useState<string>(
    initialTimelineId || timelines[0]?.id || ""
  );

  // Step 3: Save
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const recorderRef = useRef<TapVoiceRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
      recorderRef.current?.cancel();
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraOn(false);
  };

  const startCamera = async () => {
    setIsCameraOn(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setIsCameraOn(false);
    }
  };

  const takeSnapshot = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      setPhotoPreview(canvas.toDataURL("image/webp"));
      setPhotoFile(null);
      stopCamera();
    }
  };

  const handleToggleRecording = async () => {
    setRecordError(null);

    if (!isRecording) {
      try {
        const recorder = new TapVoiceRecorder();
        recorderRef.current = recorder;
        await recorder.start();
        setIsRecording(true);
        setRecordingSeconds(0);
        timerRef.current = setInterval(() => {
          setRecordingSeconds((s) => s + 1);
        }, 1000);
      } catch {
        setRecordError("Microphone could not start. You can still type or save your memory.");
      }
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      try {
        const result = await recorderRef.current?.stop();
        if (result) setRecordedAudio(result);
      } catch {
        setRecordError("Could not save audio clip.");
      }
      setIsRecording(false);
    }
  };

  const handlePlayPreview = () => {
    if (recordedAudio?.url && typeof Audio !== "undefined") {
      const audio = new Audio(recordedAudio.url);
      audio.play().catch(() => undefined);
    }
  };

  const handleSaveMemory = async () => {
    setIsSaving(true);

    try {
      let finalMediaUrl = DEFAULT_POSTCARD_URL;
      let finalStoragePath = "memories/postcard.jpg";
      let finalAudioUrl: string | null = null;

      if (photoFile) {
        const ext = photoFile.name.split(".").pop() || "jpg";
        const uploaded = await uploadMediaToStorage(
          "patient-media-photos",
          `${patientId}/patient_${Date.now()}.${ext}`,
          photoFile
        );
        if (uploaded) {
          finalMediaUrl = uploaded.publicUrl;
          finalStoragePath = uploaded.storagePath;
        } else if (photoPreview) {
          finalMediaUrl = photoPreview;
        }
      } else if (photoPreview?.startsWith("data:")) {
        const res = await fetch(photoPreview);
        const blob = await res.blob();
        const uploaded = await uploadMediaToStorage(
          "patient-media-photos",
          `${patientId}/patient_${Date.now()}.webp`,
          blob
        );
        if (uploaded) {
          finalMediaUrl = uploaded.publicUrl;
          finalStoragePath = uploaded.storagePath;
        }
      }

      if (recordedAudio?.blob) {
        const uploadedAudio = await uploadMediaToStorage(
          "patient-media-audio",
          `${patientId}/voice_${Date.now()}.webm`,
          recordedAudio.blob
        );
        if (uploadedAudio) {
          finalAudioUrl = uploadedAudio.publicUrl;
        }
      }

      const finalTitle =
        title.trim() || `My Voice Memory (${new Date().toLocaleDateString()})`;
      const finalCaption =
        storyText.trim() ||
        (recordedAudio
          ? "A personal voice story recorded today."
          : "A cherished moment added to the family album.");

      const created = await createMemory(
        {
          patient_id: patientId,
          timeline_id: selectedTimelineId || null,
          title: finalTitle,
          description: finalCaption,
          narrative_caption: finalCaption,
          media_type: "photo",
          media_url: finalMediaUrl,
          storage_path: finalStoragePath,
          audio_narration_url: finalAudioUrl,
          event_date: new Date().toISOString().slice(0, 10),
          event_location: "Recorded at Home",
          sentiment: "comforting",
          is_featured: true,
          priority_weight: 9,
          is_distressing: false,
        },
        selectedEntityIds,
        ["Personal"]
      );

      const fallbackMemory: MemoryItem = created
        ? {
            ...created,
            linked_entities: entities.filter((e) => selectedEntityIds.includes(e.id)),
          }
        : {
            id: `mem-pat-${Date.now()}`,
            patient_id: patientId,
            timeline_id: selectedTimelineId || null,
            title: finalTitle,
            description: finalCaption,
            narrative_caption: finalCaption,
            media_type: "photo",
            media_url: finalMediaUrl,
            storage_path: finalStoragePath,
            audio_narration_url: finalAudioUrl || recordedAudio?.url || null,
            event_date: new Date().toISOString().slice(0, 10),
            event_location: "Recorded at Home",
            sentiment: "comforting",
            is_featured: true,
            priority_weight: 9,
            is_distressing: false,
            view_count: 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            linked_entities: entities.filter((e) => selectedEntityIds.includes(e.id)),
          };

      setIsSaving(false);
      setSavedSuccess(true);
      onSpeakFeedback("Your memory has been saved to your album.");
      onMemoryCreated(fallbackMemory);
    } catch {
      setIsSaving(false);
    }
  };

  if (savedSuccess) {
    return (
      <div className="max-w-2xl mx-auto p-10 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] text-center space-y-5 shadow-sm">
        <span className="w-16 h-16 rounded-full bg-[#EBF0EC] text-[#536B5E] inline-flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </span>
        <h2 className="font-serif-editorial text-3xl text-[#23201D]">
          Your Memory Has Been Saved!
        </h2>
        <p className="text-base text-[#524B44]">
          You can see and listen to it anytime in your Story View and Photo Album.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Calm 3-Step Indicator */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="text-xs font-medium text-[#C45B38] block mb-1">
            Step {step} of 3
          </span>
          <h2 className="font-serif-editorial text-2xl md:text-3xl text-[#23201D]">
            {step === 1
              ? "Choose or Snap a Photo"
              : step === 2
              ? "Record Your Voice Story"
              : "Save to Your Album"}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            stopCamera();
            onCancel();
          }}
          className="h-12 px-5 rounded-full border border-[#E6DDD0] bg-[#FFFCF8] text-sm font-medium text-[#524B44] hover:text-[#23201D]"
        >
          Cancel
        </button>
      </div>

      {/* Step 1: Photo */}
      {step === 1 && (
        <div className="p-6 md:p-8 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] space-y-6 shadow-xs">
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setPhotoFile(file);
                setPhotoPreview(URL.createObjectURL(file));
              }
            }}
          />

          {isCameraOn ? (
            <div className="space-y-4 text-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-w-md mx-auto rounded-2xl aspect-4/3 object-cover bg-black"
              />
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={takeSnapshot}
                  className="h-16 px-8 rounded-2xl bg-[#C45B38] text-[#FFFCF8] text-base font-medium"
                >
                  Snap Photo
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="h-16 px-6 rounded-2xl border border-[#E6DDD0] text-base text-[#524B44]"
                >
                  Close Camera
                </button>
              </div>
            </div>
          ) : photoPreview ? (
            <div className="space-y-4 text-center">
              {/* eslint-disable-next-js/next-no-html-link-for-pages */}
              <img
                src={photoPreview}
                alt="Chosen photo"
                className="w-full max-w-md mx-auto rounded-2xl aspect-4/3 object-cover border border-[#E6DDD0]"
              />
              <button
                type="button"
                onClick={() => setPhotoPreview(null)}
                className="text-sm font-medium text-[#C45B38] underline"
              >
                Pick a Different Photo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={startCamera}
                className="h-36 rounded-3xl border-2 border-[#E6DDD0] bg-[#FAF6F0] hover:border-[#C45B38] flex flex-col items-center justify-center gap-2 text-base font-medium text-[#23201D] transition-colors"
              >
                <Camera className="w-8 h-8 text-[#C45B38]" />
                <span>Take a Photo</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-36 rounded-3xl border-2 border-[#E6DDD0] bg-[#FAF6F0] hover:border-[#536B5E] flex flex-col items-center justify-center gap-2 text-base font-medium text-[#23201D] transition-colors"
              >
                <Upload className="w-8 h-8 text-[#536B5E]" />
                <span>Choose from Device</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-3 pt-4 border-t border-[#EFE8DD]">
            <button
              type="button"
              onClick={() => {
                setPhotoPreview(DEFAULT_POSTCARD_URL);
                setStep(2);
              }}
              className="h-14 px-5 rounded-2xl border border-[#E6DDD0] text-sm font-medium text-[#524B44]"
            >
              Skip Photo (Voice Only)
            </button>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-16 px-8 rounded-2xl bg-[#C45B38] text-[#FFFCF8] text-base font-medium flex items-center gap-2"
            >
              <span>Next: Tell Your Story</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Tap-to-Record Voice + Simple Notes */}
      {step === 2 && (
        <div className="p-6 md:p-8 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] space-y-6 shadow-xs">
          {/* Keep Selected Photo Visible (Reduces Working Memory Load) */}
          <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#FAF6F0] border border-[#E6DDD0]">
            {/* eslint-disable-next-js/next-no-html-link-for-pages */}
            <img
              src={photoPreview || DEFAULT_POSTCARD_URL}
              alt="Memory preview"
              className="w-20 h-16 rounded-xl object-cover shrink-0"
            />
            <span className="text-sm text-[#524B44]">
              Talk about this moment in your own words, or type a short note below.
            </span>
          </div>

          {/* Tap-to-Start / Tap-to-Stop Recording */}
          <div className="p-6 rounded-3xl bg-[#FAF6F0] border border-[#E6DDD0] text-center space-y-4">
            <button
              type="button"
              onClick={handleToggleRecording}
              className={`w-full sm:w-auto min-w-[260px] h-16 px-8 rounded-2xl text-base font-medium inline-flex items-center justify-center gap-3 transition-all ${
                isRecording
                  ? "bg-red-600 text-white ambient-listening"
                  : "bg-[#C45B38] hover:bg-[#A94B2B] text-[#FFFCF8]"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-5 h-5 fill-current" />
                  <span>Tap to Stop ({recordingSeconds}s)</span>
                </>
              ) : (
                <>
                  <Mic className="w-6 h-6" />
                  <span>{recordedAudio ? "Record Again" : "Tap to Start Recording"}</span>
                </>
              )}
            </button>

            {recordedAudio && !isRecording && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePlayPreview}
                  className="h-14 px-6 rounded-2xl bg-[#EBF0EC] text-[#536B5E] text-sm font-medium flex items-center gap-2"
                >
                  <Volume2 className="w-5 h-5" />
                  <span>Listen Back ({recordedAudio.durationSeconds}s)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecordedAudio(null)}
                  className="h-14 px-5 rounded-2xl border border-[#E6DDD0] text-sm text-[#524B44] flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Clear</span>
                </button>
              </div>
            )}

            {recordError && <p className="text-xs text-[#C45B38]">{recordError}</p>}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">
                Give this memory a title (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Afternoon Coffee with Family"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">
                Written Note (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Add a few words about what happened..."
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#524B44] mb-1.5">
                  Who is in this memory?
                </label>
                <div className="flex flex-wrap gap-2">
                  {entities.map((ent) => {
                    const active = selectedEntityIds.includes(ent.id);
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() =>
                          setSelectedEntityIds((prev) =>
                            prev.includes(ent.id)
                              ? prev.filter((id) => id !== ent.id)
                              : [...prev, ent.id]
                          )
                        }
                        className={`px-3.5 py-2 rounded-full text-xs font-medium border ${
                          active
                            ? "bg-[#C45B38] text-[#FFFCF8] border-[#C45B38]"
                            : "bg-[#FAF6F0] text-[#524B44] border-[#E6DDD0]"
                        }`}
                      >
                        {ent.name.split(" ")[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#524B44] mb-1.5">
                  Life Chapter
                </label>
                <select
                  value={selectedTimelineId}
                  onChange={(e) => setSelectedTimelineId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
                >
                  <option value="">Recent Memories</option>
                  {timelines.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-between gap-3 pt-4 border-t border-[#EFE8DD]">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-16 px-6 rounded-2xl border border-[#E6DDD0] text-base font-medium text-[#524B44] flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-16 px-8 rounded-2xl bg-[#C45B38] text-[#FFFCF8] text-base font-medium flex items-center gap-2"
            >
              <span>Review &amp; Save</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Calm Review & Save */}
      {step === 3 && (
        <div className="p-6 md:p-8 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] space-y-6 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            {/* eslint-disable-next-js/next-no-html-link-for-pages */}
            <img
              src={photoPreview || DEFAULT_POSTCARD_URL}
              alt="Ready to save"
              className="w-full aspect-4/3 rounded-2xl object-cover border border-[#E6DDD0]"
            />
            <div className="space-y-3">
              <h3 className="font-serif-editorial text-2xl text-[#23201D]">
                {title.trim() || "My Voice Memory"}
              </h3>
              <p className="text-sm text-[#524B44]">
                {storyText.trim() || "A personal moment saved from your tablet."}
              </p>
              {recordedAudio && (
                <button
                  type="button"
                  onClick={handlePlayPreview}
                  className="h-12 px-4 rounded-xl bg-[#EBF0EC] text-[#536B5E] text-sm font-medium inline-flex items-center gap-2"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Voice Recorded ({recordedAudio.durationSeconds}s)</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-between gap-3 pt-4 border-t border-[#EFE8DD]">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-16 px-6 rounded-2xl border border-[#E6DDD0] text-base font-medium text-[#524B44] flex items-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleSaveMemory}
              disabled={isSaving}
              className="h-16 px-8 rounded-2xl bg-[#536B5E] hover:bg-[#43584D] text-[#FFFCF8] text-base font-medium flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isSaving ? "Saving..." : "Save to My Album"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
