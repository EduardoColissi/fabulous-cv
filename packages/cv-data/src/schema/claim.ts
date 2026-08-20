import { z } from "zod";
import { claimId, evidenceId, localized, localizedText, skillId } from "./primitives";

/**
 * A number with the story of how it was obtained.
 *
 * `method` is required: a metric without a stated method is an anecdote wearing
 * a percentage sign, and it is the first thing a technical interviewer probes.
 */
export const metricSchema = z.strictObject({
  value: z.number(),
  unit: z.string().trim().min(1),
  baseline: z.number().optional(),
  method: localizedText,
});
export type Metric = z.infer<typeof metricSchema>;

export const confidence = z.enum([
  /** Measured, with a method that can be described. */
  "measured",
  /** Estimated from something real, but not instrumented. */
  "estimated",
  /** Qualitative: no number is claimed, so none has to be defended. */
  "qualitative",
]);
export type Confidence = z.infer<typeof confidence>;

/**
 * The atomic unit of the CV.
 *
 * No experience bullet is a loose string: if it deserves to be on the CV it
 * deserves an id, a skill and somewhere to hang evidence. This is what turns
 * "proof of work" from a slogan into a build invariant.
 */
export const claimSchema = z
  .strictObject({
    id: claimId,
    statement: localized(8),
    confidence,
    metric: metricSchema.optional(),
    evidence: z.array(evidenceId).default([]),
    skills: z.array(skillId).default([]),
  })
  .refine((claim) => claim.confidence === "qualitative" || claim.evidence.length > 0, {
    message: "a measured or estimated claim needs at least one piece of evidence",
    path: ["evidence"],
  })
  .refine((claim) => claim.confidence !== "measured" || Boolean(claim.metric), {
    message: "a measured claim needs a metric stating value, unit and method",
    path: ["metric"],
  })
  /**
   * An estimate may carry its number — "roughly 30% less deploy time, read off
   * the pipeline logs" is a legitimate claim, and `method` is what keeps it
   * honest. Only a qualitative claim is barred from carrying one: it declares
   * that no number is being asserted, so smuggling one in would contradict its
   * own confidence level. Without this, real estimates end up as free text
   * inside `statement`, which is exactly what the schema exists to prevent.
   */
  .refine((claim) => claim.confidence !== "qualitative" || claim.metric === undefined, {
    message: "a qualitative claim asserts no number, so it may not carry a metric",
    path: ["metric"],
  });

export type Claim = z.infer<typeof claimSchema>;
