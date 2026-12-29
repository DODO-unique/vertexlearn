export const paths = {
  catalog: "/",
  login: "/login",
  register: "/register",
  myLearning: "/my-learning",
  student: {
    courseWorkspace: (courseId: string) =>
      `/my-learning/courses/${courseId}`,
    workspace: {
      overview: (courseId: string) =>
        `/my-learning/courses/${courseId}/overview`,
      modules: (courseId: string) => `/my-learning/courses/${courseId}/modules`,
      module: (courseId: string, moduleId: string) =>
        `/my-learning/courses/${courseId}/modules/${moduleId}`,
      lesson: (courseId: string, moduleId: string, lessonId: string) =>
        `/my-learning/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
      assessments: (courseId: string) =>
        `/my-learning/courses/${courseId}/assessments`,
      announcements: (courseId: string) =>
        `/my-learning/courses/${courseId}/announcements`,
      statistics: (courseId: string) =>
        `/my-learning/courses/${courseId}/statistics`,
    },
  },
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
