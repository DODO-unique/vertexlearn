export const paths = {
  catalog: "/",
  login: "/login",
  register: "/register",
  myLearning: "/my-learning",
  instructor: {
    courses: "/instructor/courses",
    courseWorkspace: (courseId: string) => `/instructor/courses/${courseId}`,
  },
  admin: "/admin",
} as const;
