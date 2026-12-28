import { useState } from "react";
import { useParams } from "react-router";
import {
  ArrowDown,
  ArrowUp,
  FileText,
  ListChecks,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { request } from "../../../lib/api";
import type { Lecture } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { useModuleLessons } from "../../../hooks/useModuleLessons";
import ConfirmDialog from "../../../components/ConfirmDialog";
import LessonEditor from "../../../components/LessonEditor";

export default function PenLessonsPage() {
  const { moduleId = "" } = useParams();
  const { token } = useAuth();
  const { state, reload } = useModuleLessons(moduleId);
  const [editing, setEditing] = useState<Lecture | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Lecture | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const lessons = state.status === "ready" ? state.lessons : [];

  async function reorder(from: number, to: number) {
    if (to < 0 || to >= lessons.length) return;
    const next = [...lessons];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setActionError("");
    try {
      await request(
        `/modules/${moduleId}/lectures/order`,
        {
          method: "PUT",
          body: JSON.stringify({ order: next.map((lesson) => lesson.id) }),
        },
        token,
      );
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    setActionError("");
    try {
      await request(`/lectures/${deleting.id}`, { method: "DELETE" }, token);
      setDeleting(null);
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pen-page">
      <div className="overview-header">
        <h2>Lessons</h2>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setCreating(true)}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" /> Append lesson
        </button>
      </div>

      {state.status === "loading" && <p>Loading lessons…</p>}

      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button type="button" className="link-button" onClick={reload}>
            Retry
          </button>
        </p>
      )}

      {actionError && <p role="alert">{actionError}</p>}

      {state.status === "ready" && lessons.length === 0 && (
        <p>No lessons in this module yet. Append your first lesson.</p>
      )}

      {lessons.length > 0 && (
        <ol className="lesson-list lesson-list-manage">
          {lessons.map((lesson, index) => (
            <li key={lesson.id} className="lesson-row">
              <span className="lesson-position">{lesson.order_index + 1}</span>
              <span className="lesson-title">{lesson.title}</span>
              <span className="lesson-indicators">
                {lesson.video_url && (
                  <span className="badge" title="Has video">
                    <Play size={14} strokeWidth={2} aria-hidden="true" /> Video
                  </span>
                )}
                {lesson.resource_urls.length > 0 && (
                  <span className="badge" title="Document links">
                    <FileText size={14} strokeWidth={2} aria-hidden="true" />{" "}
                    {lesson.resource_urls.length}
                  </span>
                )}
                <span
                  className={`badge ${lesson.quiz ? "badge-on" : "badge-off"}`}
                  title={lesson.quiz ? "Quiz added" : "No quiz"}
                >
                  <ListChecks size={14} strokeWidth={2} aria-hidden="true" />{" "}
                  {lesson.quiz ? "Quiz" : "No quiz"}
                </span>
              </span>
              <span className="lesson-actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${lesson.title} up`}
                  disabled={index === 0}
                  onClick={() => void reorder(index, index - 1)}
                >
                  <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${lesson.title} down`}
                  disabled={index === lessons.length - 1}
                  onClick={() => void reorder(index, index + 1)}
                >
                  <ArrowDown size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Edit ${lesson.title}`}
                  onClick={() => setEditing(lesson)}
                >
                  <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  aria-label={`Delete ${lesson.title}`}
                  onClick={() => setDeleting(lesson)}
                >
                  <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}

      {(creating || editing) && (
        <LessonEditor
          moduleId={moduleId}
          lesson={editing}
          nextOrderIndex={lessons.length}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={() => {
            setCreating(false);
            setEditing(null);
            reload();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete lesson"
          message={`Delete “${deleting.title}” and its quiz? This cannot be undone.`}
          busy={busy}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
