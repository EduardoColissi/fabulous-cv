import { z } from "zod";
import { claimSchema } from "./claim";
import { evidenceId, localized, localizedText, period, skillId, slug } from "./primitives";

export const projectKind = z.enum(["product", "library", "tool", "study", "contribution"]);
export type ProjectKind = z.infer<typeof projectKind>;

export const projectStatus = z.enum(["live", "archived", "wip", "private"]);
export type ProjectStatus = z.infer<typeof projectStatus>;

/**
 * A project, shaped like a pull request on purpose.
 *
 * problem → solution → outcome is the structure the site renders as an issue,
 * a PR body and a merge. The metaphor is carried by the data, not by the CSS.
 */
export const projectSchema = z.strictObject({
  slug,
  name: z.string().trim().min(1),
  kind: projectKind,
  headline: localizedText,
  /** The issue. */
  problem: localized(40),
  /** The pull request. */
  solution: localized(40),
  /** The merge — what actually changed as a result. */
  outcome: localized(20),
  period,
  status: projectStatus,
  stack: z.array(skillId).default([]),
  claims: z.array(claimSchema).default([]),
  evidence: z.array(evidenceId).default([]),
  links: z
    .strictObject({
      site: z.url().optional(),
      repository: z.url().optional(),
    })
    .default({}),
});

export type Project = z.infer<typeof projectSchema>;
