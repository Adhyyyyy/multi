"use client";

import { useState, useEffect } from "react";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { MOCK_REMINDERS, MOCK_PATIENT, MOCK_MEMORIES } from "@/lib/mock-data";
import {
  getReminders,
  createReminder,
  toggleReminderActive,
  deleteReminder as removeReminderRecord,
} from "@/lib/services/reminder-service";
import { getActivePatient } from "@/lib/services/patient-service";
import { getMemories } from "@/lib/services/memory-service";
import { Reminder, PatientProfile, MemoryItem } from "@/types/database";
import { Plus, Trash2, Clock } from "lucide-react";

export default function RemindersPage() {
  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);
  const [reminders, setReminders] = useState<Reminder[]>(MOCK_REMINDERS);
  const [memories, setMemories] = useState<MemoryItem[]>(MOCK_MEMORIES);
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("10:00");
  const [promptMessage, setPromptMessage] = useState("");
  const [associatedMemoryId, setAssociatedMemoryId] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    try {
      const [p, liveReminders, liveMemories] = await Promise.all([
        getActivePatient(),
        getReminders(),
        getMemories(undefined, { includeDistressing: false }),
      ]);
      setPatient(p);
      if (liveReminders && liveReminders.length > 0) setReminders(liveReminders);
      if (liveMemories && liveMemories.length > 0) setMemories(liveMemories);
    } catch (err) {
      console.warn("Failed to load reminders, using fallback", err);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const created = await createReminder({
      patient_id: patient.id,
      title,
      scheduled_time: `${time}:00`,
      prompt_message: promptMessage,
      associated_memory_id: associatedMemoryId || null,
      recurrence_days: [0, 1, 2, 3, 4, 5, 6],
    });

    if (created) {
      setReminders((prev) => [...prev, created]);
    } else {
      const fallbackRem: Reminder = {
        id: `rem-${Date.now()}`,
        patient_id: patient.id,
        title,
        scheduled_time: `${time}:00`,
        prompt_message: promptMessage,
        associated_memory_id: associatedMemoryId || null,
        recurrence_days: [0, 1, 2, 3, 4, 5, 6],
        is_active: true,
        created_at: new Date().toISOString(),
      };
      setReminders((prev) => [...prev, fallbackRem]);
    }

    setIsSaving(false);
    setTitle("");
    setPromptMessage("");
    setAssociatedMemoryId("");
    setShowAddForm(false);
  };

  const toggleActive = async (id: string) => {
    const rem = reminders.find((r) => r.id === id);
    if (!rem) return;
    const nextVal = !rem.is_active;

    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, is_active: nextVal } : r))
    );
    await toggleReminderActive(id, nextVal);
  };

  const handleDelete = async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    await removeReminderRecord(id, patient.id);
  };

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader
        title="Daily Routines & Memory Prompts"
        subtitle="Schedule gentle prompts accompanied by autobiographical memory visuals (FR-CGD-03)."
      />

      <div className="max-w-5xl w-full mx-auto px-8 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-xs text-[#7D8881]">
            Active prompts are delivered warmly to {patient.first_name}&apos;s tablet without alarming chime sounds.
          </p>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-medium hover:bg-[#A64724] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Routine</span>
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleAdd} className="p-6 rounded-2xl bg-white border border-[#E5DFD7] shadow-sm space-y-4 animate-in fade-in">
            <h3 className="text-sm font-medium text-[#1F2421]">Configure New Scheduled Routine</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Routine Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Afternoon Garden Stroll"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Scheduled Time</label>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">Gentle Spoken Prompt</label>
              <input
                type="text"
                required
                placeholder={`e.g. ${patient.first_name}, would you like to take a walk in the sunshine today?`}
                value={promptMessage}
                onChange={(e) => setPromptMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">
                Associated Memory Visual (Optional)
              </label>
              <select
                value={associatedMemoryId}
                onChange={(e) => setAssociatedMemoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              >
                <option value="">No specific memory linked</option>
                {memories.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#4A524D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-medium disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Schedule"}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {reminders.map((rem) => {
            const linkedMem = memories.find((m) => m.id === rem.associated_memory_id);
            return (
              <div
                key={rem.id}
                className={`p-5 rounded-2xl border bg-white flex items-center justify-between gap-4 transition-all ${
                  rem.is_active ? "border-[#E5DFD7]" : "border-[#E5DFD7] opacity-60 bg-[#FAF8F5]"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E5DFD7] flex flex-col items-center justify-center text-[#1F2421]">
                    <Clock className="w-4 h-4 text-[#C85A32] mb-0.5" />
                    <span className="text-[10px] font-mono font-medium">
                      {rem.scheduled_time.slice(0, 5)}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-[#1F2421]">
                      {rem.title}
                    </h4>
                    <p className="text-xs text-[#4A524D] mt-0.5 leading-relaxed">
                      &quot;{rem.prompt_message}&quot;
                    </p>
                    <span className="text-[10px] font-mono text-[#7D8881] block mt-1">
                      Repeats every day {linkedMem ? `• Linked to "${linkedMem.title}"` : ""}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleActive(rem.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      rem.is_active
                        ? "border-[#5B7065] text-[#5B7065] bg-[#E8EDE9]"
                        : "border-[#E5DFD7] text-[#7D8881] bg-[#FAF8F5]"
                    }`}
                  >
                    {rem.is_active ? "Active" : "Paused"}
                  </button>
                  <button
                    onClick={() => handleDelete(rem.id)}
                    className="p-2 text-[#7D8881] hover:text-red-600 transition-colors"
                    title="Remove Routine"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
