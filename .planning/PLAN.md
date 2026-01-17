# PLAN: Phase 05 - Workout Logging (Sets + Completion)

## Context

Enable users to log workout sessions with sets per exercise. Completing a workout advances the schedule sequence. Fast, linear logging flow.

## Scope

- Start workout session from Today's workout
- Log sets per exercise:
  - weight (required)
  - reps (required)
  - tulSeconds (optional)
  - setType: warmup | working | backoff
  - notes (optional)
- Persist workoutLogs and setLogs
- Mark workout complete → call advanceSequence()
- Explicit completion action

## NOT in Scope

- TUL timer
- Progression logic
- Analytics/charts
- Editing past workouts

## Tasks

### Task 1: Convex Functions for Workout Sessions + Set Logs

<what>
Create convex/workoutSessions.ts:
- `startWorkout` mutation: creates workoutLog for today's template, returns session ID
- `getActiveSession` query: returns current in-progress session with exercises
- `logSet` mutation: add a set to the session
- `deleteSet` mutation: remove a set (for corrections during workout)
- `completeWorkout` mutation: mark complete, call advanceSequence()

Update schema if needed:
- Add "status" field to workoutLogs (active | completed)
</what>

<how>
1. Update convex/schema.ts to add status to workoutLogs
2. Create convex/workoutSessions.ts
3. Run `npx convex dev --once --typecheck=enable`
</how>

<done>
feat: add workout session and set logging Convex functions
</done>

---

### Task 2: Workout Logging UI

<what>
Build UI:
- Update Today page "Start Workout" button → starts session, redirects
- /dashboard/workout/[sessionId] - Active workout page:
  - List exercises from template
  - Per exercise: show logged sets, add set form
  - Set form: weight, reps, TUL (optional), type selector, notes
  - "Complete Workout" button at bottom
  - Confirmation dialog before completion
</what>

<how>
1. Create app/dashboard/workout/[sessionId]/page.tsx
2. Build exercise cards with set logging
3. Add set type selector (warmup/working/backoff)
4. Add complete workout flow with confirmation
5. Test full flow: start → log sets → complete → sequence advances
</how>

<done>
feat: add workout logging page with set entry and completion
</done>

---

## Verification

After all tasks:
1. `npx convex dev --once --typecheck=enable` passes
2. `npx tsc --noEmit` passes
3. Can start workout from Today page
4. Can log sets with weight/reps/type
5. Can delete sets during workout
6. Completing workout advances sequence
7. Today page shows next workout after completion
