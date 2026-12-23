import { prisma } from "./prisma.js";

export async function courseOwner(courseId: string, userId: string) {
  const course = await prisma.courses.findFirst({
    where: { id: courseId, instructor_id: userId },
    select: { id: true },
  });
  return course !== null;
}
