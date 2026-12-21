import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma";

const CreateFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  category: z.enum(["Usability", "Content quality", "Curriculum accuracy", "Language", "Other"]),
  comment: z.string().trim().min(10, "Please share at least 10 characters.").max(2000),
});

export const listFeedback: RequestHandler = async (req, res, next) => {
  try {
    const teacherId = req.user?.id;
    if (!teacherId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const feedback = await prisma.teacherFeedback.findMany({
      where: { teacherId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, rating: true, category: true, comment: true, createdAt: true },
    });
    res.status(200).json({ feedback });
  } catch (error) {
    next(error);
  }
};

export const createFeedback: RequestHandler = async (req, res, next) => {
  try {
    const teacherId = req.user?.id;
    if (!teacherId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const parsed = CreateFeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "Invalid feedback",
        details: parsed.error.issues,
      });
      return;
    }

    const feedback = await prisma.teacherFeedback.create({
      data: { teacherId, ...parsed.data },
      select: { id: true, rating: true, category: true, comment: true, createdAt: true },
    });
    res.status(201).json({ feedback });
  } catch (error) {
    next(error);
  }
};
