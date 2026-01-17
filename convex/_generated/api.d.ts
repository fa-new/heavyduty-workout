/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as exercises from "../exercises.js";
import type * as history from "../history.js";
import type * as http from "../http.js";
import type * as lib_securityLogger from "../lib/securityLogger.js";
import type * as paymentAttemptTypes from "../paymentAttemptTypes.js";
import type * as paymentAttempts from "../paymentAttempts.js";
import type * as schedule from "../schedule.js";
import type * as security from "../security.js";
import type * as seedSecurityEvents from "../seedSecurityEvents.js";
import type * as users from "../users.js";
import type * as workoutSessions from "../workoutSessions.js";
import type * as workoutTemplates from "../workoutTemplates.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  exercises: typeof exercises;
  history: typeof history;
  http: typeof http;
  "lib/securityLogger": typeof lib_securityLogger;
  paymentAttemptTypes: typeof paymentAttemptTypes;
  paymentAttempts: typeof paymentAttempts;
  schedule: typeof schedule;
  security: typeof security;
  seedSecurityEvents: typeof seedSecurityEvents;
  users: typeof users;
  workoutSessions: typeof workoutSessions;
  workoutTemplates: typeof workoutTemplates;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
