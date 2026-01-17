import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { paymentAttemptSchemaValidator } from "./paymentAttemptTypes";

export default defineSchema({
    users: defineTable({
      name: v.string(),
      // this the Clerk ID, stored in the subject JWT field
      externalId: v.string(),
      // Primary email from Clerk
      email: v.optional(v.string()),
    })
      .index("byExternalId", ["externalId"])
      .index("byEmail", ["email"]),

    paymentAttempts: defineTable(paymentAttemptSchemaValidator)
      .index("byPaymentId", ["payment_id"])
      .index("byUserId", ["userId"])
      .index("byPayerUserId", ["payer.user_id"]),

    // ============================================
    // WORKOUT TRACKER DOMAIN
    // ============================================

    // Exercise library - user's collection of exercises
    exercises: defineTable({
      userId: v.id("users"),
      name: v.string(),
      muscleGroup: v.optional(v.string()),
      equipment: v.optional(v.string()),
      notes: v.optional(v.string()),
      isArchived: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.optional(v.number()),
    })
      .index("byUser", ["userId"])
      .index("byUserArchived", ["userId", "isArchived"])
      .index("byUserName", ["userId", "name"]),

    // Workout templates - Lower A, Upper A, Lower B, Upper B
    workoutTemplates: defineTable({
      userId: v.id("users"),
      name: v.string(),
      type: v.union(v.literal("lower"), v.literal("upper")),
      variant: v.union(v.literal("A"), v.literal("B")),
      notes: v.optional(v.string()),
      isArchived: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.optional(v.number()),
    })
      .index("byUser", ["userId"])
      .index("byUserTypeVariant", ["userId", "type", "variant"]),

    // Junction table: exercises in a template with order + overrides
    templateExercises: defineTable({
      userId: v.id("users"),
      templateId: v.id("workoutTemplates"),
      exerciseId: v.id("exercises"),
      order: v.number(),
      // Per-exercise overrides
      repRangeMin: v.optional(v.number()),
      repRangeMax: v.optional(v.number()),
      tulTarget: v.optional(v.number()),
      restSeconds: v.optional(v.number()),
      workingSetCount: v.optional(v.number()),
      warmupsEnabled: v.optional(v.boolean()),
      createdAt: v.number(),
      updatedAt: v.optional(v.number()),
    })
      .index("byTemplateOrder", ["templateId", "order"])
      .index("byExercise", ["exerciseId"]),

    // Workout sessions (in-progress or completed)
    workoutLogs: defineTable({
      userId: v.id("users"),
      templateId: v.id("workoutTemplates"),
      status: v.union(v.literal("active"), v.literal("completed")),
      startedAt: v.number(),
      completedAt: v.optional(v.number()),
      dateKey: v.string(), // "YYYY-MM-DD"
      // Snapshot for history (avoids schedule logic affecting past data)
      weekVariant: v.union(v.literal("A"), v.literal("B")),
      type: v.union(v.literal("lower"), v.literal("upper")),
      sequenceIndex: v.number(), // 0-3
      notes: v.optional(v.string()),
      difficulty: v.optional(v.number()), // 1-10 subjective difficulty
    })
      .index("byUserDate", ["userId", "dateKey"])
      .index("byUserStatus", ["userId", "status"])
      .index("byUserCompletedAt", ["userId", "completedAt"])
      .index("byTemplateDate", ["templateId", "dateKey"]),

    // Per-exercise notes within a workout session
    exerciseSessionNotes: defineTable({
      userId: v.id("users"),
      workoutLogId: v.id("workoutLogs"),
      exerciseId: v.id("exercises"),
      notes: v.string(),
    })
      .index("byWorkout", ["workoutLogId"])
      .index("byWorkoutExercise", ["workoutLogId", "exerciseId"]),

    // Individual sets within a workout
    setLogs: defineTable({
      userId: v.id("users"),
      workoutLogId: v.id("workoutLogs"),
      exerciseId: v.id("exercises"),
      setIndex: v.number(),
      setType: v.union(v.literal("warmup"), v.literal("working"), v.literal("backoff")),
      weight: v.number(),
      reps: v.number(),
      tul: v.optional(v.number()),
      notes: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("byWorkout", ["workoutLogId"])
      .index("byExercise", ["exerciseId"]),

    // Daily tracking: steps + mobility
    dailyLogs: defineTable({
      userId: v.id("users"),
      dateKey: v.string(), // "YYYY-MM-DD"
      steps: v.optional(v.number()),
      mobilityDone: v.boolean(),
      mobilityNotes: v.optional(v.string()),
      notes: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.optional(v.number()),
    })
      .index("byUserDate", ["userId", "dateKey"]),

    // Schedule state: tracks workout sequence and training days
    // Sequence: 0=Lower A, 1=Upper A, 2=Lower B, 3=Upper B
    scheduleState: defineTable({
      userId: v.id("users"),
      // Training days as weekday indices (0=Sun, 1=Mon, ..., 6=Sat)
      trainingDays: v.array(v.number()),
      // Current position in workout sequence (0-3)
      currentSequenceIndex: v.number(),
      // Legacy field for migration compatibility
      currentWeekVariant: v.optional(v.union(v.literal("A"), v.literal("B"))),
      lastWorkoutLogId: v.optional(v.id("workoutLogs")),
      lastCompletedAt: v.optional(v.number()),
      lastDateKey: v.optional(v.string()),
    })
      .index("byUser", ["userId"]),

    // Security monitoring table
    // userId is optional to allow logging violations from unauthenticated requests
    securityEvents: defineTable({
      userId: v.optional(v.id("users")),
      eventType: v.union(
        v.literal("origin_mismatch"),
        v.literal("rate_limit_exceeded"),
        v.literal("invalid_api_key"),
        v.literal("fingerprint_change"),
        v.literal("suspicious_activity"),
        v.literal("jwt_validation_failed"),
        v.literal("unauthorized_access"),
        v.literal("input_validation_failed"),
        v.literal("replay_detected"),
        v.literal("not_found_enumeration"),
        v.literal("jwt_algorithm_attack"),
        v.literal("tenant_isolation_attack"),
        v.literal("jwt_replay_attack"),
        v.literal("xss_attempt"),
        v.literal("fingerprint_manipulation"),
        v.literal("http_origin_blocked"),
        v.literal("prompt_injection_attempt"),
        v.literal("ai_response_validation_failed"),
        v.literal("csrf_validation_failed")
      ),
      severity: v.union(
        v.literal("low"),
        v.literal("medium"),
        v.literal("high"),
        v.literal("critical")
      ),
      metadata: v.object({
        origin: v.optional(v.string()),
        ipAddress: v.optional(v.string()),
        fingerprint: v.optional(v.string()),
        endpoint: v.optional(v.string()),
        errorMessage: v.optional(v.string()),
        endUserEmail: v.optional(v.string()),
        endUserName: v.optional(v.string()),
        endUserId: v.optional(v.string()),
        actionType: v.optional(v.string()),
        requestPayload: v.optional(v.string()),
      }),
      timestamp: v.number(),
      isRead: v.boolean(),
    })
      .index("byUser", ["userId", "timestamp"])
      .index("bySeverity", ["userId", "severity", "timestamp"])
      .index("byUnread", ["userId", "isRead", "timestamp"]),
  });