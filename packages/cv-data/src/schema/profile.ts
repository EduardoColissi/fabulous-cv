import { z } from "zod";
import { locationSchema } from "./location";
import { localized, localizedText } from "./primitives";

export const profileLink = z.strictObject({
  label: z.string().trim().min(1),
  url: z.url(),
});
export type ProfileLink = z.infer<typeof profileLink>;

export const availability = z.enum(["open", "selective", "not_looking"]);
export type Availability = z.infer<typeof availability>;

/**
 * Who this is.
 *
 * Note what is absent and stays absent: no phone number and no street address.
 * The CV is public and served as JSON to anything that asks, so every contact
 * field here is a field handed to scrapers. An email on a dedicated alias is a
 * cost worth paying; a phone number is not. See R17.
 */
export const profileSchema = z.strictObject({
  name: z.string().trim().min(1),
  /** One line, the first thing both a human and an LLM read. */
  headline: localizedText,
  /** The paragraph that carries the whole CV when only one thing gets read. */
  summary: localized(80),
  location: locationSchema,
  email: z.email(),
  links: z.array(profileLink).default([]),
  availability,
});

export type Profile = z.infer<typeof profileSchema>;
