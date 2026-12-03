"use client";

import { useState } from "react";
import { MemoryItem, Reminder } from "@/types/database";
import { createReminder } from "@/lib/services/reminder-service";
import { Volume2, Clock, Plus, Image as ImageIcon, X, CheckCircle2 } from "lucide-react";

interface PatientDayViewProps {
  patientId: string;
  reminders: Reminder[];
  memories: MemoryItem[];
  onSpeakReminder: (reminder: Reminder) => void;
  onSelectMemory: (memoryId: string) => void;
  onReminderCreated: (reminder: Reminder) => void;
}

export function PatientDayView({
  patientId,
  reminders,
  memories,
  onSpeakReminder,
  onSelectMemory,
  onReminderCreated,
}: PatientDayViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("10:00");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const promptMsg = message.trim() || `Gentle reminder: ${title}.`;
    const created = await createReminder({
      patient_id: patientId,
      title,
      scheduled_time: `${time}:00`,
      prompt_message: promptMsg,
      recurrence_days: [0, 1, 2, 3, 4, 5, 6],
    });
    setIsSaving(false);

    if (created) {
      onReminderCreated(created);
    } else {
      onReminderCreated({
        id: `rem-${Date.now()}`,
        patient_id: patientId,
        title,
        scheduled_time: `${time}:00`,
        prompt_message: promptMsg,
        recurrence_days: [0, 1, 2, 3, 4, 5, 6],
        is_active: true,
        created_at: new Date().toISOString(),
      });
    }

    setShowAdd(false);
    setTitle("");
    setMessage("");
    setSavedBanner(`Added "${title}" to your daily schedule.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl md:text-3xl text-[#23201D]">
            My Day &amp; Gentle Routines
          </h2>
          <p className="text-sm text-[#524B44] mt-1">
            Calm reminders for your day, paired with familiar stories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="h-16 px-6 rounded-2xl bg-[#C45B38] hover:bg-[#A94B2B] text-[#FFFCF8] text-base font-medium flex items-center justify-center gap-2.5 shadow-sm transition-colors shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>Add a Reminder</span>
        </button>
      </div>

      {savedBanner && (
        <div className="p-4 rounded-2xl bg-[#EBF0EC] border border-[#536B5E]/30 text-sm text-[#536B5E] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      <div className="space-y-4">
        {reminders
          .filter((r) => r.is_active)
          .map((rem) => {
            const linkedMem = memories.find((m) => m.id === rem.associated_memory_id);
            const hour = Number(rem.scheduled_time.slice(0, 2));
            const partOfDay = hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";

            return (
              <div
                key={rem.id}
                className="p-6 rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#F6E9E2] text-[#C45B38] flex flex-col items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 mb-0.5" />
                    <span className="text-xs font-semibold">{rem.scheduled_time.slice(0, 5)}</span>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-[#536B5E] block mb-0.5">
                      {partOfDay}
                    </span>
                    <h3 className="font-serif-editorial text-xl text-[#23201D]">{rem.title}</h3>
                    <p className="text-sm text-[#524B44] mt-1 leading-relaxed">
                      &ldquo;{rem.prompt_message}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSpeakReminder(rem)}
                    className="h-14 px-5 rounded-2xl bg-[#C45B38] text-[#FFFCF8] text-sm font-medium flex items-center gap-2 hover:bg-[#A94B2B] transition-colors"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Listen</span>
                  </button>

                  {linkedMem && (
                    <button
                      type="button"
                      onClick={() => onSelectMemory(linkedMem.id)}
                      className="h-14 px-5 rounded-2xl bg-[#FAF6F0] border border-[#E6DDD0] hover:border-[#536B5E] text-[#23201D] text-sm font-medium flex items-center gap-2 transition-colors"
                    >
                      <ImageIcon className="w-4 h-4 text-[#536B5E]" />
                      <span>Open Photo</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-[#23201D]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-[#FFFCF8] rounded-3xl border border-[#E6DDD0] max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DD]">
              <h3 className="font-serif-editorial text-xl text-[#23201D]">
                Add a Gentle Reminder
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-2 text-[#847B71] hover:text-[#23201D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">
                What would you like to remember? *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Afternoon Tea on the Porch"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">Time *</label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#23201D] mb-1">
                Friendly Message (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Time for a warm cup of tea and music."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] text-sm"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="flex-1 h-12 rounded-2xl border border-[#E6DDD0] text-sm font-medium text-[#524B44]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 h-12 rounded-2xl bg-[#C45B38] text-[#FFFCF8] text-sm font-medium disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Reminder"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
