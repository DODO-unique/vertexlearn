import { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { getAssignmentRubric } from "../lib/assignments";
import { request } from "../lib/api";
import type { AssignmentSubmission } from "../lib/types";

type SubmissionsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; submissions: AssignmentSubmission[] };

export default function SubmissionEvaluation({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<SubmissionsState>({ status: "loading" });
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AssignmentSubmission | null>(null);

  useEffect(() => {
    let active = true;
    request(`/courses/${courseId}/submissions`, {}, token)
      .then((submissions) => {
        if (active) {
          setState({
            status: "ready",
            submissions: submissions as AssignmentSubmission[],
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ status: "error", message: (error as Error).message });
        }
      });
    return () => {
      active = false;
    };
  }, [courseId, token]);

  const loadSubmissions = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const submissions = (await request(
        `/courses/${courseId}/submissions`,
        {},
        token,
      )) as AssignmentSubmission[];
      setState({ status: "ready", submissions });
    } catch (error) {
      setState({ status: "error", message: (error as Error).message });
    }
  }, [courseId, token]);

  const filteredSubmissions =
    state.status === "ready"
      ? state.submissions.filter((submission) =>
          submission.candidate_name
            .toLocaleLowerCase()
            .includes(search.trim().toLocaleLowerCase()),
        )
      : [];

  function updateGrade(submissionId: string, grade: number) {
    setState((current) =>
      current.status === "ready"
        ? {
            ...current,
            submissions: current.submissions.map((submission) =>
              submission.id === submissionId
                ? { ...submission, grade }
                : submission,
            ),
          }
        : current,
    );
    setSelected(null);
  }

  return (
    <section className="submission-evaluation" aria-labelledby="evaluation-title">
      <div className="overview-header">
        <div>
          <h3 id="evaluation-title">Submitted assignments</h3>
          <p className="field-hint">
            Open a submission to review the work and award marks.
          </p>
        </div>
        <label className="submission-search">
          <Search size={17} aria-hidden="true" />
          <span className="visually-hidden">Search candidates</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search candidates"
          />
        </label>
      </div>

      {state.status === "loading" && <p>Loading submissions…</p>}
      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button type="button" className="link-button" onClick={() => void loadSubmissions()}>
            Retry
          </button>
        </p>
      )}
      {state.status === "ready" && state.submissions.length === 0 && (
        <p>No assignments have been submitted yet.</p>
      )}
      {state.status === "ready" &&
        state.submissions.length > 0 &&
        filteredSubmissions.length === 0 && (
          <p>No candidates match “{search}”.</p>
        )}
      {filteredSubmissions.length > 0 && (
        <ul className="submission-list">
          {filteredSubmissions.map((submission) => (
            <li key={submission.id}>
              <button
                type="button"
                className="submission-row"
                onClick={() => setSelected(submission)}
              >
                <span className="submission-row-main">
                  <strong>{submission.assignment_title}</strong>
                  <span>{submission.candidate_name}</span>
                </span>
                <span className="submission-row-meta">
                  <span>{formatSubmittedAt(submission.submitted_at)}</span>
                  <span className={submission.grade == null ? "submission-pending" : "submission-graded"}>
                    {submission.grade == null
                      ? "Needs evaluation"
                      : `${submission.grade} marks`}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <EvaluationModal
          key={selected.id}
          submission={selected}
          token={token}
          onClose={() => setSelected(null)}
          onGraded={(grade) => updateGrade(selected.id, grade)}
        />
      )}
    </section>
  );
}

function EvaluationModal({
  submission,
  token,
  onClose,
  onGraded,
}: {
  submission: AssignmentSubmission;
  token: string;
  onClose: () => void;
  onGraded: (grade: number) => void;
}) {
  const rubric = getAssignmentRubric(submission.rubric);
  const [scores, setScores] = useState<string[]>(() =>
    rubric.rubrics.map(() => (submission.grade == null ? "0" : "")),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const fileUrl = getWebUrl(submission.file_url);
  const scoreValues = scores.map(Number);
  const totalScore = Math.round(
    scoreValues.reduce((sum, score) => sum + score * 100, 0),
  ) / 100;
  const validScores = scores.every(
    (score, index) =>
      score.trim() !== "" &&
      Number.isFinite(scoreValues[index]) &&
      scoreValues[index] >= 0 &&
      scoreValues[index] <= rubric.rubrics[index].maxPoints,
  ) && totalScore <= 999.99;
  const hasImagePreview =
    fileUrl !== null &&
    /\.(png|jpe?g|gif|webp|avif)$/i.test(new URL(fileUrl).pathname);

  function updateScore(index: number, value: string) {
    setScores((current) =>
      current.map((score, scoreIndex) =>
        scoreIndex === index ? value : score,
      ),
    );
    setError("");
  }

  async function submitGrade(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validScores) {
      setError("Enter a mark between zero and the maximum for each rubric.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await request(
        `/submissions/${submission.id}/grade`,
        {
          method: "PUT",
          body: JSON.stringify({ grade: totalScore }),
        },
        token,
      );
      onGraded(totalScore);
    } catch (submitError) {
      setError((submitError as Error).message);
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <dialog
        open
        className="modal evaluation-modal"
        aria-labelledby="evaluation-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="assignment-detail-header">
          <div>
            <h2 id="evaluation-modal-title">{submission.assignment_title}</h2>
            <p className="evaluation-candidate">{submission.candidate_name}</p>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close evaluation"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <dl className="assignment-detail-meta">
          <div>
            <dt>Submitted</dt>
            <dd>{formatSubmittedAt(submission.submitted_at)}</dd>
          </div>
          <div>
            <dt>Maximum marks</dt>
            <dd>{rubric.total}</dd>
          </div>
          {submission.grade != null && (
            <div>
              <dt>Previously awarded</dt>
              <dd>{submission.grade} marks</dd>
            </div>
          )}
        </dl>
        {submission.grade != null && (
          <p className="evaluation-note">
            Individual rubric marks are not stored. Enter them again to update
            this evaluation.
          </p>
        )}

        <section className="submission-file">
          <h3>Submitted work</h3>
          {fileUrl ? (
            <>
              {hasImagePreview && !previewFailed && (
                <a href={fileUrl} target="_blank" rel="noreferrer">
                  <img
                    className="submission-thumbnail"
                    src={fileUrl}
                    alt={`Preview of ${submission.candidate_name}'s submission`}
                    onError={() => setPreviewFailed(true)}
                  />
                </a>
              )}
              <a href={fileUrl} target="_blank" rel="noreferrer">
                Open submitted file
              </a>
            </>
          ) : (
            <p>The submitted file URL is unavailable.</p>
          )}
        </section>

        <form className="evaluation-form" onSubmit={(event) => void submitGrade(event)}>
          <h3>Rubric marks</h3>
          {rubric.rubrics.map((item, index) => {
            const numericScore = Number(scores[index]);
            const sliderValue = Number.isFinite(numericScore)
              ? Math.min(item.maxPoints, Math.max(0, numericScore))
              : 0;
            return (
              <div className="evaluation-rubric-item" key={`${item.title}-${index}`}>
                <div className="evaluation-rubric-heading">
                  <label htmlFor={`rubric-score-${index}`}>{item.title}</label>
                  <span>out of {item.maxPoints}</span>
                </div>
                <input
                  className="evaluation-slider"
                  type="range"
                  min={0}
                  max={item.maxPoints}
                  step={0.01}
                  value={sliderValue}
                  aria-label={`${item.title} marks slider`}
                  onChange={(event) => updateScore(index, event.target.value)}
                  disabled={saving}
                />
                <div className="evaluation-score-input">
                  <input
                    id={`rubric-score-${index}`}
                    type="number"
                    min={0}
                    max={item.maxPoints}
                    step={0.01}
                    value={scores[index]}
                    onChange={(event) => updateScore(index, event.target.value)}
                    required
                    disabled={saving}
                  />
                  <span>/ {item.maxPoints}</span>
                </div>
              </div>
            );
          })}
          <div className="evaluation-total" aria-live="polite">
            <span>Final marks</span>
            <strong>
              {validScores ? totalScore : "—"} / {rubric.total}
            </strong>
          </div>
          {totalScore > 999.99 && (
            <p className="field-error" role="alert">
              The final mark cannot exceed 999.99.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="confirm-dialog-actions">
            <button type="button" className="button" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={saving || !validScores}
            >
              {saving ? "Saving…" : "Submit evaluation"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

function getWebUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function formatSubmittedAt(value: string | null) {
  if (!value) return "Submission time unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Submission time unavailable"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}
