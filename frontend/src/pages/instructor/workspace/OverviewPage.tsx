import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ApiError, request } from "../../../lib/api";
import type { Course } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { paths } from "../../../router/paths";

type OverviewState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | { status: "ready"; course: Course };

export default function OverviewPage() {
  const { courseId = "" } = useParams();
  return <CourseOverview key={courseId} courseId={courseId} />;
}

function CourseOverview({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<OverviewState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    request(`/instructor/courses/${courseId}`, {}, token)
      .then((course: Course) => {
        if (active) setState({ status: "ready", course });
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
  }, [courseId, token]);

  const course = state.status === "ready" ? state.course : null;

  return (
    <section className="overview">
      <div className="overview-header">
        <h2>{course?.title ?? "Overview"}</h2>
        <Link className="button" to={paths.instructor.workspace.edit(courseId)}>
          Edit course
        </Link>
      </div>

      {state.status === "loading" && <p>Loading course…</p>}

      {state.status === "notfound" && (
        <p role="alert">
          Course not found.{" "}
          <Link to={paths.instructor.courses}>Back to my courses</Link>
        </p>
      )}

      {state.status === "error" && <p role="alert">{state.message}</p>}

      {course && (
        <>
          {course.thumbnail_url ? (
            <img className="overview-thumb" src={course.thumbnail_url} alt="" />
          ) : (
            <p className="course-thumb-placeholder">No thumbnail</p>
          )}
          <p>{course.description ?? "No description."}</p>
          <dl className="overview-meta">
            <div>
              <dt>Category</dt>
              <dd>{course.category ?? "Uncategorized"}</dd>
            </div>
            <div>
              <dt>Difficulty</dt>
              <dd>{course.difficulty ?? "—"}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd className="course-status">{course.status ?? "pending"}</dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}
