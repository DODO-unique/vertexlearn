export const paths = {
  catalog: "/",
  login: "/login",
  register: "/register",
  myLearning: "/my-learning",
  instructor: {
    courses: "/instructor/courses",
    courseWorkspace: (courseId: string) => `/instructor/courses/${courseId}`,
    workspace: {
      overview: (courseId: string) => `/instructor/courses/${courseId}`,
      modules: (courseId: string) => `/instructor/courses/${courseId}/modules`,
      assessments: (courseId: string) =>
        `/instructor/courses/${courseId}/assessments`,
      announcements: (courseId: string) =>
        `/instructor/courses/${courseId}/announcements`,
      statistics: (courseId: string) =>
        `/instructor/courses/${courseId}/statistics`,
      edit: (courseId: string) => `/instructor/courses/${courseId}/edit`,
      module: (courseId: string, moduleId: string) =>
        `/instructor/courses/${courseId}/modules/${moduleId}`,
      moduleOverview: (courseId: string, moduleId: string) =>
        `/instructor/courses/${courseId}/modules/${moduleId}/overview`,
      modulePerformance: (courseId: string, moduleId: string) =>
        `/instructor/courses/${courseId}/modules/${moduleId}/performance`,
      pen: (courseId: string, moduleId: string) =>
        `/instructor/courses/${courseId}/modules/${moduleId}/pen`,
      penLessons: (courseId: string, moduleId: string) =>
        `/instructor/courses/${courseId}/modules/${moduleId}/pen/lessons`,
      penQuizzes: (courseId: string, moduleId: string) =>
        `/instructor/courses/${courseId}/modules/${moduleId}/pen/quizzes`,
    },
  },
  admin: "/admin",
} as const;
