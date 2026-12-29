import { useCallback, useEffect, useState } from "react";
import { Bell, Check, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { request } from "../lib/api";

type UserNotification = {
  id: string;
  title: string | null;
  body: string | null;
  is_read: boolean | null;
  created_at: string | null;
};

export default function NotificationBell() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const unreadCount = notifications.filter(
    (notification) => !notification.is_read,
  ).length;

  const loadNotifications = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const result = (await request("/notifications/me", {}, token)) as UserNotification[];
      setNotifications(result);
      setError("");
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    const fetchNotifications = () => {
      request("/notifications/me", {}, token)
        .then((result) => {
          if (active) setNotifications(result as UserNotification[]);
        })
        .catch((loadError: unknown) => {
          if (active) setError((loadError as Error).message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    fetchNotifications();
    const intervalId = window.setInterval(fetchNotifications, 30_000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [token]);

  async function markAsRead(id: string) {
    setMarkingId(id);
    setError("");
    try {
      await request(
        `/notifications/${id}/read`,
        { method: "PUT" },
        token,
      );
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id
            ? { ...notification, is_read: true }
            : notification,
        ),
      );
    } catch (markError) {
      setError((markError as Error).message);
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <div className="notification-menu">
      <button
        type="button"
        className="notification-bell"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current);
          void loadNotifications();
        }}
      >
        <Bell size={19} aria-hidden="true" />
        {unreadCount > 0 && <span className="notification-dot" aria-hidden="true" />}
      </button>

      {open && (
        <section
          className="notification-panel"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="notification-panel-header">
            <h2>Notifications</h2>
            <button
              type="button"
              className="icon-button"
              aria-label="Close notifications"
              onClick={() => setOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {error && <p className="notification-error" role="alert">{error}</p>}
          {loading && <p className="notification-empty">Loading notifications…</p>}
          {!loading && !error && notifications.length === 0 && (
            <p className="notification-empty">You’re all caught up.</p>
          )}
          {!loading && notifications.length > 0 && (
            <ul className="notification-list">
              {notifications.map((notification) => (
                <li
                  className={`notification-card${notification.is_read ? " is-read" : ""}`}
                  key={notification.id}
                >
                  <div className="notification-card-content">
                    <div className="notification-card-heading">
                      <strong>{notification.title ?? "Notification"}</strong>
                      {!notification.is_read && (
                        <span className="notification-unread-label">New</span>
                      )}
                    </div>
                    <p>{notification.body ?? ""}</p>
                    <time>{formatNotificationDate(notification.created_at)}</time>
                  </div>
                  {!notification.is_read && (
                    <button
                      type="button"
                      className="notification-read-button"
                      onClick={() => void markAsRead(notification.id)}
                      disabled={markingId === notification.id}
                    >
                      <Check size={14} aria-hidden="true" />
                      {markingId === notification.id ? "Saving…" : "Mark as read"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function formatNotificationDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}
