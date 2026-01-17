import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getCurrentUserOrThrow,
  getCurrentUserOrThrowForMutation,
} from "./users";

// Workout sequence: Lower A → Upper A → Lower B → Upper B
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

// Default training days: Monday (1) and Friday (5)
const DEFAULT_TRAINING_DAYS = [1, 5];

/**
 * Get the current schedule state for the user.
 */
export const getScheduleState = query({
  args: {},
  returns: v.union(
    v.object({
      trainingDays: v.array(v.number()),
      currentSequenceIndex: v.number(),
      currentWorkout: v.object({
        type: v.union(v.literal("lower"), v.literal("upper")),
        variant: v.union(v.literal("A"), v.literal("B")),
        name: v.string(),
      }),
    }),
    v.null()
  ),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const state = await ctx.db
      .query("scheduleState")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .unique();

    if (!state) {
      return null;
    }

    return {
      trainingDays: state.trainingDays,
      currentSequenceIndex: state.currentSequenceIndex,
      currentWorkout: WORKOUT_SEQUENCE[state.currentSequenceIndex],
    };
  },
});

/**
 * Ensure schedule state exists for the user, creating defaults if needed.
 */
export const ensureScheduleState = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const existing = await ctx.db
      .query("scheduleState")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .unique();

    if (existing) {
      return null;
    }

    await ctx.db.insert("scheduleState", {
      userId: user._id,
      trainingDays: DEFAULT_TRAINING_DAYS,
      currentSequenceIndex: 0,
    });

    return null;
  },
});

/**
 * Update the user's training days.
 */
export const updateTrainingDays = mutation({
  args: {
    trainingDays: v.array(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    // Validate days are 0-6
    for (const day of args.trainingDays) {
      if (day < 0 || day > 6 || !Number.isInteger(day)) {
        throw new Error("Training days must be integers 0-6");
      }
    }

    // Require at least 1 day
    if (args.trainingDays.length === 0) {
      throw new Error("Must select at least 1 training day");
    }

    const state = await ctx.db
      .query("scheduleState")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .unique();

    if (!state) {
      await ctx.db.insert("scheduleState", {
        userId: user._id,
        trainingDays: args.trainingDays,
        currentSequenceIndex: 0,
      });
    } else {
      await ctx.db.patch(state._id, {
        trainingDays: args.trainingDays,
      });
    }

    return null;
  },
});

/**
 * Get today's workout based on schedule.
 * Returns the template if today is a training day, null if rest day.
 */
export const getTodayWorkout = query({
  args: {},
  returns: v.union(
    v.object({
      isTrainingDay: v.literal(true),
      template: v.union(
        v.object({
          _id: v.id("workoutTemplates"),
          name: v.string(),
          type: v.union(v.literal("lower"), v.literal("upper")),
          variant: v.union(v.literal("A"), v.literal("B")),
          exerciseCount: v.number(),
        }),
        v.null()
      ),
      sequenceIndex: v.number(),
      sequenceName: v.string(),
    }),
    v.object({
      isTrainingDay: v.literal(false),
      nextTrainingDay: v.optional(v.string()),
    }),
    v.null()
  ),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const state = await ctx.db
      .query("scheduleState")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .unique();

    if (!state) {
      return null;
    }

    const today = new Date();
    const todayWeekday = today.getDay(); // 0=Sun, 6=Sat

    const isTrainingDay = state.trainingDays.includes(todayWeekday);

    if (!isTrainingDay) {
      // Find next training day
      const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      let nextDay: string | undefined;
      
      for (let i = 1; i <= 7; i++) {
        const checkDay = (todayWeekday + i) % 7;
        if (state.trainingDays.includes(checkDay)) {
          nextDay = dayNames[checkDay];
          break;
        }
      }

      return {
        isTrainingDay: false as const,
        nextTrainingDay: nextDay,
      };
    }

    // It's a training day - find the template
    const workout = WORKOUT_SEQUENCE[state.currentSequenceIndex];

    const template = await ctx.db
      .query("workoutTemplates")
      .withIndex("byUserTypeVariant", (q) =>
        q.eq("userId", user._id).eq("type", workout.type).eq("variant", workout.variant)
      )
      .unique();

    if (!template) {
      return {
        isTrainingDay: true as const,
        template: null,
        sequenceIndex: state.currentSequenceIndex,
        sequenceName: workout.name,
      };
    }

    // Count exercises
    const exercises = await ctx.db
      .query("templateExercises")
      .withIndex("byTemplateOrder", (q) => q.eq("templateId", template._id))
      .collect();

    return {
      isTrainingDay: true as const,
      template: {
        _id: template._id,
        name: template.name,
        type: template.type,
        variant: template.variant,
        exerciseCount: exercises.length,
      },
      sequenceIndex: state.currentSequenceIndex,
      sequenceName: workout.name,
    };
  },
});

/**
 * Advance to the next workout in the sequence.
 * Called when a workout is completed (Phase 05).
 */
export const advanceSequence = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const state = await ctx.db
      .query("scheduleState")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .unique();

    if (!state) {
      throw new Error("Schedule state not found");
    }

    const nextIndex = (state.currentSequenceIndex + 1) % WORKOUT_SEQUENCE.length;

    await ctx.db.patch(state._id, {
      currentSequenceIndex: nextIndex,
      lastCompletedAt: Date.now(),
    });

    return null;
  },
});
