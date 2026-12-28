import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router";
import { ArrowDown, ArrowUp, Pen, Pencil, Plus, Trash2 } from "lucide-react";
import { request } from "../../../lib/api";
import type { Module } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { paths } from "../../../router/paths";
import ConfirmDialog from "../../../components/ConfirmDialog";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; modules: Module[] };

export default function ModulesPage() {
  const { courseId = "" } = useParams();
  return <CourseModules key={courseId} courseId={courseId} />;
}

function CourseModules({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Module | null>(null);
  const [deleting, setDeleting] = useState<Module | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(() => {
    setState({ status: "loading" });
    request(`/instructor/courses/${courseId}/modules`, {}, token)
      .then((modules: Module[]) => setState({ status: "ready", modules }))
      .catch((e: unknown) =>
        setState({ status: "error", message: (e as Error).message }),
      );
  }, [courseId, token]);

  useEffect(load, [load]);

  const modules = state.status === "ready" ? state.modules : [];

  async function reorder(from: number, to: number) {
    if (to < 0 || to >= modules.length) return;
    const next = [...modules];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setState({ status: "ready", modules: next });
    setActionError("");
    try {
      await request(
        `/instructor/courses/${courseId}/modules/order`,
        {
          method: "PUT",
          body: JSON.stringify({ order: next.map((m) => m.id) }),
        },
        token,
      );
    } catch (e) {
      setActionError((e as Error).message);
      load();
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    setActionError("");
    try {
      await request(`/modules/${deleting.id}`, { method: "DELETE" }, token);
      setDeleting(null);
      load();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="overview-header">
        <h2>Modules</h2>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setCreating(true)}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" /> Create module
        </button>
      </div>

      {state.status === "loading" && <p>Loading modules…</p>}

      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button type="button" className="link-button" onClick={load}>
            Retry
          </button>
        </p>
      )}

      {actionError && <p role="alert">{actionError}</p>}

      {state.status === "ready" && modules.length === 0 && (
        <p>No modules yet. Create your first module to get started.</p>
      )}

      {modules.length > 0 && (
        <ul className="module-grid">
          {modules.map((module, index) => (
            <li key={module.id} className="module-card">
              <Link
                className="pen-button"
                title="Open the authoring workspace"
                aria-label={`Open authoring workspace for ${module.title}`}
                to={paths.instructor.workspace.pen(courseId, module.id)}
              >
                <Pen size={16} strokeWidth={2} aria-hidden="true" />
              </Link>

              <Link
                className="module-card-body"
                to={paths.instructor.workspace.moduleOverview(courseId, module.id)}
              >
                <h3>{module.title}</h3>
                <p className="module-card-meta">
                  <span>
                    {module.lesson_count}{" "}
                    {module.lesson_count === 1 ? "lesson" : "lessons"}
                  </span>
                  <span>
                    {module.quiz_count}{" "}
                    {module.quiz_count === 1 ? "quiz" : "quizzes"}
                  </span>
                </p>
              </Link>

              <div className="module-card-actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${module.title} up`}
                  disabled={index === 0}
                  onClick={() => void reorder(index, index - 1)}
                >
                  <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${module.title} down`}
                  disabled={index === modules.length - 1}
                  onClick={() => void reorder(index, index + 1)}
                >
                  <ArrowDown size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Edit ${module.title}`}
                  onClick={() => setEditing(module)}
                >
                  <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  aria-label={`Delete ${module.title}`}
                  onClick={() => setDeleting(module)}
                >
                  <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(creating || editing) && (
        <ModuleTitleForm
          initialTitle={editing?.title ?? ""}
          heading={editing ? "Edit module" : "Create module"}
          submitLabel={editing ? "Save module" : "Create module"}
          onCancel={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSubmit={async (title) => {
            if (editing) {
              await request(
                `/modules/${editing.id}`,
                { method: "PUT", body: JSON.stringify({ title }) },
                token,
              );
            } else {
              await request(
                `/courses/${courseId}/modules`,
                {
                  method: "POST",
                  body: JSON.stringify({ title, orderIndex: modules.length }),
                },
                token,
              );
            }
            setCreating(false);
            setEditing(null);
            load();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete module"
          message={`Delete “${deleting.title}” and all of its lessons and quizzes? This cannot be undone.`}
          busy={busy}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </section>
  );
}

function ModuleTitleForm({
  initialTitle,
  heading,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  initialTitle: string;
  heading: string;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (title: string) => Promise<void>;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSubmit(title.trim());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" role="presentation" onClick={onCancel}>
      <dialog
        open
        className="modal"
        aria-labelledby="module-form-title"
        onClick={(event) => event.stopPropagation()}
      >
        <form onSubmit={(e) => void handleSubmit(e)}>
          <h2 id="module-form-title">{heading}</h2>
          <label>
            Module title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={2}
              autoFocus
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
            <button className="button button-primary" disabled={saving}>
              {saving ? "Saving…" : submitLabel}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
