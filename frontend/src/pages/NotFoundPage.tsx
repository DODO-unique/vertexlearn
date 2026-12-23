import { Link } from "react-router";
import { paths } from "../router/paths";

export default function NotFoundPage() {
  return (
    <section>
      <h2>Page not found</h2>
      <p>The page you are looking for does not exist.</p>
      <Link to={paths.catalog}>Back to catalog</Link>
    </section>
  );
}
