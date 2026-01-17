"use client";

import { useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { IconArrowLeft, IconAlertTriangle } from "@tabler/icons-react";
import { toast } from "sonner";
import Link from "next/link";

const DAYS = [
  { value: 0, label: "Sunday", short: "Sun" },
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
];

export default function ScheduleSettingsPage() {
  const scheduleState = useQuery(api.schedule.getScheduleState);
  const ensureScheduleState = useMutation(api.schedule.ensureScheduleState);
  const updateTrainingDays = useMutation(api.schedule.updateTrainingDays);

  useEffect(() => {
    if (scheduleState === null) {
      ensureScheduleState();
    }
  }, [scheduleState, ensureScheduleState]);

  const handleDayToggle = async (day: number, checked: boolean) => {
    if (!scheduleState) return;

    let newDays: number[];
    if (checked) {
      newDays = [...scheduleState.trainingDays, day].sort((a, b) => a - b);
    } else {
      newDays = scheduleState.trainingDays.filter((d) => d !== day);
    }

    if (newDays.length === 0) {
      toast.error("Must have at least 1 training day");
      return;
    }

    try {
      await updateTrainingDays({ trainingDays: newDays });
      toast.success("Schedule updated");
    } catch (error) {
      toast.error("Failed to update schedule");
    }
  };

  if (scheduleState === undefined) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="text-muted-foreground py-8 text-center">Loading...</div>
      </div>
    );
  }

  const trainingDays = scheduleState?.trainingDays ?? [1, 5];
  const showRecoveryWarning = trainingDays.length >= 5;

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/today">
            <IconArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Training Schedule</h1>
          <p className="text-muted-foreground text-sm">
            Select which days you train
          </p>
        </div>
      </div>

      <Card className="max-w-md p-6">
        <div className="space-y-4">
          <div>
            <h2 className="font-medium">Training Days</h2>
            <p className="text-muted-foreground text-sm">
              Heavy Duty training works best with adequate recovery between
              sessions. Most practitioners train 2-3 days per week.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {DAYS.map((day) => (
              <div key={day.value} className="flex items-center gap-2">
                <Checkbox
                  id={`day-${day.value}`}
                  checked={trainingDays.includes(day.value)}
                  onCheckedChange={(checked) =>
                    handleDayToggle(day.value, checked as boolean)
                  }
                />
                <Label
                  htmlFor={`day-${day.value}`}
                  className="cursor-pointer text-sm"
                >
                  {day.short}
                </Label>
              </div>
            ))}
          </div>

          {showRecoveryWarning && (
            <div className="bg-warning/10 text-warning-foreground flex items-start gap-2 rounded-md border border-yellow-500/20 bg-yellow-500/10 p-3">
              <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-600" />
              <div className="text-sm">
                <p className="font-medium text-yellow-600">Recovery Notice</p>
                <p className="text-muted-foreground">
                  Training {trainingDays.length} days per week is high volume
                  for HIT. Mike Mentzer recommended 2-3 sessions per week for
                  optimal recovery. Listen to your body.
                </p>
              </div>
            </div>
          )}

          <div className="text-muted-foreground border-t pt-4 text-sm">
            <p>
              <strong>Current workout:</strong>{" "}
              {scheduleState?.currentWorkout.name ?? "Lower A"}
            </p>
            <p className="mt-1">
              Workouts follow the sequence: Lower A → Upper A → Lower B → Upper
              B, advancing only when you complete a session.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
