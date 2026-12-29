import { prisma } from "./prisma.js";
import { incrementRedisCounters } from "./redis.repository.js";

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
  return prisma.$transaction(async (tx) => {
    const enrollments = await tx.enrollments.findMany({
      where: { course_id: input.courseId, user_id: { not: null } },
      select: { user_id: true },
    });
    const userIds = [
      ...new Set(
        enrollments.flatMap(({ user_id }) => (user_id ? [user_id] : [])),
      ),
    ];

    const announcement = await tx.announcements.create({
      data: {
        course_id: input.courseId,
        posted_by: input.userId,
        content: input.content,
      },
    });

    if (userIds.length > 0) {
      await tx.notifications.createMany({
        data: userIds.map((user_id) => ({
          user_id,
          title: "New course announcement",
          body: input.content,
          is_read: false,
        })),
      });
    }

    return { announcement, userIds };
  }).then(async ({ announcement, userIds }) => {
    try {
      await incrementRedisCounters(
        userIds.map((userId) => `notif:${userId}:unread-int`),
      );
    } catch (error) {
      console.error(
        "Failed to update Redis unread notification counters after creating an announcement:",
        error,
      );
    }
    return announcement;
  });
}

export async function listCourseAnnouncements(courseId: string) {
  const announcements = await prisma.announcements.findMany({
    where: { course_id: courseId },
    include: { users: { select: { full_name: true } } },
    orderBy: { created_at: "desc" },
  });

  return announcements.map(({ users, ...announcement }) => ({
    ...announcement,
    posted_by_name: users?.full_name ?? null,
  }));
}
