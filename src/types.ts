/** Gravité d'un constat, du plus grave au moins grave. */
export const SEVERITIES = ["bloquant", "majeur", "mineur"] as const;
export type Severity = (typeof SEVERITIES)[number];

/** Nature du problème relevé dans la spécification. */
export const CATEGORIES = [
  "ambiguite",
  "cas-limite",
  "non-testable",
  "incoherence",
  "manque",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Origine d'un constat : un des trois relecteurs, ou le lint déterministe. */
export const REVIEWER_ROLES = ["testeur", "developpeur", "utilisateur"] as const;
export const ROLES = [...REVIEWER_ROLES, "lint"] as const;
export type Role = (typeof ROLES)[number];

export interface Finding {
  role: Role;
  severity: Severity;
  category: Category;
  /** Où dans la spécification (ligne, titre de section, numéro de story…). */
  location: string;
  message: string;
  suggestion?: string;
}

/** Constat après fusion : plusieurs rôles peuvent signaler le même problème. */
export interface MergedFinding extends Omit<Finding, "role"> {
  roles: Role[];
}

export type Verdict = "bloque" | "a-revoir" | "ok";

export function severityRank(s: Severity): number {
  return SEVERITIES.indexOf(s);
}

export function isSeverity(x: unknown): x is Severity {
  return typeof x === "string" && (SEVERITIES as readonly string[]).includes(x);
}

export function isCategory(x: unknown): x is Category {
  return typeof x === "string" && (CATEGORIES as readonly string[]).includes(x);
}

export function isRole(x: unknown): x is Role {
  return typeof x === "string" && (ROLES as readonly string[]).includes(x);
}
