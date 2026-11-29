import {
  CATEGORIES,
  REVIEWER_ROLES,
  SEVERITIES,
  isCategory,
  isRole,
  isSeverity,
  severityRank,
  type Finding,
  type MergedFinding,
  type Role,
  type Severity,
  type Verdict,
} from "./types.js";
import { normalize } from "./lint.js";

export interface Review {
  role: Role;
  findings: Finding[];
}

/**
 * Valide la sortie JSON d'un relecteur. Accepte `{ "role": "...", "findings": [...] }`
 * ou directement un tableau (le rôle est alors déduit de `defaultRole`).
 * Lève une erreur claire à la première anomalie : une sortie mal formée ne doit
 * jamais disparaître silencieusement du rapport.
 */
export function validateReview(raw: unknown, source: string, defaultRole?: Role): Review {
  let role: Role | undefined = defaultRole;
  let list: unknown;

  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (obj.role !== undefined) {
      if (!isRole(obj.role)) {
        throw new Error(`${source} : rôle « ${String(obj.role)} » inconnu.`);
      }
      role = obj.role;
    }
    list = obj.findings;
  } else {
    throw new Error(`${source} : le JSON doit être un objet { role, findings } ou un tableau.`);
  }

  if (!role) {
    throw new Error(`${source} : rôle introuvable (ajouter "role" ou nommer le fichier testeur.json, developpeur.json, utilisateur.json).`);
  }
  if (!Array.isArray(list)) {
    throw new Error(`${source} : la clé « findings » doit être un tableau.`);
  }

  const findings = list.map((item, i): Finding => {
    const where = `${source}, constat n° ${i + 1}`;
    if (!item || typeof item !== "object") throw new Error(`${where} : objet attendu.`);
    const f = item as Record<string, unknown>;
    if (!isSeverity(f.severity)) {
      throw new Error(`${where} : severity doit valoir ${SEVERITIES.join(", ")} (reçu : ${String(f.severity)}).`);
    }
    if (!isCategory(f.category)) {
      throw new Error(`${where} : category doit valoir ${CATEGORIES.join(", ")} (reçu : ${String(f.category)}).`);
    }
    if (typeof f.message !== "string" || f.message.trim() === "") {
      throw new Error(`${where} : message manquant.`);
    }
    const out: Finding = {
      role: role as Role,
      severity: f.severity,
      category: f.category,
      location: typeof f.location === "string" && f.location.trim() ? f.location.trim() : "non précisé",
      message: f.message.trim(),
    };
    if (typeof f.suggestion === "string" && f.suggestion.trim()) out.suggestion = f.suggestion.trim();
    return out;
  });

  return { role, findings };
}

function tokens(s: string): Set<string> {
  return new Set(
    normalize(s)
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 3),
  );
}

/** Similarité de Jaccard entre deux ensembles de mots (0 à 1). */
export function similarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const w of ta) if (tb.has(w)) inter++;
  return inter / (ta.size + tb.size - inter);
}

const SAME_PLACE_THRESHOLD = 0.4;
const ANYWHERE_THRESHOLD = 0.6;

function sameProblem(a: MergedFinding, f: Finding): boolean {
  if (a.category !== f.category) return false;
  // Le lint produit un constat par terme : ne jamais les confondre entre eux.
  if (a.roles.includes("lint") && f.role === "lint") return a.message === f.message && a.location === f.location;
  const sim = similarity(a.message, f.message);
  const samePlace = normalize(a.location) === normalize(f.location);
  return samePlace ? sim >= SAME_PLACE_THRESHOLD : sim >= ANYWHERE_THRESHOLD;
}

/**
 * Fusionne les constats : un même problème signalé par plusieurs rôles devient un
 * seul constat. Règle d'escalade : un constat « mineur » signalé par au moins deux
 * relecteurs distincts (hors lint) passe en « majeur », car plusieurs regards
 * indépendants butent sur la même zone floue.
 */
export function mergeFindings(all: Finding[]): MergedFinding[] {
  const merged: MergedFinding[] = [];
  for (const f of all) {
    const target = merged.find((m) => sameProblem(m, f));
    if (!target) {
      const { role, ...rest } = f;
      merged.push({ ...rest, roles: [role] });
      continue;
    }
    if (!target.roles.includes(f.role)) target.roles.push(f.role);
    if (severityRank(f.severity) < severityRank(target.severity)) target.severity = f.severity;
    if (f.message.length > target.message.length) target.message = f.message;
    if (!target.suggestion && f.suggestion) target.suggestion = f.suggestion;
  }
  for (const m of merged) {
    const reviewers = m.roles.filter((r) => (REVIEWER_ROLES as readonly string[]).includes(r));
    if (m.severity === "mineur" && reviewers.length >= 2) m.severity = "majeur";
  }
  return merged.sort(
    (a, b) =>
      severityRank(a.severity) - severityRank(b.severity) ||
      b.roles.length - a.roles.length ||
      a.location.localeCompare(b.location, "fr"),
  );
}

export function verdict(merged: MergedFinding[]): Verdict {
  if (merged.some((m) => m.severity === "bloquant")) return "bloque";
  if (merged.some((m) => m.severity === "majeur")) return "a-revoir";
  return "ok";
}

const VERDICT_TEXT: Record<Verdict, string> = {
  bloque: "BLOQUÉ : au moins un point empêche de commencer le développement.",
  "a-revoir": "À REVOIR : des points majeurs sont à lever avant de développer.",
  ok: "PRÊT : aucun point bloquant ni majeur relevé.",
};

const SEVERITY_TITLE: Record<Severity, string> = {
  bloquant: "Bloquants",
  majeur: "Majeurs",
  mineur: "Mineurs",
};

export interface ReportMeta {
  specName: string;
  roles: Role[];
}

/** Produit le rapport Markdown final. */
export function renderReport(merged: MergedFinding[], meta: ReportMeta): string {
  const v = verdict(merged);
  const count = (s: Severity) => merged.filter((m) => m.severity === s).length;
  const out: string[] = [];
  out.push(`# Rapport de relecture : ${meta.specName}`);
  out.push("");
  out.push(`**Verdict : ${VERDICT_TEXT[v]}**`);
  out.push("");
  out.push(`Sources : ${meta.roles.join(", ")}.`);
  out.push("");
  out.push("| Gravité | Constats |");
  out.push("|---|---|");
  for (const s of SEVERITIES) out.push(`| ${s} | ${count(s)} |`);
  out.push("");

  if (merged.length === 0) {
    out.push("Aucun constat.");
    return out.join("\n") + "\n";
  }

  for (const s of SEVERITIES) {
    const group = merged.filter((m) => m.severity === s);
    if (group.length === 0) continue;
    out.push(`## ${SEVERITY_TITLE[s]} (${group.length})`);
    out.push("");
    for (const m of group) {
      out.push(`- **[${m.category}]** ${m.location} : ${m.message}`);
      out.push(`  - Signalé par : ${m.roles.join(", ")}`);
      if (m.suggestion) out.push(`  - Piste : ${m.suggestion}`);
    }
    out.push("");
  }
  return out.join("\n");
}
