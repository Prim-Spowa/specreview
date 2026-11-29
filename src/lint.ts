import type { Finding } from "./types.js";

/**
 * Lint déterministe d'une spécification (Markdown) : repère ce qu'une règle simple
 * peut voir sans modèle. Les sous-agents s'occupent du reste (sens, cas limites).
 */

/** Minuscules sans accents, pour comparer sans se soucier de la saisie. */
export function normalize(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Termes qui rendent un critère invérifiable (formes normalisées, sans accents). */
export const VAGUE_TERMS: readonly string[] = [
  "rapide",
  "rapidement",
  "facile",
  "facilement",
  "simple",
  "intuitif",
  "intuitive",
  "convivial",
  "ergonomique",
  "fluide",
  "performant",
  "performante",
  "optimal",
  "robuste",
  "fiable",
  "securise",
  "moderne",
  "suffisamment",
  "beaucoup",
  "plusieurs",
  "approprie",
  "appropriee",
  "si necessaire",
  "le cas echeant",
  "et cetera",
  "etc",
  "user-friendly",
  "fast",
  "quickly",
  "easy",
  "easily",
  "as needed",
  "if needed",
  "appropriate",
  "sufficient",
];

/** Marqueurs d'une spécification inachevée. */
export const PLACEHOLDER_TERMS: readonly string[] = [
  "a definir",
  "a confirmer",
  "a preciser",
  "tbd",
  "todo",
  "to be defined",
];

const GIVEN = ["etant donne", "soit", "sachant", "given"];
const WHEN = ["quand", "lorsque", "when"];
const THEN = ["alors", "then"];

function termRegex(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu");
}

const VAGUE_REGEXES = VAGUE_TERMS.map((t) => ({ term: t, re: termRegex(t) }));
const PLACEHOLDER_REGEXES = PLACEHOLDER_TERMS.map((t) => ({ term: t, re: termRegex(t) }));

/** Le terme tel qu'écrit dans la spécification (avec ses accents), sinon sa forme normalisée. */
function shown(raw: string, norm: string, re: RegExp, fallback: string): string {
  const m = re.exec(norm);
  if (!m || raw.length !== norm.length) return fallback;
  return raw.slice(m.index, m.index + m[0].length);
}

function startsWithKeyword(normLine: string, keywords: readonly string[]): boolean {
  const t = normLine.trim();
  return keywords.some((k) => t === k || t.startsWith(k + " ") || t.startsWith(k + ":"));
}

const SCENARIO_RE = /^\s*(scenario|plan du scenario|scenario outline)\s*:/;
const STORY_RE = /(^|\s)(en tant que|en tant qu'|as an?)(\s|$)/;
const HEADING_RE = /^\s{0,3}#{1,6}\s/;

interface ScenarioState {
  name: string;
  line: number;
  given: boolean;
  when: boolean;
  then: boolean;
}

/** Analyse le texte d'une spécification et retourne les constats du lint. */
export function lintSpec(text: string): Finding[] {
  const lines = text.split(/\r?\n/);
  const findings: Finding[] = [];
  const add = (f: Omit<Finding, "role">) => findings.push({ role: "lint", ...f });

  let inCode = false;
  let scenario: ScenarioState | null = null;
  const stories: { line: number; text: string }[] = [];
  const scenarioLines: number[] = [];
  const criteriaLines: number[] = [];

  const closeScenario = () => {
    if (!scenario) return;
    const s = scenario;
    const label = `ligne ${s.line} (scénario « ${s.name || "sans nom"} »)`;
    if (!s.then) {
      add({
        severity: "bloquant",
        category: "non-testable",
        location: label,
        message: "Le scénario n'a aucune étape « Alors » : rien n'est vérifié, il ne peut pas être testé.",
        suggestion: "Ajouter un résultat observable (message, valeur, état) dans une étape « Alors ».",
      });
    }
    if (!s.when) {
      add({
        severity: "majeur",
        category: "manque",
        location: label,
        message: "Le scénario n'a aucune étape « Quand » : l'action déclenchante n'est pas décrite.",
        suggestion: "Décrire l'action de l'utilisateur ou l'événement qui déclenche le comportement.",
      });
    }
    if (!s.given) {
      add({
        severity: "mineur",
        category: "manque",
        location: label,
        message: "Le scénario n'a pas d'étape « Étant donné » : le contexte de départ n'est pas précisé.",
        suggestion: "Préciser l'état initial (données présentes, utilisateur connecté, etc.).",
      });
    }
    scenario = null;
  };

  lines.forEach((raw, idx) => {
    const n = idx + 1;
    if (/^\s*```/.test(raw)) {
      inCode = !inCode;
      return;
    }
    if (inCode) return;

    const norm = normalize(raw);

    if (HEADING_RE.test(raw)) closeScenario();

    if (SCENARIO_RE.test(norm)) {
      closeScenario();
      scenarioLines.push(n);
      const name = raw.slice(raw.indexOf(":") + 1).trim();
      scenario = { name, line: n, given: false, when: false, then: false };
    } else if (scenario) {
      const stripped = norm.replace(/^\s*[-*]\s*/, "");
      if (startsWithKeyword(stripped, GIVEN)) scenario.given = true;
      else if (startsWithKeyword(stripped, WHEN)) scenario.when = true;
      else if (startsWithKeyword(stripped, THEN)) scenario.then = true;
    }

    if (STORY_RE.test(norm) && !SCENARIO_RE.test(norm)) {
      stories.push({ line: n, text: "" });
    }
    if (/criteres? d'acceptation|acceptance criteria/.test(norm)) criteriaLines.push(n);

    for (const { term, re } of PLACEHOLDER_REGEXES) {
      if (re.test(norm)) {
        add({
          severity: "majeur",
          category: "manque",
          location: `ligne ${n}`,
          message: `Marqueur d'inachèvement « ${shown(raw, norm, re, term)} » : la spécification n'est pas finie sur ce point.`,
          suggestion: "Trancher la décision ou la sortir de la spécification avant le développement.",
        });
        break;
      }
    }

    const inThenStep =
      scenario !== null && startsWithKeyword(norm.replace(/^\s*[-*]\s*/, ""), THEN);
    for (const { term, re } of VAGUE_REGEXES) {
      if (re.test(norm)) {
        add({
          severity: inThenStep ? "majeur" : "mineur",
          category: inThenStep ? "non-testable" : "ambiguite",
          location: `ligne ${n}`,
          message: inThenStep
            ? `Résultat attendu invérifiable : « ${shown(raw, norm, re, term)} » ne se mesure pas.`
            : `Terme vague « ${shown(raw, norm, re, term)} » : chacun l'interprétera à sa façon.`,
          suggestion: "Remplacer par un critère mesurable (durée, seuil, nombre, valeur exacte).",
        });
      }
    }
  });
  closeScenario();

  // Vérifie chaque story : bloc « Je veux / Afin de » présent, et au moins un critère ensuite.
  stories.forEach((story, i) => {
    const end = i + 1 < stories.length ? stories[i + 1]!.line - 1 : lines.length;
    const header = lines
      .slice(story.line - 1, Math.min(story.line + 3, end))
      .join(" ");
    const normHeader = normalize(header);
    const label = `ligne ${story.line} (user story)`;
    if (!/(je veux|je souhaite|i want)/.test(normHeader)) {
      add({
        severity: "majeur",
        category: "manque",
        location: label,
        message: "La story n'a pas de partie « Je veux » : l'action attendue n'est pas décrite.",
        suggestion: "Compléter au format « En tant que… Je veux… Afin de… ».",
      });
    }
    if (!/(afin de|afin d'|so that|pour que)/.test(normHeader)) {
      add({
        severity: "mineur",
        category: "manque",
        location: label,
        message: "La story n'a pas de partie « Afin de » : la valeur métier n'est pas expliquée.",
        suggestion: "Ajouter le bénéfice visé pour pouvoir arbitrer et prioriser.",
      });
    }
    const hasCriteria =
      scenarioLines.some((l) => l > story.line && l <= end) ||
      criteriaLines.some((l) => l >= story.line && l <= end);
    if (!hasCriteria) {
      add({
        severity: "majeur",
        category: "manque",
        location: label,
        message: "La story n'a aucun critère d'acceptation : personne ne saura dire quand elle est terminée.",
        suggestion: "Ajouter au moins un scénario Gherkin nominal et un cas d'erreur.",
      });
    }
  });

  return findings;
}
