import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useParams } from "react-router";
import HoldToSubmitButton from "../../../components/HoldToSubmitButton";
import { request } from "../../../lib/api";
import type { Announcement } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";

type AnnouncementState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; announcements: Announcement[] };

export default function AnnouncementsPage() {
  const { courseId = "" } = useParams();
  return <CourseAnnouncements key={courseId} courseId={courseId} />;
}

function CourseAnnouncements({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<AnnouncementState>({ status: "loading" });
  const [creating, setCreating] = useState(false);

  const fetchAnnouncements = useCallback(() => {
    request(`/courses/${courseId}/announcements`, {}, token)
      .then((announcements: Announcement[]) =>
        setState({ status: "ready", announcements }),
      )
      .catch((error: unknown) =>
        setState({ status: "error", message: (error as Error).message }),
      );
  }, [courseId, token]);

  const load = useCallback(() => {
    setState({ status: "loading" });
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  return (
    <section className="announcements-page">
      <div className="overview-header">
        <h2>Announcements</h2>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setCreating(true)}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" /> New announcement
        </button>
      </div>

      {state.status === "loading" && <p>Loading announcements…</p>}
      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button type="button" className="link-button" onClick={load}>
            Retry
          </button>
        </p>
      )}
      {state.status === "ready" && state.announcements.length === 0 && (
        <p>No announcements yet. Send one to your course.</p>
      )}
      {state.status === "ready" && state.announcements.length > 0 && (
        <ul className="announcement-list">
          {state.announcements.map((announcement) => (
            <li className="announcement-card" key={announcement.id}>
              <p className="announcement-content">
                {announcement.content ?? ""}
              </p>
              <div className="announcement-meta">
                <span>{announcement.posted_by_name ?? "Course instructor"}</span>
                <time dateTime={announcement.created_at ?? undefined}>
                  {formatAnnouncementDate(announcement.created_at)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <CreateAnnouncementModal
          courseId={courseId}
          token={token}
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
          }}
        />
      )}
    </section>
  );
}

function formatAnnouncementDate(value: string | null) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function CreateAnnouncementModal({
  courseId,
  token,
  onCancel,
  onCreated,
}: {
  courseId: string;
  token: string;
  onCancel: () => void;
  onCreated: () => void;
}) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function validateBeforeHold() {
    const form = formRef.current;
    if (!form?.checkValidity()) {
      form?.reportValidity();
      return false;
    }
    if (!content.trim()) {
      setError("Enter announcement content.");
      return false;
    }
    setError("");
    return true;
  }

  async function submit() {
    setSaving(true);
    setError("");
    try {
      await request(
        `/courses/${courseId}/announcements`,
        {
          method: "POST",
          body: JSON.stringify({ content: content.trim() }),
        },
        token,
      );
      onCreated();
    } catch (submitError) {
      setError((submitError as Error).message);
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onClick={() => {
        if (!saving) onCancel();
      }}
    >
      <dialog
        open
        className="modal announcement-composer"
        aria-labelledby="announcement-form-title"
        onClick={(event) => event.stopPropagation()}
      >
        <form
          ref={formRef}
          onSubmit={(event) => event.preventDefault()}
        >
          <h2 id="announcement-form-title">New announcement</h2>
          <label className="assignment-form-field">
            Announcement content
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              required
              autoFocus
              rows={9}
              disabled={saving}
              placeholder="Share an update with everyone enrolled in this course."
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="confirm-dialog-actions">
            <button
              type="button"
              className="button"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
            <HoldToSubmitButton
              actionLabel="Hold to send"
              busy={saving}
              busyLabel="Sending…"
              onHold={() => void submit()}
              onHoldStart={validateBeforeHold}
            />
          </div>
          <p className="field-hint">
            Hold the button for 2 seconds to send this announcement.
          </p>
        </form>
      </dialog>
    </div>
  );
}
