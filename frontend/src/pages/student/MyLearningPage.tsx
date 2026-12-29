import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Lock, Sparkles } from "lucide-react";
import { Link } from "react-router";
import PremiumLock from "../../components/PremiumLock";
import { request } from "../../lib/api";
import type { Enrollment } from "../../lib/types";
import { useAuth } from "../../hooks/useAuth";
import { paths } from "../../router/paths";

export default function MyLearningPage() {
  const { token, user } = useAuth();
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [streak, setStreak] = useState<{
    current_streak: number;
    longest_streak: number;
  } | null>(null);
  const [badges, setBadges] = useState<{ name: string; description: string }[]>(
    [],
  );

  useEffect(() => {
    void request("/enrollments/me", {}, token).then(setEnrollments);
    void request("/users/me/streak", {}, token).then(setStreak);
    void request("/users/me/badges", {}, token).then(setBadges);
  }, [token]);

  return (
    <section>
      <h2>My learning</h2>
      {user?.roles.includes("student") && !user.roles.includes("instructor") && (
        <InstructorApplication token={token} />
      )}
      {user?.roles.includes("student") && (
        <article className="premium-study-card">
          <div className="premium-study-card-icon" aria-hidden="true">
            <Sparkles size={20} />
          </div>
          <div className="premium-study-card-copy">
            <p className="premium-study-card-eyebrow">
              <Lock size={14} aria-hidden="true" /> Locked feature
            </p>
            <h3>Premium Study Tools</h3>
            <p>
              New ways to support your learning are on the way. Take a preview
              of what’s planned.
            </p>
          </div>
          <button
            type="button"
            className="button premium-study-card-action"
            onClick={() => setPremiumOpen(true)}
          >
            Learn more
          </button>
        </article>
      )}
      <p>
        Current streak: {streak?.current_streak ?? 0} days · Longest:{" "}
        {streak?.longest_streak ?? 0} days
      </p>
      <h3>Enrolled courses</h3>
      {enrollments.length ? (
        <ul>
          {enrollments.map((c) => (
            <li key={c.id}>
              {c.course_id ? (
                <Link
                  className="student-course-link"
                  to={paths.student.courseWorkspace(c.course_id)}
                >
                  <span>{c.title}</span>
                  <span>{c.progress_percent ?? 0}% complete</span>
                </Link>
              ) : (
                <span>{c.title}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>Pick a course from the catalog to begin.</p>
      )}
      <h3>Badges</h3>
      {badges.length ? (
        <ul>
          {badges.map((b) => (
            <li key={b.name}>
              {b.name}: {b.description}
            </li>
          ))}
        </ul>
      ) : (
        <p>No badges yet.</p>
      )}
      {premiumOpen && (
        <PremiumLock onClose={() => setPremiumOpen(false)} />
      )}
    </section>
  );
}

function InstructorApplication({ token }: { token: string }) {
  const [application, setApplication] = useState<{
    status: "pending" | "approved" | "rejected";
    reason: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    void request("/instructor-requests/me", {}, token)
      .then(setApplication)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const requestData = await request(
        "/instructor-requests",
        {
          method: "POST",
          body: JSON.stringify({ reason: form.get("reason") }),
        },
        token,
      );
      setApplication(requestData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h3>Become an instructor</h3>
      {loading ? (
        <p>Loading application status…</p>
      ) : application?.status === "pending" ? (
        <>
          <p>Your instructor application is pending review.</p>
          <p>{application.reason}</p>
        </>
      ) : application?.status === "approved" ? (
        <p>Your application was approved. Log in again to refresh your access.</p>
      ) : (
        <>
          {application?.status === "rejected" && (
            <p>Your previous application was rejected. You may apply again.</p>
          )}
          <form onSubmit={(event) => void submit(event)}>
            <label>
              Why would you like to teach?
              <textarea name="reason" required maxLength={5000} />
            </label>
            <button disabled={submitting}>
              {submitting ? "Submitting…" : "Apply"}
            </button>
          </form>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
