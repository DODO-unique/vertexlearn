import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "./prisma.js";
import {
  decrementRedisCounter,
  incrementRedisCounters,
} from "./redis.repository.js";

export type NewNotification = {
  userId: string;
  title: string;
  body: string;
};

export async function createNotification(
  input: NewNotification,
  transaction?: Pick<Prisma.TransactionClient, "notifications">,
) {
  await createNotifications([input], transaction);
}

export async function createNotifications(
  inputs: NewNotification[],
  transaction?: Pick<Prisma.TransactionClient, "notifications">,
) {
  if (inputs.length === 0) return;

  const client = transaction ?? prisma;
  await client.notifications.createMany({
    data: inputs.map(({ userId, title, body }) => ({
      user_id: userId,
      title,
      body,
      is_read: false,
    })),
  });
  if (transaction) return;

  await updateUnreadNotificationCounters(inputs.map(({ userId }) => userId));
}

export async function updateUnreadNotificationCounters(userIds: string[]) {
  if (userIds.length === 0) return;
  try {
    await incrementRedisCounters(
      userIds.map((userId) => `notif:${userId}:unread-int`),
    );
  } catch (error) {
    console.error(
      "Failed to update Redis unread notification counters after creating notifications:",
      error,
    );
  }
}

export function listUserNotifications(userId: string) {
  return prisma.notifications.findMany({
    where: { user_id: userId },
    orderBy: { created_at: "desc" },
  });
}

export async function markUserNotificationRead(id: string, userId: string) {
  const notification = await prisma.notifications.findFirst({
    where: { id, user_id: userId },
    select: { is_read: true },
  });
  if (!notification || notification.is_read) return;

  const result = await prisma.notifications.updateMany({
    where: { id, user_id: userId, is_read: false },
    data: { is_read: true },
  });
  if (result.count > 0) {
    try {
      await decrementRedisCounter(`notif:${userId}:unread-int`);
    } catch (error) {
      console.error(
        "Failed to update Redis unread notification counter after marking a notification as read:",
        error,
      );
    }
  }
}
