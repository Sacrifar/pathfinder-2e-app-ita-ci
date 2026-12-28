import type { IconName } from './names';

/** Trusted, authored SVG fragments. Never populate these with user input. */
export interface IconDefinition {
  body: string;
  /** Optional simplified geometry for sizes up to 16px / 1em. */
  compactBody?: string;
}

export type IconRegistry = Record<IconName, IconDefinition>;
