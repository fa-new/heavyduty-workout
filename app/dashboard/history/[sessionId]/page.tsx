"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  IconArrowLeft,
  IconChevronDown,
  IconChevronUp,
  IconNotes,
} from "@tabler/icons-react";
import { format } from "date-fns";

export default function HistoryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as Id<"workoutLogs">;

  const session = useQuery(api.history.getCompletedSession, { sessionId });
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null);

  if (session === undefined) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="text-muted-foreground py-8 text-center">Loading...</div>
      </div>
    );
  }

  if (session === null) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="text-muted-foreground py-8 text-center">
          Session not found
        </div>
        <Button onClick={() => router.push("/dashboard/history")}>
          Back to History
        </Button>
      </div>
    );
  }

  const duration = Math.round((session.completedAt - session.startedAt) / 60000);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/dashboard/history")}
        >
          <IconArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{session.templateName}</h1>
          <p className="text-muted-foreground text-sm">
            {format(new Date(session.completedAt), "EEEE, MMMM d, yyyy 'at' h:mm a")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="bg-muted rounded-md px-2 py-1 capitalize">
          {session.type} body
        </span>
        <span className="bg-muted rounded-md px-2 py-1">
          Week {session.variant}
        </span>
        <span className="bg-muted rounded-md px-2 py-1">
          {duration} min
        </span>
        {session.difficulty && (
          <span className="bg-muted rounded-md px-2 py-1">
            Difficulty: {session.difficulty}/10
          </span>
        )}
      </div>

      {session.notes && (
        <Card className="p-4">
          <div className="text-muted-foreground mb-1 flex items-center gap-2 text-xs font-medium uppercase">
            <IconNotes className="h-3 w-3" />
            Workout Notes
          </div>
          <p className="text-sm whitespace-pre-wrap">{session.notes}</p>
        </Card>
      )}

      <div className="space-y-2">
        <h2 className="text-muted-foreground text-sm font-medium uppercase">
          Exercises ({session.exercises.length})
        </h2>

        {session.exercises.map((exercise, index) => {
          const isExpanded = expandedExercise === exercise.exerciseId;
          const workingSets = exercise.sets.filter((s) => s.setType === "working");
          const warmupSets = exercise.sets.filter((s) => s.setType === "warmup");
          const backoffSets = exercise.sets.filter((s) => s.setType === "backoff");

          return (
            <Card key={exercise.exerciseId} className="overflow-hidden">
              <button
                className="flex w-full items-center justify-between p-4 text-left"
                onClick={() =>
                  setExpandedExercise(isExpanded ? null : exercise.exerciseId)
                }
              >
                <div className="flex items-center gap-3">
                  <span className="text-muted-foreground text-sm font-medium">
                    {index + 1}.
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{exercise.name}</span>
                      {exercise.exerciseNotes && (
                        <IconNotes className="text-primary h-3 w-3" />
                      )}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {exercise.muscleGroup && `${exercise.muscleGroup} • `}
                      {exercise.sets.length} sets
                    </div>
                  </div>
                </div>
                {isExpanded ? (
                  <IconChevronUp className="text-muted-foreground h-5 w-5" />
                ) : (
                  <IconChevronDown className="text-muted-foreground h-5 w-5" />
                )}
              </button>

              {isExpanded && (
                <div className="border-t px-4 pb-4">
                  {exercise.exerciseNotes && (
                    <div className="bg-primary/5 mt-3 rounded-md p-3">
                      <div className="text-muted-foreground mb-1 text-xs font-medium">
                        Exercise Notes
                      </div>
                      <p className="text-sm whitespace-pre-wrap">
                        {exercise.exerciseNotes}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 space-y-1">
                    {exercise.sets.map((set, i) => (
                      <div
                        key={set._id}
                        className="bg-muted/50 flex items-center justify-between rounded px-3 py-2 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground w-6">
                            #{i + 1}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-xs ${
                              set.setType === "warmup"
                                ? "bg-yellow-500/20 text-yellow-600"
                                : set.setType === "backoff"
                                  ? "bg-blue-500/20 text-blue-600"
                                  : "bg-green-500/20 text-green-600"
                            }`}
                          >
                            {set.setType}
                          </span>
                          <span>
                            {set.weight} lbs × {set.reps} reps
                            {set.tul && ` • ${set.tul}s`}
                          </span>
                        </div>
                        {set.notes && (
                          <span className="text-muted-foreground max-w-[200px] truncate text-xs italic">
                            {set.notes}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="text-muted-foreground mt-3 text-xs">
                    {warmupSets.length > 0 && `${warmupSets.length} warmup, `}
                    {workingSets.length} working
                    {backoffSets.length > 0 && `, ${backoffSets.length} backoff`}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
