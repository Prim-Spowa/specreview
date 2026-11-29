#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { lintSpec } from "./lint.js";
import { mergeFindings, renderReport, validateReview, verdict } from "./report.js";
import { isRole, type Finding, type Role } from "./types.js";

const HELP = `specreview : relecture de spécifications par des relecteurs sans contexte

Usage :
  specreview lint <spec.md> [--json]
      Lint déterministe : termes vagues, scénarios sans « Alors », stories sans
      critères, marqueurs « à définir »…

  specreview report <spec.md> --reviews <fichier.json|dossier> [...] [--no-lint] [--out rapport.md] [--no-fail]
      Fusionne le lint et les sorties JSON des relecteurs (testeur, développeur,
      utilisateur) en un rapport Markdown. Code de sortie 1 s'il reste un point
      bloquant (sauf --no-fail).

  specreview help
`;

function fail(message: string): never {
  process.stderr.write(`specreview : ${message}\n`);
  process.exit(2);
}

function readText(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return fail(`impossible de lire « ${path} ».`);
  }
}

function collectReviewFiles(paths: string[]): string[] {
  const files: string[] = [];
  for (const p of paths) {
    let st;
    try {
      st = statSync(p);
    } catch {
      return fail(`« ${p} » est introuvable.`);
    }
    if (st.isDirectory()) {
      for (const name of readdirSync(p).sort()) {
        if (extname(name) === ".json") files.push(join(p, name));
      }
    } else {
      files.push(p);
    }
  }
  return files;
}

function cmdLint(args: string[]): number {
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) return fail("indiquer le fichier à analyser (specreview lint <spec.md>).");
  const findings = lintSpec(readText(file));
  if (args.includes("--json")) {
    process.stdout.write(JSON.stringify({ role: "lint", findings }, null, 2) + "\n");
  } else if (findings.length === 0) {
    process.stdout.write("Aucun constat.\n");
  } else {
    for (const f of findings) {
      process.stdout.write(`[${f.severity}] [${f.category}] ${f.location} : ${f.message}\n`);
    }
  }
  return findings.some((f) => f.severity === "bloquant") ? 1 : 0;
}

function cmdReport(args: string[]): number {
  let spec: string | undefined;
  const reviewPaths: string[] = [];
  let out: string | undefined;
  let withLint = true;
  let failOnBlocker = true;
  let mode: "spec" | "reviews" | "out" = "spec";

  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === "--reviews") mode = "reviews";
    else if (a === "--out") {
      out = args[++i];
      if (!out) return fail("--out attend un nom de fichier.");
      mode = "spec";
    } else if (a === "--no-lint") withLint = false;
    else if (a === "--no-fail") failOnBlocker = false;
    else if (a.startsWith("--")) return fail(`option inconnue « ${a} ».`);
    else if (mode === "reviews") reviewPaths.push(a);
    else if (!spec) spec = a;
    else return fail(`argument inattendu « ${a} ».`);
  }

  if (!spec) return fail("indiquer la spécification (specreview report <spec.md> --reviews …).");
  if (reviewPaths.length === 0 && !withLint) return fail("rien à fusionner : donner --reviews ou retirer --no-lint.");

  const all: Finding[] = [];
  const roles: Role[] = [];
  if (withLint) {
    all.push(...lintSpec(readText(spec)));
    roles.push("lint");
  }
  for (const file of collectReviewFiles(reviewPaths)) {
    const stem = basename(file, ".json");
    let raw: unknown;
    try {
      raw = JSON.parse(readText(file));
    } catch {
      return fail(`« ${file} » n'est pas du JSON valide.`);
    }
    try {
      const review = validateReview(raw, file, isRole(stem) ? stem : undefined);
      all.push(...review.findings);
      if (!roles.includes(review.role)) roles.push(review.role);
    } catch (e) {
      return fail((e as Error).message);
    }
  }

  const merged = mergeFindings(all);
  const md = renderReport(merged, { specName: basename(spec), roles });
  if (out) writeFileSync(out, md, "utf8");
  else process.stdout.write(md);
  return failOnBlocker && verdict(merged) === "bloque" ? 1 : 0;
}

function main(argv: string[]): number {
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case "lint":
      return cmdLint(rest);
    case "report":
      return cmdReport(rest);
    case undefined:
    case "help":
    case "--help":
    case "-h":
      process.stdout.write(HELP);
      return 0;
    default:
      return fail(`commande inconnue « ${cmd} ». Voir « specreview help ».`);
  }
}

process.exit(main(process.argv.slice(2)));
