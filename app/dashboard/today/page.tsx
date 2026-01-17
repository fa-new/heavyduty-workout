"use client";

import { useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  IconBarbell,
  IconSettings,
  IconMoon,
  IconPlayerPlay,
  IconArrowRight,
} from "@tabler/icons-react";
import Link from "next/link";
import { toast } from "sonner";

export default function TodayPage() {
  const router = useRouter();
  const todayWorkout = useQuery(api.schedule.getTodayWorkout);
  const activeSession = useQuery(api.workoutSessions.getCurrentActiveSession);
  const ensureScheduleState = useMutation(api.schedule.ensureScheduleState);
  const ensureTemplates = useMutation(api.workoutTemplates.ensureDefaults);
  const startWorkout = useMutation(api.workoutSessions.startWorkout);

  useEffect(() => {
    if (todayWorkout === null) {
      ensureScheduleState();
      ensureTemplates();
    }
  }, [todayWorkout, ensureScheduleState, ensureTemplates]);

  const handleStartWorkout = async () => {
    try {
      const sessionId = await startWorkout();
      router.push(`/dashboard/workout/${sessionId}`);
    } catch (error) {
      toast.error("Failed to start workout");
    }
  };

  const handleResumeWorkout = () => {
    if (activeSession) {
      router.push(`/dashboard/workout/${activeSession}`);
    }
  };

  if (todayWorkout === undefined || activeSession === undefined) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <h1 className="text-2xl font-bold">Today</h1>
        <div className="text-muted-foreground py-8 text-center">Loading...</div>
      </div>
    );
  }

  if (todayWorkout === null) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <h1 className="text-2xl font-bold">Today</h1>
        <div className="text-muted-foreground py-8 text-center">
          Setting up your schedule...
        </div>
      </div>
    );
  }

  const today = new Date();
  const dateStr = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  if (!todayWorkout.isTrainingDay) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Today</h1>
            <p className="text-muted-foreground text-sm">{dateStr}</p>
          </div>
          <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard/settings/schedule">
              <IconSettings className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <Card className="flex flex-col items-center justify-center p-8 text-center">
          <div className="bg-muted mb-4 rounded-full p-4">
            <IconMoon className="text-muted-foreground h-8 w-8" />
          </div>
          <h2 className="text-xl font-semibold">Rest Day</h2>
          <p className="text-muted-foreground mt-2 max-w-sm">
            Recovery is when your muscles grow. Take it easy today.
          </p>
          {todayWorkout.nextTrainingDay && (
            <p className="text-muted-foreground mt-4 text-sm">
              Next training day:{" "}
              <span className="font-medium">{todayWorkout.nextTrainingDay}</span>
            </p>
          )}
        </Card>

        {activeSession && (
          <Card className="bg-primary/5 border-primary/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Workout in Progress</p>
                <p className="text-muted-foreground text-sm">
                  You have an unfinished session
                </p>
              </div>
              <Button onClick={handleResumeWorkout}>
                Resume
                <IconArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  // Training day
  const { template, sequenceName } = todayWorkout;

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Today</h1>
          <p className="text-muted-foreground text-sm">{dateStr}</p>
        </div>
        <Button variant="outline" size="icon" asChild>
          <Link href="/dashboard/settings/schedule">
            <IconSettings className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <Card className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="bg-primary/10 rounded-full p-3">
              <IconBarbell className="text-primary h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{sequenceName}</h2>
              <p className="text-muted-foreground text-sm capitalize">
                {template?.type ?? "lower"} body workout
              </p>
              {template && (
                <p className="text-muted-foreground mt-1 text-sm">
                  {template.exerciseCount}{" "}
                  {template.exerciseCount === 1 ? "exercise" : "exercises"}
                </p>
              )}
            </div>
          </div>
        </div>

        {template ? (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            {activeSession ? (
              <Button onClick={handleResumeWorkout} className="flex-1">
                <IconArrowRight className="mr-2 h-4 w-4" />
                Resume Workout
              </Button>
            ) : (
              <Button onClick={handleStartWorkout} className="flex-1">
                <IconPlayerPlay className="mr-2 h-4 w-4" />
                Start Workout
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href={`/dashboard/templates/${template._id}/edit`}>
                Edit Template
              </Link>
            </Button>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-muted-foreground text-sm">
              Template not found. Please set up your workout templates.
            </p>
            <Button asChild className="mt-2">
              <Link href="/dashboard/templates">Go to Templates</Link>
            </Button>
          </div>
        )}
      </Card>

      <div className="text-muted-foreground text-center text-sm">
        <p>
          Completing this workout will advance you to the next in the sequence.
        </p>
      </div>
    </div>
  );
}
