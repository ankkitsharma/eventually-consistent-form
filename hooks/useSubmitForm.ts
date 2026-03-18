"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { submitToMockApi, TemporaryApiError } from "@/lib/mockApi";
import { getOrCreateIdempotencyKey } from "@/lib/idempotency";
import { MAX_RETRIES } from "@/lib/queryClient";
import type { FormValues, SubmissionRecord } from "@/types/submission";

function submissionKey(values: FormValues): string {
  return `${values.email}::${values.amount}`;
}

interface UseSubmitFormOptions {
  onSettled?: () => void; // called after success or final error — use to reset the form
}

export function useSubmitForm({ onSettled }: UseSubmitFormOptions = {}) {
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [submittedKeys, setSubmittedKeys] = useState<Set<string>>(new Set());

  // Keep a ref to the active toast id so we can update it across retries
  const toastIdRef = useRef<string | number | undefined>(undefined);

  const mutation = useMutation({
    mutationFn: submitToMockApi,
    onMutate: (payload) => {
      if (mutation.failureCount === 0) {
        // First attempt — create the loading toast
        toastIdRef.current = toast.loading("Submitting your request...", {
          description: `${payload.email} — $${payload.amount.toLocaleString()}`,
        });
      } else {
        // Subsequent attempts — update the existing toast in-place
        // failureCount reflects failures so far; this mutate call is attempt failureCount+1
        toast.loading(
          `Retrying... (attempt ${mutation.failureCount + 1} of ${MAX_RETRIES})`,
          {
            id: toastIdRef.current,
            description: `${payload.email} — $${payload.amount.toLocaleString()}`,
          }
        );
      }

      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === payload.idempotencyKey ? { ...s, status: "pending", attempt: 0 } : s
        )
      );
    },
    onSuccess: (data, payload) => {
      toast.success("Submission accepted!", {
        id: toastIdRef.current,
        description: `ID: ${data.submissionId}`,
        duration: 6000,
      });
      toastIdRef.current = undefined;

      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === payload.idempotencyKey
            ? { ...s, status: "success", submissionId: data.submissionId, timestamp: data.timestamp }
            : s
        )
      );
      setSubmittedKeys((prev) =>
        new Set(prev).add(submissionKey({ email: payload.email, amount: payload.amount }))
      );

      onSettled?.();
    },
    onError: (error, payload) => {
      const isTemporary = error instanceof TemporaryApiError;
      toast.error(isTemporary ? "Failed after all retries" : "Submission failed", {
        id: toastIdRef.current,
        description: error.message,
        duration: 8000,
      });
      toastIdRef.current = undefined;

      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === payload.idempotencyKey
            ? { ...s, status: "error", errorMessage: error.message }
            : s
        )
      );

      onSettled?.();
    },
  });

  const activeKey = mutation.variables?.idempotencyKey;
  const isRetrying = mutation.status === "pending" && mutation.failureCount > 0 && activeKey;

  const submit = useCallback(
    (formValues: FormValues) => {
      if (submittedKeys.has(submissionKey(formValues))) return;

      const idempotencyKey = getOrCreateIdempotencyKey(formValues);

      setSubmissions((prev) => {
        if (prev.some((s) => s.id === idempotencyKey)) return prev;
        return [...prev, { id: idempotencyKey, email: formValues.email, amount: formValues.amount, status: "pending" }];
      });

      mutation.mutate({ ...formValues, idempotencyKey });
    },
    [mutation, submittedKeys]
  );

  const isDuplicate = useCallback(
    (formValues: FormValues) => submittedKeys.has(submissionKey(formValues)),
    [submittedKeys]
  );

  const isSubmitting = mutation.status === "pending";

  const liveSubmissions: SubmissionRecord[] = submissions.map((s) => {
    if (isRetrying && s.id === activeKey) {
      return { ...s, status: "retrying", attempt: mutation.failureCount };
    }
    return s;
  });

  return { submit, isSubmitting, isRetrying: !!isRetrying, failureCount: mutation.failureCount, submissions: liveSubmissions, isDuplicate };
}
