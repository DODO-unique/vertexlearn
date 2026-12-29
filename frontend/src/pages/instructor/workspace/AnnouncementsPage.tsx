import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useParams } from "react-router";
import HoldToSubmitButton from "../../../components/HoldToSubmitButton";
import AnnouncementHistory from "../../../components/common/AnnouncementHistory";
import { request } from "../../../lib/api";
import { useAuth } from "../../../hooks/useAuth";

export default function AnnouncementsPage() {
  const { courseId = "" } = useParams();
  return <CourseAnnouncements key={courseId} courseId={courseId} />;
}

function CourseAnnouncements({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [creating, setCreating] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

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

      <AnnouncementHistory courseId={courseId} refreshKey={refreshKey} />

      {creating && (
        <CreateAnnouncementModal
          courseId={courseId}
          token={token}
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            setRefreshKey((key) => key + 1);
          }}
        />
      )}
    </section>
  );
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
