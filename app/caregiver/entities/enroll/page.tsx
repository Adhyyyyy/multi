"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { getActivePatient } from "@/lib/services/patient-service";
import { createEntity } from "@/lib/services/entity-service";
import { uploadMediaToStorage } from "@/lib/services/storage-service";
import {
  extractFaceDescriptor,
  extractObjectEmbedding,
  loadImageElement,
} from "@/lib/ai/vision-models";
import { MOCK_PATIENT } from "@/lib/mock-data";
import { PatientProfile } from "@/types/database";
import { 
  Camera, 
  Upload, 
  ArrowLeft, 
  CheckCircle,
  Sparkles,
  AlertCircle
} from "lucide-react";

export default function EnrollEntityPage() {
  const router = useRouter();
  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);
  const [entityType, setEntityType] = useState<"person_face" | "personal_object">("person_face");
  const [name, setName] = useState("");
  const [relationshipLabel, setRelationshipLabel] = useState("");
  const [biographicalSummary, setBiographicalSummary] = useState("");
  const [preferredPromptText, setPreferredPromptText] = useState("");
  const [consentConfirmed, setConsentConfirmed] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Live Camera, File Upload & Neural Extraction State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extractedDescriptor, setExtractedDescriptor] = useState<number[] | null>(null);
  const [extractionStatus, setExtractionStatus] = useState<string | null>(null);
  const [extractionError, setExtractionError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    getActivePatient()
      .then(setPatient)
      .catch(() => undefined);
  }, []);

  const runEmbeddingExtraction = async (imageSrc: string, targetType: "person_face" | "personal_object") => {
    setExtractionError(null);
    setExtractionStatus("Loading neural vision models & extracting 128D features...");
    setExtractedDescriptor(null);

    try {
      const img = await loadImageElement(imageSrc);
      if (targetType === "person_face") {
        const res = await extractFaceDescriptor(img);
        if (!res) {
          setExtractionError("No clear front-facing face detected in this photo. Please try a clearer portrait or use object mode.");
          setExtractionStatus(null);
          return;
        }
        setExtractedDescriptor(res.descriptor);
        setExtractionStatus(`128D facial descriptor extracted (${Math.round(res.confidence * 100)}% detection confidence)`);
      } else {
        const res = await extractObjectEmbedding(img);
        setExtractedDescriptor(res.descriptor);
        setExtractionStatus("128D MobileNet heirloom feature vector extracted");
      }
    } catch (err) {
      console.warn("Neural extraction error:", err);
      setExtractionError("Could not extract neural descriptor from image. Ensure photo is valid.");
      setExtractionStatus(null);
    }
  };

  const startCamera = async () => {
    setIsCameraActive(true);
    setExtractionError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 480, height: 480, facingMode: "user" }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setIsCameraActive(false);
      alert("Camera permission denied or camera not available.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const takeSnapshot = async () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 480;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/webp");
        setCapturedPhotoUrl(dataUrl);
        setSelectedFile(null);
        stopCamera();
        await runEmbeddingExtraction(dataUrl, entityType);
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setCapturedPhotoUrl(url);
      await runEmbeddingExtraction(url, entityType);
    }
  };

  const handleEntityTypeSwitch = async (nextType: "person_face" | "personal_object") => {
    setEntityType(nextType);
    if (capturedPhotoUrl) {
      await runEmbeddingExtraction(capturedPhotoUrl, nextType);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let finalImageUrl = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80";

      if (selectedFile) {
        const ext = selectedFile.name.split(".").pop() || "jpg";
        const filename = `${patient.id}/entities_${Date.now()}.${ext}`;
        const uploaded = await uploadMediaToStorage("patient-media-photos", filename, selectedFile);
        if (uploaded) finalImageUrl = uploaded.publicUrl;
      } else if (capturedPhotoUrl && capturedPhotoUrl.startsWith("data:")) {
        const res = await fetch(capturedPhotoUrl);
        const blob = await res.blob();
        const filename = `${patient.id}/entities_${Date.now()}.webp`;
        const uploaded = await uploadMediaToStorage("patient-media-photos", filename, blob);
        if (uploaded) finalImageUrl = uploaded.publicUrl;
      } else if (capturedPhotoUrl) {
        finalImageUrl = capturedPhotoUrl;
      }

      // Extract embedding if user skipped wait or uploaded right before submit
      let descriptor = extractedDescriptor;
      if (!descriptor && capturedPhotoUrl) {
        try {
          const img = await loadImageElement(capturedPhotoUrl);
          const res =
            entityType === "person_face"
              ? await extractFaceDescriptor(img)
              : await extractObjectEmbedding(img);
          if (res) descriptor = res.descriptor;
        } catch {
          // Proceed without descriptor if extraction fails
        }
      }

      await createEntity(
        {
          patient_id: patient.id,
          entity_type: entityType,
          name,
          relationship_label: relationshipLabel,
          biographical_summary: biographicalSummary,
          preferred_prompt_text: preferredPromptText || `Here is ${name}, your ${relationshipLabel}.`,
          face_descriptor: descriptor,
          is_active: true,
        },
        finalImageUrl,
        {
          consentingName: "Primary Caregiver (Enrolling User)",
          legalRelationship: "Authorized Caregiver / Guardian",
        }
      );

      setIsSubmitting(false);
      setSuccess(true);
      setTimeout(() => {
        router.push("/caregiver/entities");
      }, 1200);
    } catch (err) {
      console.error("Failed to enroll entity:", err);
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader
        title="Enroll New Person or Heirloom Object"
        subtitle="Extract real 128D facial descriptors or MobileNet object embeddings for camera recognition (FR-FRM-05)."
      />

      <div className="max-w-4xl w-full mx-auto px-8 py-8">
        <Link
          href="/caregiver/entities"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#7D8881] hover:text-[#1F2421] mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Enrolled Entities
        </Link>

        {success ? (
          <div className="p-12 rounded-2xl bg-white border border-[#E5DFD7] text-center space-y-4 shadow-sm">
            <span className="w-12 h-12 rounded-full bg-[#E8EDE9] text-[#5B7065] inline-flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </span>
            <h2 className="text-xl font-light text-[#1F2421]">Entity Enrolled Successfully</h2>
            <p className="text-xs text-[#7D8881]">
              Neural embeddings &amp; informed consent saved. {patient.first_name}&apos;s kiosk camera can recognize {name}.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-8 rounded-2xl bg-white border border-[#E5DFD7] shadow-xs space-y-8">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#1F2421] mb-3">
                1. Select Entity Type
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => handleEntityTypeSwitch("person_face")}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    entityType === "person_face"
                      ? "border-[#C85A32] bg-[#F3E6E0]/40 text-[#1F2421]"
                      : "border-[#E5DFD7] bg-[#FAF8F5] text-[#7D8881]"
                  }`}
                >
                  <span className="text-sm font-medium block text-[#1F2421]">Family Member / Person Face</span>
                  <span className="text-xs text-[#4A524D] mt-1 block">
                    Extracts 128D facial embeddings using face-api neural weights
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEntityTypeSwitch("personal_object")}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    entityType === "personal_object"
                      ? "border-[#C85A32] bg-[#F3E6E0]/40 text-[#1F2421]"
                      : "border-[#E5DFD7] bg-[#FAF8F5] text-[#7D8881]"
                  }`}
                >
                  <span className="text-sm font-medium block text-[#1F2421]">Personal Heirloom Object</span>
                  <span className="text-xs text-[#4A524D] mt-1 block">
                    Extracts MobileNet visual feature vector for heirloom items
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#1F2421] mb-2">
                2. Reference Imagery (Live Webcam Capture or Upload)
              </label>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />

              {isCameraActive ? (
                <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#C85A32] space-y-4">
                  <div className="relative w-64 h-64 mx-auto rounded-2xl overflow-hidden bg-black">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    <div className="absolute inset-4 border-2 border-[#C85A32] rounded-2xl pointer-events-none" />
                  </div>
                  <div className="flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={takeSnapshot}
                      className="px-5 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-medium hover:bg-[#A64724]"
                    >
                      Take Snapshot &amp; Extract
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2 rounded-xl border border-[#E5DFD7] text-xs font-medium text-[#4A524D]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : capturedPhotoUrl ? (
                <div className="p-4 rounded-xl border border-[#E5DFD7] bg-[#FAF8F5] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={capturedPhotoUrl} alt="Captured reference" className="w-14 h-14 rounded-lg object-cover border" />
                      <div>
                        <span className="text-xs font-medium text-[#1F2421]">Reference Image Loaded</span>
                        <span className="text-[11px] text-[#5B7065] block">
                          {extractedDescriptor
                            ? `128D vector indexed (${extractedDescriptor.length} dims)`
                            : "Processing neural features..."}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421] hover:bg-white"
                      >
                        Choose File
                      </button>
                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-3 py-1.5 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421] hover:bg-white"
                      >
                        Use Webcam
                      </button>
                    </div>
                  </div>

                  {extractionStatus && (
                    <div className="p-2.5 rounded-lg bg-[#E8EDE9] text-[#5B7065] text-xs flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{extractionStatus}</span>
                    </div>
                  )}
                  {extractionError && (
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{extractionError}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#E5DFD7] hover:border-[#C85A32] rounded-xl p-6 text-center bg-[#FAF8F5] cursor-pointer"
                  >
                    <Upload className="w-6 h-6 text-[#C85A32] mx-auto mb-2" />
                    <span className="text-xs font-medium text-[#1F2421] block">Upload Reference Photo</span>
                    <span className="text-[11px] text-[#7D8881] block mt-0.5">Clear front-facing portrait or object image</span>
                  </div>

                  <button
                    type="button"
                    onClick={startCamera}
                    className="border border-[#E5DFD7] hover:border-[#C85A32] rounded-xl p-6 text-center bg-[#FAF8F5] flex flex-col items-center justify-center transition-colors"
                  >
                    <Camera className="w-6 h-6 text-[#1F2421] mb-2" />
                    <span className="text-xs font-medium text-[#1F2421] block">Capture with Live Webcam</span>
                    <span className="text-[11px] text-[#7D8881] block mt-0.5">Take snapshot &amp; extract in real-time</span>
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t border-[#E5DFD7]">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#1F2421]">
                3. Identity &amp; Biographical Context
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Maya Jenkins"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A524D] mb-1">
                    Relationship Label *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Granddaughter"
                    value={relationshipLabel}
                    onChange={(e) => setRelationshipLabel(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">
                  Biographical Context Summary
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. 14-year-old granddaughter. Plays cello and visits on Saturdays."
                  value={biographicalSummary}
                  onChange={(e) => setBiographicalSummary(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">
                  Preferred Voice Prompt upon Recognition (FR-REC-01, FR-VIM-03)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Here is your granddaughter Maya. She loves playing cello for you."
                  value={preferredPromptText}
                  onChange={(e) => setPreferredPromptText(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E5DFD7] bg-[#FAF8F5] text-xs text-[#1F2421] focus:outline-hidden focus:border-[#C85A32]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DFD7] flex items-start gap-3">
                <input
                  type="checkbox"
                  id="consent"
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  className="mt-0.5 rounded text-[#C85A32] focus:ring-[#C85A32]"
                />
                <label htmlFor="consent" className="text-xs text-[#4A524D] leading-relaxed">
                  <strong className="text-[#1F2421]">Informed Biometric Consent:</strong> I confirm that informed consent has been obtained from the individual or their legal guardian to process and store facial descriptors for cognitive memory support purposes (compliant with NFR-SEC-02).
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5DFD7]">
              <Link
                href="/caregiver/entities"
                className="px-5 py-2.5 rounded-lg border border-[#E5DFD7] text-xs font-medium text-[#4A524D] hover:bg-[#FAF8F5]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting || !consentConfirmed}
                className="px-6 py-2.5 rounded-lg bg-[#C85A32] hover:bg-[#A64724] text-white text-xs font-medium transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Saving Embeddings..." : "Enroll Entity"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
