import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { useAuth } from "../../../hooks/useAuth";
import { formatDuration, formatPercentage } from "../../../lib/analytics";
import { request } from "../../../lib/api";
import type { InstructorCourseAnalytics } from "../../../lib/types";

type ModuleAnalyticsState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      module: InstructorCourseAnalytics["modules"][number];
    };

export default function ModulePerformancePage() {
  const { courseId = "", moduleId = "" } = useParams();
  return (
    <ModulePerformance
      key={`${courseId}:${moduleId}`}
      courseId={courseId}
      moduleId={moduleId}
    />
  );
}

function ModulePerformance({
  courseId,
  moduleId,
}: {
  courseId: string;
  moduleId: string;
}) {
  const { token } = useAuth();
  const [state, setState] = useState<ModuleAnalyticsState>({
    status: "loading",
  });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    request(`/instructor/courses/${courseId}/analytics`, {}, token)
      .then((analytics: InstructorCourseAnalytics) => {
        if (!active) return;
        const module = analytics.modules.find((item) => item.id === moduleId);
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
  }, [courseId, moduleId, retry, token]);

  return (
    <section className="module-performance">
      <h2>Lesson performance</h2>
      {state.status === "loading" && <p>Loading lesson performance…</p>}
      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry
          </button>
        </p>
      )}
      {state.status === "notfound" && (
        <p role="alert">This module is unavailable in this course.</p>
      )}
      {state.status === "ready" && (
        <>
          <h3>{state.module.title}</h3>
          {state.module.lessons.length === 0 ? (
            <p>This module has no lessons to report on yet.</p>
          ) : (
            <div className="analytics-table-wrap">
              <table className="analytics-table">
                <caption>
                  Lesson completion, watch time, and quiz results
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Lesson</th>
                    <th scope="col">Learners active</th>
                    <th scope="col">Completion</th>
                    <th scope="col">Drop-off</th>
                    <th scope="col">Avg. watch time</th>
                    <th scope="col">Avg. quiz score</th>
                    <th scope="col">Quiz attempts</th>
                  </tr>
                </thead>
                <tbody>
                  {state.module.lessons.map((lesson) => (
                    <tr key={lesson.id}>
                      <th scope="row">{lesson.title}</th>
                      <td>{lesson.learner_count}</td>
                      <td>{formatPercentage(lesson.completion_rate)}</td>
                      <td>{formatPercentage(lesson.dropoff_rate)}</td>
                      <td>{formatDuration(lesson.average_watched_seconds)}</td>
                      <td>{formatPercentage(lesson.average_quiz_score)}</td>
                      <td>{lesson.quiz_attempt_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
