import { useEffect, useRef, useState } from "react";
import ReactPlayer from "react-player";
import { Link, useParams } from "react-router";
import { request } from "../../../lib/api";
import type {
  CourseModuleCollection,
  Enrollment,
  LectureNote,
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
        const notes = (await request(
          `/lectures/${lessonId}/notes`,
          {},
          token,
        )) as LectureNote[];
        if (active) {
          setState({
            status: "ready",
            title: lesson.title,
            videoUrl: lesson.video_url ?? null,
            notes,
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
