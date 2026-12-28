import { Link, NavLink, Outlet, useParams } from "react-router";
import { Pen } from "lucide-react";
import { paths } from "../router/paths";

export default function ModuleWorkspaceLayout() {
  const { courseId = "", moduleId = "" } = useParams();
  const workspace = paths.instructor.workspace;
  const items = [
    { to: workspace.moduleOverview(courseId, moduleId), label: "Overview", end: true },
    {
      to: workspace.modulePerformance(courseId, moduleId),
      label: "Performance",
      end: false,
    },
  ];

  return (
    <section>
      <div className="module-workspace-header">
        <Link className="workspace-back" to={workspace.modules(courseId)}>
          ← Modules
        </Link>
        <nav className="module-tabs">
          {items.map((item) => (
            <NavLink key={item.label} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link
          className="pen-button"
          title="Open the authoring workspace"
          aria-label="Open the authoring workspace"
          to={workspace.pen(courseId, moduleId)}
        >
          <Pen size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
      <Outlet />
    </section>
  );
}
