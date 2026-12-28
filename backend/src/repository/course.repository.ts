import { prisma } from "./prisma.js";

export async function courseOwner(courseId: string, userId: string) {
  const course = await prisma.courses.findFirst({
    where: { id: courseId, instructor_id: userId },
    select: { id: true },
  });
  return course !== null;
}

export async function moduleOwner(moduleId: string, userId: string) {
  const module = await prisma.modules.findFirst({
    where: { id: moduleId, courses: { is: { instructor_id: userId } } },
    select: { id: true },
  });
  return module !== null;
}

export async function lectureOwner(lectureId: string, userId: string) {
  const lecture = await prisma.lectures.findFirst({
    where: {
      id: lectureId,
      modules: { is: { courses: { is: { instructor_id: userId } } } },
    },
    select: { id: true },
  });
  return lecture !== null;
}
