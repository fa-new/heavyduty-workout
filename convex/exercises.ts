import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow, getCurrentUserOrThrowForMutation } from "./users";

/**
 * List exercises for the current user.
 * By default returns only active (non-archived) exercises, sorted by name.
 */
export const list = query({
  args: {
    includeArchived: v.optional(v.boolean()),
  },
  returns: v.array(
    v.object({
      _id: v.id("exercises"),
      _creationTime: v.number(),
      userId: v.id("users"),
      name: v.string(),
      muscleGroup: v.optional(v.string()),
      equipment: v.optional(v.string()),
      notes: v.optional(v.string()),
      isArchived: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.optional(v.number()),
    })
  ),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    if (args.includeArchived) {
      const exercises = await ctx.db
        .query("exercises")
        .withIndex("byUser", (q) => q.eq("userId", user._id))
        .collect();
      return exercises.sort((a, b) => a.name.localeCompare(b.name));
    }

    const exercises = await ctx.db
      .query("exercises")
      .withIndex("byUserArchived", (q) =>
        q.eq("userId", user._id).eq("isArchived", false)
      )
      .collect();
    return exercises.sort((a, b) => a.name.localeCompare(b.name));
  },
});

/**
 * Get a single exercise by ID.
 */
export const getById = query({
  args: {
    id: v.id("exercises"),
  },
  returns: v.union(
    v.object({
      _id: v.id("exercises"),
      _creationTime: v.number(),
      userId: v.id("users"),
      name: v.string(),
      muscleGroup: v.optional(v.string()),
      equipment: v.optional(v.string()),
      notes: v.optional(v.string()),
      isArchived: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.optional(v.number()),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const exercise = await ctx.db.get(args.id);

    if (!exercise || exercise.userId !== user._id) {
      return null;
    }

    return exercise;
  },
});

/**
 * Create a new exercise.
 */
export const create = mutation({
  args: {
    name: v.string(),
    muscleGroup: v.optional(v.string()),
    equipment: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  returns: v.id("exercises"),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const exerciseId = await ctx.db.insert("exercises", {
      userId: user._id,
      name: args.name.trim(),
      muscleGroup: args.muscleGroup?.trim() || undefined,
      equipment: args.equipment?.trim() || undefined,
      notes: args.notes?.trim() || undefined,
      isArchived: false,
      createdAt: Date.now(),
    });

    return exerciseId;
  },
});

/**
 * Update an existing exercise.
 */
export const update = mutation({
  args: {
    id: v.id("exercises"),
    name: v.optional(v.string()),
    muscleGroup: v.optional(v.string()),
    equipment: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);
    const exercise = await ctx.db.get(args.id);

    if (!exercise) {
      throw new Error("Exercise not found");
    }
    if (exercise.userId !== user._id) {
      throw new Error("Not authorized to update this exercise");
    }

    const updates: Partial<{
      name: string;
      muscleGroup: string | undefined;
      equipment: string | undefined;
      notes: string | undefined;
      updatedAt: number;
    }> = {
      updatedAt: Date.now(),
    };

    if (args.name !== undefined) {
      updates.name = args.name.trim();
    }
    if (args.muscleGroup !== undefined) {
      updates.muscleGroup = args.muscleGroup.trim() || undefined;
    }
    if (args.equipment !== undefined) {
      updates.equipment = args.equipment.trim() || undefined;
    }
    if (args.notes !== undefined) {
      updates.notes = args.notes.trim() || undefined;
    }

    await ctx.db.patch(args.id, updates);
    return null;
  },
});

/**
 * Archive an exercise (soft delete).
 */
export const archive = mutation({
  args: {
    id: v.id("exercises"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);
    const exercise = await ctx.db.get(args.id);

    if (!exercise) {
      throw new Error("Exercise not found");
    }
    if (exercise.userId !== user._id) {
      throw new Error("Not authorized to archive this exercise");
    }

    await ctx.db.patch(args.id, {
      isArchived: true,
      updatedAt: Date.now(),
    });
    return null;
  },
});

/**
 * Unarchive an exercise (restore from archive).
 */
export const unarchive = mutation({
  args: {
    id: v.id("exercises"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);
    const exercise = await ctx.db.get(args.id);

    if (!exercise) {
      throw new Error("Exercise not found");
    }
    if (exercise.userId !== user._id) {
      throw new Error("Not authorized to unarchive this exercise");
    }

    await ctx.db.patch(args.id, {
      isArchived: false,
      updatedAt: Date.now(),
    });
    return null;
  },
});
