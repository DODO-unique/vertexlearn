import { useEffect, useState } from "react";
import { request } from "../../lib/api";
import type { Course } from "../../lib/types";
import { useAuth } from "../../hooks/useAuth";

export default function CatalogPage() {
  const { token, user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void request("/courses")
      .then(setCourses)
      .catch((e) => setMessage((e as Error).message));
  }, []);

  const enroll = async (id: string) => {
    try {
      await request(`/courses/${id}/enroll`, { method: "POST" }, token);
      setMessage("You are enrolled.");
      setCourses(await request("/courses"));
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  const visible = courses.filter((c) =>
    `${c.title} ${c.category}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <section>
      <h2>Course catalog</h2>
      {message && <p role="status">{message}</p>}
      <input
        aria-label="Search courses"
        placeholder="Search courses"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {visible.length ? (
        <ul>
          {visible.map((course) => (
            <li key={course.id}>
              <article>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <p>
                  {course.category} · {course.difficulty} · by{" "}
                  {course.instructor_name}
                </p>
                {user?.roles.includes("student") && (
                  <button onClick={() => void enroll(course.id)}>Enroll</button>
                )}
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <p>No approved courses found yet.</p>
      )}
    </section>
  );
}
