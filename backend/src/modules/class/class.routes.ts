import { Router } from "express";
import { ClassController } from "./class.controller.js";
import { protect } from "../../middlewares/authMiddlewares.js";
import { requireRole } from "../../middlewares/authMiddlewares.js";
import { ROLES } from "../../constants/roles.js";
import { wrapAsync } from "../../types/express.js";
import { rateLimit } from "express-rate-limit";

const router = Router();
const joinClassRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({
      message: "Too many join attempts. Please try again later.",
    }),
});

// CREATOR only
router.post(
  "/",
  protect,
  requireRole([ROLES.CREATOR]),
  wrapAsync(ClassController.createClass),
);

// PARTICIPANT only
router.post(
  "/join",
  protect,
  requireRole([ROLES.PARTICIPANT]),
  joinClassRateLimit,
  wrapAsync(ClassController.joinClass),
);

// Both roles
router.get("/my", protect, wrapAsync(ClassController.getMyClasses));

// For creator role to view participants of ther classes.
router.get(
  "/:classId/participants",
  protect,
  requireRole([ROLES.CREATOR]),
  wrapAsync(ClassController.getParticipants),
);
router.post(
  "/:classId/participants",
  protect,
  requireRole([ROLES.CREATOR]),
  wrapAsync(ClassController.addParticipant),
);

export default router;
