import { z } from "zod";
import { evidenceId, isoMonth, localizedText, period } from "./primitives";

export const educationSchema = z.strictObject({
  institution: z.string().trim().min(1),
  degree: localizedText,
  field: localizedText,
  period,
  url: z.url().optional(),
  evidence: z.array(evidenceId).default([]),
});
export type Education = z.infer<typeof educationSchema>;

export const credentialSchema = z
  .strictObject({
    name: z.string().trim().min(1),
    issuer: z.string().trim().min(1),
    issuedAt: isoMonth,
    /** `null` means it does not expire — stated, not inferred from absence. */
    expiresAt: isoMonth.nullable(),
    url: z.url().optional(),
    evidence: z.array(evidenceId).default([]),
  })
  .refine(
    (credential) => credential.expiresAt === null || credential.expiresAt >= credential.issuedAt,
    {
      message: "a credential cannot expire before it was issued",
      path: ["expiresAt"],
    }
  );
export type Credential = z.infer<typeof credentialSchema>;

export const proficiency = z.enum(["native", "fluent", "professional", "intermediate", "basic"]);
export type Proficiency = z.infer<typeof proficiency>;

export const languageSchema = z.strictObject({
  /** ISO 639-1, lowercase. */
  code: z.string().regex(/^[a-z]{2}$/, "expected an ISO 639-1 language code"),
  name: localizedText,
  proficiency,
});
export type SpokenLanguage = z.infer<typeof languageSchema>;
