import type { ApiSuccessResponse, SubmissionPayload } from "@/types/submission";

// Server-side idempotency store (in-memory, per page session)
const submissionStore = new Map<string, ApiSuccessResponse>();

type Outcome = "success" | "temporary_failure" | "delayed_success";

function pickOutcome(): Outcome {
  const rand = Math.random();
  if (rand < 0.5) return "success";
  if (rand < 0.75) return "temporary_failure";
  return "delayed_success";
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class TemporaryApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "TemporaryApiError";
    this.statusCode = statusCode;
  }
}

export async function submitToMockApi(
  payload: SubmissionPayload
): Promise<ApiSuccessResponse> {
  // Server-side idempotency check — same key always returns same result
  if (submissionStore.has(payload.idempotencyKey)) {
    await delay(50);
    return submissionStore.get(payload.idempotencyKey)!;
  }

  const outcome = pickOutcome();

  if (outcome === "temporary_failure") {
    await delay(300 + Math.random() * 200);
    throw new TemporaryApiError("Service temporarily unavailable (503)", 503);
  }

  if (outcome === "delayed_success") {
    // Simulate a slow server response (5-10 seconds)
    await delay(5000 + Math.random() * 5000);
  } else {
    // Normal latency
    await delay(200 + Math.random() * 300);
  }

  const result: ApiSuccessResponse = {
    submissionId: crypto.randomUUID(),
    status: "accepted",
    timestamp: Date.now(),
  };

  submissionStore.set(payload.idempotencyKey, result);
  return result;
}
