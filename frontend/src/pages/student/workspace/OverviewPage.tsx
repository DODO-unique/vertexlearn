import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { request } from "../../../lib/api";
import type { Enrollment } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { paths } from "../../../router/paths";

type OverviewState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | { status: "ready"; enrollment: Enrollment };

export default function StudentOverviewPage() {
  const { courseId = "" } = useParams();
  return <CourseOverview key={courseId} courseId={courseId} />;
}

function CourseOverview({ courseId }: { courseId: string }) {
  const { token } = useAuth();
  const [state, setState] = useState<OverviewState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    request("/enrollments/me", {}, token)
      .then((enrollments: Enrollment[]) => {
        if (!active) return;
        const enrollment = enrollments.find(
          (item) => item.course_id === courseId,
        );
        setState(
          enrollment
            ? { status: "ready", enrollment }
            : { status: "notfound" },
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({ status: "error", message: (error as Error).message });
      });

    return () => {
      active = false;
    };
  }, [courseId, token]);

  const course = state.status === "ready" ? state.enrollment : null;
  const completionPercent =
    state.status === "ready" ? state.enrollment.progress_percent : null;

  return (
    <section className="overview">
      <div className="overview-header">
        <h2>{course?.title ?? "Overview"}</h2>
      </div>

      {state.status === "loading" && <p>Loading course…</p>}

      {state.status === "notfound" && (
        <p role="alert">
          This course is not in your enrollments.{" "}
          <Link to={paths.myLearning}>Back to enrolled courses</Link>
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
              <dt>Completion</dt>
              <dd>{formatCompletion(completionPercent)}</dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}

function formatCompletion(value: Enrollment["progress_percent"]) {
  if (value === null || value === undefined || value === "") {
    return "Completion tracking coming soon";
  }

  const percent = Number(value);
  if (!Number.isFinite(percent)) return "Completion tracking coming soon";

  return `${percent.toLocaleString(undefined, {
    maximumFractionDigits: 1,
  })}%`;
}
