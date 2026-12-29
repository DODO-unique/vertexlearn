import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { useAuth } from "../../../hooks/useAuth";
import { formatDuration, formatPercentage } from "../../../lib/analytics";
import { request } from "../../../lib/api";
import type { InstructorCourseAnalytics } from "../../../lib/types";

type AnalyticsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; analytics: InstructorCourseAnalytics };

export default function StatisticsPage() {
  const { courseId = "" } = useParams();
  const { token } = useAuth();
  const [state, setState] = useState<AnalyticsState>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    request(`/instructor/courses/${courseId}/analytics`, {}, token)
      .then((analytics: InstructorCourseAnalytics) => {
        if (active) setState({ status: "ready", analytics });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ status: "error", message: (error as Error).message });
        }
      });

    return () => {
      active = false;
    };
  }, [courseId, retry, token]);

  return (
    <section className="instructor-analytics">
      <h2>Statistics</h2>
      {state.status === "loading" && <p>Loading course statistics…</p>}
      {state.status === "error" && (
        <p role="alert">
          {state.message}{" "}
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry
          </button>
        </p>
      )}
      {state.status === "ready" && (
        <div className="analytics-metrics">
          <MetricCard
            label="Average course progress"
            value={formatPercentage(state.analytics.average_progress)}
          />
          <MetricCard
            label="Average quiz score"
            value={formatPercentage(state.analytics.average_quiz_score)}
          />
          <MetricCard
            label="Average time on task"
            value={formatDuration(state.analytics.average_time_on_task)}
          />
        </div>
      )}
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="analytics-metric">
      <h3>{label}</h3>
      <p>{value}</p>
    </article>
  );
}
