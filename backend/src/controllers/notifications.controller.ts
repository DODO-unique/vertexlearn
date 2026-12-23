import * as notificationsRepository from "../repository/notifications.repository.js";
import { asyncRoute } from "../utils/async-route.js";

export const getNotifications = asyncRoute(async (req, res) => {
  const notifications = await notificationsRepository.listUserNotifications(
    req.user!.id,
  );
  res.json(notifications);
});

export const markNotificationRead = asyncRoute(async (req, res) => {
  await notificationsRepository.markUserNotificationRead(
    req.params.id,
    req.user!.id,
  );
  res.status(204).end();
});
