import { v } from "convex/values";
import { query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { getCurrentUserOrThrow } from "./users";

/**
 * List completed workout sessions for the current user, newest first.
 * Returns summary info for the history list.
 */
export const listCompleted = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("workoutLogs"),
      templateName: v.string(),
      type: v.union(v.literal("lower"), v.literal("upper")),
      variant: v.union(v.literal("A"), v.literal("B")),
      completedAt: v.number(),
      dateKey: v.string(),
      difficulty: v.optional(v.number()),
      setCount: v.number(),
      exerciseCount: v.number(),
    })
  ),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const sessions = await ctx.db
      .query("workoutLogs")
      .withIndex("byUserStatus", (q) =>
        q.eq("userId", user._id).eq("status", "completed")
      )
      .collect();

    // Sort by completedAt descending (newest first)
    sessions.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

    const results = await Promise.all(
      sessions.map(async (session) => {
        const template = await ctx.db.get(session.templateId);

        // Get set count
        const sets = await ctx.db
          .query("setLogs")
          .withIndex("byWorkout", (q) => q.eq("workoutLogId", session._id))
          .collect();

        // Count unique exercises
        const exerciseIds = new Set(sets.map((s) => s.exerciseId));

        return {
          _id: session._id,
          templateName: template?.name ?? "Unknown Template",
          type: session.type,
          variant: session.weekVariant,
          completedAt: session.completedAt ?? session.startedAt,
          dateKey: session.dateKey,
          difficulty: session.difficulty,
          setCount: sets.length,
          exerciseCount: exerciseIds.size,
        };
      })
    );

    return results;
  },
});

/**
 * Get full details of a completed workout session for read-only review.
 */
export const getCompletedSession = query({
  args: { sessionId: v.id("workoutLogs") },
  returns: v.union(
    v.object({
      _id: v.id("workoutLogs"),
      templateName: v.string(),
      type: v.union(v.literal("lower"), v.literal("upper")),
      variant: v.union(v.literal("A"), v.literal("B")),
      startedAt: v.number(),
      completedAt: v.number(),
      dateKey: v.string(),
      notes: v.optional(v.string()),
      difficulty: v.optional(v.number()),
      exercises: v.array(
        v.object({
          exerciseId: v.id("exercises"),
          name: v.string(),
          muscleGroup: v.optional(v.string()),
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

    if (session.status !== "completed") {
      return null;
    }

    const template = await ctx.db.get(session.templateId);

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

    // Group sets by exercise
    const setsByExercise = new Map<Id<"exercises">, typeof allSets>();
    for (const set of allSets) {
      const key = set.exerciseId;
      if (!setsByExercise.has(key)) {
        setsByExercise.set(key, []);
      }
      setsByExercise.get(key)!.push(set);
    }

    // Build exercises array
    const exercises = await Promise.all(
      Array.from(setsByExercise.entries()).map(async ([exerciseId, sets]) => {
        const exercise = await ctx.db.get(exerciseId);
        const exerciseNote = allExerciseNotes.find(
          (n) => n.exerciseId === exerciseId
        );

        // Sort sets by setIndex
        sets.sort((a, b) => a.setIndex - b.setIndex);

        return {
          exerciseId,
          name: exercise?.name ?? "Unknown Exercise",
          muscleGroup: exercise?.muscleGroup,
          exerciseNotes: exerciseNote?.notes,
          sets: sets.map((s) => ({
            _id: s._id,
            setIndex: s.setIndex,
            setType: s.setType,
            weight: s.weight,
            reps: s.reps,
            tul: s.tul,
            notes: s.notes,
          })),
        };
      })
    );

    return {
      _id: session._id,
      templateName: template?.name ?? "Unknown Template",
      type: session.type,
      variant: session.weekVariant,
      startedAt: session.startedAt,
      completedAt: session.completedAt ?? session.startedAt,
      dateKey: session.dateKey,
      notes: session.notes,
      difficulty: session.difficulty,
      exercises,
    };
  },
});

/**
 * Get the most recent completed data for a specific exercise.
 * Used to show "last time" context during active workouts.
 * Excludes any active (non-completed) sessions.
 */
export const getLastExerciseData = query({
  args: {
    exerciseId: v.id("exercises"),
    excludeSessionId: v.optional(v.id("workoutLogs")),
  },
  returns: v.union(
    v.object({
      completedAt: v.number(),
      dateKey: v.string(),
      exerciseNotes: v.optional(v.string()),
      sets: v.array(
        v.object({
          setType: v.union(
            v.literal("warmup"),
            v.literal("working"),
            v.literal("backoff")
          ),
          weight: v.number(),
          reps: v.number(),
          tul: v.optional(v.number()),
        })
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    // Get all sets for this exercise, sorted by creation time (newest first)
    const allSets = await ctx.db
      .query("setLogs")
      .withIndex("byExercise", (q) => q.eq("exerciseId", args.exerciseId))
      .collect();

    // Filter to only sets from completed workouts owned by user
    const validSets: Array<{
      set: typeof allSets[0];
      session: { completedAt: number; dateKey: string; _id: Id<"workoutLogs"> };
    }> = [];

    for (const set of allSets) {
      if (set.userId !== user._id) continue;
      if (args.excludeSessionId && set.workoutLogId === args.excludeSessionId) continue;

      const session = await ctx.db.get(set.workoutLogId);
      if (!session || session.status !== "completed" || !session.completedAt) continue;

      validSets.push({
        set,
        session: {
          completedAt: session.completedAt,
          dateKey: session.dateKey,
          _id: session._id,
        },
      });
    }

    if (validSets.length === 0) {
      return null;
    }

    // Find the most recent session
    validSets.sort((a, b) => b.session.completedAt - a.session.completedAt);
    const mostRecentSessionId = validSets[0].session._id;
    const mostRecentSession = validSets[0].session;

    // Get all sets from that session for this exercise
    const setsFromSession = validSets
      .filter((v) => v.session._id === mostRecentSessionId)
      .map((v) => v.set)
      .sort((a, b) => a.setIndex - b.setIndex);

    // Get exercise notes from that session
    const exerciseNote = await ctx.db
      .query("exerciseSessionNotes")
      .withIndex("byWorkoutExercise", (q) =>
        q.eq("workoutLogId", mostRecentSessionId).eq("exerciseId", args.exerciseId)
      )
      .unique();

    return {
      completedAt: mostRecentSession.completedAt,
      dateKey: mostRecentSession.dateKey,
      exerciseNotes: exerciseNote?.notes,
      sets: setsFromSession.map((s) => ({
        setType: s.setType,
        weight: s.weight,
        reps: s.reps,
        tul: s.tul,
      })),
    };
  },
});
