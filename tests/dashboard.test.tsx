// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Dashboard from "../apps/web/src/pages/Dashboard";
import { AppShell } from "../apps/web/src/components/layout/AppShell";
import { useAuthStore } from "../apps/web/src/store/authStore";

vi.mock("../apps/web/src/hooks/useContent", () => ({
  useContentList: vi.fn(() => ({
    data: { items: [] },
    isLoading: false,
    isError: false,
  })),
}));

describe("Dashboard & AppShell Components", () => {
  afterEach(() => {
    cleanup();
  });
  beforeEach(() => {
    useAuthStore.setState({
      isAuthenticated: true,
      isLoading: false,
      hasCompletedOnboarding: true,
      user: {
        id: "teacher-123",
        email: "anita.sharma@school.edu",
      },
      profile: {
        id: "profile-123",
        userId: "teacher-123",
        displayName: "Ms. Anita Sharma",
        teachingRole: "Primary School Teacher",
        subjects: ["Mathematics", "Science"],
        curriculumBoard: "CBSE",
        experienceLevel: "3-5 years",
        preferredLanguage: "English",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
  });

  it("renders WelcomeBanner with teacher identity and teaching context", () => {
    render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>,
    );

    expect(
      screen.getByRole("heading", { name: /Good to see you, Anita\./i, level: 1 }),
    ).toBeDefined();
    expect(screen.getByText("CBSE")).toBeDefined();
    expect(screen.getByText("Mathematics")).toBeDefined();
    expect(screen.getByText("Science")).toBeDefined();
    expect(screen.getByText("Ms. Anita Sharma")).toBeDefined();
  });

  it("renders Quick Create section with active Lesson Plan, Worksheet, Quiz, and Homework cards", () => {
    render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>,
    );

    expect(
      screen.getByRole("heading", { name: /Your teaching tools/i, level: 2 }),
    ).toBeDefined();
    expect(screen.getByTestId("quick-create-lesson")).toBeDefined();
    expect(screen.getByTestId("quick-create-worksheet")).toBeDefined();
    expect(screen.getByTestId("quick-create-quiz")).toBeDefined();
    expect(screen.getByTestId("quick-create-homework")).toBeDefined();

    const aiReadyBadges = screen.getAllByText(/Ready to create/i);
    expect(aiReadyBadges.length).toBe(4);

    const comingSoonBadges = screen.queryAllByText(/Coming Soon/i);
    expect(comingSoonBadges.length).toBe(0);
  });

  it("renders Recent Resources section with accessible empty state", () => {
    render(
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>,
    );

    expect(
      screen.getByRole("heading", { name: /Recently updated/i, level: 2 }),
    ).toBeDefined();
    expect(screen.getByText("Your resource library is ready")).toBeDefined();
    expect(
      screen.getByText(
        /Lesson plans, worksheets, quizzes and homework you create will appear here/i,
      ),
    ).toBeDefined();
  });

  it("renders AppShell navigation landmarks and teacher header", () => {
    render(
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>,
    );

    // Sidebar & Navigation
    expect(screen.getByRole("complementary", { name: /Main Navigation/i })).toBeDefined();
    expect(screen.getByRole("link", { name: /Dashboard/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /Logout/i })).toBeDefined();
  });
});
