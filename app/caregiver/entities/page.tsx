"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { MOCK_ENTITIES } from "@/lib/mock-data";
import { getEntities, updateEntityDescriptor } from "@/lib/services/entity-service";
import {
  extractFaceDescriptor,
  extractObjectEmbedding,
  loadImageElement,
} from "@/lib/ai/vision-models";
import { EntityItem } from "@/types/database";
import { Sparkles, RefreshCw, CheckCircle2 } from "lucide-react";

export default function EntitiesPage() {
  const [entities, setEntities] = useState<EntityItem[]>(MOCK_ENTITIES);
  const [isIndexing, setIsIndexing] = useState(false);
  const [indexMessage, setIndexMessage] = useState<string | null>(null);

  const loadEntities = async () => {
    try {
      const live = await getEntities();
      if (live && live.length > 0) setEntities(live);
    } catch (err) {
      console.warn("Failed to load live entities, using fallback", err);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadEntities);
  }, []);

  const handleIndexAllEmbeddings = async () => {
    setIsIndexing(true);
    setIndexMessage("Loading neural weights and indexing enrolled reference images...");
    let updatedCount = 0;

    for (const ent of entities) {
      const refUrl = ent.reference_images?.[0]?.image_url;
      if (!refUrl) continue;

      try {
        const img = await loadImageElement(refUrl);
        const result =
          ent.entity_type === "person_face"
            ? await extractFaceDescriptor(img)
            : await extractObjectEmbedding(img);

        if (result?.descriptor) {
          const ok = await updateEntityDescriptor(ent.id, result.descriptor, ent.patient_id);
          if (ok) updatedCount++;
        }
      } catch (err) {
        console.warn(`Could not index ${ent.name}:`, err);
      }
    }

    await loadEntities();
    setIsIndexing(false);
    setIndexMessage(`Indexed ${updatedCount} entity neural embeddings cleanly.`);
  };

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader
        title="Faces & Heirloom Objects Studio"
        subtitle="Manage enrolled individuals and personal items recognized by Arthur's camera (FR-FRM-05)."
        actionButton={{
          label: "Enroll Face / Object",
          href: "/caregiver/entities/enroll"
        }}
      />

      <div className="max-w-6xl w-full mx-auto px-8 py-8 space-y-8">
        <div className="p-5 rounded-2xl bg-[#F4EFEB] border border-[#E5DFD7] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-white border border-[#E5DFD7] flex items-center justify-center text-[#C85A32]">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-medium text-[#1F2421]">
                AI Vision Embedding Models Active
              </h3>
              <p className="text-xs text-[#7D8881]">
                128D face descriptors &amp; MobileNet heirloom vectors enable &ge;90% recognition accuracy under normal ambient lighting.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleIndexAllEmbeddings}
              disabled={isIndexing}
              className="px-3.5 py-2 rounded-lg border border-[#E5DFD7] bg-white text-[#1F2421] text-xs font-medium hover:border-[#C85A32] flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#C85A32] ${isIndexing ? "animate-spin" : ""}`} />
              <span>{isIndexing ? "Indexing..." : "Re-Index Reference Embeddings"}</span>
            </button>
            <Link
              href="/caregiver/entities/enroll"
              className="px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-medium hover:bg-[#A64724] shrink-0 transition-colors"
            >
              Enroll New Entity
            </Link>
          </div>
        </div>

        {indexMessage && (
          <div className="p-3.5 rounded-xl bg-[#E8EDE9] border border-[#5B7065]/30 text-xs text-[#5B7065] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{indexMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {entities.map((ent) => {
            const hasVector = Array.isArray(ent.face_descriptor) && ent.face_descriptor.length === 128;
            return (
              <div
                key={ent.id}
                className="p-6 rounded-2xl border border-[#E5DFD7] bg-white shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-20 h-20 rounded-2xl bg-[#FAF8F5] border border-[#E5DFD7] overflow-hidden shrink-0">
                      {/* eslint-disable-next-js/next-no-html-link-for-pages */}
                      <img
                        src={ent.reference_images?.[0]?.image_url || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80"}
                        alt={ent.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#7D8881] block mb-0.5">
                        {ent.relationship_label}
                      </span>
                      <h3 className="text-base font-medium text-[#1F2421]">
                        {ent.name}
                      </h3>
                      <span className="inline-block px-2 py-0.5 mt-1 rounded-full bg-[#E8EDE9] text-[#5B7065] text-[10px] font-medium">
                        {ent.entity_type === "person_face" ? "128D Face Model" : "MobileNet Object Model"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-medium text-[#4A524D] block mb-0.5">Biographical Context:</span>
                      <p className="text-[#7D8881] leading-relaxed">
                        {ent.biographical_summary}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-[#4A524D] block mb-0.5">Preferred Voice Prompt:</span>
                      <p className="text-[#C85A32] italic text-[11px] leading-relaxed">
                        &quot;{ent.preferred_prompt_text}&quot;
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#E5DFD7] flex items-center justify-between text-xs text-[#7D8881]">
                  <span>{hasVector ? "128D Vector Ready" : "Needs Embedding Index"}</span>
                  <span className={`font-medium ${hasVector ? "text-[#5B7065]" : "text-[#C85A32]"}`}>
                    {hasVector ? "Indexed" : "Pending"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
