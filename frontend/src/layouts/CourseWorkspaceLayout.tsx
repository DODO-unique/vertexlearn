import { Outlet, useParams } from "react-router";
import CourseWorkspaceShell from "../components/common/CourseWorkspaceShell";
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
    <CourseWorkspaceShell
      backTo={paths.instructor.courses}
      backLabel="← My courses"
      items={items}
    >
      <Outlet />
    </CourseWorkspaceShell>
  );
}
