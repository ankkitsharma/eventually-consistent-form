export type SubmissionStatus =
  | "idle"
  | "pending"
  | "retrying"
  | "success"
  | "error";

export type SubmissionState =
  | { status: "idle" }
  | { status: "pending"; email: string; amount: number }
  | { status: "retrying"; attempt: number; maxAttempts: number; email: string; amount: number }
  | { status: "success"; submissionId: string; timestamp: number }
  | { status: "error"; message: string; permanent: boolean };

export interface FormValues {
  email: string;
  amount: number;
}

export interface SubmissionPayload extends FormValues {
  idempotencyKey: string;
}

export interface ApiSuccessResponse {
  submissionId: string;
  status: "accepted";
  timestamp: number;
}

export interface SubmissionRecord {
  id: string; // idempotency key
  email: string;
  amount: number;
  status: "pending" | "retrying" | "success" | "error";
  submissionId?: string; // returned by API on success
  timestamp?: number;
  errorMessage?: string;
  attempt?: number;
}
