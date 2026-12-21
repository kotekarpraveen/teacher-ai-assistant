import { test, expect } from "@playwright/test";

test.describe("Teacher feedback", () => {
  test("authenticated teacher can submit feedback and see it in recent history", async ({ page }) => {
    const submitted: Array<{ rating: number; category: string; comment: string }> = [];

    await page.route(/\/api\/v1\/auth\/me/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: { id: "feedback-teacher-1", email: "teacher.feedback@example.com" },
          profile: {
            id: "feedback-profile-1",
            userId: "feedback-teacher-1",
            displayName: "Ms. Anita Sharma",
            teachingRole: "Teacher",
            subjects: ["Science"],
            curriculumBoard: "CBSE",
            experienceLevel: "3-5 years",
            preferredLanguage: "English",
          },
          hasCompletedOnboarding: true,
        }),
      });
    });

    await page.route(/\/api\/v1\/feedback(?:\?.*)?$/, async (route) => {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON();
        submitted.push(body);
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            feedback: {
              id: "feedback-1",
              ...body,
              createdAt: "2026-12-21T05:00:00.000Z",
            },
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ feedback: [] }),
      });
    });

    await page.goto("/feedback");
    await expect(page.getByRole("heading", { name: "Your feedback matters" })).toBeVisible();

    await page.getByRole("radio", { name: "4 out of 5 stars" }).click();
    await page.getByLabel("What is your feedback about?").selectOption("Curriculum accuracy");
    await page.getByLabel("Tell us more").fill("The curriculum-aligned lesson suggestions are useful.");
    await page.getByRole("button", { name: "Send feedback" }).click();

    await expect(page.getByRole("status")).toContainText("Your feedback has been submitted");
    await expect(page.getByText("The curriculum-aligned lesson suggestions are useful.")).toBeVisible();
    expect(submitted).toEqual([{
      rating: 4,
      category: "Curriculum accuracy",
      comment: "The curriculum-aligned lesson suggestions are useful.",
    }]);
  });

  test("feedback form prevents submission of too-short comments", async ({ page }) => {
    await page.route(/\/api\/v1\/auth\/me/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: { id: "feedback-teacher-2", email: "teacher2@example.com" },
          profile: null,
          hasCompletedOnboarding: true,
        }),
      });
    });
    await page.route(/\/api\/v1\/feedback(?:\?.*)?$/, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ feedback: [] }) });
    });

    await page.goto("/feedback");
    await page.getByLabel("Tell us more").fill("Too short");
    await expect(page.getByRole("button", { name: "Send feedback" })).toBeDisabled();
  });
});
