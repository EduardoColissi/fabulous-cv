import { z } from "zod";
import { claimSchema } from "./claim";
import { locationSchema } from "./location";
import { localized, localizedText, period, skillId, slug } from "./primitives";

export const employmentType = z.enum(["full_time", "contract", "freelance", "internship"]);
export type EmploymentType = z.infer<typeof employmentType>;

export const experienceSchema = z
  .strictObject({
    /** Doubles as the public route segment and the virtual filesystem path. */
    slug,
    organization: z.string().trim().min(1),
    role: localizedText,
    employmentType,
    location: locationSchema,
    period,
    /** One paragraph. This is what goes into llms.txt, so it carries its own weight. */
    summary: localized(40),
    /** Long-form case study, optional — but never half-written in one language. */
    narrative: localized(200).optional(),
    claims: z.array(claimSchema).min(1, "an experience with no claims says nothing"),
    stack: z.array(skillId).default([]),
    /**
     * Marks work whose internals cannot be published.
     *
     * This flag has one enforced consequence, below: no long-form narrative.
     * The narrative is the single largest surface for an internal system name,
     * a host or a ticket key to slip into a public repository whose history is
     * permanent — a paragraph of prose is where that happens, not a bullet.
     *
     * It is not the whole defence. The repository-wide denylist in CI is what
     * actually scans for leaked identifiers; this flag is the part the schema
     * can enforce on its own. See R2.
     */
    confidential: z.boolean().default(false),
  })
  .refine((experience) => !experience.confidential || experience.narrative === undefined, {
    message:
      "a confidential engagement may not carry a long-form narrative: summarise it in claims instead",
    path: ["narrative"],
  });

export type Experience = z.infer<typeof experienceSchema>;
