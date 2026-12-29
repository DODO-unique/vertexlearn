import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";

export type CourseWorkspaceNavItem = {
  to: string;
  label: string;
  end?: boolean;
};

export default function CourseWorkspaceShell({
  backTo,
  backLabel,
  items,
  children,
}: {
  backTo: string;
  backLabel: string;
  items: CourseWorkspaceNavItem[];
  children: ReactNode;
}) {
  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <Link className="workspace-back" to={backTo}>
          {backLabel}
        </Link>
        <nav className="workspace-nav">
          {items.map((item) => (
            <NavLink key={item.label} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="workspace-content">{children}</div>
    </div>
  );
}
