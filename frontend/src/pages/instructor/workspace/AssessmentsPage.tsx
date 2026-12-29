import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useParams } from "react-router";
import AssignmentDetailModal from "../../../components/AssignmentDetailModal";
import HoldToSubmitButton from "../../../components/HoldToSubmitButton";
import RubricEditorModal from "../../../components/RubricEditorModal";
import SubmissionEvaluation from "../../../components/SubmissionEvaluation";
import type { AssignmentRubric } from "../../../lib/assignments";
import { getAssignmentTotalMarks } from "../../../lib/assignments";
import { request } from "../../../lib/api";
import type { Assignment } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";

export default function AssessmentsPage() {
  const { courseId = "" } = useParams();
  const [activeTab, setActiveTab] = useState<"evaluate" | "create">("create");

  return (
    <section className="assessments-page">
      <h2>Assessments</h2>
      <div className="assessment-tabs" role="tablist" aria-label="Assessments">
        <button
          id="evaluate-tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "evaluate"}
          aria-controls="evaluate-panel"
          className={activeTab === "evaluate" ? "active" : ""}
          onClick={() => setActiveTab("evaluate")}
        >
          Evaluate
        </button>
        <button
          id="create-tab"
          type="button"
          role="tab"
          aria-selected={activeTab === "create"}
          aria-controls="create-panel"
          className={activeTab === "create" ? "active" : ""}
          onClick={() => setActiveTab("create")}
        >
          Create
        </button>
      </div>

      <div
        id="evaluate-panel"
        role="tabpanel"
        aria-labelledby="evaluate-tab"
        hidden={activeTab !== "evaluate"}
      >
        {activeTab === "evaluate" && <SubmissionEvaluation courseId={courseId} />}
      </div>
      <div
        id="create-panel"
        role="tabpanel"
        aria-labelledby="create-tab"
        hidden={activeTab !== "create"}
      >
        <CreateAssignments courseId={courseId} />
      </div>
    </section>
  );
}

type AssignmentState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; assignments: Assignment[] };

function CreateAssignments({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<AssignmentState>({ status: "loading" });
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<Assignment | null>(null);

  const fetchAssignments = useCallback(() => {
    request(`/courses/${courseId}/assignments`, {}, token)
      .then((assignments: Assignment[]) => setState({ status: "ready", assignments }))
      .catch((error: unknown) =>
        setState({ status: "error", message: (error as Error).message }),
      );
  }, [courseId, token]);

  const load = useCallback(() => {
    setState({ status: "loading" });
    fetchAssignments();
  }, [fetchAssignments]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  return (
    <div>
      <div className="overview-header">
        <h3>Assignments</h3>
        <button
          type="button"
          className="button button-primary"
          onClick={() => setCreating(true)}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" /> New Assignment
        </button>
      </div>

      {state.status === "loading" && <p>Loading assignments…</p>}
      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button type="button" className="link-button" onClick={load}>
            Retry
          </button>
        </p>
      )}
      {state.status === "ready" && state.assignments.length === 0 && (
        <p>No assignments yet. Create one to get started.</p>
      )}
      {state.status === "ready" && state.assignments.length > 0 && (
        <ul className="assignment-grid">
          {state.assignments.map((assignment) => (
            <li key={assignment.id}>
              <button
                type="button"
                className="assignment-card"
                onClick={() => setSelected(assignment)}
              >
                <span className="assignment-card-title">
                  {assignment.title ?? "Untitled assignment"}
                </span>
                <span className="assignment-card-instructions">
                  {assignment.instructions ?? ""}
                </span>
                <span className="assignment-card-meta">
                  <span>{getAssignmentTotalMarks(assignment.rubric)} marks</span>
                  <span>{formatDueDate(assignment.due_date)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <CreateAssignmentModal
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
          }}
          courseId={courseId}
          token={token}
        />
      )}
      {selected && (
        <AssignmentDetailModal
          assignment={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function formatDueDate(value: Assignment["due_date"]) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(value));
}

function CreateAssignmentModal({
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
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [rubric, setRubric] = useState<AssignmentRubric | null>(null);
  const [editingRubric, setEditingRubric] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  async function submit() {
    setSaving(true);
    setError("");
    try {
      await request(
        "/assignments",
        {
          method: "POST",
          body: JSON.stringify({
            courseId,
            title: title.trim(),
            instructions: instructions.trim(),
            dueDate: dueDate || undefined,
            rubric: rubric ?? undefined,
          }),
        },
        token,
      );
      onCreated();
    } catch (submitError) {
      setError((submitError as Error).message);
      setSaving(false);
    }
  }

  function validateBeforeHold() {
    const form = formRef.current;
    if (!form?.checkValidity()) {
      form?.reportValidity();
      return false;
    }
    if (title.trim().length < 2) {
      setError("Enter a title with at least 2 non-space characters.");
      return false;
    }
    if (!instructions.trim()) {
      setError("Enter assignment instructions.");
      return false;
    }
    setError("");
    return true;
  }

  return (
    <div className="modal-overlay" role="presentation" onClick={onCancel}>
      <dialog
        open
        className="modal assignment-form-modal"
        aria-labelledby="assignment-form-title"
        onClick={(event) => event.stopPropagation()}
      >
        <form
          ref={formRef}
          onSubmit={(event) => event.preventDefault()}
        >
          <h2 id="assignment-form-title">New Assignment</h2>
          <label className="assignment-form-field">
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              minLength={2}
              maxLength={200}
              autoFocus
              disabled={saving}
            />
          </label>
          <label className="assignment-form-field">
            Instructions
            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              required
              rows={5}
              disabled={saving}
            />
          </label>
          <label className="assignment-form-field">
            Due date
            <input
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              disabled={saving}
            />
          </label>
          <div className="assignment-rubric-control">
            <button
              type="button"
              className="button"
              onClick={() => setEditingRubric(true)}
              disabled={saving}
            >
              Set rubric
            </button>
            {rubric && (
              <span className="field-hint">
                {rubric.rubrics.length} {rubric.rubrics.length === 1 ? "item" : "items"} ·{" "}
                {rubric.total} marks
              </span>
            )}
          </div>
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
              actionLabel="Hold to create"
              busy={saving}
              busyLabel="Creating…"
              onHold={() => void submit()}
              onHoldStart={validateBeforeHold}
            />
          </div>
          <p className="field-hint">Hold the button for 2 seconds to create.</p>
        </form>
      </dialog>
      {editingRubric && (
        <RubricEditorModal
          initialRubric={rubric}
          onCancel={() => setEditingRubric(false)}
          onSave={(nextRubric) => {
            setRubric(nextRubric);
            setEditingRubric(false);
          }}
        />
      )}
    </div>
  );
}
