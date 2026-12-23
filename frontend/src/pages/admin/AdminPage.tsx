import { useEffect, useState } from "react";
import { request } from "../../lib/api";
import type { Course } from "../../lib/types";
import { useAuth } from "../../hooks/useAuth";

export default function AdminPage() {
  const { token } = useAuth();
  const [pending, setPending] = useState<Course[]>([]);
  const [instructorRequests, setInstructorRequests] = useState<
    {
      id: string;
      full_name: string;
      email: string;
      reason: string;
      created_at: string;
    }[]
  >([]);
  const [overview, setOverview] = useState<Record<string, string> | null>(null);
  const [message, setMessage] = useState("");

  const load = () => {
    void request("/admin/courses/pending", {}, token)
      .then(setPending)
      .catch((e) => setMessage((e as Error).message));
    void request("/admin/analytics/overview", {}, token)
      .then(setOverview)
      .catch((e) => setMessage((e as Error).message));
    void request("/admin/instructor-requests/pending", {}, token)
      .then(setInstructorRequests)
      .catch((e) => setMessage((e as Error).message));
  };
  useEffect(load, [token]);

  const decide = async (id: string, decision: string) => {
    try {
      await request(
        `/courses/${id}/approve`,
        { method: "POST", body: JSON.stringify({ decision }) },
        token,
      );
      load();
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  const reviewInstructorRequest = async (
    id: string,
    decision: "approved" | "rejected",
  ) => {
    try {
      await request(
        `/admin/instructor-requests/${id}/review`,
        { method: "POST", body: JSON.stringify({ decision }) },
        token,
      );
      setInstructorRequests((requests) =>
        requests.filter((request) => request.id !== id),
      );
      setMessage(`Instructor request ${decision}.`);
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  return (
    <section>
      <h2>Administration</h2>
      {message && <p role="status">{message}</p>}
      {overview && (
        <p>
          DAU: {overview.dau} · Enrollments: {overview.enrollments} ·
          Completion: {overview.completion_rate}% · Revenue: {overview.revenue}
        </p>
      )}
      <h3>Pending courses</h3>
      {pending.length ? (
        <ul>
          {pending.map((c) => (
            <li key={c.id}>
              {c.title}{" "}
              <button onClick={() => void decide(c.id, "approved")}>
                Approve
              </button>{" "}
              <button onClick={() => void decide(c.id, "rejected")}>
                Reject
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>Nothing waiting for review.</p>
      )}
      <h3>Instructor requests</h3>
      {instructorRequests.length ? (
        <ul>
          {instructorRequests.map((application) => (
            <li key={application.id}>
              <article>
                <h4>
                  {application.full_name} ({application.email})
                </h4>
                <p>{application.reason}</p>
                <p>Submitted: {application.created_at}</p>
                <button
                  onClick={() =>
                    void reviewInstructorRequest(application.id, "approved")
                  }
                >
                  Approve
                </button>{" "}
                <button
                  onClick={() =>
                    void reviewInstructorRequest(application.id, "rejected")
                  }
                >
                  Reject
                </button>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <p>No pending instructor requests.</p>
      )}
    </section>
  );
}
