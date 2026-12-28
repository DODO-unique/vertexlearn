import { useState } from "react";
import { Link, useParams } from "react-router";
import { ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { request } from "../../../lib/api";
import type { Lecture } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { useModuleLessons } from "../../../hooks/useModuleLessons";
import { paths } from "../../../router/paths";
import ConfirmDialog from "../../../components/ConfirmDialog";
import LessonEditor from "../../../components/LessonEditor";

export default function PenQuizzesPage() {
  const { courseId = "", moduleId = "" } = useParams();
  const { token } = useAuth();
  const { state, reload } = useModuleLessons(moduleId);
  const [editing, setEditing] = useState<Lecture | null>(null);
  const [deleting, setDeleting] = useState<Lecture | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const lessons = state.status === "ready" ? state.lessons : [];

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    setActionError("");
    try {
      await request(
        `/lectures/${deleting.id}/quiz`,
        { method: "DELETE" },
        token,
      );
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
        <h2>Quizzes</h2>
      </div>
      <p className="field-hint">
        Quizzes are attached to lessons. Manage them here or from the lesson
        editor — both use the same data.
      </p>

      {state.status === "loading" && <p>Loading quizzes…</p>}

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
        <p>
          This module has no lessons.{" "}
          <Link to={paths.instructor.workspace.penLessons(courseId, moduleId)}>
            Append a lesson
          </Link>{" "}
          to attach a quiz.
        </p>
      )}

      {lessons.length > 0 && (
        <ul className="quiz-list">
          {lessons.map((lesson) => (
            <li key={lesson.id} className="quiz-row">
              <div className="quiz-row-main">
                <span className="lesson-title">{lesson.title}</span>
                {lesson.quiz ? (
                  <span className="badge badge-on">
                    <ListChecks size={14} strokeWidth={2} aria-hidden="true" />{" "}
                    {lesson.quiz.questions.length}{" "}
                    {lesson.quiz.questions.length === 1
                      ? "question"
                      : "questions"}
                  </span>
                ) : (
                  <span className="badge badge-off">No quiz</span>
                )}
              </div>
              <span className="lesson-actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => setEditing(lesson)}
                >
                  {lesson.quiz ? (
                    <>
                      <Pencil size={16} strokeWidth={2} aria-hidden="true" /> Edit
                      quiz
                    </>
                  ) : (
                    <>
                      <Plus size={16} strokeWidth={2} aria-hidden="true" /> Add
                      quiz
                    </>
                  )}
                </button>
                {lesson.quiz && (
                  <button
                    type="button"
                    className="icon-button icon-button-danger"
                    aria-label={`Delete quiz for ${lesson.title}`}
                    onClick={() => setDeleting(lesson)}
                  >
                    <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <LessonEditor
          moduleId={moduleId}
          lesson={editing}
          nextOrderIndex={lessons.length}
          focusQuiz
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete quiz"
          message={`Delete the quiz for “${deleting.title}”? This cannot be undone.`}
          busy={busy}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
