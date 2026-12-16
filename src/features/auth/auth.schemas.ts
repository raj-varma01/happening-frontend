import { z } from "zod";
import type { UserRole } from "../../types/common.types";

const MAX_PASSWORD_BYTES = 72;

const isUserRole = (role: string | undefined): role is UserRole =>
  role === "ORGANIZER" || role === "ATTENDEE";

const passwordSchema = z
  .string()
  .min(1, { error: "Password is required" })
  .min(8, { error: "Password must be at least 8 characters" })
  .refine(
    (password) => new TextEncoder().encode(password).byteLength <= MAX_PASSWORD_BYTES,
    { error: "Password must be at most 72 UTF-8 bytes" },
  );

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { error: "Email is required" })
    .email({ error: "Enter a valid email address" }),
  password: passwordSchema,
});

export type LoginFormValues = z.infer<typeof loginSchema>;

const roleSchema = z
  .string()
  .optional()
  .transform((role, context) => {
    if (isUserRole(role)) {
      return role;
    }

    context.addIssue({
      code: "custom",
      message: "Please select an account role",
    });
    return z.NEVER;
  });

export const registerSchema = z
  .object({
    name: z
      .string({ error: "Name is required" })
      .trim()
      .min(1, { error: "Name is required" })
      .max(120, { error: "Name must be at most 120 characters" }),
    email: z
      .string({ error: "Email is required" })
      .trim()
      .toLowerCase()
      .min(1, { error: "Email is required" })
      .email({ error: "Enter a valid email address" }),
    password: passwordSchema,
    confirmPassword: z
      .string({ error: "Please confirm your password" })
      .min(1, { error: "Please confirm your password" }),
    role: roleSchema,
  })
  .superRefine((values, context) => {
    if (values.password !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match",
      });
    }
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
export type RegisterFormInput = z.input<typeof registerSchema>;
