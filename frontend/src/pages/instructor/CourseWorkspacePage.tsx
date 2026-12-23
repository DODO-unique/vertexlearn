import { Link, useParams } from "react-router";
import { paths } from "../../router/paths";

export default function CourseWorkspacePage() {
  const { courseId } = useParams();
  return (
    <section>
      <Link to={paths.instructor.courses}>Back to my courses</Link>
      <h2>Course workspace</h2>
      <p>Managing course {courseId}.</p>
      <p>The course workspace is coming in a later release.</p>
    </section>
  );
}
