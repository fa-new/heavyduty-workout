# PROJECT: Heavy Duty Workout Tracker

## Vision

A web app for tracking Mike Mentzer Heavy Duty (HIT) training with intelligent A/B week rotation, customizable exercise library, and workout templates.

## Core Requirements

### Schedule System
- **Training Days**: Monday + Friday only
- **Week A**: Lower A (Mon), Upper A (Fri)
- **Week B**: Lower B (Mon), Upper B (Fri)
- **Rotation**: Alternates weekly, advances only on completed workout

### Set Tracking
- Weight (lbs/kg)
- Reps
- TUL (Time Under Load in seconds)

### Daily Tracking
- Steps (default target: 15,000)
- Mobility (yes/no or details)

### Exercise Library (CRUD)
- Create/Edit/Archive exercises
- Exercise metadata: name, muscle group, equipment, notes

### Workout Templates (CRUD)
- Four templates: Lower A, Upper A, Lower B, Upper B
- Add/remove/reorder exercises (drag and drop)
- Per-exercise overrides:
  - Rep range (e.g., 6-10)
  - TUL target (seconds)
  - Rest seconds
  - Working set count
  - Warmups on/off

### Today Dashboard
- Shows correct workout based on current day + A/B rotation
- Quick entry for sets, steps, mobility
- History view for progress tracking

## Tech Stack

- **Framework**: Next.js 15 (App Router, Turbopack)
- **Database**: Convex (real-time, serverless)
- **Auth**: Clerk
- **Styling**: TailwindCSS v4 + shadcn/ui
- **Drag & Drop**: @dnd-kit (already installed)
- **Charts**: Recharts (already installed)

## Constraints

- Single user (authenticated via Clerk)
- Mobile-first responsive design
- Real-time sync via Convex

## Success Criteria

1. User can manage exercise library
2. User can customize workout templates with drag-and-drop
3. Today dashboard shows correct workout based on schedule
4. User can log sets with weight/reps/TUL
5. User can track daily steps and mobility
6. Progress history is visible
