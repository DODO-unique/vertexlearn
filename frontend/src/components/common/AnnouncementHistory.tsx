import { useEffect, useState } from "react";
import { request } from "../../lib/api";
import type { Announcement } from "../../lib/types";
import { useAuth } from "../../hooks/useAuth";

type AnnouncementState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; announcements: Announcement[] };

export default function AnnouncementHistory({
  courseId,
  refreshKey = 0,
}: {
  courseId: string;
  refreshKey?: number;
}) {
  const { token } = useAuth();
  const [state, setState] = useState<AnnouncementState>({ status: "loading" });
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    request(`/courses/${courseId}/announcements`, {}, token)
      .then((announcements: Announcement[]) => {
        if (active) setState({ status: "ready", announcements });
      })
      .catch((error: unknown) => {
        if (active)
          setState({ status: "error", message: (error as Error).message });
      });

    return () => {
      active = false;
    };
  }, [courseId, refreshKey, retryKey, token]);

  return (
    <>
      {state.status === "loading" && <p>Loading announcements…</p>}
      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setState({ status: "loading" });
              setRetryKey((key) => key + 1);
            }}
          >
            Retry
          </button>
        </p>
      )}
      {state.status === "ready" && state.announcements.length === 0 && (
        <p>No announcements yet.</p>
      )}
      {state.status === "ready" && state.announcements.length > 0 && (
        <ul className="announcement-list">
          {state.announcements.map((announcement) => (
            <li className="announcement-card" key={announcement.id}>
              <p className="announcement-content">
                {announcement.content ?? ""}
              </p>
              <div className="announcement-meta">
                <span>
                  {announcement.posted_by_name ?? "Course instructor"}
                </span>
                <time dateTime={announcement.created_at ?? undefined}>
                  {formatAnnouncementDate(announcement.created_at)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function formatAnnouncementDate(value: string | null) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
