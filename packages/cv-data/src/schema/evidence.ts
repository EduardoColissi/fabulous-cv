import { z } from "zod";
import { evidenceId, isoDate, localizedText } from "./primitives";

export const evidenceKind = z.enum([
  "repository",
  "commit",
  "pull_request",
  "release",
  "deploy",
  "metric",
  "publication",
  "credential",
  "reference",
  "artifact",
]);
export type EvidenceKind = z.infer<typeof evidenceKind>;

/**
 * How verifiable a piece of evidence actually is — declared, never inferred.
 *
 * This is the field that lets the CV be honest about closed corporate work
 * without either inventing a dead link or hiding the work. Collapsing "private
 * repository" and "my manager will confirm" into one bucket would throw away
 * exactly the distinction an evaluator cares about.
 */
export const verifiability = z.enum([
  /** Anyone opens the URL and checks, right now. */
  "public",
  /** Exists and is verifiable, but behind access: private repo, intranet. */
  "gated",
  /** Verifiable through a nameable third party, on request. */
  "attested",
  /** My word alone — and the site says so, in as many words. */
  "self_reported",
]);
export type Verifiability = z.infer<typeof verifiability>;

/**
 * Weights for the verifiability index.
 *
 * Only public evidence scores in full. `self_reported` scores zero on purpose:
 * an index that counted it would be measuring how much was written, not how
 * much can be checked.
 */
export const VERIFIABILITY_WEIGHT: Readonly<Record<Verifiability, number>> = Object.freeze({
  public: 1,
  gated: 0.6,
  attested: 0.4,
  self_reported: 0,
});

export const evidenceSchema = z
  .strictObject({
    id: evidenceId,
    kind: evidenceKind,
    label: localizedText,
    url: z.url().optional(),
    verifiability,
    capturedAt: isoDate,
    /** What it is and, for non-public evidence, how someone could verify it. */
    detail: localizedText.optional(),
  })
  .refine((evidence) => evidence.verifiability !== "public" || Boolean(evidence.url), {
    message: "public evidence must carry a url someone can open",
    path: ["url"],
  })
  .refine((evidence) => evidence.verifiability === "public" || Boolean(evidence.detail), {
    message: "non-public evidence must state what it is and how it can be verified",
    path: ["detail"],
  });

export type Evidence = z.infer<typeof evidenceSchema>;
