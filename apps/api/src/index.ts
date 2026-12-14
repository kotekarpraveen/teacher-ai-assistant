import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import teacherRoutes from "./routes/teacher.routes";
import classRoutes from "./routes/class.routes";
import { lessonRouter } from "./routes/lesson.routes";
import { worksheetRouter } from "./routes/worksheet.routes";
import { quizRouter } from "./routes/quiz.routes";
import { homeworkRouter } from "./routes/homework.routes";
import { contentRouter } from "./routes/content.routes";
import { curriculumRouter } from "./routes/curriculum.routes";
import { config } from "./utils/config";

const app = express();
const allowedOrigins = new Set(config.allowedOrigins);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, false);
      return callback(null, allowedOrigins.has(origin));
    },
    credentials: true,
    exposedHeaders: ["Content-Disposition"],
  }),
);

// SameSite=None cookies are needed when the frontend and API are on separate sites.
// Require an allowlisted Origin for every state-changing browser/API request in production.
// Native clients can send the configured frontend Origin explicitly.
app.use((req, res, next) => {
  if (config.nodeEnv !== "production" || ["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }

  const origin = req.get("Origin");
  if (!origin || !allowedOrigins.has(origin)) {
    res.status(403).json({ error: "A valid allowed Origin is required for this request." });
    return;
  }
  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/teacher", teacherRoutes);
app.use("/api/v1/classes", classRoutes);
app.use("/api/v1/lessons", lessonRouter);
app.use("/api/v1/worksheets", worksheetRouter);
app.use("/api/v1/quizzes", quizRouter);
app.use("/api/v1/homeworks", homeworkRouter);
app.use("/api/v1/content", contentRouter);
app.use("/api/v1/curriculum", curriculumRouter);

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err instanceof Error ? err.message : "Unknown API error");
    res.status(500).json({ error: "Internal Server Error" });
  },
);

if (process.env.NODE_ENV !== "test") {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API running on port ${PORT}`));
}

export default app;
