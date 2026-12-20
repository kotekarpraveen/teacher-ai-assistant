# Premium UI Redesign — Product & Implementation Plan

## Objective
Transform Teacher AI Assistant into a premium, curriculum-aware teaching workspace while preserving existing authentication, API contracts, database models, AI generation services, and resource workflows.

## Product principles
- Curriculum-first: board, medium, grade, subject, academic year, textbook/source, chapter and topic are explicit and contextual.
- Teacher-led: AI proposes; teachers review, edit and approve.
- Evidence-aware: distinguish verified curriculum content, teacher-provided material and generated suggestions.
- Visual clarity: use diagrams, examples, visual aids and structured previews where pedagogically useful; never imply an illustration exists when none was generated.
- Responsive by design: mobile-first forms and editor; desktop gets productive multi-column layouts.
- Accessible: semantic landmarks, keyboard navigation, visible focus, sufficient contrast, reduced-motion support.

## Design direction
- Warm neutral canvas, white surfaces, midnight/navy typography, violet primary action, teal success/verified state, amber attention state.
- Consistent spacing, typography scale, border radii, iconography, shadows and interaction states.
- Avoid excessive gradients, decorative cards, dense forms and tiny labels.
- Use progressive disclosure and guided steps for complex setup.

## Navigation and information architecture
- Workspace: Dashboard, Classes, Resource Library.
- Create: Lesson, Worksheet, Quiz, Homework.
- Account: Teacher profile, preferences, sign out.
- Mobile: compact top bar and accessible slide-over navigation; avoid a permanently visible desktop sidebar on small screens.

## Curriculum-aware class setup
A class should capture:
1. Class display name (derived automatically where possible).
2. Curriculum board (CBSE, Karnataka State Board, ICSE, other supported boards).
3. Medium of instruction.
4. Grade / standard.
5. Section.
6. Academic year.
7. Subject(s) taught in this class.
8. Textbook / curriculum source and edition where available.
9. Chapters / units can be attached after class creation.
Avoid duplicate grade/year inputs. Do not invent curriculum metadata; show only supported values and mark unverified sources clearly.

## Lesson Studio
- Step 1: Select class and curriculum context.
- Step 2: Select subject, textbook/source, chapter and topic (with manual topic entry where appropriate).
- Step 3: Set learning outcomes, duration, language, learner level and teaching constraints.
- Step 4: Generate.
- Step 5: Review structured lesson sections with a visual teaching-aid panel, editable content and source/provenance indicators.
- Step 6: Save, export or create associated worksheet/quiz/homework.
- Keep current request/response contracts intact; UI-only improvements must map to existing supported fields. Any new data requirement needs a separate backend/schema review.

## Phased delivery
1. Audit existing pages, components, API contracts and responsive states.
2. Establish tokens and redesign the application shell/navigation.
3. Redesign dashboard and classes.
4. Redesign curriculum-aware class setup using existing contracts first; document backend gaps separately.
5. Redesign Lesson Studio and visual explanation experience.
6. Redesign worksheet, quiz, homework, library and profile.
7. Verify mobile/desktop, accessibility, regression tests and production preview.

## Acceptance criteria
- Existing routes, auth and save/generate flows remain functional.
- No unverified curriculum chapter or textbook claims.
- Class form has no duplicated grade/year field.
- Mobile pages have no horizontal overflow and usable touch targets.
- Loading, empty, error and success states are designed consistently.
- CI and relevant UI tests pass before merge.
