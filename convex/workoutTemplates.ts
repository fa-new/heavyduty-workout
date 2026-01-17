import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getCurrentUserOrThrow,
  getCurrentUserOrThrowForMutation,
} from "./users";

const templateExerciseValidator = v.object({
  _id: v.id("templateExercises"),
  templateId: v.id("workoutTemplates"),
  exerciseId: v.id("exercises"),
  order: v.number(),
  repRangeMin: v.optional(v.number()),
  repRangeMax: v.optional(v.number()),
  tulTarget: v.optional(v.number()),
  restSeconds: v.optional(v.number()),
  workingSetCount: v.optional(v.number()),
  warmupsEnabled: v.optional(v.boolean()),
  exercise: v.object({
    _id: v.id("exercises"),
    name: v.string(),
    muscleGroup: v.optional(v.string()),
    equipment: v.optional(v.string()),
  }),
});

/**
 * List all templates for the current user.
 */
export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("workoutTemplates"),
      name: v.string(),
      type: v.union(v.literal("lower"), v.literal("upper")),
      variant: v.union(v.literal("A"), v.literal("B")),
      exerciseCount: v.number(),
    })
  ),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);

    const templates = await ctx.db
      .query("workoutTemplates")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .collect();

    const result = await Promise.all(
      templates.map(async (template) => {
        const exercises = await ctx.db
          .query("templateExercises")
          .withIndex("byTemplateOrder", (q) => q.eq("templateId", template._id))
          .collect();

        return {
          _id: template._id,
          name: template.name,
          type: template.type,
          variant: template.variant,
          exerciseCount: exercises.length,
        };
      })
    );

    return result.sort((a, b) => {
      const typeOrder = a.type === "lower" ? 0 : 1;
      const typeOrderB = b.type === "lower" ? 0 : 1;
      if (typeOrder !== typeOrderB) return typeOrder - typeOrderB;
      return a.variant.localeCompare(b.variant);
    });
  },
});

/**
 * Get a template by ID with its exercises.
 */
export const getById = query({
  args: { id: v.id("workoutTemplates") },
  returns: v.union(
    v.object({
      _id: v.id("workoutTemplates"),
      name: v.string(),
      type: v.union(v.literal("lower"), v.literal("upper")),
      variant: v.union(v.literal("A"), v.literal("B")),
      notes: v.optional(v.string()),
      exercises: v.array(templateExerciseValidator),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const template = await ctx.db.get(args.id);

    if (!template || template.userId !== user._id) {
      return null;
    }

    const templateExercises = await ctx.db
      .query("templateExercises")
      .withIndex("byTemplateOrder", (q) => q.eq("templateId", template._id))
      .collect();

    const exercisesWithDetails = await Promise.all(
      templateExercises
        .sort((a, b) => a.order - b.order)
        .map(async (te) => {
          const exercise = await ctx.db.get(te.exerciseId);
          return {
            _id: te._id,
            templateId: te.templateId,
            exerciseId: te.exerciseId,
            order: te.order,
            repRangeMin: te.repRangeMin,
            repRangeMax: te.repRangeMax,
            tulTarget: te.tulTarget,
            restSeconds: te.restSeconds,
            workingSetCount: te.workingSetCount,
            warmupsEnabled: te.warmupsEnabled,
            exercise: {
              _id: exercise!._id,
              name: exercise!.name,
              muscleGroup: exercise?.muscleGroup,
              equipment: exercise?.equipment,
            },
          };
        })
    );

    return {
      _id: template._id,
      name: template.name,
      type: template.type,
      variant: template.variant,
      notes: template.notes,
      exercises: exercisesWithDetails,
    };
  },
});

/**
 * Ensure the 4 default templates exist for the user.
 */
export const ensureDefaults = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const existing = await ctx.db
      .query("workoutTemplates")
      .withIndex("byUser", (q) => q.eq("userId", user._id))
      .collect();

    if (existing.length > 0) {
      return null;
    }

    const defaults: Array<{
      name: string;
      type: "lower" | "upper";
      variant: "A" | "B";
    }> = [
      { name: "Lower A", type: "lower", variant: "A" },
      { name: "Upper A", type: "upper", variant: "A" },
      { name: "Lower B", type: "lower", variant: "B" },
      { name: "Upper B", type: "upper", variant: "B" },
    ];

    for (const template of defaults) {
      await ctx.db.insert("workoutTemplates", {
        userId: user._id,
        name: template.name,
        type: template.type,
        variant: template.variant,
        isArchived: false,
        createdAt: Date.now(),
      });
    }

    return null;
  },
});

/**
 * Add an exercise to a template.
 */
export const addExercise = mutation({
  args: {
    templateId: v.id("workoutTemplates"),
    exerciseId: v.id("exercises"),
  },
  returns: v.id("templateExercises"),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const template = await ctx.db.get(args.templateId);
    if (!template || template.userId !== user._id) {
      throw new Error("Template not found");
    }

    const exercise = await ctx.db.get(args.exerciseId);
    if (!exercise || exercise.userId !== user._id) {
      throw new Error("Exercise not found");
    }
    if (exercise.isArchived) {
      throw new Error("Cannot add archived exercise");
    }

    const existing = await ctx.db
      .query("templateExercises")
      .withIndex("byTemplateOrder", (q) => q.eq("templateId", args.templateId))
      .collect();

    const maxOrder = existing.reduce((max, te) => Math.max(max, te.order), -1);

    const id = await ctx.db.insert("templateExercises", {
      userId: user._id,
      templateId: args.templateId,
      exerciseId: args.exerciseId,
      order: maxOrder + 1,
      createdAt: Date.now(),
    });

    return id;
  },
});

/**
 * Remove an exercise from a template.
 */
export const removeExercise = mutation({
  args: {
    templateExerciseId: v.id("templateExercises"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const templateExercise = await ctx.db.get(args.templateExerciseId);
    if (!templateExercise || templateExercise.userId !== user._id) {
      throw new Error("Template exercise not found");
    }

    await ctx.db.delete(args.templateExerciseId);
    return null;
  },
});

/**
 * Reorder exercises in a template.
 */
export const reorderExercises = mutation({
  args: {
    templateId: v.id("workoutTemplates"),
    exerciseIds: v.array(v.id("templateExercises")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const template = await ctx.db.get(args.templateId);
    if (!template || template.userId !== user._id) {
      throw new Error("Template not found");
    }

    for (let i = 0; i < args.exerciseIds.length; i++) {
      const te = await ctx.db.get(args.exerciseIds[i]);
      if (!te || te.userId !== user._id || te.templateId !== args.templateId) {
        throw new Error("Invalid exercise in reorder list");
      }
      await ctx.db.patch(args.exerciseIds[i], {
        order: i,
        updatedAt: Date.now(),
      });
    }

    return null;
  },
});

/**
 * Update overrides for an exercise in a template.
 */
export const updateExerciseOverrides = mutation({
  args: {
    templateExerciseId: v.id("templateExercises"),
    repRangeMin: v.optional(v.number()),
    repRangeMax: v.optional(v.number()),
    tulTarget: v.optional(v.number()),
    restSeconds: v.optional(v.number()),
    workingSetCount: v.optional(v.number()),
    warmupsEnabled: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrowForMutation(ctx);

    const templateExercise = await ctx.db.get(args.templateExerciseId);
    if (!templateExercise || templateExercise.userId !== user._id) {
      throw new Error("Template exercise not found");
    }

    await ctx.db.patch(args.templateExerciseId, {
      repRangeMin: args.repRangeMin,
      repRangeMax: args.repRangeMax,
      tulTarget: args.tulTarget,
      restSeconds: args.restSeconds,
      workingSetCount: args.workingSetCount,
      warmupsEnabled: args.warmupsEnabled,
      updatedAt: Date.now(),
    });

    return null;
  },
});
