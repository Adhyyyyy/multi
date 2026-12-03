"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { 
  MOCK_PATIENT, 
  MOCK_MEMORIES, 
  MOCK_ENTITIES,
  MOCK_REMINDERS,
  MOCK_TIMELINES
} from "@/lib/mock-data";
import { getActivePatient } from "@/lib/services/patient-service";
import { getMemories } from "@/lib/services/memory-service";
import { getEntities } from "@/lib/services/entity-service";
import { getReminders } from "@/lib/services/reminder-service";
import { getTimelines } from "@/lib/services/timeline-service";
import { recordPatientInteraction } from "@/lib/services/interaction-service";
import { extractFaceDescriptor, extractObjectEmbedding } from "@/lib/ai/vision-models";
import { classifyVoiceIntent, buildGuidedRecallPrompt } from "@/lib/ai/voice-intents";
import { saveToOfflineCache, readFromOfflineCache } from "@/lib/offline/memory-cache";
import { PatientProfile, MemoryItem, EntityItem, Reminder, Timeline } from "@/types/database";
import { PatientAlbumView } from "@/features/patient/PatientAlbumView";
import { PatientTimelineView } from "@/features/patient/PatientTimelineView";
import { PatientPeopleView } from "@/features/patient/PatientPeopleView";
import { PatientDayView } from "@/features/patient/PatientDayView";
import { PatientAddMemoryWizard } from "@/features/patient/PatientAddMemoryWizard";
import { 
  Camera, 
  Mic, 
  Volume2, 
  Volume1,
  RotateCcw, 
  ChevronRight, 
  ChevronLeft, 
  Home, 
  CheckCircle2, 
  Pause,
  Video,
  VideoOff,
  Sparkles,
  AlertTriangle,
  CalendarClock,
  BookOpen,
  Image as ImageIcon,
  Clock,
  Users,
  PlusCircle
} from "lucide-react";

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: () => void;
  onresult: (event: SpeechRecognitionResultEvent) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

interface CustomSpeechWindow {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

function getTimeOfDayBucket(): "morning" | "afternoon" | "evening" {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export default function PatientKioskPage() {
  const [activeMemoryIndex, setActiveMemoryIndex] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [spokenResponse, setSpokenResponse] = useState<string | null>(null);
  const [followUpPrompt, setFollowUpPrompt] = useState<string | null>(null);
  const [cameraScanStatus, setCameraScanStatus] = useState<string | null>(null);
  const [fontSizeScale, setFontSizeScale] = useState<"normal" | "large" | "xlarge">("normal");
  const [volumeLevel, setVolumeLevel] = useState<0.5 | 0.8 | 1.0>(0.8);

  // Real Camera Stream & Vision Mode State (FR-FRM-01..03)
  const [showLiveCamera, setShowLiveCamera] = useState(false);
  const [scanMode, setScanMode] = useState<"face" | "object">("face");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanningFrame, setIsScanningFrame] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const viewStartedAtRef = useRef<number>(0);

  useEffect(() => {
    viewStartedAtRef.current = Date.now();
  }, []);

  const [activeTab, setActiveTab] = useState<"story" | "album" | "timeline" | "people" | "day" | "add">("story");
  const [albumEntityFilter, setAlbumEntityFilter] = useState<string>("all");
  const [wizardTimelineId, setWizardTimelineId] = useState<string | undefined>(undefined);

  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);
  const [memories, setMemories] = useState<MemoryItem[]>(
    MOCK_MEMORIES.filter((m) => !m.is_distressing)
  );
  const [entities, setEntities] = useState<EntityItem[]>(MOCK_ENTITIES);
  const [timelines, setTimelines] = useState<Timeline[]>(MOCK_TIMELINES);
  const [reminders, setReminders] = useState<Reminder[]>(MOCK_REMINDERS);
  const [activeRoutine, setActiveRoutine] = useState<Reminder | null>(null);

  useEffect(() => {
    async function loadLiveData() {
      const cached = await readFromOfflineCache<{
        patient: PatientProfile;
        memories: MemoryItem[];
        entities: EntityItem[];
        reminders: Reminder[];
        timelines?: Timeline[];
      }>("kiosk_snapshot");

      if (cached && cached.memories.length > 0) {
        setPatient(cached.patient);
        setMemories(cached.memories.filter((m) => !m.is_distressing));
        setEntities(cached.entities);
        if (cached.reminders?.length) setReminders(cached.reminders);
        if (cached.timelines?.length) setTimelines(cached.timelines);
      }

      try {
        const activePatient = await getActivePatient();
        const timeOfDay = getTimeOfDayBucket();

        const [recRes, liveEntities, liveReminders, liveTimelines] = await Promise.all([
          fetch(`/api/recommendations?timeOfDay=${timeOfDay}&patientId=${activePatient.id}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          getEntities(activePatient.id),
          getReminders(activePatient.id),
          getTimelines(activePatient.id),
        ]);

        let resolvedMemories: MemoryItem[] = [];
        if (recRes?.success && Array.isArray(recRes.data?.recommendations)) {
          resolvedMemories = recRes.data.recommendations;
        } else {
          resolvedMemories = await getMemories(activePatient.id, { includeDistressing: false });
        }

        const safeMemories = resolvedMemories.filter((m) => !m.is_distressing);

        setPatient(activePatient);
        if (safeMemories.length > 0) setMemories(safeMemories);
        if (liveEntities.length > 0) setEntities(liveEntities);
        if (liveReminders.length > 0) setReminders(liveReminders);
        if (liveTimelines.length > 0) setTimelines(liveTimelines);

        const todayDay = new Date().getDay();
        const todaysRoutines = (liveReminders.length > 0 ? liveReminders : MOCK_REMINDERS).filter(
          (r) => r.is_active && r.recurrence_days.includes(todayDay)
        );
        if (todaysRoutines.length > 0) {
          const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
          const closest = todaysRoutines.reduce((best, curr) => {
            const [hh, mm] = curr.scheduled_time.split(":").map(Number);
            const currDiff = Math.abs(hh * 60 + mm - nowMins);
            const [bh, bm] = best.scheduled_time.split(":").map(Number);
            const bestDiff = Math.abs(bh * 60 + bm - nowMins);
            return currDiff < bestDiff ? curr : best;
          }, todaysRoutines[0]);
          setActiveRoutine(closest);
        }

        await saveToOfflineCache("kiosk_snapshot", {
          patient: activePatient,
          memories: safeMemories,
          entities: liveEntities,
          reminders: liveReminders,
          timelines: liveTimelines,
        });
      } catch (err) {
        console.warn("Using cached/offline fallbacks for patient kiosk", err);
      }
    }
    loadLiveData();
  }, []);

  const currentMemory = memories[activeMemoryIndex] || memories[0] || MOCK_MEMORIES[0];

  const stopAudio = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    setIsPlayingAudio(false);
  }, []);

  const logCurrentViewDuration = useCallback(
    (type: "touch_tap" | "voice_query" | "face_scan" | "scheduled_prompt") => {
      const elapsedSec = Math.max(
        1,
        Math.round((Date.now() - (viewStartedAtRef.current || Date.now())) / 1000)
      );
      viewStartedAtRef.current = Date.now();
      if (currentMemory.id) {
        recordPatientInteraction({
          patientId: patient.id,
          memoryId: currentMemory.id,
          interactionType: type,
          durationSeconds: elapsedSec,
          voiceAudioPlayed: isPlayingAudio,
        });
      }
    },
    [currentMemory.id, isPlayingAudio, patient.id]
  );

  const handleNext = useCallback(() => {
    logCurrentViewDuration("touch_tap");
    stopAudio();
    setActiveMemoryIndex((prev) => (prev + 1) % memories.length);
    setSpokenResponse(null);
    setFollowUpPrompt(null);
  }, [logCurrentViewDuration, stopAudio, memories.length]);

  const handlePrev = useCallback(() => {
    logCurrentViewDuration("touch_tap");
    stopAudio();
    setActiveMemoryIndex((prev) => (prev - 1 + memories.length) % memories.length);
    setSpokenResponse(null);
    setFollowUpPrompt(null);
  }, [logCurrentViewDuration, stopAudio, memories.length]);

  const speakText = useCallback(
    (text: string, onDone?: () => void) => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.pitch = 0.95;
        utterance.rate = 0.85;
        utterance.volume = volumeLevel;
        if (onDone) {
          utterance.onend = onDone;
          utterance.onerror = onDone;
        }
        window.speechSynthesis.speak(utterance);
      } else if (onDone) {
        setTimeout(onDone, 3500);
      }
    },
    [volumeLevel]
  );

  const handleRepeat = useCallback(() => {
    const textToRepeat =
      spokenResponse || currentMemory.narrative_caption || currentMemory.description;
    speakText(`Let me say that again gently. ${textToRepeat}`);
  }, [spokenResponse, currentMemory, speakText]);

  /**
   * Plays authentic family recorded voice note via HTML5 Audio first (FR-VIM-04),
   * falling back to calm TTS narration when no recording exists.
   */
  const handlePlayVoice = useCallback(() => {
    if (isPlayingAudio) {
      stopAudio();
      return;
    }

    setIsPlayingAudio(true);
    const captionText = currentMemory.narrative_caption || currentMemory.description;
    const promptQuestion = buildGuidedRecallPrompt(currentMemory);
    setFollowUpPrompt(promptQuestion);

    recordPatientInteraction({
      patientId: patient.id,
      memoryId: currentMemory.id,
      interactionType: "touch_tap",
      voiceAudioPlayed: true,
      perceivedEngagementScore: 5,
    });

    if (currentMemory.audio_narration_url && typeof Audio !== "undefined") {
      try {
        const audio = new Audio(currentMemory.audio_narration_url);
        audio.volume = volumeLevel;
        audioPlayerRef.current = audio;

        audio.onended = () => {
          audioPlayerRef.current = null;
          speakText(promptQuestion, () => setIsPlayingAudio(false));
        };

        audio.onerror = () => {
          audioPlayerRef.current = null;
          speakText(`${captionText}. ${promptQuestion}`, () => setIsPlayingAudio(false));
        };

        audio.play().catch(() => {
          audioPlayerRef.current = null;
          speakText(`${captionText}. ${promptQuestion}`, () => setIsPlayingAudio(false));
        });
        return;
      } catch {
        // Fall back to speech synthesis below
      }
    }

    speakText(`${captionText}. ${promptQuestion}`, () => setIsPlayingAudio(false));
  }, [isPlayingAudio, stopAudio, currentMemory, patient.id, volumeLevel, speakText]);

  const handleSpokenIntent = useCallback(
    (transcript: string) => {
      setIsListeningVoice(false);

      const preferred = patient.preferred_name || patient.first_name;
      const result = classifyVoiceIntent(
        transcript,
        currentMemory,
        memories,
        entities,
        preferred
      );

      recordPatientInteraction({
        patientId: patient.id,
        memoryId: result.matchedMemoryId || currentMemory.id,
        interactionType: "voice_query",
        patientResponseTranscript: transcript,
        perceivedEngagementScore: 4,
      });

      if (result.intent === "NEXT_MEMORY") {
        handleNext();
        speakText(result.spokenResponse);
        return;
      }

      if (result.intent === "PREV_MEMORY") {
        handlePrev();
        speakText(result.spokenResponse);
        return;
      }

      if (result.intent === "REPEAT_CLARIFY") {
        handleRepeat();
        return;
      }

      if (result.intent === "PLAY_VOICE") {
        handlePlayVoice();
        return;
      }

      if (result.matchedMemoryId) {
        const idx = memories.findIndex((m) => m.id === result.matchedMemoryId);
        if (idx !== -1) setActiveMemoryIndex(idx);
      }

      setSpokenResponse(result.spokenResponse);
      setFollowUpPrompt(result.followUpPrompt || null);
      speakText(
        result.followUpPrompt
          ? `${result.spokenResponse} ${result.followUpPrompt}`
          : result.spokenResponse
      );
    },
    [
      patient.preferred_name,
      patient.first_name,
      patient.id,
      currentMemory,
      memories,
      entities,
      handleNext,
      handlePrev,
      handleRepeat,
      handlePlayVoice,
      speakText,
    ]
  );

  const fallbackVoiceSimulation = () => {
    setIsListeningVoice(true);
    setVoiceTranscript(`Listening for ${patient.preferred_name || patient.first_name}'s voice...`);

    setTimeout(() => {
      const sampleQuery = "Who is this in the photo?";
      setVoiceTranscript(`${patient.first_name} asked: "${sampleQuery}"`);
      handleSpokenIntent(sampleQuery);
    }, 2000);
  };

  const toggleVoiceListening = () => {
    if (isListeningVoice) {
      setIsListeningVoice(false);
      return;
    }

    if (typeof window !== "undefined") {
      const customWindow = window as unknown as CustomSpeechWindow;
      const SpeechRecognition = customWindow.SpeechRecognition || customWindow.webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.lang = "en-US";
          recognition.interimResults = false;
          recognition.maxAlternatives = 1;

          recognition.onstart = () => {
            setIsListeningVoice(true);
            setVoiceTranscript("Listening to your voice...");
          };

          recognition.onresult = (event: SpeechRecognitionResultEvent) => {
            const speechResult = event.results[0][0].transcript;
            setVoiceTranscript(`${patient.first_name} said: "${speechResult}"`);
            handleSpokenIntent(speechResult);
          };

          recognition.onerror = () => {
            setIsListeningVoice(false);
            setVoiceTranscript("Voice listening paused.");
          };

          recognition.onend = () => {
            setIsListeningVoice(false);
          };

          recognition.start();
        } catch {
          fallbackVoiceSimulation();
        }
      } else {
        fallbackVoiceSimulation();
      }
    }
  };

  const startCameraStream = async () => {
    setShowLiveCamera(true);
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraScanStatus("Live camera active. Position face or heirloom in front of lens.");
    } catch {
      setCameraError("Camera permission was not granted or webcam is in use by another app.");
      setCameraScanStatus(null);
    }
  };

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setShowLiveCamera(false);
  };

  /**
   * Real-time frame capture -> 128D face/object embedding extraction -> API matching (FR-FRM-01..06).
   */
  const scanLiveCameraFrame = async () => {
    if (!videoRef.current) return;
    setIsScanningFrame(true);
    setCameraScanStatus(
      scanMode === "face"
        ? "Detecting face and extracting 128D neural descriptor..."
        : "Analyzing object features with MobileNet..."
    );

    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 480;
      canvas.height = videoRef.current.videoHeight || 360;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      }

      const extracted =
        scanMode === "face"
          ? await extractFaceDescriptor(canvas)
          : await extractObjectEmbedding(canvas);

      if (!extracted) {
        setIsScanningFrame(false);
        setCameraScanStatus("No clear face detected in frame. Let's look at a favorite memory together.");
        return;
      }

      const response = await fetch("/api/recognition/match-face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faceDescriptor: extracted.descriptor,
          mode: scanMode,
          patientId: patient.id,
        }),
      });

      const json = await response.json();
      setIsScanningFrame(false);

      if (json?.success && json.data?.matched && json.data.entity) {
        const matched = json.data.entity as EntityItem;
        const pct = Math.round((json.data.confidence || 0.9) * 100);
        setCameraScanStatus(
          `Recognized: ${matched.name} (${matched.relationship_label || "Family"}) • ${pct}% Match`
        );

        const memIndex = memories.findIndex(
          (m) =>
            m.id === json.data.associatedMemory?.id ||
            m.linked_entities?.some((e) => e.id === matched.id)
        );
        if (memIndex !== -1) {
          setActiveMemoryIndex(memIndex);
        }

        const greeting =
          matched.preferred_prompt_text ||
          `Hello ${patient.preferred_name || patient.first_name}! This is ${matched.name}.`;
        setSpokenResponse(greeting);
        speakText(greeting);
      } else {
        // Graceful handling without alarming patient (FR-FRM-06)
        setCameraScanStatus(
          "Here is a peaceful memory we selected for you today."
        );
      }
    } catch (err) {
      console.warn("Live vision scan error:", err);
      setIsScanningFrame(false);
      setCameraScanStatus("Here is a peaceful memory we selected for you today.");
    }
  };

  const triggerSimulationScan = (entityIndex: number) => {
    const entity = entities[entityIndex] || MOCK_ENTITIES[entityIndex];
    if (!entity) return;

    setCameraScanStatus(`Camera recognized: ${entity.name} (${entity.relationship_label})`);

    const matchingMemIndex = memories.findIndex((m) =>
      m.linked_entities?.some((e) => e.id === entity.id)
    );
    if (matchingMemIndex !== -1) {
      setActiveMemoryIndex(matchingMemIndex);
    }

    recordPatientInteraction({
      patientId: patient.id,
      memoryId: matchingMemIndex !== -1 ? memories[matchingMemIndex].id : currentMemory.id,
      triggeredByEntityId: entity.id,
      interactionType: "face_scan",
      perceivedEngagementScore: 5,
    });

    const prompt =
      entity.preferred_prompt_text ||
      `Hello ${patient.preferred_name || patient.first_name}! This is ${entity.name}.`;
    setSpokenResponse(prompt);
    speakText(prompt);
  };

  const handleRoutinePrompt = () => {
    if (!activeRoutine) return;
    recordPatientInteraction({
      patientId: patient.id,
      memoryId: activeRoutine.associated_memory_id || currentMemory.id,
      interactionType: "scheduled_prompt",
      perceivedEngagementScore: 4,
    });

    if (activeRoutine.associated_memory_id) {
      const idx = memories.findIndex((m) => m.id === activeRoutine.associated_memory_id);
      if (idx !== -1) setActiveMemoryIndex(idx);
    }

    setActiveTab("story");
    setSpokenResponse(activeRoutine.prompt_message);
    speakText(activeRoutine.prompt_message);
  };

  const openMemoryInStoryView = (memoryId: string) => {
    const idx = memories.findIndex((m) => m.id === memoryId);
    if (idx !== -1) {
      setActiveMemoryIndex(idx);
      setActiveTab("story");
      setSpokenResponse(memories[idx].narrative_caption || memories[idx].description || memories[idx].title);
      recordPatientInteraction({
        patientId: patient.id,
        memoryId,
        interactionType: "touch_tap",
        perceivedEngagementScore: 4,
      });
    }
  };

  const handleSpeakReminderFromDay = (reminder: Reminder) => {
    setSpokenResponse(reminder.prompt_message);
    speakText(reminder.prompt_message);
    recordPatientInteraction({
      patientId: patient.id,
      memoryId: reminder.associated_memory_id || currentMemory?.id,
      interactionType: "scheduled_prompt",
      perceivedEngagementScore: 4,
    });
  };

  const handleMemoryCreated = (newMemory: MemoryItem) => {
    const updated = [newMemory, ...memories];
    setMemories(updated);
    setActiveMemoryIndex(0);
    setWizardTimelineId(undefined);
    setActiveTab("story");
    setSpokenResponse(`Saved your memory: ${newMemory.title}`);
    saveToOfflineCache("kiosk_snapshot", { patient, memories: updated, entities, timelines, reminders });
  };

  const handleTimelineCreated = (newTimeline: Timeline) => {
    const updated = [...timelines, newTimeline];
    setTimelines(updated);
    setSpokenResponse(`Added life chapter: ${newTimeline.title}`);
    saveToOfflineCache("kiosk_snapshot", { patient, memories, entities, timelines: updated, reminders });
  };

  const handleEntityCreated = (newEntity: EntityItem) => {
    const updated = [newEntity, ...entities];
    setEntities(updated);
    setSpokenResponse(`Added ${newEntity.name} to your loved ones.`);
    saveToOfflineCache("kiosk_snapshot", { patient, memories, entities: updated, timelines, reminders });
  };

  const handleReminderCreated = (newReminder: Reminder) => {
    const updated = [...reminders, newReminder];
    setReminders(updated);
    setSpokenResponse(`Added reminder: ${newReminder.title}`);
    saveToOfflineCache("kiosk_snapshot", { patient, memories, entities, timelines, reminders: updated });
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#23201D] flex flex-col justify-between select-none">
      <header className="px-6 md:px-10 py-4 border-b border-[#E6DDD0] bg-[#F3ECE2]/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="p-3 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0] text-[#23201D] hover:border-[#C45B38] transition-colors shadow-xs"
            title="Return Home"
          >
            <Home className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="font-serif-editorial text-xl md:text-2xl text-[#23201D]">
              Good Day, {patient.preferred_name || patient.first_name}
            </h1>
            <p className="text-xs text-[#847B71]" suppressHydrationWarning>
              Family Memory Companion • {patient.room_number || "At Home"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeRoutine && (
            <button
              onClick={handleRoutinePrompt}
              className="px-3.5 py-2 rounded-full bg-[#F6E9E2] border border-[#C45B38]/30 text-xs font-medium text-[#C45B38] flex items-center gap-2 hover:bg-[#C45B38] hover:text-[#FFFCF8] transition-colors"
              title="Listen to today's routine reminder"
            >
              <CalendarClock className="w-4 h-4" />
              <span>{activeRoutine.title}</span>
            </button>
          )}

          <button
            onClick={showLiveCamera ? stopCameraStream : startCameraStream}
            className={`px-4 py-2 rounded-full border text-xs font-medium flex items-center gap-2 transition-colors ${
              showLiveCamera
                ? "bg-[#C45B38] text-[#FFFCF8] border-[#C45B38]"
                : "bg-[#FFFCF8] border-[#E6DDD0] text-[#23201D] hover:border-[#C45B38]"
            }`}
          >
            {showLiveCamera ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4 text-[#C45B38]" />}
            <span>{showLiveCamera ? "Close Camera" : "Camera Check"}</span>
          </button>

          {/* Volume Control (NFR-ACC-02) */}
          <div className="flex items-center bg-[#FFFCF8] border border-[#E6DDD0] rounded-full p-1 gap-0.5" title="Voice Volume">
            <Volume1 className="w-3.5 h-3.5 text-[#847B71] ml-1.5 mr-0.5" />
            {([0.5, 0.8, 1.0] as const).map((vol, i) => (
              <button
                key={vol}
                onClick={() => setVolumeLevel(vol)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  volumeLevel === vol ? "bg-[#23201D] text-[#FFFCF8]" : "text-[#847B71]"
                }`}
              >
                {i === 0 ? "Soft" : i === 1 ? "Med" : "Loud"}
              </button>
            ))}
          </div>

          {/* Font Size Accessibility Scaler (NFR-ACC-02) */}
          <div className="flex items-center bg-[#FFFCF8] border border-[#E6DDD0] rounded-full p-1">
            <button
              onClick={() => setFontSizeScale("normal")}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                fontSizeScale === "normal" ? "bg-[#C45B38] text-[#FFFCF8]" : "text-[#847B71]"
              }`}
            >
              A
            </button>
            <button
              onClick={() => setFontSizeScale("large")}
              className={`px-2.5 py-1 rounded-full text-sm font-medium transition-colors ${
                fontSizeScale === "large" ? "bg-[#C45B38] text-[#FFFCF8]" : "text-[#847B71]"
              }`}
            >
              A+
            </button>
            <button
              onClick={() => setFontSizeScale("xlarge")}
              className={`px-2.5 py-1 rounded-full text-base font-bold transition-colors ${
                fontSizeScale === "xlarge" ? "bg-[#C45B38] text-[#FFFCF8]" : "text-[#847B71]"
              }`}
            >
              A++
            </button>
          </div>
        </div>
      </header>

      {/* Flat, Warm Living-Room Hub Navigation (>= 64px high-contrast touch targets) */}
      <nav
        aria-label="Patient sections"
        className="px-4 md:px-10 py-3 bg-[#F3ECE2]/60 border-b border-[#E6DDD0]"
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-2.5">
          {[
            { id: "story" as const, label: "Story View", icon: BookOpen },
            { id: "album" as const, label: "Photo Album", icon: ImageIcon },
            { id: "timeline" as const, label: "Life Chapters", icon: Clock },
            { id: "people" as const, label: "Loved Ones", icon: Users },
            { id: "day" as const, label: "My Day", icon: CalendarClock },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id !== "album") setAlbumEntityFilter("all");
                  setActiveTab(tab.id);
                }}
                className={`h-16 px-5 rounded-2xl border text-base font-medium flex items-center gap-2.5 transition-all active:scale-95 ${
                  isActive
                    ? "bg-[#23201D] border-[#23201D] text-[#FFFCF8] shadow-sm"
                    : "bg-[#FFFCF8] border-[#E6DDD0] text-[#23201D] hover:border-[#C45B38] hover:text-[#C45B38]"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "text-[#F3ECE2]" : "text-[#C45B38]"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setWizardTimelineId(undefined);
              setActiveTab("add");
            }}
            className={`h-16 px-6 rounded-2xl border text-base font-medium flex items-center gap-2.5 transition-all active:scale-95 md:ml-auto ${
              activeTab === "add"
                ? "bg-[#9E4325] border-[#9E4325] text-[#FFFCF8] shadow-sm"
                : "bg-[#C45B38] border-[#C45B38] text-[#FFFCF8] hover:bg-[#AD4D2D] shadow-xs"
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add Memory</span>
          </button>
        </div>
      </nav>

      <main className={`flex-1 max-w-6xl w-full mx-auto p-6 md:p-10 flex flex-col ${activeTab === "story" ? "justify-center" : "justify-start"}`}>
        {showLiveCamera && (
          <div className="mb-6 p-6 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-lg space-y-4 animate-in fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE8DD]">
              <span className="text-xs font-medium text-[#23201D] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#C45B38]" />
                Camera View • Looking for familiar faces &amp; keepsakes
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScanMode("face")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                    scanMode === "face"
                      ? "bg-[#C45B38] text-[#FFFCF8] border-[#C45B38]"
                      : "bg-[#FAF6F0] text-[#524B44] border-[#E6DDD0]"
                  }`}
                >
                  Person Face
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode("object")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                    scanMode === "object"
                      ? "bg-[#C45B38] text-[#FFFCF8] border-[#C45B38]"
                      : "bg-[#FAF6F0] text-[#524B44] border-[#E6DDD0]"
                  }`}
                >
                  Heirloom Object
                </button>
                <button
                  onClick={stopCameraStream}
                  className="text-xs text-[#847B71] hover:text-[#23201D] font-semibold ml-2"
                >
                  ✕ Close
                </button>
              </div>
            </div>

            {cameraError ? (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{cameraError}</span>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden bg-[#23201D] aspect-16/9 max-w-xl mx-auto flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute w-48 h-56 border-2 border-[#FFFCF8]/80 rounded-3xl pointer-events-none flex items-center justify-center">
                  <span className="text-[10px] text-[#FFFCF8] bg-[#23201D]/60 px-2.5 py-0.5 rounded-full mb-auto mt-2">
                    {scanMode === "face" ? "Center face gently" : "Show keepsake"}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#847B71]">
                {cameraScanStatus || "Hold steady when ready"}
              </span>
              <button
                onClick={scanLiveCameraFrame}
                disabled={isScanningFrame}
                className="px-5 py-2.5 rounded-full bg-[#C45B38] text-[#FFFCF8] text-xs font-medium hover:bg-[#A94B2B] transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isScanningFrame ? "Looking..." : "Capture & Match"}</span>
              </button>
            </div>
          </div>
        )}

        {!showLiveCamera && cameraScanStatus && (
          <div className="mb-5 p-4 rounded-2xl bg-[#EBF0EC] border border-[#536B5E]/25 text-xs text-[#536B5E] flex items-center justify-between shadow-xs animate-in fade-in">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#536B5E]" />
              {cameraScanStatus}
            </span>
            <button onClick={() => setCameraScanStatus(null)} className="text-[#536B5E] font-bold">
              ✕
            </button>
          </div>
        )}

        {activeTab === "story" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Mantelshelf Photo Frame */}
          <div className="lg:col-span-7">
            <div className="p-3 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-md">
              <div className="relative rounded-2xl overflow-hidden bg-[#F3ECE2] aspect-4/3">
                {currentMemory.media_type === "video" ? (
                  <video
                    src={currentMemory.media_url}
                    controls
                    playsInline
                    className="w-full h-full object-cover bg-black"
                  />
                ) : (
                  /* eslint-disable-next-js/next-no-html-link-for-pages */
                  <img
                    src={currentMemory.media_url}
                    alt={currentMemory.title}
                    className="w-full h-full object-cover"
                  />
                )}

                <div className="absolute top-4 left-4 px-4 py-1.5 rounded-full bg-[#FFFCF8]/95 backdrop-blur-md text-[#23201D] text-xs font-medium border border-[#E6DDD0] shadow-xs">
                  {currentMemory.event_date ? new Date(currentMemory.event_date).getFullYear() : "Past Era"} • {currentMemory.event_location || "Cherished Memory"}
                </div>

                {isPlayingAudio && (
                  <div className="absolute inset-0 bg-[#23201D]/25 backdrop-blur-xs flex items-center justify-center animate-in fade-in pointer-events-none">
                    <div className="p-6 rounded-3xl bg-[#FFFCF8]/95 text-center shadow-xl space-y-2 border border-[#E6DDD0]">
                      <Volume2 className="w-10 h-10 text-[#C45B38] mx-auto animate-bounce" />
                      <p className="text-base font-medium text-[#23201D]">
                        {currentMemory.audio_narration_url
                          ? "Playing family voice note..."
                          : "Reading story gently..."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Warm Storybook Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              <span className="text-xs font-medium text-[#C45B38] block mb-2">
                Memory {activeMemoryIndex + 1} of {memories.length}
              </span>
              <h2
                className={`font-serif-editorial text-[#23201D] mb-4 leading-tight ${
                  fontSizeScale === "xlarge"
                    ? "text-4xl"
                    : fontSizeScale === "large"
                    ? "text-3xl"
                    : "text-2xl md:text-3xl"
                }`}
              >
                {currentMemory.title}
              </h2>

              <div className="p-6 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-xs mb-4 space-y-3">
                <p
                  className={`text-[#524B44] leading-relaxed ${
                    fontSizeScale === "xlarge"
                      ? "text-xl"
                      : fontSizeScale === "large"
                      ? "text-lg"
                      : "text-base"
                  }`}
                >
                  &ldquo;{currentMemory.narrative_caption || currentMemory.description}&rdquo;
                </p>

                {followUpPrompt && (
                  <p className="text-sm text-[#C45B38] font-medium pt-3 border-t border-[#EFE8DD]">
                    {followUpPrompt}
                  </p>
                )}
              </div>

              {voiceTranscript && (
                <div className="p-4 rounded-2xl bg-[#F6E9E2] border border-[#C45B38]/25 text-xs text-[#23201D] space-y-1 mb-4">
                  <p className="font-medium text-[#C45B38]">{voiceTranscript}</p>
                  {spokenResponse && <p className="text-xs text-[#524B44]">{spokenResponse}</p>}
                </div>
              )}
            </div>

            <div className="space-y-3.5">
              <button
                onClick={handlePlayVoice}
                className="w-full h-16 rounded-2xl bg-[#C45B38] hover:bg-[#A94B2B] text-[#FFFCF8] flex items-center justify-center gap-3 text-lg font-medium shadow-sm transition-all active:scale-98"
                aria-label="Listen to memory voice narration"
              >
                {isPlayingAudio ? (
                  <>
                    <Pause className="w-6 h-6" />
                    <span>Pause Story</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-6 h-6" />
                    <span>
                      {currentMemory.audio_narration_url
                        ? "Play Family Voice Story"
                        : "Listen to Story"}
                    </span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-3.5">
                <button
                  onClick={toggleVoiceListening}
                  className={`h-16 rounded-2xl border-2 flex items-center justify-center gap-2 text-sm font-medium transition-all ${
                    isListeningVoice
                      ? "border-[#C45B38] bg-[#F6E9E2] text-[#C45B38] ambient-listening"
                      : "border-[#E6DDD0] bg-[#FFFCF8] text-[#23201D] hover:border-[#C45B38]"
                  }`}
                  aria-label="Ask questions using voice"
                >
                  <Mic className={`w-5 h-5 ${isListeningVoice ? "text-[#C45B38]" : "text-[#847B71]"}`} />
                  <span>{isListeningVoice ? "Listening..." : "Speak Question"}</span>
                </button>

                <button
                  onClick={handleRepeat}
                  className="h-16 rounded-2xl border-2 border-[#E6DDD0] bg-[#FFFCF8] text-[#23201D] hover:border-[#C45B38] flex items-center justify-center gap-2 text-sm font-medium transition-colors"
                  aria-label="Repeat previous message"
                >
                  <RotateCcw className="w-5 h-5 text-[#847B71]" />
                  <span>Repeat That</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        )}

        {activeTab === "album" && (
          <PatientAlbumView
            key={albumEntityFilter}
            memories={memories}
            entities={entities}
            timelines={timelines}
            initialEntityFilter={albumEntityFilter}
            onSelectMemory={openMemoryInStoryView}
            onAddMemory={() => {
              setWizardTimelineId(undefined);
              setActiveTab("add");
            }}
          />
        )}

        {activeTab === "timeline" && (
          <PatientTimelineView
            patientId={patient.id}
            timelines={timelines}
            memories={memories}
            onSelectMemory={openMemoryInStoryView}
            onAddMemoryInChapter={(tlId) => {
              setWizardTimelineId(tlId);
              setActiveTab("add");
            }}
            onTimelineCreated={handleTimelineCreated}
          />
        )}

        {activeTab === "people" && (
          <PatientPeopleView
            patientId={patient.id}
            patientName={patient.preferred_name || patient.first_name}
            entities={entities}
            onSpeakPrompt={(txt) => {
              setSpokenResponse(txt);
              speakText(txt);
            }}
            onViewPersonMemories={(entityId) => {
              setAlbumEntityFilter(entityId);
              setActiveTab("album");
            }}
            onEntityCreated={handleEntityCreated}
          />
        )}

        {activeTab === "day" && (
          <PatientDayView
            patientId={patient.id}
            reminders={reminders}
            memories={memories}
            onSpeakReminder={handleSpeakReminderFromDay}
            onSelectMemory={openMemoryInStoryView}
            onReminderCreated={handleReminderCreated}
          />
        )}

        {activeTab === "add" && (
          <PatientAddMemoryWizard
            patientId={patient.id}
            entities={entities}
            timelines={timelines}
            initialTimelineId={wizardTimelineId}
            onMemoryCreated={handleMemoryCreated}
            onCancel={() => {
              setWizardTimelineId(undefined);
              setActiveTab("story");
            }}
            onSpeakFeedback={(txt) => {
              setSpokenResponse(txt);
              speakText(txt);
            }}
          />
        )}
      </main>

      {activeTab === "story" ? (
        <footer className="px-6 md:px-10 py-4 border-t border-[#E6DDD0] bg-[#F3ECE2]/80 flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={handlePrev}
            className="h-16 px-7 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0] hover:border-[#C45B38] text-[#23201D] text-base font-medium flex items-center gap-3 transition-colors shadow-xs active:scale-95"
          >
            <ChevronLeft className="w-6 h-6 text-[#C45B38]" />
            <span>Previous</span>
          </button>

          <div className="text-center hidden md:flex flex-col items-center gap-1">
            <div className="flex items-center gap-2 text-[11px] text-[#847B71]">
              <span>Quick Preview:</span>
              {entities.slice(0, 3).map((ent, idx) => (
                <button
                  key={ent.id}
                  onClick={() => triggerSimulationScan(idx)}
                  className="px-2.5 py-0.5 rounded-full bg-[#FFFCF8] border border-[#E6DDD0] text-[#524B44] hover:border-[#C45B38] hover:text-[#C45B38] transition-colors"
                >
                  {ent.name.split(" ")[0]}
                </button>
              ))}
            </div>
            <div className="text-[10px] text-[#847B71]">
              Non-clinical cognitive support tool • Not for medical diagnosis
            </div>
          </div>

          <button
            onClick={handleNext}
            className="h-16 px-7 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0] hover:border-[#C45B38] text-[#23201D] text-base font-medium flex items-center gap-3 transition-colors shadow-xs active:scale-95"
          >
            <span>Next</span>
            <ChevronRight className="w-6 h-6 text-[#C45B38]" />
          </button>
        </footer>
      ) : (
        <footer className="px-6 md:px-10 py-3 border-t border-[#E6DDD0] bg-[#F3ECE2]/60 text-center">
          <div className="text-[11px] text-[#847B71]">
            Non-clinical cognitive support tool • Not for medical diagnosis
          </div>
        </footer>
      )}
    </div>
  );
}
