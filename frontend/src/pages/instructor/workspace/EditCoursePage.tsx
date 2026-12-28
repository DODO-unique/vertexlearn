import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router";
import { ApiError, request } from "../../../lib/api";
import type { Course } from "../../../lib/types";
import { useAuth } from "../../../hooks/useAuth";
import { paths } from "../../../router/paths";

type FormValues = {
  title: string;
  description: string;
  category: string;
  difficulty: string;
  thumbnailUrl: string;
  price: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error"; message: string }
  | { status: "ready" };

function toFormValues(course: Course): FormValues {
  return {
    title: course.title ?? "",
    description: course.description ?? "",
    category: course.category ?? "",
    difficulty: course.difficulty ?? "beginner",
    thumbnailUrl: course.thumbnail_url ?? "",
    price: course.price != null ? String(course.price) : "0",
  };
}

export default function EditCoursePage() {
  const { courseId = "" } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [values, setValues] = useState<FormValues | null>(null);
  const [baseline, setBaseline] = useState<FormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const skipGuard = useRef(false);

  useEffect(() => {
    let active = true;
    request(`/instructor/courses/${courseId}`, {}, token)
      .then((course: Course) => {
        if (!active) return;
        const initial = toFormValues(course);
        setValues(initial);
        setBaseline(initial);
        setLoad({ status: "ready" });
      })
      .catch((e: unknown) => {
        if (!active) return;
        setLoad(
          e instanceof ApiError && e.status === 404
            ? { status: "notfound" }
            : { status: "error", message: (e as Error).message },
        );
      });
    return () => {
      active = false;
    };
  }, [courseId, token]);

  const dirty =
    values !== null &&
    baseline !== null &&
    JSON.stringify(values) !== JSON.stringify(baseline);

  const blocker = useBlocker(() => dirty && !skipGuard.current);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm("You have unsaved changes. Leave without saving?"))
      blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const update =
    (field: keyof FormValues) =>
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setValues((current) =>
        current ? { ...current, [field]: event.target.value } : current,
      );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values) return;
    setSaving(true);
    setSaveError("");
    try {
      await request(
        `/courses/${courseId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            title: values.title,
            description: values.description,
            category: values.category,
            difficulty: values.difficulty,
            price: Number(values.price),
            ...(values.thumbnailUrl.trim()
              ? { thumbnailUrl: values.thumbnailUrl.trim() }
              : {}),
          }),
        },
        token,
      );
      skipGuard.current = true;
      navigate(paths.instructor.workspace.overview(courseId));
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (load.status === "loading") return <p>Loading course…</p>;
  if (load.status === "notfound")
    return (
      <p role="alert">
        Course not found.{" "}
        <Link to={paths.instructor.courses}>Back to my courses</Link>
      </p>
    );
  if (load.status === "error") return <p role="alert">{load.message}</p>;
  if (!values) return null;

  return (
    <section>
      <div className="overview-header">
        <h2>Edit course</h2>
        <Link
          className="button"
          to={paths.instructor.workspace.overview(courseId)}
        >
          Back to course
        </Link>
      </div>
      <form onSubmit={(e) => void handleSubmit(e)}>
        <label>
          Title <input value={values.title} onChange={update("title")} required minLength={3} />
        </label>
        <label>
          Description{" "}
          <textarea value={values.description} onChange={update("description")} />
        </label>
        <label>
          Category <input value={values.category} onChange={update("category")} />
        </label>
        <label>
          Difficulty{" "}
          <select value={values.difficulty} onChange={update("difficulty")}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <label>
          Thumbnail URL{" "}
          <input
            type="url"
            value={values.thumbnailUrl}
            onChange={update("thumbnailUrl")}
            placeholder="https://…"
          />
        </label>
        <label>
          Price{" "}
          <input
            type="number"
            min="0"
            step="0.01"
            value={values.price}
            onChange={update("price")}
            required
          />
        </label>
        {saveError && <p role="alert">{saveError}</p>}
        <button disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
      </form>
    </section>
  );
}
