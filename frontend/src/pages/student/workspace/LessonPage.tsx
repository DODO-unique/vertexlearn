import { useEffect, useRef, useState } from "react";
import ReactPlayer from "react-player";
import { Link, useParams } from "react-router";
import { ApiError, request } from "../../../lib/api";
import type {
  CourseModuleCollection,
  Enrollment,
  LectureNote,
  QuizAttemptResult,
  StudentLessonQuiz,
} from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { paths } from "../../../router/paths";

type LessonState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      title: string;
      videoUrl: string | null;
      notes: LectureNote[];
      quiz: StudentLessonQuiz | null;
    };

export default function StudentLessonPage() {
  const {
    courseId = "",
    moduleId = "",
    lessonId = "",
  } = useParams();
  return (
    <CourseLesson
      key={`${courseId}:${moduleId}:${lessonId}`}
      courseId={courseId}
      moduleId={moduleId}
      lessonId={lessonId}
    />
  );
}

function CourseLesson({
  courseId,
  moduleId,
  lessonId,
}: {
  courseId: string;
  moduleId: string;
  lessonId: string;
}) {
  const { token } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<LessonState>({ status: "loading" });
  const [activeTab, setActiveTab] = useState<"lesson" | "quiz">("lesson");
  const [currentTime, setCurrentTime] = useState(0);
  const [newNote, setNewNote] = useState<number | null>(null);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [editingNote, setEditingNote] = useState<LectureNote | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string[]>
  >({});
  const [quizResult, setQuizResult] = useState<QuizAttemptResult | null>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizError, setQuizError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadLesson() {
      try {
        const [course, enrollments] = await Promise.all([
          request(`/courses/${courseId}`, {}, token) as Promise<CourseModuleCollection>,
          request("/enrollments/me", {}, token) as Promise<Enrollment[]>,
        ]);
        if (!active) return;
        if (!enrollments.some((item) => item.course_id === courseId)) {
          setState({ status: "notfound" });
          return;
        }

        const module = course.modules.find((item) => item.id === moduleId);
        const lesson = module?.lectures.find((item) => item.id === lessonId);
        if (!lesson) {
          setState({ status: "notfound" });
          return;
        }
        const [notes, quiz] = await Promise.all([
          request(`/lectures/${lessonId}/notes`, {}, token) as Promise<
            LectureNote[]
          >,
          request(`/lectures/${lessonId}/quiz`, {}, token)
            .then((response) => response as StudentLessonQuiz)
            .catch((error: unknown) => {
              if (error instanceof ApiError && error.status === 404) return null;
              throw error;
            }),
        ]);
        if (active) {
          setState({
            status: "ready",
            title: lesson.title,
            videoUrl: lesson.video_url ?? null,
            notes,
            quiz,
          });
        }
      } catch (error) {
        if (active) {
          setState({ status: "error", message: (error as Error).message });
        }
      }
    }

    void loadLesson();
    return () => {
      active = false;
    };
  }, [courseId, moduleId, lessonId, token]);

  function updateNotes(update: (notes: LectureNote[]) => LectureNote[]) {
    setState((current) =>
      current.status === "ready"
        ? { ...current, notes: update(current.notes) }
        : current,
    );
  }

  function startNewNote() {
    setNotesError("");
    setEditingNote(null);
    setNewNote(Math.floor(videoRef.current?.currentTime ?? 0));
    setNewNoteContent("");
  }

  async function saveNewNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = newNoteContent.trim();
    if (newNote === null || !content) return;
    setSaving(true);
    setNotesError("");
    try {
      const note = (await request(
        `/lectures/${lessonId}/notes`,
        {
          method: "POST",
          body: JSON.stringify({ timestampSeconds: newNote, content }),
        },
        token,
      )) as LectureNote;
      updateNotes((notes) => [...notes, note].sort(byTimestamp));
      setNewNote(null);
      setNewNoteContent("");
    } catch (error) {
      setNotesError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function saveEditedNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingNote) return;
    const content = editingContent.trim();
    if (!content) return;
    setSaving(true);
    setNotesError("");
    try {
      await request(
        `/lectures/${lessonId}/notes/${editingNote.id}`,
        { method: "PUT", body: JSON.stringify({ content }) },
        token,
      );
      updateNotes((notes) =>
        notes.map((note) =>
          note.id === editingNote.id ? { ...note, content } : note,
        ),
      );
      setEditingNote(null);
      setEditingContent("");
    } catch (error) {
      setNotesError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(noteId: string) {
    setSaving(true);
    setNotesError("");
    try {
      await request(
        `/lectures/${lessonId}/notes/${noteId}`,
        { method: "DELETE" },
        token,
      );
      updateNotes((notes) => notes.filter((note) => note.id !== noteId));
      if (editingNote?.id === noteId) setEditingNote(null);
    } catch (error) {
      setNotesError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function seekTo(seconds: number) {
    if (videoRef.current) videoRef.current.currentTime = seconds;
  }

  async function submitQuiz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status !== "ready" || !state.quiz || submittingQuiz) return;

    setSubmittingQuiz(true);
    setQuizError("");
    try {
      const attempt = (await request(
        `/quizzes/${state.quiz.id}/attempt`,
        { method: "POST" },
        token,
      )) as { id: string };
      const result = (await request(
        `/attempts/${attempt.id}/submit`,
        {
          method: "POST",
          body: JSON.stringify({
            answers: state.quiz.questions.map((question) => ({
              questionId: question.id,
              selectedOptionIds: selectedAnswers[question.id] ?? [],
            })),
          }),
        },
        token,
      )) as QuizAttemptResult;
      setQuizResult(result);
    } catch (error) {
      setQuizError((error as Error).message);
    } finally {
      setSubmittingQuiz(false);
    }
  }

  function retakeQuiz() {
    setSelectedAnswers({});
    setQuizResult(null);
    setQuizError("");
  }

  function toggleQuizOption(questionId: string, optionId: string) {
    setSelectedAnswers((answers) => {
      const current = answers[questionId] ?? [];
      const question = state.status === "ready"
        ? state.quiz?.questions.find((item) => item.id === questionId)
        : undefined;
      const selected =
        question?.question_type === "multi_select"
          ? current.includes(optionId)
            ? current.filter((id) => id !== optionId)
            : [...current, optionId]
          : [optionId];
      return { ...answers, [questionId]: selected };
    });
  }

  return (
    <section className="student-lesson-page">
      <Link
        className="workspace-back student-module-back"
        to={paths.student.workspace.module(courseId, moduleId)}
      >
        ← Module lessons
      </Link>

      {state.status === "loading" && <p>Loading lesson…</p>}
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "notfound" && (
        <p role="alert">
          This lesson is unavailable in your enrolled course.{" "}
          <Link to={paths.myLearning}>Back to enrolled courses</Link>
        </p>
      )}
      {state.status === "ready" && (
        <>
          <h2>{state.title}</h2>
          <nav
            className="module-tabs lesson-page-tabs"
            role="tablist"
            aria-label="Lesson sections"
          >
            <button
              type="button"
              role="tab"
              id="lesson-tab"
              aria-selected={activeTab === "lesson"}
              aria-controls="lesson-tab-panel"
              className={activeTab === "lesson" ? "active" : ""}
              onClick={() => setActiveTab("lesson")}
            >
              Lesson
            </button>
            <button
              type="button"
              role="tab"
              id="quiz-tab"
              aria-selected={activeTab === "quiz"}
              aria-controls="lesson-tab-panel"
              className={activeTab === "quiz" ? "active" : ""}
              onClick={() => setActiveTab("quiz")}
            >
              Quiz
            </button>
          </nav>
          <div
            id="lesson-tab-panel"
            role="tabpanel"
            aria-labelledby={`${activeTab}-tab`}
          >
            {activeTab === "lesson" && (
              <div className="lesson-content-layout">
                <div className="lesson-player">
                  {state.videoUrl ? (
                    <ReactPlayer
                      ref={videoRef}
                      src={state.videoUrl}
                      controls
                      width="100%"
                      height="100%"
                      onTimeUpdate={(event) =>
                        setCurrentTime(
                          Math.floor(event.currentTarget.currentTime),
                        )
                      }
                    />
                  ) : (
                    <p>This lesson doesn’t have a video yet.</p>
                  )}
                </div>
                <aside className="lesson-notes" aria-label="Lesson notes">
                  <div className="lesson-notes-header">
                    <h3>Notes</h3>
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={startNewNote}
                      disabled={saving}
                    >
                      Add note at {formatTimestamp(currentTime)}
                    </button>
                  </div>

                  {notesError && <p role="alert">{notesError}</p>}
                  {newNote !== null && (
                    <form
                      className="lesson-note-editor"
                      onSubmit={(event) => void saveNewNote(event)}
                    >
                      <strong>{formatTimestamp(newNote)}</strong>
                      <textarea
                        autoFocus
                        aria-label="New note"
                        value={newNoteContent}
                        onChange={(event) =>
                          setNewNoteContent(event.target.value)
                        }
                        required
                      />
                      <div className="lesson-note-actions">
                        <button
                          type="submit"
                          className="button button-primary"
                          disabled={saving || !newNoteContent.trim()}
                        >
                          {saving ? "Saving…" : "Save note"}
                        </button>
                        <button
                          type="button"
                          className="button"
                          onClick={() => setNewNote(null)}
                          disabled={saving}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {state.notes.length === 0 && newNote === null ? (
                    <p className="lesson-notes-empty">No notes yet.</p>
                  ) : (
                    <ul className="lesson-note-list">
                      {state.notes.map((note) => (
                        <li className="lesson-note" key={note.id}>
                          {editingNote?.id === note.id ? (
                            <form
                              className="lesson-note-editor"
                              onSubmit={(event) => void saveEditedNote(event)}
                            >
                              <button
                                type="button"
                                className="lesson-note-timestamp"
                                onClick={() =>
                                  seekTo(note.timestamp_seconds)
                                }
                              >
                                {formatTimestamp(note.timestamp_seconds)}
                              </button>
                              <textarea
                                aria-label="Edit note"
                                value={editingContent}
                                onChange={(event) =>
                                  setEditingContent(event.target.value)
                                }
                                required
                                autoFocus
                              />
                              <div className="lesson-note-actions">
                                <button
                                  type="submit"
                                  className="button button-primary"
                                  disabled={saving || !editingContent.trim()}
                                >
                                  {saving ? "Saving…" : "Save"}
                                </button>
                                <button
                                  type="button"
                                  className="button"
                                  onClick={() => setEditingNote(null)}
                                  disabled={saving}
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="lesson-note-timestamp"
                                onClick={() =>
                                  seekTo(note.timestamp_seconds)
                                }
                              >
                                {formatTimestamp(note.timestamp_seconds)}
                              </button>
                              <p>{note.content}</p>
                              <div className="lesson-note-actions">
                                <button
                                  type="button"
                                  className="button"
                                  onClick={() => {
                                    setNewNote(null);
                                    setEditingNote(note);
                                    setEditingContent(note.content);
                                    setNotesError("");
                                  }}
                                  disabled={saving}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="button"
                                  onClick={() => void deleteNote(note.id)}
                                  disabled={saving}
                                >
                                  Delete
                                </button>
                              </div>
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                </aside>
              </div>
            )}
            {activeTab === "quiz" && (
              <section className="lesson-quiz">
                {!state.quiz || state.quiz.questions.length === 0 ? (
                  <p>This lesson doesn’t have a quiz yet.</p>
                ) : (
                  <>
                    <h3>{state.quiz.title || "Quiz"}</h3>
                    {quizResult ? (
                      <div className="lesson-quiz-results">
                        <div
                          className="lesson-quiz-result-summary"
                          role="status"
                        >
                          <h4>Your results</h4>
                          <p>
                            Correct: {quizResult.graded} / {quizResult.total}
                          </p>
                          <p>
                            Missed: {quizResult.total - quizResult.graded}
                          </p>
                          <p>Score: {Math.round(quizResult.score)}%</p>
                          <button
                            type="button"
                            className="button"
                            onClick={retakeQuiz}
                          >
                            Retake quiz
                          </button>
                        </div>
                        <div className="lesson-quiz-questions">
                          {state.quiz.questions.map((question, index) => {
                            const result = quizResult.questionResults.find(
                              (item) => item.questionId === question.id,
                            );
                            const selectedOptionIds =
                              result?.selectedOptionIds ??
                              selectedAnswers[question.id] ??
                              [];
                            const attempted = selectedOptionIds.length > 0;
                            const cardStatus =
                              !attempted || result?.isCorrect == null
                                ? ""
                                : result.isCorrect
                                  ? " lesson-quiz-card--correct"
                                  : " lesson-quiz-card--incorrect";
                            return (
                              <fieldset
                                className={`lesson-quiz-card${cardStatus}`}
                                key={question.id}
                              >
                                <legend>
                                  {index + 1}. {question.question_text}
                                </legend>
                                {question.quiz_options.map((option) => {
                                  const optionStatus =
                                    !attempted || !result
                                      ? ""
                                      : result.correctOptionIds.includes(
                                            option.id,
                                          )
                                        ? " lesson-quiz-option--correct"
                                        : selectedOptionIds.includes(option.id)
                                          ? " lesson-quiz-option--incorrect"
                                          : "";
                                  return (
                                    <div
                                      className={`lesson-quiz-option${optionStatus}`}
                                      key={option.id}
                                    >
                                      <input
                                        type={
                                          question.question_type === "multi_select"
                                            ? "checkbox"
                                            : "radio"
                                        }
                                        name={`result-${question.id}`}
                                        id={`quiz-result-${question.id}-${option.id}`}
                                        checked={selectedOptionIds.includes(
                                          option.id,
                                        )}
                                        disabled
                                        readOnly
                                      />
                                      <label
                                        className="lesson-quiz-option-label"
                                        htmlFor={`quiz-result-${question.id}-${option.id}`}
                                      >
                                        {option.option_text}
                                      </label>
                                    </div>
                                  );
                                })}
                                {!attempted && (
                                  <p className="lesson-quiz-unanswered">
                                    Not attempted
                                  </p>
                                )}
                              </fieldset>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={(event) => void submitQuiz(event)}>
                        <div className="lesson-quiz-questions">
                          {state.quiz.questions.map((question, index) => (
                            <fieldset
                              className="lesson-quiz-card"
                              key={question.id}
                            >
                              <legend>
                                {index + 1}. {question.question_text}
                              </legend>
                              <p className="lesson-quiz-hint">
                                {question.question_type === "multi_select"
                                  ? "Select all that apply."
                                  : "Select one answer."}
                              </p>
                              {question.quiz_options.map((option) => (
                                <div
                                  className={`lesson-quiz-option${
                                    selectedAnswers[question.id]?.includes(
                                      option.id,
                                    )
                                      ? " lesson-quiz-option--selected"
                                      : ""
                                  }`}
                                  key={option.id}
                                >
                                  <input
                                    type={
                                      question.question_type === "multi_select"
                                        ? "checkbox"
                                        : "radio"
                                    }
                                    name={`question-${question.id}`}
                                    id={`quiz-option-${question.id}-${option.id}`}
                                    value={option.id}
                                    checked={
                                      selectedAnswers[question.id]?.includes(
                                        option.id,
                                      ) ?? false
                                    }
                                    onChange={() =>
                                      toggleQuizOption(question.id, option.id)
                                    }
                                  />
                                  <label
                                    className="lesson-quiz-option-label"
                                    htmlFor={`quiz-option-${question.id}-${option.id}`}
                                  >
                                    {option.option_text}
                                  </label>
                                </div>
                              ))}
                            </fieldset>
                          ))}
                        </div>
                        {quizError && <p role="alert">{quizError}</p>}
                        <button
                          type="submit"
                          className="button button-primary"
                          disabled={submittingQuiz}
                        >
                          {submittingQuiz ? "Submitting…" : "Submit answers"}
                        </button>
                      </form>
                    )}
                  </>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function byTimestamp(a: LectureNote, b: LectureNote) {
  return a.timestamp_seconds - b.timestamp_seconds;
}

function formatTimestamp(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const time = [minutes, remainingSeconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${time}` : time;
}
