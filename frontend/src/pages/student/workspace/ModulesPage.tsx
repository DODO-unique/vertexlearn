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

type ModulesState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | { status: "ready"; modules: CourseModuleSummary[] };

export default function StudentModulesPage() {
  const { courseId = "" } = useParams();
  return <CourseModules key={courseId} courseId={courseId} />;
}

function CourseModules({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<ModulesState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    Promise.all([
      request(`/courses/${courseId}`, {}, token) as Promise<CourseModuleCollection>,
      request("/enrollments/me", {}, token) as Promise<Enrollment[]>,
    ])
      .then(([course, enrollments]) => {
        if (!active) return;
        if (!enrollments.some((enrollment) => enrollment.course_id === courseId)) {
          setState({ status: "notfound" });
          return;
        }
        setState({ status: "ready", modules: course.modules });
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

  return (
    <section>
      <h2>Modules</h2>
      {state.status === "loading" && <p>Loading modules…</p>}
      {state.status === "error" && <p role="alert">{state.message}</p>}
      {state.status === "notfound" && (
        <p role="alert">
          This course is not in your enrollments.{" "}
          <Link to={paths.myLearning}>Back to enrolled courses</Link>
        </p>
      )}
      {state.status === "ready" && state.modules.length === 0 && (
        <p>No modules are available in this course yet.</p>
      )}
      {state.status === "ready" && state.modules.length > 0 && (
        <ul className="module-grid">
          {state.modules.map((module, index) => (
            <li className="module-card student-module-card" key={module.id}>
              <Link
                className="module-card-body"
                to={paths.student.workspace.module(courseId, module.id)}
              >
                <h3>
                  {index + 1}. {module.title}
                </h3>
                <p className="module-card-meta">
                  {module.lectures.length}{" "}
                  {module.lectures.length === 1 ? "lesson" : "lessons"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
