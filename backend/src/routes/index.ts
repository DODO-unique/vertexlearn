import { Router } from "express";
import authRoutes from "./auth.routes.js";
import coursesRoutes from "./courses.routes.js";
import learningRoutes from "./learning.routes.js";
import discussionsRoutes from "./discussions.routes.js";
import notificationsRoutes from "./notifications.routes.js";
import adminRoutes from "./admin.routes.js";
import instructorRequestRoutes from "./instructor-request.routes.js";

const router = Router();

router.use(authRoutes);
router.use(coursesRoutes);
router.use(learningRoutes);
router.use(discussionsRoutes);
router.use(notificationsRoutes);
router.use(adminRoutes);
router.use(instructorRequestRoutes);

export default router;
