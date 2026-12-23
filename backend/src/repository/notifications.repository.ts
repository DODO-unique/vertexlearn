import { prisma } from "./prisma.js";

export function listUserNotifications(userId: string) {
  return prisma.notifications.findMany({
    where: { user_id: userId },
    orderBy: { created_at: "desc" },
  });
}

export function markUserNotificationRead(id: string, userId: string) {
  return prisma.notifications.updateMany({
    where: { id, user_id: userId },
    data: { is_read: true },
  });
}
