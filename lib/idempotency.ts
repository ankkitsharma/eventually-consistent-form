import type { FormValues } from "@/types/submission";

function stableHash(values: FormValues): string {
  // Deterministic hash from email + amount
  return btoa(
    encodeURIComponent(
      JSON.stringify({ email: values.email, amount: values.amount })
    )
  );
}

export function getOrCreateIdempotencyKey(formValues: FormValues): string {
  if (typeof window === "undefined") return crypto.randomUUID();

  const hashKey = stableHash(formValues);
  const storageKey = `idem_${hashKey}`;
  const existing = sessionStorage.getItem(storageKey);
  if (existing) return existing;

  const newKey = crypto.randomUUID();
  sessionStorage.setItem(storageKey, newKey);
  return newKey;
}

export function clearIdempotencyKey(formValues: FormValues): void {
  if (typeof window === "undefined") return;

  const hashKey = stableHash(formValues);
  sessionStorage.removeItem(`idem_${hashKey}`);
}
