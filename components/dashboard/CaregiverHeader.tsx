"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Bell, Plus, Check, ShieldAlert, Sparkles } from "lucide-react";
import { MOCK_NOTIFICATIONS } from "@/lib/mock-data";
import { getNotifications, markNotificationAsRead } from "@/lib/services/notification-service";
import { NotificationItem } from "@/types/database";

interface CaregiverHeaderProps {
  title: string;
  subtitle?: string;
  actionButton?: {
    label: string;
    href: string;
  };
}

export function CaregiverHeader({ title, subtitle, actionButton }: CaregiverHeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(MOCK_NOTIFICATIONS);

  useEffect(() => {
    async function load() {
      try {
        const live = await getNotifications();
        if (live && live.length > 0) setNotifications(live);
      } catch (err) {
        console.warn("Using notification mock fallback", err);
      }
    }
    load();
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = () => {
    notifications.forEach((n) => {
      if (!n.is_read) markNotificationAsRead(n.id);
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <header className="border-b border-[#E6DDD0] bg-[#FAF6F0]/90 backdrop-blur-sm sticky top-0 z-30 px-8 py-5 flex items-center justify-between gap-4">
      <div>
        <h1 className="font-serif-editorial text-2xl tracking-tight text-[#23201D]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-[#847B71] mt-0.5">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        {actionButton && (
          <Link
            href={actionButton.href}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#C45B38] text-[#FFFCF8] text-xs font-medium hover:bg-[#A94B2B] transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{actionButton.label}</span>
          </Link>
        )}

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2.5 rounded-full border border-[#E6DDD0] bg-[#FFFCF8] hover:bg-[#F3ECE2] transition-colors text-[#524B44]"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#C45B38] text-[#FFFCF8] text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-84 rounded-2xl bg-[#FFFCF8] border border-[#E6DDD0] shadow-xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DD] mb-3">
                <span className="text-xs font-medium text-[#23201D]">
                  Recent Alerts
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-[11px] text-[#C45B38] hover:underline flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> Mark all read
                  </button>
                )}
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-xl border text-xs transition-colors ${
                      notif.is_read
                        ? "bg-[#FAF6F0] border-[#EFE8DD] text-[#847B71]"
                        : "bg-[#F6E9E2]/55 border-[#C45B38]/30 text-[#23201D]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-medium flex items-center gap-1.5">
                        {notif.category === "unrecognized_scan" ? (
                          <ShieldAlert className="w-3.5 h-3.5 text-[#C45B38]" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-[#536B5E]" />
                        )}
                        {notif.title}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed mb-1.5">
                      {notif.message}
                    </p>
                    {notif.action_url && (
                      <Link
                        href={notif.action_url}
                        className="text-[11px] font-medium text-[#C45B38] hover:underline block"
                        onClick={() => setShowNotifications(false)}
                      >
                        Review &amp; Enroll →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
