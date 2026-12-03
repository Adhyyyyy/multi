import Link from "next/link";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { getActivePatient } from "@/lib/services/patient-service";
import { getMemories } from "@/lib/services/memory-service";
import { getEntities } from "@/lib/services/entity-service";
import { getReminders } from "@/lib/services/reminder-service";
import { 
  ImageIcon, 
  UserCheck, 
  Clock, 
  Sparkles, 
  Plus,
  ArrowUpRight, 
  Volume2,
  Calendar
} from "lucide-react";

export default async function CaregiverDashboardPage() {
  const [patient, memories, entities, reminders] = await Promise.all([
    getActivePatient(),
    getMemories(undefined, { includeDistressing: true }),
    getEntities(),
    getReminders(),
  ]);
  const totalViews = memories.reduce((sum, m) => sum + (m.view_count || 0), 0);
  const activeRoutines = reminders.filter((r) => r.is_active).length;

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader 
        title={`Welcome back`}
        subtitle={`Caring for ${patient.first_name} ${patient.last_name} • Non-clinical family memory companion`}
        actionButton={{
          label: "Add Memory",
          href: "/caregiver/memories/new"
        }}
      />

      <div className="max-w-6xl w-full mx-auto px-8 py-8 space-y-8">
        {/* Warm Patient Home Banner */}
        <div className="p-6 md:p-8 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-[#F3ECE2] border border-[#E6DDD0] overflow-hidden relative shrink-0">
              {/* eslint-disable-next-js/next-no-html-link-for-pages */}
              <img 
                src={patient.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80"} 
                alt={patient.first_name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <h2 className="font-serif-editorial text-xl md:text-2xl text-[#23201D]">
                  {patient.first_name} {patient.last_name}
                </h2>
                <span className="text-xs px-3 py-0.5 rounded-full bg-[#EBF0EC] text-[#536B5E] font-medium">
                  {patient.diagnosis_stage || "Gentle Support"}
                </span>
              </div>
              <p className="text-xs text-[#524B44] leading-relaxed max-w-xl">
                {patient.notes}
              </p>
            </div>
          </div>

          <Link
            href="/patient"
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#E6DDD0] bg-[#FAF6F0] hover:bg-[#F3ECE2] text-xs font-medium text-[#23201D] transition-colors shrink-0"
          >
            <span>Open Living-Room View</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#847B71]" />
          </Link>
        </div>

        {/* Clean 4 Metric Summary Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0]">
            <div className="flex items-center justify-between text-[#847B71] mb-2">
              <span className="text-xs font-medium">Memories</span>
              <ImageIcon className="w-4 h-4 text-[#C45B38]" />
            </div>
            <div className="font-serif-editorial text-2xl text-[#23201D]">{memories.length}</div>
            <p className="text-[11px] text-[#847B71] mt-0.5">Stories &amp; photos</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0]">
            <div className="flex items-center justify-between text-[#847B71] mb-2">
              <span className="text-xs font-medium">Loved Ones</span>
              <UserCheck className="w-4 h-4 text-[#C45B38]" />
            </div>
            <div className="font-serif-editorial text-2xl text-[#23201D]">{entities.length}</div>
            <p className="text-[11px] text-[#847B71] mt-0.5">Faces &amp; keepsakes</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0]">
            <div className="flex items-center justify-between text-[#847B71] mb-2">
              <span className="text-xs font-medium">Story Views</span>
              <Clock className="w-4 h-4 text-[#536B5E]" />
            </div>
            <div className="font-serif-editorial text-2xl text-[#23201D]">{totalViews}</div>
            <p className="text-[11px] text-[#847B71] mt-0.5">Moments revisited</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0]">
            <div className="flex items-center justify-between text-[#847B71] mb-2">
              <span className="text-xs font-medium">Daily Routines</span>
              <Sparkles className="w-4 h-4 text-[#C45B38]" />
            </div>
            <div className="font-serif-editorial text-2xl text-[#23201D]">{activeRoutines}</div>
            <p className="text-[11px] text-[#847B71] mt-0.5">Active reminders</p>
          </div>
        </div>

        {/* 2-Column Split: Loved Ones & Daily Routines */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0]">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE8DD] mb-4">
              <div>
                <h3 className="font-serif-editorial text-lg text-[#23201D]">
                  Loved Ones &amp; Keepsakes
                </h3>
                <p className="text-xs text-[#847B71]">
                  Recognized automatically on the tablet camera
                </p>
              </div>
              <Link
                href="/caregiver/entities/enroll"
                className="text-xs text-[#C45B38] font-medium hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </Link>
            </div>

            <div className="space-y-3">
              {entities.map((ent) => (
                <div
                  key={ent.id}
                  className="p-3.5 rounded-2xl border border-[#EFE8DD] bg-[#FAF6F0] flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#FFFCF8] border border-[#E6DDD0] overflow-hidden shrink-0">
                      <img
                        src={ent.reference_images?.[0]?.image_url || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80"}
                        alt={ent.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-[#23201D]">
                        {ent.name}
                      </h4>
                      <span className="text-xs text-[#C45B38] block">
                        {ent.relationship_label}
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-[#EBF0EC] text-[#536B5E] text-[11px] font-medium">
                    {ent.entity_type === "person_face" ? "Face" : "Keepsake"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0]">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE8DD] mb-4">
              <div>
                <h3 className="font-serif-editorial text-lg text-[#23201D]">
                  Daily Routines
                </h3>
                <p className="text-xs text-[#847B71]">
                  Gentle reminders delivered warmly during the day
                </p>
              </div>
              <Link
                href="/caregiver/reminders"
                className="text-xs text-[#C45B38] font-medium hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </Link>
            </div>

            <div className="space-y-3">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="p-3.5 rounded-2xl border border-[#EFE8DD] bg-[#FAF6F0] flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#FFFCF8] border border-[#E6DDD0] flex items-center justify-center text-[#C45B38] shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-sm font-medium text-[#23201D]">
                        {rem.title}
                      </h4>
                      <p className="text-xs text-[#524B44] mt-0.5 leading-relaxed">
                        &quot;{rem.prompt_message}&quot;
                      </p>
                    </div>
                  </div>

                  <div className="text-right text-xs shrink-0">
                    <span className="font-medium text-[#23201D]">
                      {rem.scheduled_time.slice(0, 5)}
                    </span>
                    <span className="block text-[10px] text-[#536B5E]">Daily</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Featured Memories Album */}
        <div className="p-6 md:p-8 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0]">
          <div className="flex items-center justify-between pb-4 border-b border-[#EFE8DD] mb-6">
            <div>
              <h3 className="font-serif-editorial text-xl text-[#23201D]">
                Featured Family Album
              </h3>
              <p className="text-xs text-[#847B71]">
                Highlighted moments appearing in {patient.first_name}&apos;s daily story deck
              </p>
            </div>
            <Link
              href="/caregiver/memories"
              className="text-xs text-[#C45B38] font-medium hover:underline"
            >
              View all ({memories.length}) →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {memories.slice(0, 3).map((mem) => (
              <div
                key={mem.id}
                className="group rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="aspect-4/3 relative overflow-hidden bg-[#E6DDD0]">
                  <img
                    src={mem.media_url}
                    alt={mem.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {mem.audio_narration_url && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#23201D]/80 backdrop-blur-xs text-[#FFFCF8] text-[10px] font-medium flex items-center gap-1">
                      <Volume2 className="w-3 h-3 text-[#F6E9E2]" /> Voice Note
                    </span>
                  )}
                </div>

                <div className="p-4">
                  <div className="text-[11px] text-[#847B71] mb-1">
                    {mem.event_date ? new Date(mem.event_date).getFullYear() : "Past Era"} • {mem.event_location || "Family Archive"}
                  </div>
                  <h4 className="font-serif-editorial text-base text-[#23201D] mb-1.5 line-clamp-1">
                    {mem.title}
                  </h4>
                  <p className="text-xs text-[#524B44] line-clamp-2 leading-relaxed">
                    {mem.narrative_caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
