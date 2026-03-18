"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSubmitForm } from "@/hooks/useSubmitForm";
import { submissionSchema, type SubmissionSchema } from "@/lib/schemas";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmissionsList } from "@/components/SubmissionsList";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export function SubmissionForm() {
  const {
    register,
    handleSubmit,
    reset: resetForm,
    control,
    formState: { errors },
  } = useForm<SubmissionSchema>({
    resolver: zodResolver(submissionSchema),
    defaultValues: { email: "", amount: undefined },
  });

  const { submit, isSubmitting, isRetrying, failureCount, submissions, isDuplicate } =
    useSubmitForm({ onSettled: () => resetForm() });

  const watchedEmail = useWatch({ control, name: "email" });
  const watchedAmount = useWatch({ control, name: "amount" });

  const currentValues = { email: watchedEmail ?? "", amount: watchedAmount ?? 0 };
  const isDuplicateEntry =
    !isSubmitting &&
    currentValues.email.length > 0 &&
    currentValues.amount > 0 &&
    isDuplicate(currentValues);

  const onSubmit = handleSubmit((values) => {
    if (isDuplicate(values)) {
      toast.error("Duplicate submission", {
        description: `${values.email} — $${values.amount.toLocaleString()} has already been submitted.`,
      });
      return;
    }
    submit(values);
  });

  return (
    <div className="flex flex-col items-center w-full max-w-md">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Submit a Request</CardTitle>
          <CardDescription>
            Enter your email and the amount you&apos;d like to submit.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                disabled={isSubmitting}
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                disabled={isSubmitting}
                {...register("amount", { valueAsNumber: true })}
              />
              {errors.amount && (
                <p className="text-sm text-red-500">{errors.amount.message}</p>
              )}
            </div>

            {isDuplicateEntry && (
              <div className="flex items-center gap-2 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                This email and amount has already been submitted.
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting || isDuplicateEntry}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isRetrying
                    ? `Retrying (${failureCount}/3)...`
                    : "Submitting..."}
                </>
              ) : (
                "Submit"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <SubmissionsList submissions={submissions} />
    </div>
  );
}
