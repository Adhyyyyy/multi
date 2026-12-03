import { createClient } from "@/lib/supabase/client";
import { NotificationItem } from "@/types/database";
import { MOCK_NOTIFICATIONS } from "@/lib/mock-data";

/**
 * Fetches caregiver alerts and notifications.
 * Falls back to MOCK_NOTIFICATIONS if table is empty or uninitialized.
 */
export async function getNotifications(patientId?: string): Promise<NotificationItem[]> {
  try {
    const supabase = createClient();
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (patientId) {
      query = query.eq('patient_id', patientId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return MOCK_NOTIFICATIONS;
    }

    return data as NotificationItem[];
  } catch (err) {
    console.warn('[NotificationService] Error fetching notifications, using mock fallback:', err);
    return MOCK_NOTIFICATIONS;
  }
}

/**
 * Marks a notification as read.
 */
export async function markNotificationAsRead(id: string): Promise<boolean> {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    return !error;
  } catch (err) {
    console.warn('[NotificationService] Error marking notification read:', err);
    return false;
  }
}

