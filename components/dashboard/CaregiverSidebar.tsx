"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  Image as ImageIcon, 
  Clock, 
  UserCheck, 
  CalendarClock, 
  BarChart3, 
  Users, 
  ExternalLink,
  Heart,
  LogOut
} from "lucide-react";
import { MOCK_PATIENT } from "@/lib/mock-data";
import { getActivePatient } from "@/lib/services/patient-service";
import { createClient } from "@/lib/supabase/client";
import { PatientProfile } from "@/types/database";

const NAV_ITEMS = [
  { href: "/caregiver", label: "Home Overview", icon: LayoutDashboard },
  { href: "/caregiver/memories", label: "Memory Album", icon: ImageIcon },
  { href: "/caregiver/timelines", label: "Life Chapters", icon: Clock },
  { href: "/caregiver/entities", label: "Loved Ones", icon: UserCheck },
  { href: "/caregiver/reminders", label: "Daily Routines", icon: CalendarClock },
  { href: "/caregiver/analytics", label: "Engagement", icon: BarChart3 },
  { href: "/caregiver/care-circle", label: "Care Circle", icon: Users },
];

export function CaregiverSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [patient, setPatient] = useState<PatientProfile>(MOCK_PATIENT);

  useEffect(() => {
    getActivePatient().then(setPatient).catch(() => undefined);
  }, []);

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      document.cookie = "echomind_demo_role=; path=/; max-age=0";
    } catch {
      // Ignore offline sign-out error
    }
    router.push("/auth/login");
  };

  return (
    <aside className="w-64 border-r border-[#E6DDD0] bg-[#F3ECE2] flex flex-col justify-between h-screen sticky top-0 shrink-0">
      <div>
        {/* Warm Brand Header */}
        <div className="px-6 py-5 border-b border-[#E6DDD0]">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <span className="w-8 h-8 rounded-xl bg-[#C45B38] text-[#FFFCF8] flex items-center justify-center shadow-xs">
              <Heart className="w-4 h-4 fill-current" />
            </span>
            <div>
              <span className="font-serif-editorial text-lg text-[#23201D] block leading-none">
                EchoMind
              </span>
              <span className="text-[11px] text-[#847B71] block mt-0.5">
                Family Care Studio
              </span>
            </div>
          </Link>
        </div>

        {/* Active Loved One Card */}
        <div className="p-3.5 mx-3.5 my-4 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F6E9E2] text-[#C45B38] flex items-center justify-center font-medium text-sm shrink-0">
              {patient.first_name[0]}{patient.last_name[0]}
            </div>
            <div className="overflow-hidden">
              <p className="font-medium text-sm text-[#23201D] truncate">
                {patient.first_name} {patient.last_name}
              </p>
              <p className="text-[11px] text-[#847B71] truncate flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#536B5E]" />
                {patient.room_number || "Home"}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Navigation */}
        <nav className="px-3.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                  isActive
                    ? "bg-[#FFFCF8] text-[#C45B38] font-medium shadow-xs border border-[#E6DDD0]"
                    : "text-[#524B44] hover:bg-[#FFFCF8]/60 hover:text-[#23201D]"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#C45B38]" : "text-[#847B71]"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-[#E6DDD0] space-y-2.5">
        <Link
          href="/patient"
          target="_blank"
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#23201D] text-[#FFFCF8] text-xs font-medium hover:bg-[#3A3530] transition-colors"
        >
          <span>Open Patient Tablet</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#E6DDD0] bg-[#FFFCF8] hover:bg-[#FAF6F0] text-[#524B44] text-xs font-medium transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
