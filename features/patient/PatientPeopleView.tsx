"use client";

import { useState, useRef } from "react";
import { EntityItem } from "@/types/database";
import { createEntity } from "@/lib/services/entity-service";
import { uploadMediaToStorage } from "@/lib/services/storage-service";
import {
  extractFaceDescriptor,
  extractObjectEmbedding,
  loadImageElement,
} from "@/lib/ai/vision-models";
import { Volume2, Image as ImageIcon, Plus, Camera, Upload, X, CheckCircle2 } from "lucide-react";

interface PatientPeopleViewProps {
  patientId: string;
  patientName: string;
  entities: EntityItem[];
  onSpeakPrompt: (text: string) => void;
  onViewPersonMemories: (entityId: string) => void;
  onEntityCreated: (entity: EntityItem) => void;
}

export function PatientPeopleView({
  patientId,
  patientName,
  entities,
  onSpeakPrompt,
  onViewPersonMemories,
  onEntityCreated,
}: PatientPeopleViewProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [entityType, setEntityType] = useState<"person_face" | "personal_object">("person_face");
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [storyNote, setStoryNote] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraOn(false);
  };

  const startCam = async () => {
    setIsCameraOn(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 480, height: 480, facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setIsCameraOn(false);
    }
  };

  const takePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 480;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      setPhotoPreview(canvas.toDataURL("image/webp"));
      setPhotoFile(null);
      stopCam();
    }
  };

  const handleSavePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    let imageUrl = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80";
    let descriptor: number[] | null = null;

    if (photoPreview) {
      try {
        const img = await loadImageElement(photoPreview);
        const extracted =
          entityType === "person_face"
            ? await extractFaceDescriptor(img)
            : await extractObjectEmbedding(img);
        if (extracted?.descriptor) descriptor = extracted.descriptor;
      } catch {
        // Proceed cleanly even if no clear face was detected
      }
    }

    if (photoFile) {
      const ext = photoFile.name.split(".").pop() || "jpg";
      const uploaded = await uploadMediaToStorage(
        "patient-media-photos",
        `${patientId}/patient_entity_${Date.now()}.${ext}`,
        photoFile
      );
      if (uploaded) imageUrl = uploaded.publicUrl;
    } else if (photoPreview?.startsWith("data:")) {
      const res = await fetch(photoPreview);
      const blob = await res.blob();
      const uploaded = await uploadMediaToStorage(
        "patient-media-photos",
        `${patientId}/patient_entity_${Date.now()}.webp`,
        blob
      );
      if (uploaded) imageUrl = uploaded.publicUrl;
    }

    const promptText =
      storyNote || `This is ${name}, your ${relationship || "loved one"}.`;

    const created = await createEntity(
      {
        patient_id: patientId,
        entity_type: entityType,
        name,
        relationship_label: relationship || "Family",
        biographical_summary: storyNote || `${name} is part of your cherished family circle.`,
        preferred_prompt_text: promptText,
        face_descriptor: descriptor,
        is_active: true,
      },
      imageUrl,
      {
        consentingName: patientName,
        legalRelationship: "Self (Patient Tablet)",
      }
    );

    const resolved: EntityItem = created
      ? {
          ...created,
          reference_images: [
            {
              id: `ref-${Date.now()}`,
              entity_id: created.id,
              image_url: imageUrl,
              storage_path: "",
              is_primary_thumbnail: true,
              created_at: new Date().toISOString(),
            },
          ],
        }
      : {
          id: `ent-${Date.now()}`,
          patient_id: patientId,
          entity_type: entityType,
          name,
          relationship_label: relationship || "Family",
          biographical_summary: storyNote,
          preferred_prompt_text: promptText,
          face_descriptor: descriptor,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          reference_images: [
            {
              id: `ref-${Date.now()}`,
              entity_id: `ent-${Date.now()}`,
              image_url: imageUrl,
              storage_path: "",
              is_primary_thumbnail: true,
              created_at: new Date().toISOString(),
            },
          ],
        };

    onEntityCreated(resolved);
    setIsSaving(false);
    setShowAddForm(false);
    setName("");
    setRelationship("");
    setStoryNote("");
    setPhotoPreview(null);
    setPhotoFile(null);
    setStatusMessage(`${name} has been added to your Loved Ones!`);
    onSpeakPrompt(`I have saved ${name} to your loved ones.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl md:text-3xl text-[#23201D]">
            My Loved Ones &amp; Keepsakes
          </h2>
          <p className="text-sm text-[#524B44] mt-1">
            Tap to hear about someone special or see their photos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="h-16 px-6 rounded-2xl bg-[#C45B38] hover:bg-[#A94B2B] text-[#FFFCF8] text-base font-medium flex items-center justify-center gap-2.5 shadow-sm transition-colors shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>Add Person or Keepsake</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-4 rounded-2xl bg-[#EBF0EC] border border-[#536B5E]/30 text-sm text-[#536B5E] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {entities.map((ent) => (
          <div
            key={ent.id}
            className="p-6 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-xs flex flex-col justify-between gap-5"
          >
            <div className="flex items-start gap-4">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-[#F3ECE2] border border-[#E6DDD0] shrink-0">
                {/* eslint-disable-next-js/next-no-html-link-for-pages */}
                <img
                  src={
                    ent.reference_images?.[0]?.image_url ||
                    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80"
                  }
                  alt={ent.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-medium text-[#C45B38] block">
                  {ent.relationship_label || "Loved One"}
                </span>
                <h3 className="font-serif-editorial text-2xl text-[#23201D]">{ent.name}</h3>
                <p className="text-sm text-[#524B44] leading-relaxed">
                  {ent.biographical_summary || ent.preferred_prompt_text}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  onSpeakPrompt(
                    ent.preferred_prompt_text ||
                      ent.biographical_summary ||
                      `This is ${ent.name}, your ${ent.relationship_label}.`
                  )
                }
                className="h-14 rounded-2xl bg-[#F6E9E2] text-[#C45B38] hover:bg-[#C45B38] hover:text-[#FFFCF8] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Volume2 className="w-4 h-4" />
                <span>Hear About</span>
              </button>

              <button
                type="button"
                onClick={() => onViewPersonMemories(ent.id)}
                className="h-14 rounded-2xl bg-[#FAF6F0] border border-[#E6DDD0] hover:border-[#536B5E] text-[#23201D] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <ImageIcon className="w-4 h-4 text-[#536B5E]" />
                <span>See Photos</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAddForm && (
        <div className="fixed inset-0 bg-[#23201D]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePerson}
            className="bg-[#FFFCF8] rounded-3xl border border-[#E6DDD0] max-w-lg w-full p-6 md:p-8 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DD]">
              <h3 className="font-serif-editorial text-2xl text-[#23201D]">
                Add Loved One or Keepsake
              </h3>
              <button
                type="button"
                onClick={() => {
                  stopCam();
                  setShowAddForm(false);
                }}
                className="p-2 text-[#847B71] hover:text-[#23201D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEntityType("person_face")}
                className={`h-14 rounded-2xl border-2 text-sm font-medium ${
                  entityType === "person_face"
                    ? "border-[#C45B38] bg-[#F6E9E2] text-[#C45B38]"
                    : "border-[#E6DDD0] bg-[#FAF6F0] text-[#524B44]"
                }`}
              >
                Person
              </button>
              <button
                type="button"
                onClick={() => setEntityType("personal_object")}
                className={`h-14 rounded-2xl border-2 text-sm font-medium ${
                  entityType === "personal_object"
                    ? "border-[#C45B38] bg-[#F6E9E2] text-[#C45B38]"
                    : "border-[#E6DDD0] bg-[#FAF6F0] text-[#524B44]"
                }`}
              >
                Keepsake / Object
              </button>
            </div>

            <input
              type="file"
              ref={fileRef}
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
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E6DDD0] space-y-3 text-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-56 h-56 mx-auto rounded-2xl object-cover bg-black"
                />
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={takePhoto}
                    className="h-12 px-5 rounded-xl bg-[#C45B38] text-[#FFFCF8] text-sm font-medium"
                  >
                    Take Photo
                  </button>
                  <button
                    type="button"
                    onClick={stopCam}
                    className="h-12 px-4 rounded-xl border border-[#E6DDD0] text-sm text-[#524B44]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : photoPreview ? (
              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF6F0] border border-[#E6DDD0]">
                {/* eslint-disable-next-js/next-no-html-link-for-pages */}
                <img src={photoPreview} alt="Preview" className="w-16 h-16 rounded-xl object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoPreview(null)}
                  className="text-xs text-[#C45B38] font-medium"
                >
                  Choose Different Photo
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={startCam}
                  className="h-24 rounded-2xl border-2 border-[#E6DDD0] bg-[#FAF6F0] hover:border-[#C45B38] flex flex-col items-center justify-center gap-1.5 text-sm font-medium text-[#23201D]"
                >
                  <Camera className="w-5 h-5 text-[#C45B38]" />
                  <span>Use Camera</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="h-24 rounded-2xl border-2 border-[#E6DDD0] bg-[#FAF6F0] hover:border-[#C45B38] flex flex-col items-center justify-center gap-1.5 text-sm font-medium text-[#23201D]"
                >
                  <Upload className="w-5 h-5 text-[#536B5E]" />
                  <span>Pick Photo</span>
                </button>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Uncle Thomas"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">
                Who are they to you? *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Brother, Best Friend, Wedding Ring"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">
                Friendly Note
              </label>
              <textarea
                rows={2}
                placeholder="Something happy to remember about them..."
                value={storyNote}
                onChange={(e) => setStoryNote(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full h-14 rounded-2xl bg-[#C45B38] text-[#FFFCF8] text-base font-medium disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save to My Loved Ones"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
