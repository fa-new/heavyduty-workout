"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  IconPlus,
  IconPencil,
  IconArchive,
  IconArchiveOff,
} from "@tabler/icons-react";
import { toast } from "sonner";

type Exercise = {
  _id: Id<"exercises">;
  name: string;
  muscleGroup?: string;
  equipment?: string;
  notes?: string;
  isArchived: boolean;
};

export default function ExercisesPage() {
  const [showArchived, setShowArchived] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);

  const exercises = useQuery(api.exercises.list, {
    includeArchived: showArchived,
  });

  const createExercise = useMutation(api.exercises.create);
  const updateExercise = useMutation(api.exercises.update);
  const archiveExercise = useMutation(api.exercises.archive);
  const unarchiveExercise = useMutation(api.exercises.unarchive);

  const handleCreate = async (formData: FormData) => {
    const name = formData.get("name") as string;
    if (!name.trim()) {
      toast.error("Exercise name is required");
      return;
    }

    try {
      await createExercise({
        name,
        muscleGroup: (formData.get("muscleGroup") as string) || undefined,
        equipment: (formData.get("equipment") as string) || undefined,
        notes: (formData.get("notes") as string) || undefined,
      });
      toast.success("Exercise created");
      setIsCreateOpen(false);
    } catch (error) {
      toast.error("Failed to create exercise");
    }
  };

  const handleUpdate = async (formData: FormData) => {
    if (!editingExercise) return;

    try {
      await updateExercise({
        id: editingExercise._id,
        name: formData.get("name") as string,
        muscleGroup: (formData.get("muscleGroup") as string) || undefined,
        equipment: (formData.get("equipment") as string) || undefined,
        notes: (formData.get("notes") as string) || undefined,
      });
      toast.success("Exercise updated");
      setEditingExercise(null);
    } catch (error) {
      toast.error("Failed to update exercise");
    }
  };

  const handleArchive = async (exercise: Exercise) => {
    try {
      await archiveExercise({ id: exercise._id });
      toast.success(`"${exercise.name}" archived`);
    } catch (error) {
      toast.error("Failed to archive exercise");
    }
  };

  const handleUnarchive = async (exercise: Exercise) => {
    try {
      await unarchiveExercise({ id: exercise._id });
      toast.success(`"${exercise.name}" restored`);
    } catch (error) {
      toast.error("Failed to restore exercise");
    }
  };

  const activeExercises = exercises?.filter((e) => !e.isArchived) ?? [];
  const archivedExercises = exercises?.filter((e) => e.isArchived) ?? [];
  const displayedExercises = showArchived ? exercises : activeExercises;

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Exercise Library</h1>
          <p className="text-muted-foreground text-sm">
            {activeExercises.length} active
            {archivedExercises.length > 0 &&
              `, ${archivedExercises.length} archived`}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch
              id="show-archived"
              checked={showArchived}
              onCheckedChange={setShowArchived}
            />
            <Label htmlFor="show-archived" className="text-sm">
              Show archived
            </Label>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <IconPlus className="mr-2 h-4 w-4" />
                Add Exercise
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form action={handleCreate}>
                <DialogHeader>
                  <DialogTitle>Add Exercise</DialogTitle>
                  <DialogDescription>
                    Create a new exercise for your library.
                  </DialogDescription>
                </DialogHeader>
                <ExerciseFormFields />
                <DialogFooter className="mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Create</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {exercises === undefined ? (
        <div className="text-muted-foreground py-8 text-center">Loading...</div>
      ) : displayedExercises?.length === 0 ? (
        <div className="text-muted-foreground py-8 text-center">
          {showArchived
            ? "No exercises yet. Create your first one!"
            : "No active exercises. Create one or show archived."}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Muscle Group</TableHead>
              <TableHead>Equipment</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedExercises?.map((exercise) => (
              <TableRow
                key={exercise._id}
                className={exercise.isArchived ? "opacity-50" : ""}
              >
                <TableCell className="font-medium">{exercise.name}</TableCell>
                <TableCell>{exercise.muscleGroup || "—"}</TableCell>
                <TableCell>{exercise.equipment || "—"}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditingExercise(exercise)}
                    >
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    {exercise.isArchived ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleUnarchive(exercise)}
                      >
                        <IconArchiveOff className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleArchive(exercise)}
                      >
                        <IconArchive className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={editingExercise !== null}
        onOpenChange={(open) => !open && setEditingExercise(null)}
      >
        <DialogContent>
          <form action={handleUpdate}>
            <DialogHeader>
              <DialogTitle>Edit Exercise</DialogTitle>
              <DialogDescription>
                Update the exercise details.
              </DialogDescription>
            </DialogHeader>
            {editingExercise && (
              <ExerciseFormFields exercise={editingExercise} />
            )}
            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingExercise(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ExerciseFormFields({ exercise }: { exercise?: Exercise }) {
  return (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label htmlFor="name">Name *</Label>
        <Input
          id="name"
          name="name"
          defaultValue={exercise?.name}
          placeholder="e.g., Leg Press"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="muscleGroup">Muscle Group</Label>
        <Input
          id="muscleGroup"
          name="muscleGroup"
          defaultValue={exercise?.muscleGroup}
          placeholder="e.g., Quadriceps"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="equipment">Equipment</Label>
        <Input
          id="equipment"
          name="equipment"
          defaultValue={exercise?.equipment}
          placeholder="e.g., Machine"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="notes">Notes</Label>
        <Input
          id="notes"
          name="notes"
          defaultValue={exercise?.notes}
          placeholder="Any additional notes..."
        />
      </div>
    </div>
  );
}
