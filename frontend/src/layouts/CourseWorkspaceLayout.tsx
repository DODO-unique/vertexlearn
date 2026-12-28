import { Link, NavLink, Outlet, useParams } from "react-router";
import { paths } from "../router/paths";

export default function CourseWorkspaceLayout() {
  const { courseId = "" } = useParams();
  const workspace = paths.instructor.workspace;
  const items = [
    { to: workspace.overview(courseId), label: "Overview", end: true },
    { to: workspace.modules(courseId), label: "Modules", end: false },
    { to: workspace.assessments(courseId), label: "Assessments", end: false },
    { to: workspace.announcements(courseId), label: "Announcements", end: false },
    { to: workspace.statistics(courseId), label: "Statistics", end: false },
  ];

  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <Link className="workspace-back" to={paths.instructor.courses}>
          ← My courses
        </Link>
        <nav className="workspace-nav">
          {items.map((item) => (
            <NavLink key={item.label} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="workspace-content">
        <Outlet />
      </div>
    </div>
  );
}
