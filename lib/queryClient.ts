import { QueryClient } from "@tanstack/react-query";
import { TemporaryApiError } from "./mockApi";

export const MAX_RETRIES = 3;

export const queryClient = new QueryClient({
  defaultOptions: {
    mutations: {
      retry: (failureCount, error) => {
        // Only retry on temporary (503-class) failures
        if (!(error instanceof TemporaryApiError)) return false;
        return failureCount < MAX_RETRIES;
      },
      retryDelay: (attemptIndex) =>
        // Exponential backoff: 1s, 2s, 4s — capped at 10s
        Math.min(1000 * 2 ** attemptIndex, 10_000),
    },
  },
});
