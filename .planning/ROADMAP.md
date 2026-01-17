# ROADMAP: Heavy Duty Workout Tracker

## Overview

Breaking the project into focused phases. Each phase delivers working functionality.

---

## Phase 01: Foundation - Schema + Minimal Pages ✦ CURRENT

**Goal**: Establish data model and basic navigation structure.

**Deliverables**:
- Convex schema for exercises, templates, workouts, daily logs
- Basic page routes (exercises, templates, today, history)
- Navigation updates in sidebar

**Why First**: Everything else depends on the data model being right.

---

## Phase 02: Exercise Library

**Goal**: Full CRUD for exercise management.

**Deliverables**:
- List exercises page with search/filter
- Create/Edit exercise forms
- Archive functionality (soft delete)
- Muscle group categorization

---

## Phase 03: Workout Templates

**Goal**: Build and customize the 4 workout templates.

**Deliverables**:
- Template list page (Lower A, Upper A, Lower B, Upper B)
- Add exercises to template
- Drag-and-drop reordering
- Per-exercise overrides (rep range, TUL, rest, sets, warmups)

---

## Phase 04: Schedule Engine

**Goal**: A/B week rotation logic.

**Deliverables**:
- Schedule state in database
- Rotation advances only on workout completion
- "Today's Workout" resolver

---

## Phase 05: Workout Logging

**Goal**: Log sets during a workout.

**Deliverables**:
- Active workout view from today's template
- Set entry (weight, reps, TUL)
- Mark workout complete
- Save workout history

---

## Phase 06: Daily Tracking

**Goal**: Steps and mobility logging.

**Deliverables**:
- Daily log entry (steps, mobility)
- Default step target (15,000)
- Quick entry on dashboard

---

## Phase 07: History + Progress

**Goal**: View past workouts and progress.

**Deliverables**:
- Workout history list
- Exercise progress charts (Recharts)
- Daily stats over time

---

## Phase 08: Polish

**Goal**: UX refinements and mobile optimization.

**Deliverables**:
- Mobile-first layout adjustments
- Loading states
- Error handling
- Empty states

---

## Progress Tracker

| Phase | Name | Status |
|-------|------|--------|
| 01 | Foundation - Schema + Minimal Pages | 🔄 In Progress |
| 02 | Exercise Library | ⏳ Pending |
| 03 | Workout Templates | ⏳ Pending |
| 04 | Schedule Engine | ⏳ Pending |
| 05 | Workout Logging | ⏳ Pending |
| 06 | Daily Tracking | ⏳ Pending |
| 07 | History + Progress | ⏳ Pending |
| 08 | Polish | ⏳ Pending |
