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
import feedbackRoutes from "./routes/feedback.routes";

const app = express();

const allowedOrigins = [
  config.frontendUrl,
  "https://teacher-ai-assistant.vercel.app",
  "https://ai-teacher.apzelio.com"
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, CURL)
      if (!origin) return callback(null, true);
      // Accept exact matches or any subdomain of vercel.app
      if (
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    exposedHeaders: ["Content-Disposition"],
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/teacher", teacherRoutes);
app.use("/api/v1/feedback", feedbackRoutes);
app.use("/api/v1/classes", classRoutes);
app.use("/api/v1/lessons", lessonRouter);
app.use("/api/v1/worksheets", worksheetRouter);
app.use("/api/v1/quizzes", quizRouter);
app.use("/api/v1/homeworks", homeworkRouter);
app.use("/api/v1/content", contentRouter);
app.use("/api/v1/curriculum", curriculumRouter);


app.get("/api/v1/health", (req, res) => {
  res.json({ status: "ok" });
});

// Generic error handler
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  },
);

if (process.env.NODE_ENV !== "test") {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API running on port ${PORT}`));
}

export default app;
