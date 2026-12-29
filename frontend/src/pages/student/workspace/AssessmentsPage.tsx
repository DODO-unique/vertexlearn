import { useEffect, useState } from "react";
import { useParams } from "react-router";
import AssignmentDetailModal from "../../../components/AssignmentDetailModal";
import { useAuth } from "../../../hooks/useAuth";
import { request } from "../../../lib/api";
import { getAssignmentTotalMarks } from "../../../lib/assignments";
import type {
  Assignment,
  Enrollment,
  StudentAssignmentSubmission,
} from "../../../lib/types";

type AssessmentsState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      assignments: Assignment[];
      submissions: StudentAssignmentSubmission[];
    };

export default function StudentAssessmentsPage() {
  const { courseId = "" } = useParams();
  return <CourseAssessments key={courseId} courseId={courseId} />;
}

function CourseAssessments({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<AssessmentsState>({ status: "loading" });
  const [selected, setSelected] = useState<Assignment | null>(null);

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

        const [assignments, submissions] = await Promise.all([
          request(`/courses/${courseId}/assignments`, {}, token),
          request(`/courses/${courseId}/submissions/me`, {}, token),
        ]);
        if (active)
          setState({
            status: "ready",
            assignments: assignments as Assignment[],
            submissions: submissions as StudentAssignmentSubmission[],
          });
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

  const submissionsByAssignment = new Map<
    string,
    StudentAssignmentSubmission
  >();
  if (state.status === "ready") {
    for (const submission of state.submissions) {
      if (
        submission.assignment_id &&
        !submissionsByAssignment.has(submission.assignment_id)
      )
        submissionsByAssignment.set(submission.assignment_id, submission);
    }
  }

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
          {state.assignments.map((assignment) => {
            const submission = submissionsByAssignment.get(assignment.id);
            return (
              <li key={assignment.id}>
                <button
                  type="button"
                  className={`assignment-card${submission ? " assignment-card-submitted" : ""}`}
                  onClick={() => setSelected(assignment)}
                >
                  <span className="assignment-card-title">
                    {assignment.title ?? "Untitled assessment"}
                  </span>
                  <span className="assignment-card-instructions">
                    {assignment.instructions ?? ""}
                  </span>
                  <span className="assignment-card-meta">
                    <span>
                      {getAssignmentTotalMarks(assignment.rubric)} marks
                    </span>
                    <span>{formatDueDate(assignment.due_date)}</span>
                  </span>
                  {submission && (
                    <AssignmentStatus
                      submission={submission}
                      totalMarks={getAssignmentTotalMarks(assignment.rubric)}
                    />
                  )}
                </button>
              </li>
            );
          })}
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
            submission={submissionsByAssignment.get(selected.id)}
            totalMarks={getAssignmentTotalMarks(selected.rubric)}
            onSubmitted={(submission) =>
              setState((current) =>
                current.status === "ready"
                  ? {
                      ...current,
                      submissions: [submission, ...current.submissions],
                    }
                  : current,
              )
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
  submission,
  totalMarks,
  onSubmitted,
}: {
  assignmentId: string;
  token: string;
  submission?: StudentAssignmentSubmission;
  totalMarks: number;
  onSubmitted: (submission: StudentAssignmentSubmission) => void;
}) {
  const [fileUrl, setFileUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const created = (await request(
        `/assignments/${assignmentId}/submit`,
        {
          method: "POST",
          body: JSON.stringify({ fileUrl: fileUrl.trim() }),
        },
        token,
      )) as StudentAssignmentSubmission;
      onSubmitted(created);
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="assignment-submission-form" onSubmit={(event) => void submit(event)}>
      <h3>{submission ? "Your submission" : "Submit your assessment"}</h3>
      {submission ? (
        <div className="assignment-submission-status" role="status">
          <AssignmentStatus
            submission={submission}
            totalMarks={totalMarks}
          />
          {submission.submitted_at && (
            <p>Submitted {formatSubmittedAt(submission.submitted_at)}</p>
          )}
          {submission.file_url && (
            <p>
              <a href={submission.file_url} target="_blank" rel="noreferrer">
                View submitted document
              </a>
            </p>
          )}
          {submission.feedback && (
            <p>
              <strong>Instructor feedback:</strong> {submission.feedback}
            </p>
          )}
        </div>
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

function AssignmentStatus({
  submission,
  totalMarks,
}: {
  submission: StudentAssignmentSubmission;
  totalMarks: number;
}) {
  const checked = submission.grade !== null;

  return (
    <span
      className={`assignment-submitted-label${checked ? " assignment-checked-label" : " assignment-review-label"}`}
    >
      {checked
        ? `Checked · ${submission.grade} / ${totalMarks} marks`
        : "Submitted · Awaiting review"}
    </span>
  );
}

function formatDueDate(value: Assignment["due_date"]) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatSubmittedAt(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
