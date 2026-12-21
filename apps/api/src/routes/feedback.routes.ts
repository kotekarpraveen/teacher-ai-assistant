import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { createFeedback, listFeedback } from "../controllers/feedback.controller";

const router = Router();
router.use(requireAuth);
router.get("/", listFeedback);
router.post("/", createFeedback);

export default router;
