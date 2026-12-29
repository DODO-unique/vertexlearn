import { useEffect, useState } from "react";
import { useParams } from "react-router";
import AssignmentDetailModal from "../../../components/AssignmentDetailModal";
import { useAuth } from "../../../hooks/useAuth";
import { request } from "../../../lib/api";
import { getAssignmentTotalMarks } from "../../../lib/assignments";
import type { Assignment, Enrollment } from "../../../lib/types";

type AssessmentsState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | { status: "ready"; assignments: Assignment[] };

export default function StudentAssessmentsPage() {
  const { courseId = "" } = useParams();
  return <CourseAssessments key={courseId} courseId={courseId} />;
}

function CourseAssessments({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<AssessmentsState>({ status: "loading" });
  const [selected, setSelected] = useState<Assignment | null>(null);
  const [submitted, setSubmitted] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const enrollments = (await request(
          "/enrollments/me",
          {},
          token,
        )) as Enrollment[];
        if (!enrollments.some((enrollment) => enrollment.course_id === courseId)) {
          if (active) setState({ status: "notfound" });
          return;
        }

        const assignments = (await request(
          `/courses/${courseId}/assignments`,
          {},
          token,
        )) as Assignment[];
        if (active) setState({ status: "ready", assignments });
      } catch (error) {
        if (active) {
          setState({ status: "error", message: (error as Error).message });
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [courseId, token]);

  return (
    <section>
      <h2>Assessments</h2>
      {state.status === "loading" && <p>Loading assessments…</p>}
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "notfound" && (
        <p role="alert">This course is not in your enrollments.</p>
      )}
      {state.status === "ready" && state.assignments.length === 0 && (
        <p>No assessments are available in this course yet.</p>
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
                  {assignment.title ?? "Untitled assessment"}
                </span>
                <span className="assignment-card-instructions">
                  {assignment.instructions ?? ""}
                </span>
                <span className="assignment-card-meta">
                  <span>{getAssignmentTotalMarks(assignment.rubric)} marks</span>
                  <span>{formatDueDate(assignment.due_date)}</span>
                </span>
                {submitted.has(assignment.id) && (
                  <span className="assignment-submitted-label">Submitted</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <AssignmentDetailModal
          assignment={selected}
          onClose={() => setSelected(null)}
        >
          <SubmissionForm
            assignmentId={selected.id}
            token={token}
            submitted={submitted.has(selected.id)}
            onSubmitted={() =>
              setSubmitted((current) => new Set(current).add(selected.id))
            }
          />
        </AssignmentDetailModal>
      )}
    </section>
  );
}

function SubmissionForm({
  assignmentId,
  token,
  submitted,
  onSubmitted,
}: {
  assignmentId: string;
  token: string;
  submitted: boolean;
  onSubmitted: () => void;
}) {
  const [fileUrl, setFileUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await request(
        `/assignments/${assignmentId}/submit`,
        {
          method: "POST",
          body: JSON.stringify({ fileUrl: fileUrl.trim() }),
        },
        token,
      );
      onSubmitted();
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="assignment-submission-form" onSubmit={(event) => void submit(event)}>
      <h3>Submit your assessment</h3>
      {submitted ? (
        <p role="status">Your assessment link has been submitted.</p>
      ) : (
        <>
          <label className="assignment-form-field">
            Document link
            <input
              type="url"
              value={fileUrl}
              onChange={(event) => setFileUrl(event.target.value)}
              placeholder="https://…"
              required
              disabled={saving}
            />
          </label>
          <p className="field-hint">
            Paste a shareable link to your document. Direct file uploads aren’t
            supported here.
          </p>
          {error && <p role="alert">{error}</p>}
          <button
            type="submit"
            className="button button-primary"
            disabled={saving}
          >
            {saving ? "Submitting…" : "Submit assessment"}
          </button>
        </>
      )}
    </form>
  );
}

function formatDueDate(value: Assignment["due_date"]) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(value));
}
