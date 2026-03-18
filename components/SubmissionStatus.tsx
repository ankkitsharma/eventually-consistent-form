"use client";

import { CheckCircle, XCircle, Loader2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SubmissionState } from "@/types/submission";

interface SubmissionStatusProps {
  state: SubmissionState;
  onReset: () => void;
}

export function SubmissionStatus({ state, onReset }: SubmissionStatusProps) {
  if (state.status === "idle") return null;

  return (
    <div className="mt-4 rounded-lg border p-4">
      {state.status === "pending" && (
        <div className="flex items-center gap-3 text-blue-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          <div>
            <p className="font-medium">Submitting your request...</p>
            <p className="text-sm text-blue-500">
              {state.email} — ${state.amount.toLocaleString()}
            </p>
          </div>
          <Badge variant="secondary" className="ml-auto">
            Pending
          </Badge>
        </div>
      )}

      {state.status === "retrying" && (
        <div className="flex items-center gap-3 text-amber-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          <div>
            <p className="font-medium">
              Retrying... (attempt {state.attempt} of {state.maxAttempts})
            </p>
            <p className="text-sm text-amber-500">
              {state.email} — ${state.amount.toLocaleString()}
            </p>
          </div>
          <Badge className="ml-auto bg-amber-100 text-amber-700 hover:bg-amber-100">
            Retrying
          </Badge>
        </div>
      )}

      {state.status === "success" && (
        <div className="flex items-start gap-3 text-green-600">
          <CheckCircle className="h-5 w-5 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-medium">Submission successful!</p>
            <p className="text-sm text-green-500 font-mono mt-1">
              ID: {state.submissionId}
            </p>
            <p className="text-sm text-green-500">
              {new Date(state.timestamp).toLocaleString()}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
              Success
            </Badge>
            <Button variant="outline" size="sm" onClick={onReset}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {state.status === "error" && (
        <div className="flex items-start gap-3 text-red-600">
          {state.permanent ? (
            <XCircle className="h-5 w-5 mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" />
          )}
          <div className="flex-1">
            <p className="font-medium">
              {state.permanent ? "Submission failed" : "Failed after all retries"}
            </p>
            <p className="text-sm text-red-500 mt-1">{state.message}</p>
            {!state.permanent && (
              <p className="text-sm text-red-400 mt-1">
                The server could not be reached after multiple attempts.
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant="destructive">
              {state.permanent ? "Failed" : "Exhausted"}
            </Badge>
            <Button variant="outline" size="sm" onClick={onReset}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
