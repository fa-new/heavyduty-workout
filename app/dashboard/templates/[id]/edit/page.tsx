"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  IconArrowLeft,
  IconGripVertical,
  IconTrash,
  IconPlus,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import { toast } from "sonner";
import Link from "next/link";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type TemplateExercise = {
  _id: Id<"templateExercises">;
  exerciseId: Id<"exercises">;
  order: number;
  repRangeMin?: number;
  repRangeMax?: number;
  tulTarget?: number;
  restSeconds?: number;
  workingSetCount?: number;
  warmupsEnabled?: boolean;
  exercise: {
    _id: Id<"exercises">;
    name: string;
    muscleGroup?: string;
    equipment?: string;
  };
};

export default function EditTemplatePage() {
  const params = useParams();
  const router = useRouter();
  const templateId = params.id as Id<"workoutTemplates">;

  const template = useQuery(api.workoutTemplates.getById, { id: templateId });
  const exercises = useQuery(api.exercises.list, { includeArchived: false });

  const addExercise = useMutation(api.workoutTemplates.addExercise);
  const removeExercise = useMutation(api.workoutTemplates.removeExercise);
  const reorderExercises = useMutation(api.workoutTemplates.reorderExercises);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleAddExercise = async (exerciseId: string) => {
    try {
      await addExercise({
        templateId,
        exerciseId: exerciseId as Id<"exercises">,
      });
      toast.success("Exercise added");
    } catch (error) {
      toast.error("Failed to add exercise");
    }
  };

  const handleRemoveExercise = async (templateExerciseId: Id<"templateExercises">) => {
    try {
      await removeExercise({ templateExerciseId });
      toast.success("Exercise removed");
    } catch (error) {
      toast.error("Failed to remove exercise");
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !template) return;

    const oldIndex = template.exercises.findIndex((e) => e._id === active.id);
    const newIndex = template.exercises.findIndex((e) => e._id === over.id);

    const newOrder = arrayMove(template.exercises, oldIndex, newIndex);
    const exerciseIds = newOrder.map((e) => e._id);

    try {
      await reorderExercises({ templateId, exerciseIds });
    } catch (error) {
      toast.error("Failed to reorder exercises");
    }
  };

  if (template === undefined || exercises === undefined) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="text-muted-foreground py-8 text-center">Loading...</div>
      </div>
    );
  }

  if (template === null) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="text-muted-foreground py-8 text-center">
          Template not found
        </div>
      </div>
    );
  }

  const availableExercises = exercises.filter(
    (e) => !template.exercises.some((te) => te.exerciseId === e._id)
  );

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/templates">
            <IconArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{template.name}</h1>
          <p className="text-muted-foreground text-sm capitalize">
            {template.type} body • Week {template.variant}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Select onValueChange={handleAddExercise}>
          <SelectTrigger className="w-[280px]">
            <SelectValue placeholder="Add exercise..." />
          </SelectTrigger>
          <SelectContent>
            {availableExercises.length === 0 ? (
              <SelectItem value="_none" disabled>
                No exercises available
              </SelectItem>
            ) : (
              availableExercises.map((exercise) => (
                <SelectItem key={exercise._id} value={exercise._id}>
                  {exercise.name}
                  {exercise.muscleGroup && (
                    <span className="text-muted-foreground ml-2 text-xs">
                      ({exercise.muscleGroup})
                    </span>
                  )}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        <Button variant="outline" asChild>
          <Link href="/dashboard/exercises">
            <IconPlus className="mr-2 h-4 w-4" />
            New Exercise
          </Link>
        </Button>
      </div>

      {template.exercises.length === 0 ? (
        <div className="text-muted-foreground rounded-lg border border-dashed p-8 text-center">
          No exercises yet. Add exercises from your library above.
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={template.exercises.map((e) => e._id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {template.exercises.map((te, index) => (
                <SortableExerciseCard
                  key={te._id}
                  templateExercise={te}
                  index={index}
                  onRemove={() => handleRemoveExercise(te._id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function SortableExerciseCard({
  templateExercise,
  index,
  onRemove,
}: {
  templateExercise: TemplateExercise;
  index: number;
  onRemove: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const updateOverrides = useMutation(api.workoutTemplates.updateExerciseOverrides);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: templateExercise._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleOverrideChange = async (
    field: string,
    value: number | boolean | undefined
  ) => {
    try {
      await updateOverrides({
        templateExerciseId: templateExercise._id,
        [field]: value,
      });
    } catch (error) {
      toast.error("Failed to update");
    }
  };

  return (
    <Card ref={setNodeRef} style={style} className="p-3">
      <div className="flex items-center gap-3">
        <button
          {...attributes}
          {...listeners}
          className="text-muted-foreground hover:text-foreground cursor-grab touch-none"
        >
          <IconGripVertical className="h-5 w-5" />
        </button>

        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm font-medium">
              {index + 1}.
            </span>
            <span className="font-medium">{templateExercise.exercise.name}</span>
            {templateExercise.exercise.muscleGroup && (
              <span className="text-muted-foreground text-xs">
                ({templateExercise.exercise.muscleGroup})
              </span>
            )}
          </div>
          <div className="text-muted-foreground mt-1 text-xs">
            {templateExercise.workingSetCount ?? 1} set
            {(templateExercise.workingSetCount ?? 1) !== 1 ? "s" : ""} •{" "}
            {templateExercise.repRangeMin ?? 6}-{templateExercise.repRangeMax ?? 10} reps
            {templateExercise.tulTarget && ` • ${templateExercise.tulTarget}s TUL`}
            {templateExercise.restSeconds && ` • ${templateExercise.restSeconds}s rest`}
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? (
            <IconChevronUp className="h-4 w-4" />
          ) : (
            <IconChevronDown className="h-4 w-4" />
          )}
        </Button>

        <Button variant="ghost" size="icon" onClick={onRemove}>
          <IconTrash className="h-4 w-4" />
        </Button>
      </div>

      {expanded && (
        <div className="mt-4 grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-xs">Rep Range</Label>
            <div className="flex items-center gap-1">
              <Input
                type="number"
                className="h-8 w-16"
                defaultValue={templateExercise.repRangeMin ?? 6}
                onBlur={(e) =>
                  handleOverrideChange("repRangeMin", parseInt(e.target.value) || undefined)
                }
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                className="h-8 w-16"
                defaultValue={templateExercise.repRangeMax ?? 10}
                onBlur={(e) =>
                  handleOverrideChange("repRangeMax", parseInt(e.target.value) || undefined)
                }
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">TUL (seconds)</Label>
            <Input
              type="number"
              className="h-8"
              placeholder="Optional"
              defaultValue={templateExercise.tulTarget ?? ""}
              onBlur={(e) =>
                handleOverrideChange("tulTarget", parseInt(e.target.value) || undefined)
              }
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Rest (seconds)</Label>
            <Input
              type="number"
              className="h-8"
              placeholder="e.g., 180"
              defaultValue={templateExercise.restSeconds ?? ""}
              onBlur={(e) =>
                handleOverrideChange("restSeconds", parseInt(e.target.value) || undefined)
              }
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Working Sets</Label>
            <Input
              type="number"
              className="h-8"
              defaultValue={templateExercise.workingSetCount ?? 1}
              onBlur={(e) =>
                handleOverrideChange("workingSetCount", parseInt(e.target.value) || undefined)
              }
            />
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id={`warmups-${templateExercise._id}`}
              checked={templateExercise.warmupsEnabled ?? true}
              onCheckedChange={(checked) =>
                handleOverrideChange("warmupsEnabled", checked)
              }
            />
            <Label htmlFor={`warmups-${templateExercise._id}`} className="text-xs">
              Warmup sets
            </Label>
          </div>
        </div>
      )}
    </Card>
  );
}
