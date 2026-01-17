# PLAN: Phase 07 - Workout History (Read-Only Review)

## Context

Enable users to review past workouts to answer "What did I do last time?" Clean, scannable, read-only.

## Scope

- List completed workout sessions (newest first)
- View completed session in detail (read-only)
- Display: template name, date/time, difficulty, notes, exercises with sets

## NOT in Scope

- Editing past workouts
- Analytics, charts, aggregates
- Progression logic
- Timers, AI, summaries

## Tasks

### Task 1: Convex Query for Workout History

<what>
Create convex/history.ts:
- `listCompleted` query: returns completed workouts (newest first), with summary info
- `getCompletedSession` query: returns full session detail with exercises and sets
</what>

<how>
1. Create convex/history.ts
2. Query workoutLogs with status=completed, order by completedAt desc
3. Join with templates for names, setLogs for set data
4. Run `npx convex dev --once --typecheck=enable`
</how>

<done>
feat: add workout history queries
</done>

---

### Task 2: History List + Detail Pages

<what>
Build UI:
- /dashboard/history - List of completed workouts (cards with date, template, difficulty)
- /dashboard/history/[sessionId] - Read-only detail view
  - Header with template name, date, difficulty
  - Workout notes section
  - Exercise cards (collapsed by default) with sets and notes
</what>

<how>
1. Update app/dashboard/history/page.tsx with list
2. Create app/dashboard/history/[sessionId]/page.tsx for detail
3. Clean, scannable layout with clear visual hierarchy
4. Test navigation from list to detail
</how>

<done>
feat: add workout history list and detail pages
</done>

---

## Verification

After all tasks:
1. `npx convex dev --once --typecheck=enable` passes
2. `npx tsc --noEmit` passes
3. History page shows completed workouts (newest first)
4. Detail page shows all session data read-only
5. Can navigate from history list to detail and back
6. Empty state when no completed workouts
