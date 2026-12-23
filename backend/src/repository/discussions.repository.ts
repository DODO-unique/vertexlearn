import { prisma } from "./prisma.js";

export async function listCourseDiscussions(courseId: string) {
  const threads = await prisma.discussion_threads.findMany({
    where: { course_id: courseId },
    include: {
      users: { select: { full_name: true } },
      discussion_posts: {
        include: { users: { select: { full_name: true } } },
        orderBy: { created_at: "asc" },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return threads.map(({ users, discussion_posts, ...thread }) => ({
    ...thread,
    created_by_name: users?.full_name ?? null,
    posts: discussion_posts.map(({ users: author, ...post }) => ({
      id: post.id,
      content: post.content,
      created_at: post.created_at,
      author: author?.full_name ?? null,
    })),
  }));
}

export function createDiscussionWithFirstPost(input: {
  courseId: string;
  userId: string;
  title: string;
  content: string;
}) {
  return prisma.discussion_threads.create({
    data: {
      course_id: input.courseId,
      created_by: input.userId,
      title: input.title,
      discussion_posts: {
        create: { user_id: input.userId, content: input.content },
      },
    },
  });
}

export function createDiscussionPost(input: {
  threadId: string;
  userId: string;
  content: string;
}) {
  return prisma.discussion_posts.create({
    data: {
      thread_id: input.threadId,
      user_id: input.userId,
      content: input.content,
    },
  });
}

export function createAnnouncement(input: {
  courseId: string;
  userId: string;
  content: string;
}) {
  return prisma.announcements.create({
    data: {
      course_id: input.courseId,
      posted_by: input.userId,
      content: input.content,
    },
  });
}
