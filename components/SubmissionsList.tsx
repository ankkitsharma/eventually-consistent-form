"use client";

import { Loader2, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { SubmissionRecord } from "@/types/submission";

interface SubmissionsListProps {
  submissions: SubmissionRecord[];
}

const statusConfig = {
  pending: {
    icon: <Loader2 className="h-4 w-4 animate-spin text-blue-500" />,
    badge: <Badge variant="secondary">Pending</Badge>,
    label: "Submitting...",
    labelClass: "text-blue-600",
  },
  retrying: {
    icon: <RefreshCw className="h-4 w-4 animate-spin text-amber-500" />,
    badge: <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Retrying</Badge>,
    label: null, // shown inline with attempt count
    labelClass: "text-amber-600",
  },
  success: {
    icon: <CheckCircle className="h-4 w-4 text-green-500" />,
    badge: <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Success</Badge>,
    label: null,
    labelClass: "text-green-600",
  },
  error: {
    icon: <XCircle className="h-4 w-4 text-red-500" />,
    badge: <Badge variant="destructive">Failed</Badge>,
    label: null,
    labelClass: "text-red-600",
  },
};

export function SubmissionsList({ submissions }: SubmissionsListProps) {
  if (submissions.length === 0) return null;

  return (
    <div className="w-full max-w-md mt-6">
      <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
        Submissions ({submissions.length})
      </h2>
      <div className="space-y-2">
        {[...submissions].reverse().map((record) => {
          const config = statusConfig[record.status];
          return (
            <div
              key={record.id}
              className="rounded-lg border bg-card p-3 flex items-start gap-3"
            >
              <div className="mt-0.5 shrink-0">{config.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm truncate">{record.email}</span>
                  <span className="text-muted-foreground text-sm">
                    ${record.amount.toLocaleString()}
                  </span>
                </div>

                {record.status === "retrying" && (
                  <p className={`text-xs mt-0.5 ${config.labelClass}`}>
                    Retrying... (attempt {record.attempt} of 3)
                  </p>
                )}
                {record.status === "pending" && (
                  <p className={`text-xs mt-0.5 ${config.labelClass}`}>
                    Submitting...
                  </p>
                )}
                {record.status === "success" && record.submissionId && (
                  <p className="text-xs mt-0.5 text-muted-foreground font-mono truncate">
                    ID: {record.submissionId}
                  </p>
                )}
                {record.status === "success" && record.timestamp && (
                  <p className="text-xs text-muted-foreground">
                    {new Date(record.timestamp).toLocaleTimeString()}
                  </p>
                )}
                {record.status === "error" && record.errorMessage && (
                  <p className="text-xs mt-0.5 text-red-500">{record.errorMessage}</p>
                )}
              </div>
              <div className="shrink-0">{config.badge}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
