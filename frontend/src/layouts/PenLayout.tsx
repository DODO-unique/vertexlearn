import { Link, NavLink, Outlet, useParams } from "react-router";
import { Pen } from "lucide-react";
import { paths } from "../router/paths";

export default function PenLayout() {
  const { courseId = "", moduleId = "" } = useParams();
  const workspace = paths.instructor.workspace;
  const items = [
    { to: workspace.penLessons(courseId, moduleId), label: "Lessons", end: true },
    {
      to: workspace.penQuizzes(courseId, moduleId),
      label: "Quizzes",
      end: false,
    },
  ];

  return (
    <section>
      <div className="module-workspace-header">
        <Link
          className="workspace-back"
          to={workspace.moduleOverview(courseId, moduleId)}
        >
          ← Module overview
        </Link>
        <h2 className="pen-heading">
          <Pen size={18} strokeWidth={2} aria-hidden="true" /> Authoring
          workspace
        </h2>
      </div>
      <nav className="module-tabs">
        {items.map((item) => (
          <NavLink key={item.label} to={item.to} end={item.end}>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </section>
  );
}
