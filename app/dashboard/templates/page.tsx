"use client";

import { useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconSettings, IconBarbell } from "@tabler/icons-react";
import Link from "next/link";

export default function TemplatesPage() {
  const templates = useQuery(api.workoutTemplates.list);
  const ensureDefaults = useMutation(api.workoutTemplates.ensureDefaults);

  useEffect(() => {
    if (templates !== undefined && templates.length === 0) {
      ensureDefaults();
    }
  }, [templates, ensureDefaults]);

  if (templates === undefined) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <h1 className="text-2xl font-bold">Workout Templates</h1>
        <div className="text-muted-foreground py-8 text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div>
        <h1 className="text-2xl font-bold">Workout Templates</h1>
        <p className="text-muted-foreground text-sm">
          Configure your Heavy Duty workout routines
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {templates.map((template) => (
          <Card key={template._id} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">{template.name}</h2>
                <p className="text-muted-foreground text-sm capitalize">
                  {template.type} body • Week {template.variant}
                </p>
              </div>
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/dashboard/templates/${template._id}/edit`}>
                  <IconSettings className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <IconBarbell className="text-muted-foreground h-4 w-4" />
              <span>
                {template.exerciseCount}{" "}
                {template.exerciseCount === 1 ? "exercise" : "exercises"}
              </span>
            </div>
          </Card>
        ))}
      </div>

      {templates.length === 0 && (
        <div className="text-muted-foreground py-8 text-center">
          Creating default templates...
        </div>
      )}
    </div>
  );
}
