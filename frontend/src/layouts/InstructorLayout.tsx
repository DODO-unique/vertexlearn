import { NavLink, Outlet } from "react-router";
import { paths } from "../router/paths";

export default function InstructorLayout() {
  return (
    <div className="area">
      <nav className="area-nav">
        <NavLink to={paths.instructor.courses}>My courses</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
