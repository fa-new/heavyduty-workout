# PLAN: Phase 06 - TUL Timer (Optional, Per Exercise)

## Context

Add an optional timer to measure Time Under Load during sets. Timer is purely client-side, no persistence needed.

## Scope

- Start/stop timer per exercise during active workout
- Timer auto-populates tulSeconds on stop
- Manual override/edit of tulSeconds remains available
- Only one timer active at a time (starting new timer stops previous)
- Timer resets after set save
- Timer state does NOT persist across page reloads

## NOT in Scope

- Background timers
- Rest timers
- Analytics, summaries, streaks
- Progression logic changes
- Mobile-specific behavior
- Charts, history aggregation

## Tasks

### Task 1: Add TUL Timer to Exercise Card

<what>
Update ExerciseCard component in workout/[sessionId]/page.tsx:
- Add timer state (isRunning, startTime, elapsedSeconds)
- Start/Stop button next to TUL input
- Live seconds display while running
- On Stop: auto-fill TUL field with elapsed seconds
- On Log Set: reset timer
- Only one timer across all exercises (lift state to parent or use context)
</what>

<how>
1. Add timer state management in ExerciseCard or parent
2. Create useTimer hook or inline state with useEffect interval
3. Add Start/Stop button with live display
4. Wire up auto-fill on stop
5. Reset on set save
6. Test: start timer, stop, verify TUL populated, log set, verify reset
</how>

<done>
feat: add TUL timer with start/stop and auto-fill
</done>

---

## Verification

After task complete:
1. `npx tsc --noEmit` passes
2. Timer starts and shows live seconds
3. Stopping timer auto-fills TUL field
4. Can manually edit TUL after auto-fill
5. Logging set resets timer
6. Starting timer on exercise B stops timer on exercise A
7. Page refresh clears timer state
