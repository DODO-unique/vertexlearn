import { createBrowserRouter, Navigate } from "react-router";
import type { RouteObject } from "react-router";
import ComingSoon from "../components/ComingSoon";
import RootLayout from "../layouts/RootLayout";
import AuthLayout from "../layouts/AuthLayout";
import InstructorLayout from "../layouts/InstructorLayout";
import CourseWorkspaceLayout from "../layouts/CourseWorkspaceLayout";
import StudentCourseWorkspaceLayout from "../layouts/StudentCourseWorkspaceLayout";
import ModuleWorkspaceLayout from "../layouts/ModuleWorkspaceLayout";
import PenLayout from "../layouts/PenLayout";
import CatalogPage from "../pages/student/CatalogPage";
import MyLearningPage from "../pages/student/MyLearningPage";
import StudentOverviewPage from "../pages/student/workspace/OverviewPage";
import StudentModulesPage from "../pages/student/workspace/ModulesPage";
import StudentModulePage from "../pages/student/workspace/ModulePage";
import StudentLessonPage from "../pages/student/workspace/LessonPage";
import StudentAssessmentsPage from "../pages/student/workspace/AssessmentsPage";
import StudentAnnouncementsPage from "../pages/student/workspace/AnnouncementsPage";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import InstructorCoursesPage from "../pages/instructor/InstructorCoursesPage";
import OverviewPage from "../pages/instructor/workspace/OverviewPage";
import ModulesPage from "../pages/instructor/workspace/ModulesPage";
import ModuleOverviewPage from "../pages/instructor/workspace/ModuleOverviewPage";
import ModulePerformancePage from "../pages/instructor/workspace/ModulePerformancePage";
import PenLessonsPage from "../pages/instructor/workspace/PenLessonsPage";
import PenQuizzesPage from "../pages/instructor/workspace/PenQuizzesPage";
import AssessmentsPage from "../pages/instructor/workspace/AssessmentsPage";
import AnnouncementsPage from "../pages/instructor/workspace/AnnouncementsPage";
import StatisticsPage from "../pages/instructor/workspace/StatisticsPage";
import EditCoursePage from "../pages/instructor/workspace/EditCoursePage";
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
        path: "my-learning/courses/:courseId",
        element: (
          <RequireRole role="student">
            <StudentCourseWorkspaceLayout />
          </RequireRole>
        ),
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          {
            path: "overview",
            element: <StudentOverviewPage />,
          },
          { path: "modules", element: <StudentModulesPage /> },
          {
            path: "modules/:moduleId",
            element: <StudentModulePage />,
          },
          {
            path: "modules/:moduleId/lessons/:lessonId",
            element: <StudentLessonPage />,
          },
          { path: "assessments", element: <StudentAssessmentsPage /> },
          { path: "announcements", element: <StudentAnnouncementsPage /> },
          { path: "statistics", element: <ComingSoon title="Statistics" /> },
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
          {
            path: "courses/:courseId",
            element: <CourseWorkspaceLayout />,
            children: [
              { index: true, element: <OverviewPage /> },
              { path: "modules", element: <ModulesPage /> },
              {
                path: "modules/:moduleId",
                element: <ModuleWorkspaceLayout />,
                children: [
                  { index: true, element: <Navigate to="overview" replace /> },
                  { path: "overview", element: <ModuleOverviewPage /> },
                  { path: "performance", element: <ModulePerformancePage /> },
                ],
              },
              {
                path: "modules/:moduleId/pen",
                element: <PenLayout />,
                children: [
                  { index: true, element: <Navigate to="lessons" replace /> },
                  { path: "lessons", element: <PenLessonsPage /> },
                  { path: "quizzes", element: <PenQuizzesPage /> },
                ],
              },
              { path: "assessments", element: <AssessmentsPage /> },
              { path: "announcements", element: <AnnouncementsPage /> },
              { path: "statistics", element: <StatisticsPage /> },
              { path: "edit", element: <EditCoursePage /> },
            ],
          },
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
