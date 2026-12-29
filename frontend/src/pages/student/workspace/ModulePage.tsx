import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { request } from "../../../lib/api";
import type {
  CourseModuleCollection,
  CourseModuleSummary,
  Enrollment,
} from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { paths } from "../../../router/paths";

type ModuleState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | { status: "ready"; module: CourseModuleSummary };

export default function StudentModulePage() {
  const { courseId = "", moduleId = "" } = useParams();
  return (
    <CourseModule
      key={`${courseId}:${moduleId}`}
      courseId={courseId}
      moduleId={moduleId}
    />
  );
}

function CourseModule({
  courseId,
  moduleId,
}: {
  courseId: string;
  moduleId: string;
}) {
  const { token } = useAuth();
  const [state, setState] = useState<ModuleState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    Promise.all([
      request(`/courses/${courseId}`, {}, token) as Promise<CourseModuleCollection>,
      request("/enrollments/me", {}, token) as Promise<Enrollment[]>,
    ])
      .then(([course, enrollments]) => {
        if (!active) return;
        if (!enrollments.some((item) => item.course_id === courseId)) {
          setState({ status: "notfound" });
          return;
        }

        const module = course.modules.find((item) => item.id === moduleId);
        setState(module ? { status: "ready", module } : { status: "notfound" });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ status: "error", message: (error as Error).message });
        }
      });

    return () => {
      active = false;
    };
  }, [courseId, moduleId, token]);

  return (
    <section className="student-module-page">
      <Link
        className="workspace-back student-module-back"
        to={paths.student.workspace.modules(courseId)}
      >
        ← Modules
      </Link>

      {state.status === "loading" && <p>Loading module…</p>}
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "notfound" && (
        <p role="alert">
          This module is unavailable in your enrolled course.{" "}
          <Link to={paths.myLearning}>Back to enrolled courses</Link>
        </p>
      )}
      {state.status === "ready" && (
        <>
          <h2>{state.module.title}</h2>
          <h3>Lessons</h3>
          {state.module.lectures.length === 0 ? (
            <p>No lessons are available in this module yet.</p>
          ) : (
            <ol className="lesson-list">
              {state.module.lectures.map((lesson, index) => (
                <li className="lesson-row" key={lesson.id}>
                  <span className="lesson-position">{index + 1}</span>
                  <Link
                    className="lesson-title"
                    to={paths.student.workspace.lesson(
                      courseId,
                      moduleId,
                      lesson.id,
                    )}
                  >
                    {lesson.title}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
