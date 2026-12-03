"use client";

import { useState, useEffect } from "react";
import { CaregiverHeader } from "@/components/dashboard/CaregiverHeader";
import { getActivePatient } from "@/lib/services/patient-service";
import {
  getCareCircleMembers,
  inviteCareCircleMember,
  getConsentRecords,
  CareCircleMemberRow,
} from "@/lib/services/care-circle-service";
import { getAuditLogs } from "@/lib/services/audit-service";
import { MOCK_PATIENT } from "@/lib/mock-data";
import { AuditLog, CarePermission, ConsentRecord, PatientProfile } from "@/types/database";
import { Plus, ShieldCheck, Trash2, History } from "lucide-react";

export default function CareCirclePage() {
  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);
  const [members, setMembers] = useState<CareCircleMemberRow[]>([]);
  const [consents, setConsents] = useState<Array<ConsentRecord & { consenting_name?: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRelation, setInviteRelation] = useState("Family Caregiver");
  const [inviteRole, setInviteRole] = useState<CarePermission>("editor");
  const [isInviting, setIsInviting] = useState(false);

  // Right to be Forgotten modal state (NFR-SEC-05)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteStatus, setDeleteStatus] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const p = await getActivePatient();
      setPatient(p);
      const [m, c, a] = await Promise.all([
        getCareCircleMembers(p.id),
        getConsentRecords(p.id),
        getAuditLogs(p.id, 10),
      ]);
      setMembers(m);
      setConsents(c);
      setAuditLogs(a);
    } catch (err) {
      console.warn("Care circle fallback active:", err);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsInviting(true);
    const created = await inviteCareCircleMember({
      patient_id: patient.id,
      caregiver_name: inviteName,
      caregiver_email: inviteEmail,
      relationship_to_patient: inviteRelation,
      permission: inviteRole,
    });

    if (created) {
      setMembers((prev) => [...prev, created]);
    } else {
      setMembers((prev) => [
        ...prev,
        {
          id: `cc-${Date.now()}`,
          patient_id: patient.id,
          caregiver_name: inviteName,
          caregiver_email: inviteEmail,
          relationship_to_patient: inviteRelation,
          permission: inviteRole,
          is_primary_contact: false,
          created_at: new Date().toISOString(),
        },
      ]);
    }

    setIsInviting(false);
    setShowInviteModal(false);
    setInviteEmail("");
    setInviteName("");
    await loadData();
  };

  const handlePermanentDelete = async () => {
    if (deleteConfirmText !== "DELETE PATIENT DATA") return;
    setDeleteStatus("Permanently erasing storage buckets and PostgreSQL records...");
    try {
      const res = await fetch("/api/patient/forget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id }),
      });
      const json = await res.json();
      setDeleteStatus(
        json.success
          ? "Patient biometric & memory data permanently erased (NFR-SEC-05)."
          : `Could not delete: ${json.error}`
      );
      setShowDeleteConfirm(false);
    } catch {
      setDeleteStatus("Error contacting deletion endpoint.");
    }
  };

  const latestConsent = consents[0];

  return (
    <div className="flex-1 pb-16">
      <CaregiverHeader
        title="Care Circle, Consent & Audit Compliance"
        subtitle={`Manage caregivers, biometric consent records, and security audit logs for ${patient.first_name} (FR-CGD-04, NFR-SEC-02..05).`}
      />

      <div className="max-w-5xl w-full mx-auto px-8 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <p className="text-xs text-[#7D8881]">
            Assign granular editing, healthcare read-only, and administrative permissions.
          </p>
          <button
            onClick={() => setShowInviteModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-medium hover:bg-[#A64724] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Invite Caregiver</span>
          </button>
        </div>

        {showInviteModal && (
          <form onSubmit={handleInvite} className="p-6 rounded-2xl bg-white border border-[#E5DFD7] shadow-sm space-y-4 animate-in fade-in">
            <h3 className="text-sm font-medium text-[#1F2421]">Invite New Care Circle Member</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. David Pendelton"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. david@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A524D] mb-1">Relationship</label>
                <input
                  type="text"
                  required
                  value={inviteRelation}
                  onChange={(e) => setInviteRelation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A524D] mb-1">Permission Level</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as CarePermission)}
                className="w-full px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#1F2421]"
              >
                <option value="editor">Editor (Can upload memories, tag photos, create routines)</option>
                <option value="viewer_healthcare">Healthcare Provider (Read-only engagement analytics &amp; reports)</option>
                <option value="primary_admin">Primary Admin (Full system configuration &amp; permissions)</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E5DFD7] text-xs text-[#4A524D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isInviting}
                className="px-4 py-2 rounded-lg bg-[#C85A32] text-white text-xs font-medium disabled:opacity-50"
              >
                {isInviting ? "Sending..." : "Save Care Circle Member"}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {members.map((m) => (
            <div
              key={m.id}
              className="p-5 rounded-2xl border border-[#E5DFD7] bg-white flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E5DFD7] flex items-center justify-center font-bold text-sm text-[#1F2421]">
                  {m.caregiver_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-[#1F2421]">{m.caregiver_name}</h4>
                    {m.is_primary_contact && (
                      <span className="px-2 py-0.5 rounded-full bg-[#E8EDE9] text-[#5B7065] text-[10px] font-medium">
                        Primary Contact
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#7D8881]">
                    {m.relationship_to_patient} • {m.caregiver_email}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-md bg-[#FAF8F5] border border-[#E5DFD7] text-xs font-mono font-medium text-[#1F2421]">
                  {m.permission === "primary_admin"
                    ? "Admin"
                    : m.permission === "editor"
                    ? "Editor"
                    : "Healthcare Read-Only"}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Consent Record (NFR-SEC-02) */}
        <div className="p-6 rounded-2xl bg-white border border-[#E5DFD7] flex items-start gap-4">
          <span className="w-10 h-10 rounded-xl bg-[#E8EDE9] text-[#5B7065] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <h4 className="text-sm font-medium text-[#1F2421]">
              Informed Biometric &amp; Multimedia Consent on Record ({consents.length || 1} signed)
            </h4>
            <p className="text-xs text-[#4A524D] leading-relaxed">
              Signed by {latestConsent?.consenting_name || "Sarah Jenkins"} ({latestConsent?.legal_relationship || "Power of Attorney"}). Authorizes facial embedding generation, family audio note storage, and cognitive recall presentation in accordance with ethical standards (Appendix B).
            </p>
            <span className="text-[11px] font-mono text-[#7D8881] block pt-1">
              Consent ID: {latestConsent?.id || "csnt-arthur-v1"} • Version {latestConsent?.consent_version || "v1.0-academic"}
            </span>
          </div>
        </div>

        {/* Tamper-Evident Audit Trail (NFR-SEC-03) */}
        <div className="p-6 rounded-2xl bg-white border border-[#E5DFD7] space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#1F2421]">
            <History className="w-4 h-4 text-[#C85A32]" />
            <span>Recent Security &amp; Data Access Audit Trail (NFR-SEC-03)</span>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#7D8881]">
              Audit events are logged automatically on memory uploads, metadata edits, entity enrollments, and deletions.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E5DFD7] flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-mono font-medium text-[#C85A32]">{log.action}</span>
                    <span className="text-[#4A524D] ml-2">on {log.table_name}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#7D8881]">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right to be Forgotten (NFR-SEC-05) */}
        <div className="p-6 rounded-2xl bg-red-50/40 border border-red-200 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-medium text-red-900">
                Permanent Data Deletion — &quot;Right to be Forgotten&quot; (NFR-SEC-05)
              </h4>
              <p className="text-xs text-red-800/80 mt-0.5">
                Permanently deletes {patient.first_name}&apos;s facial descriptors, photos, audio recordings, and profile from Supabase.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
              className="px-4 py-2 rounded-lg border border-red-300 bg-white text-red-700 text-xs font-medium hover:bg-red-50 flex items-center gap-1.5 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Patient Data</span>
            </button>
          </div>

          {deleteStatus && (
            <p className="text-xs font-medium text-red-800">{deleteStatus}</p>
          )}

          {showDeleteConfirm && (
            <div className="p-4 rounded-xl bg-white border border-red-200 space-y-3">
              <p className="text-xs text-[#4A524D]">
                Type <code className="font-mono font-bold text-red-700">DELETE PATIENT DATA</code> to confirm irreversible erasure:
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE PATIENT DATA"
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E5DFD7] text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handlePermanentDelete}
                  disabled={deleteConfirmText !== "DELETE PATIENT DATA"}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-medium disabled:opacity-40"
                >
                  Confirm Permanent Erasure
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
