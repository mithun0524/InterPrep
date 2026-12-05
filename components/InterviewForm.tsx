"use client";

import { z } from "zod";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";

import FormField from "./FormField";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { createInterview } from "@/lib/actions/general.action";
import {
  INTERVIEW_LEVELS,
  INTERVIEW_TYPES,
  MAX_QUESTIONS,
  interviewSetupSchema,
} from "@/constants";

type SetupValues = z.infer<typeof interviewSetupSchema>;

const selectClass = "input w-full border border-input";

const InterviewForm = () => {
  const router = useRouter();

  const form = useForm<SetupValues>({
    resolver: zodResolver(interviewSetupSchema),
    defaultValues: {
      role: "",
      level: "Mid",
      type: "Technical",
      techstack: "",
      amount: 5,
    },
  });

  const onSubmit = async (values: SetupValues) => {
    const result = await createInterview(values);
    if (!result.success || !result.id) {
      toast.error(result.message ?? "Failed to create the interview.");
      return;
    }
    router.push(`/interview/${result.id}`);
  };

  const { isSubmitting } = form.formState;

  return (
    <div className="card-border w-full max-w-2xl">
      <div className="card py-10 px-8">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="form space-y-6"
          >
            <FormField
              control={form.control}
              name="role"
              label="Job role"
              placeholder="e.g. Frontend Developer"
            />

            <FormField
              control={form.control}
              name="techstack"
              label="Tech stack (comma separated)"
              placeholder="e.g. React, TypeScript, Node.js"
            />

            <div className="grid gap-6 sm:grid-cols-3">
              <label className="flex flex-col gap-2">
                <span className="label text-sm">Level</span>
                <select className={selectClass} {...form.register("level")}>
                  {INTERVIEW_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2">
                <span className="label text-sm">Focus</span>
                <select className={selectClass} {...form.register("type")}>
                  {INTERVIEW_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-2">
                <span className="label text-sm">Questions</span>
                <select
                  className={selectClass}
                  {...form.register("amount", { valueAsNumber: true })}
                >
                  {Array.from({ length: MAX_QUESTIONS }, (_, i) => i + 1).map(
                    (n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    )
                  )}
                </select>
              </label>
            </div>

            <Button className="btn" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Preparing your questions..." : "Create interview"}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default InterviewForm;
