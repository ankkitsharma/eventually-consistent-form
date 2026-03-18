# Eventually Consistent Form

A single-page form that handles transient API failures gracefully using automatic retry, idempotency keys, and clear UI state feedback.

## Stack

- **Next.js 16** (App Router)
- **React Query (TanStack Query v5)** — mutation lifecycle and retry
- **React Hook Form** — form state and validation
- **Zod** — schema validation
- **Shadcn UI** — components (Button, Input, Label, Card, Badge)
- **Tailwind CSS v4**

## Running the app

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## State Transitions

The UI reflects one of five distinct states at all times:

```
              submit()
[idle] ──────────────────> [pending]
                               │
                    503 error  │  success
                               ▼
                          [retrying]  ──── success ──> [success]
                               │
                    3 failures │
                               ▼
                           [error] ─── reset() ──> [idle]

[success] ──── "Submit another" ──> [idle]
[error]   ──── "Try again"      ──> [idle]
```

| State      | Trigger                              | UI                                          |
| ---------- | ------------------------------------ | ------------------------------------------- |
| `idle`     | Initial / after reset                | Form enabled, Submit button active          |
| `pending`  | First attempt in-flight              | Spinner, form + button disabled             |
| `retrying` | 503 received, retry in progress      | Spinner + attempt counter, form disabled    |
| `success`  | API returns 200                      | Green banner with submission ID + timestamp |
| `error`    | Retries exhausted or permanent error | Red banner with message, Try again button   |

The form and Submit button are disabled in every non-idle state, making duplicate submission via double-click impossible at the UI level.

---

## Retry Logic

Retry is handled by React Query's `useMutation` with a custom `retry` predicate in the `QueryClient`:

```ts
retry: (failureCount, error) => {
  if (!(error instanceof TemporaryApiError)) return false; // no retry on permanent errors
  return failureCount < 3;                                 // max 3 retries
},
retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10_000),
// Backoff: 1s → 2s → 4s
```

- Only `TemporaryApiError` (wrapping HTTP 503) is retried. Any other error is treated as permanent and shown immediately.
- During the delay between retries, `mutation.status` remains `'pending'` and `mutation.failureCount` increments, allowing the UI to show "Retrying (attempt N of 3)" without any extra state.
- After 3 failed retries, the mutation moves to `'error'` state.

---

## How Duplicates Are Prevented

Duplicate prevention works at two layers:

### Layer 1 — UI (React Query mutation lock)

While a mutation is `pending` or `retrying`, the Submit button is `disabled` and the form fields are read-only. There is no way to trigger a second submission until the current one resolves.

### Layer 2 — Idempotency key (client + server)

**Client side (`lib/idempotency.ts`):**

Before calling the API, a unique idempotency key is generated and persisted in `sessionStorage` keyed by a deterministic hash of `{email, amount}`:

```ts
function getOrCreateIdempotencyKey(formValues): string {
  const hashKey = btoa(JSON.stringify({ email, amount }));
  const existing = sessionStorage.getItem(`idem_${hashKey}`);
  if (existing) return existing; // reuse key for same logical submission
  const key = crypto.randomUUID();
  sessionStorage.setItem(`idem_${hashKey}`, key);
  return key;
}
```

This key is attached to every request (including retries). The same logical submission — same email and amount — always sends the same idempotency key.

**Server side (`lib/mockApi.ts`):**

The mock API maintains an in-memory store (`Map<idempotencyKey, result>`). On any request:

1. If the key is already in the store → return the stored result immediately (no new record created).
2. Otherwise → process normally and store the result before returning.

This means: even if the network drops after the server accepts the request but before the client receives the 200, retrying with the same key returns the original result. No duplicate record is ever created.

**Key lifecycle:**

- The key is **reused** across all automatic retries for the same submission.
- The key is **cleared** only when the user explicitly clicks "Submit another" or "Try again" — never on error.
- This ensures a user who manually retries after exhausted retries still uses the safe idempotent key.

---

## Mock API Behavior

The mock API (`lib/mockApi.ts`) randomly selects one of three outcomes per call:

| Outcome           | Probability | Behavior                                            |
| ----------------- | ----------- | --------------------------------------------------- |
| Instant success   | 50%         | 200–500ms latency, returns 200                      |
| Temporary failure | 25%         | 300–500ms latency, throws `TemporaryApiError` (503) |
| Delayed success   | 25%         | 5–10 second delay, then returns 200                 |

The delayed success case tests that the UI stays locked in `pending` for an extended period without the user being able to resubmit.

---

## File Structure

```
├── app/
│   ├── layout.tsx              # Root layout with QueryProvider
│   └── page.tsx                # Single page
├── components/
│   ├── ui/                     # Shadcn primitives
│   ├── QueryProvider.tsx       # QueryClientProvider wrapper
│   ├── SubmissionForm.tsx      # Form with RHF + Zod
│   └── SubmissionStatus.tsx    # State-driven status banner
├── hooks/
│   └── useSubmitForm.ts        # Core hook: mutation + state derivation
├── lib/
│   ├── idempotency.ts          # Key generation + sessionStorage persistence
│   ├── mockApi.ts              # Mock API with random outcomes + server-side idempotency
│   ├── queryClient.ts          # QueryClient with retry config
│   ├── schemas.ts              # Zod validation schema
│   └── utils.ts                # Shadcn cn() utility
└── types/
    └── submission.ts           # Shared TypeScript types
```
