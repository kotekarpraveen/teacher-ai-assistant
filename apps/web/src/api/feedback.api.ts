import { apiClient } from "./client";

export type FeedbackCategory =
  | "Usability"
  | "Content quality"
  | "Curriculum accuracy"
  | "Language"
  | "Other";

export interface TeacherFeedback {
  id: string;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  createdAt: string;
}

export interface CreateFeedbackInput {
  rating: number;
  category: FeedbackCategory;
  comment: string;
}

export async function getFeedback(): Promise<TeacherFeedback[]> {
  const response = await apiClient.get<{ feedback: TeacherFeedback[] }>("/feedback");
  return response.data.feedback;
}

export async function submitFeedback(input: CreateFeedbackInput): Promise<TeacherFeedback> {
  const response = await apiClient.post<{ feedback: TeacherFeedback }>("/feedback", input);
  return response.data.feedback;
}
