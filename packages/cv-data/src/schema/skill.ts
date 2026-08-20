import { z } from "zod";
import { evidenceId, isoMonth, localizedText, skillId } from "./primitives";

export const skillCategory = z.enum([
  "language",
  "framework",
  "platform",
  "database",
  "practice",
  "tool",
  "domain",
]);
export type SkillCategory = z.infer<typeof skillCategory>;

export const skillLevel = z.enum(["working", "proficient", "advanced", "expert"]);
export type SkillLevel = z.infer<typeof skillLevel>;

export const skillSchema = z
  .strictObject({
    id: skillId,
    /** Proper nouns are not translated: "TypeScript" is "TypeScript" in both languages. */
    name: z.string().trim().min(1),
    /**
     * Every spelling a job description might use — "TS", "Typescript",
     * "Nest.js". This is the fuel of the deterministic matcher: without it,
     * "Nest.js" in a posting simply fails to find `sk_nestjs`.
     */
    aliases: z.array(z.string().trim().min(1)).default([]),
    category: skillCategory,
    level: skillLevel,
    since: isoMonth,
    /** Recency matters to the matcher: a skill last touched in 2019 is not current. */
    lastUsed: isoMonth,
    evidence: z.array(evidenceId).default([]),
    note: localizedText.optional(),
  })
  .refine((skill) => skill.lastUsed >= skill.since, {
    message: "a skill cannot have been last used before it was first used",
    path: ["lastUsed"],
  });

export type Skill = z.infer<typeof skillSchema>;
