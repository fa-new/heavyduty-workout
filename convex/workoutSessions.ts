import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  getCurrentUserOrThrow,
  getCurrentUserOrThrowForMutation,
} from "./users";

// Workout sequence for reference
const WORKOUT_SEQUENCE: Array<{
  type: "lower" | "upper";
  variant: "A" | "B";
  name: string;
}> = [
  { type: "lower", variant: "A", name: "Lower A" },
  { type: "upper", variant: "A", name: "Upper A" },
  { type: "lower", variant: "B", name: "Lower B" },
  { type: "upper", variant: "B", name: "Upper B" },
];

/**
 * Start a new workout session for today's scheduled workout.
 */
export const startWorkout = mutation({
  args: {},
  returns: v.id("workoutLogs"),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    // Check for existing active session
    const existingActive = await ctx.db
      .query("workoutLogs")
      .withIndex("byUserStatus", (q) =>
        q.eq("userId", user._id).eq("status", "active")
      )
      .first();

    if (existingActive) {
      return existingActive._id;
    }

    // Get schedule state
    const scheduleState = await ctx.db
      .query("scheduleState")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .unique();

    if (!scheduleState) {
      throw new Error("Schedule not configured. Please set up your training days.");
    }

    const workout = WORKOUT_SEQUENCE[scheduleState.currentSequenceIndex];

    // Find the template
    const template = await ctx.db
      .query("workoutTemplates")
      .withIndex("byUserTypeVariant", (q) =>
        q.eq("userId", user._id).eq("type", workout.type).eq("variant", workout.variant)
      )
      .unique();

    if (!template) {
      throw new Error(`Template ${workout.name} not found. Please create it first.`);
    }

    const now = Date.now();
    const dateKey = new Date(now).toISOString().split("T")[0];

    const sessionId = await ctx.db.insert("workoutLogs", {
      userId: user._id,
      templateId: template._id,
      status: "active",
      startedAt: now,
      dateKey,
      weekVariant: workout.variant,
      type: workout.type,
      sequenceIndex: scheduleState.currentSequenceIndex,
    });

    return sessionId;
  },
});

/**
 * Get the current active workout session with exercises and logged sets.
 */
export const getActiveSession = query({
  args: { sessionId: v.id("workoutLogs") },
  returns: v.union(
    v.object({
      _id: v.id("workoutLogs"),
      status: v.union(v.literal("active"), v.literal("completed")),
      startedAt: v.number(),
      templateName: v.string(),
      type: v.union(v.literal("lower"), v.literal("upper")),
      variant: v.union(v.literal("A"), v.literal("B")),
      notes: v.optional(v.string()),
      difficulty: v.optional(v.number()),
      exercises: v.array(
        v.object({
          templateExerciseId: v.id("templateExercises"),
          exerciseId: v.id("exercises"),
          name: v.string(),
          muscleGroup: v.optional(v.string()),
          order: v.number(),
          repRangeMin: v.optional(v.number()),
          repRangeMax: v.optional(v.number()),
          tulTarget: v.optional(v.number()),
          restSeconds: v.optional(v.number()),
          workingSetCount: v.optional(v.number()),
          warmupsEnabled: v.optional(v.boolean()),
          exerciseNotes: v.optional(v.string()),
          sets: v.array(
            v.object({
              _id: v.id("setLogs"),
              setIndex: v.number(),
              setType: v.union(
                v.literal("warmup"),
                v.literal("working"),
                v.literal("backoff")
              ),
              weight: v.number(),
              reps: v.number(),
              tul: v.optional(v.number()),
              notes: v.optional(v.string()),
            })
          ),
        })
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.userId !== user._id) {
      return null;
    }

    const template = await ctx.db.get(session.templateId);
    if (!template) {
      return null;
    }

    // Get template exercises
    const templateExercises = await ctx.db
      .query("templateExercises")
      .withIndex("byTemplateOrder", (q) => q.eq("templateId", template._id))
      .collect();

    // Get all sets for this session
    const allSets = await ctx.db
      .query("setLogs")
      .withIndex("byWorkout", (q) => q.eq("workoutLogId", session._id))
      .collect();

    // Get all exercise notes for this session
    const allExerciseNotes = await ctx.db
      .query("exerciseSessionNotes")
      .withIndex("byWorkout", (q) => q.eq("workoutLogId", session._id))
      .collect();

    // Build exercises with their sets
    const exercises = await Promise.all(
      templateExercises
        .sort((a, b) => a.order - b.order)
        .map(async (te) => {
          const exercise = await ctx.db.get(te.exerciseId);
          const sets = allSets
            .filter((s) => s.exerciseId === te.exerciseId)
            .sort((a, b) => a.setIndex - b.setIndex)
            .map((s) => ({
              _id: s._id,
              setIndex: s.setIndex,
              setType: s.setType,
              weight: s.weight,
              reps: s.reps,
              tul: s.tul,
              notes: s.notes,
            }));

          const exerciseNote = allExerciseNotes.find(
            (n) => n.exerciseId === te.exerciseId
          );

          return {
            templateExerciseId: te._id,
            exerciseId: te.exerciseId,
            name: exercise?.name ?? "Unknown Exercise",
            muscleGroup: exercise?.muscleGroup,
            order: te.order,
            repRangeMin: te.repRangeMin,
            repRangeMax: te.repRangeMax,
            tulTarget: te.tulTarget,
            restSeconds: te.restSeconds,
            workingSetCount: te.workingSetCount,
            warmupsEnabled: te.warmupsEnabled,
            exerciseNotes: exerciseNote?.notes,
            sets,
          };
        })
    );

    return {
      _id: session._id,
      status: session.status,
      startedAt: session.startedAt,
      templateName: template.name,
      type: session.type,
      variant: session.weekVariant,
      notes: session.notes,
      difficulty: session.difficulty,
      exercises,
    };
  },
});

/**
 * Log a set for an exercise in the current workout.
 */
export const logSet = mutation({
  args: {
    sessionId: v.id("workoutLogs"),
    exerciseId: v.id("exercises"),
    setType: v.union(v.literal("warmup"), v.literal("working"), v.literal("backoff")),
    weight: v.number(),
    reps: v.number(),
    tul: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  returns: v.id("setLogs"),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.userId !== user._id) {
      throw new Error("Session not found");
    }
    if (session.status !== "active") {
      throw new Error("Cannot log sets to a completed workout");
    }

    // Get existing sets for this exercise to determine setIndex
    const existingSets = await ctx.db
      .query("setLogs")
      .withIndex("byWorkout", (q) => q.eq("workoutLogId", args.sessionId))
      .collect();

    const exerciseSets = existingSets.filter((s) => s.exerciseId === args.exerciseId);
    const nextSetIndex = exerciseSets.length;

    const setId = await ctx.db.insert("setLogs", {
      userId: user._id,
      workoutLogId: args.sessionId,
      exerciseId: args.exerciseId,
      setIndex: nextSetIndex,
      setType: args.setType,
      weight: args.weight,
      reps: args.reps,
      tul: args.tul,
      notes: args.notes,
      createdAt: Date.now(),
    });

    return setId;
  },
});

/**
 * Delete a set (for corrections during workout).
 */
export const deleteSet = mutation({
  args: {
    setId: v.id("setLogs"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const set = await ctx.db.get(args.setId);
    if (!set || set.userId !== user._id) {
      throw new Error("Set not found");
    }

    const session = await ctx.db.get(set.workoutLogId);
    if (!session || session.status !== "active") {
      throw new Error("Cannot delete sets from a completed workout");
    }

    await ctx.db.delete(args.setId);
    return null;
  },
});

/**
 * Complete the workout and advance the schedule.
 */
export const completeWorkout = mutation({
  args: {
    sessionId: v.id("workoutLogs"),
    notes: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.userId !== user._id) {
      throw new Error("Session not found");
    }
    if (session.status === "completed") {
      throw new Error("Workout already completed");
    }

    const now = Date.now();

    // Mark workout as completed
    await ctx.db.patch(args.sessionId, {
      status: "completed",
      completedAt: now,
      notes: args.notes,
    });

    // Advance the schedule
    const scheduleState = await ctx.db
      .query("scheduleState")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .unique();

    if (scheduleState) {
      const nextIndex = (scheduleState.currentSequenceIndex + 1) % 4;
      await ctx.db.patch(scheduleState._id, {
        currentSequenceIndex: nextIndex,
        lastWorkoutLogId: args.sessionId,
        lastCompletedAt: now,
        lastDateKey: session.dateKey,
      });
    }

    return null;
  },
});

/**
 * Get any active session for the current user.
 */
export const getCurrentActiveSession = query({
  args: {},
  returns: v.union(v.id("workoutLogs"), v.null()),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const active = await ctx.db
      .query("workoutLogs")
      .withIndex("byUserStatus", (q) =>
        q.eq("userId", user._id).eq("status", "active")
      )
      .first();

    return active?._id ?? null;
  },
});

/**
 * Update workout session notes and difficulty.
 */
export const updateSessionNotes = mutation({
  args: {
    sessionId: v.id("workoutLogs"),
    notes: v.optional(v.string()),
    difficulty: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.userId !== user._id) {
      throw new Error("Session not found");
    }
    if (session.status !== "active") {
      throw new Error("Cannot update a completed workout");
    }

    // Validate difficulty is 1-10
    if (args.difficulty !== undefined && (args.difficulty < 1 || args.difficulty > 10)) {
      throw new Error("Difficulty must be between 1 and 10");
    }

    await ctx.db.patch(args.sessionId, {
      notes: args.notes,
      difficulty: args.difficulty,
    });

    return null;
  },
});

/**
 * Update or create exercise notes for a session.
 */
export const updateExerciseNotes = mutation({
  args: {
    sessionId: v.id("workoutLogs"),
    exerciseId: v.id("exercises"),
    notes: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const session = await ctx.db.get(args.sessionId);
    if (!session || session.userId !== user._id) {
      throw new Error("Session not found");
    }
    if (session.status !== "active") {
      throw new Error("Cannot update a completed workout");
    }

    // Check if notes exist for this exercise
    const existing = await ctx.db
      .query("exerciseSessionNotes")
      .withIndex("byWorkoutExercise", (q) =>
        q.eq("workoutLogId", args.sessionId).eq("exerciseId", args.exerciseId)
      )
      .unique();

    if (args.notes.trim() === "") {
      // Delete if empty
      if (existing) {
        await ctx.db.delete(existing._id);
      }
    } else if (existing) {
      // Update existing
      await ctx.db.patch(existing._id, { notes: args.notes });
    } else {
      // Create new
      await ctx.db.insert("exerciseSessionNotes", {
        userId: user._id,
        workoutLogId: args.sessionId,
        exerciseId: args.exerciseId,
        notes: args.notes,
      });
    }

    return null;
  },
});

/**
 * Update set notes.
 */
export const updateSetNotes = mutation({
  args: {
    setId: v.id("setLogs"),
    notes: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const set = await ctx.db.get(args.setId);
    if (!set || set.userId !== user._id) {
      throw new Error("Set not found");
    }

    const session = await ctx.db.get(set.workoutLogId);
    if (!session || session.status !== "active") {
      throw new Error("Cannot update sets in a completed workout");
    }

    await ctx.db.patch(args.setId, {
      notes: args.notes?.trim() || undefined,
    });

    return null;
  },
});
