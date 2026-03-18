import { z } from "zod";

export const submissionSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Must be a valid email address"),
  amount: z
    .number({ error: "Amount must be a valid number" })
    .positive("Amount must be greater than 0")
    .max(1_000_000, "Amount cannot exceed 1,000,000"),
});

export type SubmissionSchema = z.infer<typeof submissionSchema>;
