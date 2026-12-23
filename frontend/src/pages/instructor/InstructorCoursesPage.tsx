import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { request } from "../../lib/api";
import type { Course } from "../../lib/types";
import { useAuth } from "../../hooks/useAuth";
import Author from "../../components/Author";
import { paths } from "../../router/paths";

export default function InstructorCoursesPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    void request("/instructor/courses", {}, token)
      .then(setCourses)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [token]);

  if (creating)
    return (
      <Author
        token={token}
        onComplete={() => {
          setCreating(false);
          load();
        }}
      />
    );

  return (
    <section>
      <h2>My courses</h2>
      <button onClick={() => setCreating(true)}>Create course</button>
      {loading ? (
        <p>Loading your courses…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : courses.length ? (
        <ul className="course-grid">
          {courses.map((course) => (
            <li key={course.id}>
              <button
                className="course-card"
                onClick={() =>
                  navigate(paths.instructor.courseWorkspace(course.id))
                }
                aria-label={`Open ${course.title}`}
              >
                {course.thumbnail_url ? (
                  <img
                    className="course-thumb"
                    src={course.thumbnail_url}
                    alt=""
                  />
                ) : (
                  <span className="course-thumb course-thumb-placeholder">
                    No thumbnail
                  </span>
                )}
                <h3>{course.title}</h3>
                <p>{course.category ?? "Uncategorized"}</p>
                <p className="course-status">{course.status ?? "pending"}</p>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>You have not created any courses yet.</p>
      )}
    </section>
  );
}
