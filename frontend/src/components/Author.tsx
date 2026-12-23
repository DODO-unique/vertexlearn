import type { FormEvent } from "react";
import { request } from "../lib/api";

export default function Author({
  token,
  onComplete,
}: {
  token: string;
  onComplete: () => void;
}) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    await request(
      "/courses",
      {
        method: "POST",
        body: JSON.stringify({
          title: f.get("title"),
          description: f.get("description"),
          category: f.get("category"),
          difficulty: f.get("difficulty"),
          price: Number(f.get("price")),
        }),
      },
      token,
    );
    onComplete();
  }
  return (
    <section>
      <h2>Create a course</h2>
      <p>
        New courses enter the admin approval queue before appearing in the
        catalog.
      </p>
      <form onSubmit={(e) => void submit(e)}>
        <label>
          Title <input name="title" required />
        </label>
        <label>
          Description <textarea name="description" />
        </label>
        <label>
          Category <input name="category" />
        </label>
        <label>
          Difficulty{" "}
          <select name="difficulty">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <label>
          Price <input name="price" type="number" min="0" defaultValue="0" />
        </label>
        <button>Create draft</button>
      </form>
    </section>
  );
}
