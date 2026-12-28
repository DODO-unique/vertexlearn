import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { FileText, ListChecks, Play } from "lucide-react";
import { ApiError, request } from "../../../lib/api";
import type { Lecture, Module } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { paths } from "../../../router/paths";

type State =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | { status: "ready"; module: Module; lessons: Lecture[] };

export default function ModuleOverviewPage() {
  const { courseId = "", moduleId = "" } = useParams();
  return (
    <ModuleOverview key={`${courseId}:${moduleId}`} courseId={courseId} moduleId={moduleId} />
  );
}

function ModuleOverview({
  courseId,
  moduleId,
}: {
  courseId: string;
  moduleId: string;
}) {
  const { token } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let active = true;
    Promise.all([
      request(`/instructor/courses/${courseId}/modules`, {}, token),
      request(`/modules/${moduleId}/lectures`, {}, token),
    ])
      .then(([modules, lessons]: [Module[], Lecture[]]) => {
        if (!active) return;
        const module = modules.find((m) => m.id === moduleId);
        setState(
          module
            ? { status: "ready", module, lessons }
            : { status: "notfound" },
        );
      })
      .catch((e: unknown) => {
        if (!active) return;
        setState(
          e instanceof ApiError && e.status === 404
            ? { status: "notfound" }
            : { status: "error", message: (e as Error).message },
        );
      });
    return () => {
      active = false;
    };
  }, [courseId, moduleId, token]);

  if (state.status === "loading") return <p>Loading module…</p>;

  if (state.status === "notfound")
    return (
      <p role="alert">
        Module not found.{" "}
        <Link to={paths.instructor.workspace.modules(courseId)}>
          Back to modules
        </Link>
      </p>
    );

  if (state.status === "error") return <p role="alert">{state.message}</p>;

  const { module, lessons } = state;

  return (
    <div className="module-overview">
      <div className="overview-header">
        <h2>{module.title}</h2>
        <Link
          className="button button-primary"
          to={paths.instructor.workspace.penLessons(courseId, moduleId)}
        >
          Open authoring workspace
        </Link>
      </div>

      <dl className="overview-meta">
        <div>
          <dt>Lessons</dt>
          <dd>{module.lesson_count}</dd>
        </div>
        <div>
          <dt>Quizzes</dt>
          <dd>{module.quiz_count}</dd>
        </div>
      </dl>

      <h3>Lessons</h3>
      {lessons.length === 0 ? (
        <p>No lessons in this module yet.</p>
      ) : (
        <ol className="lesson-list">
          {lessons.map((lesson) => (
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
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
