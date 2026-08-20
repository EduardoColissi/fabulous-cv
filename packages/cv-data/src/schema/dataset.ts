import { z } from "zod";
import { credentialSchema, educationSchema, languageSchema } from "./education";
import { evidenceSchema } from "./evidence";
import { experienceSchema } from "./experience";
import { isoDate, localized, localizedText } from "./primitives";
import { profileSchema } from "./profile";
import { projectSchema } from "./project";
import { skillSchema } from "./skill";

/**
 * The llms.txt index, curated by hand.
 *
 * Deliberately not derived from the sitemap: an auto-generated dump is bloated,
 * and a bloated file is one an LLM truncates. What goes in here is chosen.
 */
export const llmsCurationSchema = z.strictObject({
  intro: localized(80),
  entries: z
    .array(
      z.strictObject({
        path: z.string().startsWith("/", "expected a site-absolute path"),
        title: localizedText,
        why: localizedText,
      })
    )
    .min(1),
});
export type LlmsCuration = z.infer<typeof llmsCurationSchema>;

/**
 * The shape of the whole CV, before referential checks.
 *
 * Kept separate from `datasetSchema` so `Dataset` can be inferred without the
 * type depending on the integrity module that consumes it.
 */
export const datasetShape = z.strictObject({
  meta: z.strictObject({
    /** Anchors every JSON-LD `@id`. Changing it later churns canonicals and sitemap. */
    canonicalUrl: z.url(),
    updatedAt: isoDate,
    schemaVersion: z.literal(1),
  }),
  profile: profileSchema,
  experiences: z.array(experienceSchema).min(1),
  projects: z.array(projectSchema).default([]),
  skills: z.array(skillSchema).min(1),
  education: z.array(educationSchema).default([]),
  credentials: z.array(credentialSchema).default([]),
  languages: z.array(languageSchema).default([]),
  evidence: z.array(evidenceSchema).default([]),
  llms: llmsCurationSchema,
});

export type Dataset = z.infer<typeof datasetShape>;
