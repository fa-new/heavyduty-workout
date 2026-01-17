"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  IconCheck,
  IconPlus,
  IconTrash,
  IconChevronDown,
  IconChevronUp,
  IconNotes,
  IconPlayerPlay,
  IconPlayerStop,
  IconHistory,
} from "@tabler/icons-react";
import { toast } from "sonner";

type SetType = "warmup" | "working" | "backoff";

type TimerState = {
  exerciseId: Id<"exercises"> | null;
  startTime: number | null;
  elapsedSeconds: number;
};

export default function WorkoutSessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as Id<"workoutLogs">;

  const session = useQuery(api.workoutSessions.getActiveSession, { sessionId });
  const logSet = useMutation(api.workoutSessions.logSet);
  const deleteSet = useMutation(api.workoutSessions.deleteSet);
  const completeWorkout = useMutation(api.workoutSessions.completeWorkout);
  const updateSessionNotes = useMutation(api.workoutSessions.updateSessionNotes);

  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null);
  const [showSessionNotes, setShowSessionNotes] = useState(false);
  const [sessionNotesInput, setSessionNotesInput] = useState("");
  const [difficultyInput, setDifficultyInput] = useState<number | undefined>();

  // TUL Timer state - lifted to parent so only one timer runs at a time
  const [timer, setTimer] = useState<TimerState>({
    exerciseId: null,
    startTime: null,
    elapsedSeconds: 0,
  });

  // Update elapsed seconds every 100ms when timer is running
  useEffect(() => {
    if (!timer.startTime) return;

    const interval = setInterval(() => {
      setTimer((prev) => ({
        ...prev,
        elapsedSeconds: Math.floor((Date.now() - (prev.startTime ?? 0)) / 1000),
      }));
    }, 100);

    return () => clearInterval(interval);
  }, [timer.startTime]);

  const startTimer = useCallback((exerciseId: Id<"exercises">) => {
    setTimer({
      exerciseId,
      startTime: Date.now(),
      elapsedSeconds: 0,
    });
  }, []);

  const stopTimer = useCallback(() => {
    const elapsed = timer.startTime
      ? Math.floor((Date.now() - timer.startTime) / 1000)
      : 0;
    setTimer({
      exerciseId: null,
      startTime: null,
      elapsedSeconds: 0,
    });
    return elapsed;
  }, [timer.startTime]);

  const resetTimer = useCallback(() => {
    setTimer({
      exerciseId: null,
      startTime: null,
      elapsedSeconds: 0,
    });
  }, []);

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
        <Button onClick={() => router.push("/dashboard/today")}>
          Back to Today
        </Button>
      </div>
    );
  }

  if (session.status === "completed") {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="py-8 text-center">
          <h1 className="text-2xl font-bold">Workout Completed!</h1>
          <p className="text-muted-foreground mt-2">
            Great work! Your progress has been saved.
          </p>
        </div>
        <Button onClick={() => router.push("/dashboard/today")}>
          Back to Today
        </Button>
      </div>
    );
  }

  const handleComplete = async () => {
    try {
      await completeWorkout({ sessionId });
      toast.success("Workout completed! Schedule advanced.");
      setShowCompleteDialog(false);
      router.push("/dashboard/today");
    } catch (error) {
      toast.error("Failed to complete workout");
    }
  };

  const handleSaveSessionNotes = async () => {
    try {
      await updateSessionNotes({
        sessionId,
        notes: sessionNotesInput || undefined,
        difficulty: difficultyInput,
      });
      toast.success("Notes saved");
      setShowSessionNotes(false);
    } catch (error) {
      toast.error("Failed to save notes");
    }
  };

  const openSessionNotes = () => {
    setSessionNotesInput(session.notes ?? "");
    setDifficultyInput(session.difficulty);
    setShowSessionNotes(true);
  };

  const totalSets = session.exercises.reduce((acc, e) => acc + e.sets.length, 0);
  const workingSets = session.exercises.reduce(
    (acc, e) => acc + e.sets.filter((s) => s.setType === "working").length,
    0
  );

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 pb-24">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{session.templateName}</h1>
          <p className="text-muted-foreground text-sm capitalize">
            {session.type} body • Week {session.variant}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {totalSets} sets logged ({workingSets} working)
            {session.difficulty && ` • Difficulty: ${session.difficulty}/10`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={openSessionNotes}
          className={session.notes || session.difficulty ? "border-primary" : ""}
        >
          <IconNotes className="mr-1 h-4 w-4" />
          Notes
        </Button>
      </div>

      <div className="space-y-3">
        {session.exercises.map((exercise, index) => (
          <ExerciseCard
            key={exercise.templateExerciseId}
            exercise={exercise}
            index={index}
            sessionId={sessionId}
            expanded={expandedExercise === exercise.templateExerciseId}
            onToggleExpand={() =>
              setExpandedExercise(
                expandedExercise === exercise.templateExerciseId
                  ? null
                  : exercise.templateExerciseId
              )
            }
            onLogSet={logSet}
            onDeleteSet={deleteSet}
            timerState={timer}
            onStartTimer={startTimer}
            onStopTimer={stopTimer}
            onResetTimer={resetTimer}
          />
        ))}
      </div>

      <div className="fixed right-0 bottom-0 left-0 border-t bg-background p-4">
        <Button
          className="w-full"
          size="lg"
          onClick={() => setShowCompleteDialog(true)}
        >
          <IconCheck className="mr-2 h-5 w-5" />
          Complete Workout
        </Button>
      </div>

      {/* Complete Dialog */}
      <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Workout?</DialogTitle>
            <DialogDescription>
              This will save your workout and advance to the next in the
              sequence. You logged {totalSets} sets ({workingSets} working).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompleteDialog(false)}>
              Keep Training
            </Button>
            <Button onClick={handleComplete}>Complete & Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Session Notes Dialog */}
      <Dialog open={showSessionNotes} onOpenChange={setShowSessionNotes}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Workout Notes</DialogTitle>
            <DialogDescription>
              Add notes and rate difficulty for this session.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Difficulty (1-10)</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <Button
                    key={n}
                    variant={difficultyInput === n ? "default" : "outline"}
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setDifficultyInput(n)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="How did the workout feel? Any adjustments needed?"
                value={sessionNotesInput}
                onChange={(e) => setSessionNotesInput(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSessionNotes(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSessionNotes}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ExerciseData = {
  templateExerciseId: Id<"templateExercises">;
  exerciseId: Id<"exercises">;
  name: string;
  muscleGroup?: string;
  order: number;
  repRangeMin?: number;
  repRangeMax?: number;
  tulTarget?: number;
  restSeconds?: number;
  workingSetCount?: number;
  warmupsEnabled?: boolean;
  exerciseNotes?: string;
  sets: Array<{
    _id: Id<"setLogs">;
    setIndex: number;
    setType: SetType;
    weight: number;
    reps: number;
    tul?: number;
    notes?: string;
  }>;
};

function ExerciseCard({
  exercise,
  index,
  sessionId,
  expanded,
  onToggleExpand,
  onLogSet,
  onDeleteSet,
  timerState,
  onStartTimer,
  onStopTimer,
  onResetTimer,
}: {
  exercise: ExerciseData;
  index: number;
  sessionId: Id<"workoutLogs">;
  expanded: boolean;
  onToggleExpand: () => void;
  onLogSet: (args: {
    sessionId: Id<"workoutLogs">;
    exerciseId: Id<"exercises">;
    setType: SetType;
    weight: number;
    reps: number;
    tul?: number;
    notes?: string;
  }) => Promise<Id<"setLogs">>;
  onDeleteSet: (args: { setId: Id<"setLogs"> }) => Promise<null>;
  timerState: TimerState;
  onStartTimer: (exerciseId: Id<"exercises">) => void;
  onStopTimer: () => number;
  onResetTimer: () => void;
}) {
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [tul, setTul] = useState("");
  const [setType, setSetType] = useState<SetType>("working");
  const [setNotes, setSetNotes] = useState("");
  const [showSetNotes, setShowSetNotes] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const [showExerciseNotes, setShowExerciseNotes] = useState(false);
  const [exerciseNotesInput, setExerciseNotesInput] = useState("");
  const [showLastTime, setShowLastTime] = useState(false);

  const updateExerciseNotes = useMutation(api.workoutSessions.updateExerciseNotes);
  const lastTimeData = useQuery(api.history.getLastExerciseData, {
    exerciseId: exercise.exerciseId,
    excludeSessionId: sessionId,
  });

  const isTimerRunning = timerState.exerciseId === exercise.exerciseId && timerState.startTime !== null;
  const timerSeconds = isTimerRunning ? timerState.elapsedSeconds : 0;

  const handleTimerToggle = () => {
    if (isTimerRunning) {
      const elapsed = onStopTimer();
      setTul(elapsed.toString());
    } else {
      onStartTimer(exercise.exerciseId);
    }
  };

  const handleLogSet = async () => {
    const weightNum = parseFloat(weight);
    const repsNum = parseInt(reps);

    if (isNaN(weightNum) || weightNum < 0) {
      toast.error("Enter a valid weight");
      return;
    }
    if (isNaN(repsNum) || repsNum < 0) {
      toast.error("Enter valid reps");
      return;
    }

    setIsLogging(true);
    try {
      await onLogSet({
        sessionId,
        exerciseId: exercise.exerciseId,
        setType,
        weight: weightNum,
        reps: repsNum,
        tul: tul ? parseInt(tul) : undefined,
        notes: setNotes || undefined,
      });
      setWeight("");
      setReps("");
      setTul("");
      setSetNotes("");
      setShowSetNotes(false);
      onResetTimer();
      toast.success("Set logged");
    } catch (error) {
      toast.error("Failed to log set");
    } finally {
      setIsLogging(false);
    }
  };

  const handleDeleteSet = async (setId: Id<"setLogs">) => {
    try {
      await onDeleteSet({ setId });
      toast.success("Set deleted");
    } catch (error) {
      toast.error("Failed to delete set");
    }
  };

  const handleSaveExerciseNotes = async () => {
    try {
      await updateExerciseNotes({
        sessionId,
        exerciseId: exercise.exerciseId,
        notes: exerciseNotesInput,
      });
      toast.success("Notes saved");
      setShowExerciseNotes(false);
    } catch (error) {
      toast.error("Failed to save notes");
    }
  };

  const openExerciseNotes = () => {
    setExerciseNotesInput(exercise.exerciseNotes ?? "");
    setShowExerciseNotes(true);
  };

  const workingSetsCount = exercise.sets.filter((s) => s.setType === "working").length;
  const targetSets = exercise.workingSetCount ?? 1;

  return (
    <>
      <Card className="overflow-hidden">
        <button
          className="flex w-full items-center justify-between p-4 text-left"
          onClick={onToggleExpand}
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
                {exercise.repRangeMin ?? 6}-{exercise.repRangeMax ?? 10} reps •{" "}
                {workingSetsCount}/{targetSets} working sets
              </div>
            </div>
          </div>
          {expanded ? (
            <IconChevronUp className="text-muted-foreground h-5 w-5" />
          ) : (
            <IconChevronDown className="text-muted-foreground h-5 w-5" />
          )}
        </button>

        {expanded && (
          <div className="border-t px-4 pb-4">
            {exercise.sets.length > 0 && (
              <div className="mt-3 space-y-1">
                {exercise.sets.map((set, i) => (
                  <div
                    key={set._id}
                    className="flex items-center justify-between rounded bg-muted/50 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground w-6">#{i + 1}</span>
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
                      {set.notes && (
                        <span className="text-muted-foreground italic truncate max-w-[100px]">
                          ({set.notes})
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => handleDeleteSet(set._id)}
                    >
                      <IconTrash className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Last Time Section */}
            {lastTimeData && (
              <div className="mt-3">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => setShowLastTime(!showLastTime)}
                >
                  <IconHistory className="h-3 w-3" />
                  <span>Last time ({lastTimeData.dateKey})</span>
                  {showLastTime ? (
                    <IconChevronUp className="ml-auto h-3 w-3" />
                  ) : (
                    <IconChevronDown className="ml-auto h-3 w-3" />
                  )}
                </button>
                {showLastTime && (
                  <div className="mt-2 rounded-md bg-muted/30 p-3 text-sm">
                    <div className="space-y-1">
                      {lastTimeData.sets.map((set, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <span className="text-muted-foreground w-4">#{i + 1}</span>
                          <span
                            className={`rounded px-1 py-0.5 text-xs ${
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
                      ))}
                    </div>
                    {lastTimeData.exerciseNotes && (
                      <div className="mt-2 border-t border-muted pt-2">
                        <span className="text-xs text-muted-foreground">Note: </span>
                        <span className="text-xs italic">{lastTimeData.exerciseNotes}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <Label className="text-xs">Weight</Label>
                  <Input
                    type="number"
                    placeholder="lbs"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs">Reps</Label>
                  <Input
                    type="number"
                    placeholder="reps"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs">TUL (opt)</Label>
                  <div className="flex gap-1">
                    <Input
                      type="number"
                      placeholder={isTimerRunning ? `${timerSeconds}s` : "sec"}
                      value={tul}
                      onChange={(e) => setTul(e.target.value)}
                      className="h-9 w-16"
                    />
                    <Button
                      type="button"
                      variant={isTimerRunning ? "destructive" : "outline"}
                      size="icon"
                      className="h-9 w-9 shrink-0"
                      onClick={handleTimerToggle}
                    >
                      {isTimerRunning ? (
                        <IconPlayerStop className="h-4 w-4" />
                      ) : (
                        <IconPlayerPlay className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  {isTimerRunning && (
                    <p className="text-primary mt-1 text-xs font-medium tabular-nums">
                      {timerSeconds}s
                    </p>
                  )}
                </div>
                <div>
                  <Label className="text-xs">Type</Label>
                  <Select
                    value={setType}
                    onValueChange={(v) => setSetType(v as SetType)}
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="warmup">Warmup</SelectItem>
                      <SelectItem value="working">Working</SelectItem>
                      <SelectItem value="backoff">Backoff</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {showSetNotes && (
                <Input
                  placeholder="Set notes (optional)"
                  value={setNotes}
                  onChange={(e) => setSetNotes(e.target.value)}
                  className="h-9"
                />
              )}

              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={handleLogSet}
                  disabled={isLogging}
                >
                  <IconPlus className="mr-2 h-4 w-4" />
                  Log Set
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowSetNotes(!showSetNotes)}
                  className={showSetNotes ? "border-primary" : ""}
                >
                  <IconNotes className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openExerciseNotes}
                  className={exercise.exerciseNotes ? "border-primary" : ""}
                >
                  Exercise Notes
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Exercise Notes Dialog */}
      <Dialog open={showExerciseNotes} onOpenChange={setShowExerciseNotes}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{exercise.name} Notes</DialogTitle>
            <DialogDescription>
              Add notes for this exercise in today&apos;s session.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <textarea
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Form cues, adjustments, how it felt..."
              value={exerciseNotesInput}
              onChange={(e) => setExerciseNotesInput(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExerciseNotes(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveExerciseNotes}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
