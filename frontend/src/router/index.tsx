import { createBrowserRouter, Navigate } from "react-router";
import type { RouteObject } from "react-router";
import RootLayout from "../layouts/RootLayout";
import AuthLayout from "../layouts/AuthLayout";
import InstructorLayout from "../layouts/InstructorLayout";
import CatalogPage from "../pages/student/CatalogPage";
import MyLearningPage from "../pages/student/MyLearningPage";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import InstructorCoursesPage from "../pages/instructor/InstructorCoursesPage";
import CourseWorkspacePage from "../pages/instructor/CourseWorkspacePage";
import AdminPage from "../pages/admin/AdminPage";
import NotFoundPage from "../pages/NotFoundPage";
import { RequireAuth, RequireRole } from "./guards";
import { paths } from "./paths";

export const routes: RouteObject[] = [
  {
    path: paths.catalog,
    element: <RootLayout />,
    children: [
      { index: true, element: <CatalogPage /> },
      {
        path: "my-learning",
        element: (
          <RequireAuth>
            <MyLearningPage />
          </RequireAuth>
        ),
      },
      {
        element: <AuthLayout />,
        children: [
          { path: "login", element: <LoginPage /> },
          { path: "register", element: <RegisterPage /> },
        ],
      },
      {
        path: "instructor",
        element: (
          <RequireRole role="instructor">
            <InstructorLayout />
          </RequireRole>
        ),
        children: [
          { index: true, element: <Navigate to="courses" replace /> },
          { path: "courses", element: <InstructorCoursesPage /> },
          { path: "courses/:courseId", element: <CourseWorkspacePage /> },
        ],
      },
      {
        path: "admin",
        element: (
          <RequireRole role="admin">
            <AdminPage />
          </RequireRole>
        ),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
