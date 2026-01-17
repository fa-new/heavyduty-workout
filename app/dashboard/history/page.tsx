"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card } from "@/components/ui/card";
import { IconHistory, IconBarbell, IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import { format } from "date-fns";

export default function HistoryPage() {
  const sessions = useQuery(api.history.listCompleted);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div>
        <h1 className="text-2xl font-bold">Workout History</h1>
        <p className="text-muted-foreground text-sm">
          Review your completed workouts
        </p>
      </div>

      {sessions === undefined ? (
        <div className="text-muted-foreground py-8 text-center">Loading...</div>
      ) : sessions.length === 0 ? (
        <Card className="p-8 text-center">
          <IconHistory className="text-muted-foreground mx-auto mb-3 h-12 w-12" />
          <h3 className="font-medium">No completed workouts yet</h3>
          <p className="text-muted-foreground mt-1 text-sm">
            Complete your first workout to see it here.
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => (
            <Link
              key={session._id}
              href={`/dashboard/history/${session._id}`}
              className="block"
            >
              <Card className="flex items-center justify-between p-4 transition-colors hover:bg-muted/50">
                <div className="flex items-center gap-4">
                  <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-lg">
                    <IconBarbell className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-medium">{session.templateName}</div>
                    <div className="text-muted-foreground text-sm">
                      {format(new Date(session.completedAt), "EEE, MMM d 'at' h:mm a")}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {session.exerciseCount} exercises • {session.setCount} sets
                      {session.difficulty && ` • Difficulty: ${session.difficulty}/10`}
                    </div>
                  </div>
                </div>
                <IconChevronRight className="text-muted-foreground h-5 w-5" />
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
