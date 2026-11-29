import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeFindings, renderReport, similarity, validateReview, verdict } from "../src/report.js";
import type { Finding } from "../src/types.js";

const f = (over: Partial<Finding>): Finding => ({
  role: "testeur",
  severity: "mineur",
  category: "ambiguite",
  location: "story 1",
  message: "Le format de la date d'export n'est pas précisé.",
  ...over,
});

test("validateReview accepte un objet { role, findings }", () => {
  const r = validateReview(
    { role: "developpeur", findings: [{ severity: "majeur", category: "manque", message: "Pas de limite de taille." }] },
    "dev.json",
  );
  assert.equal(r.role, "developpeur");
  assert.equal(r.findings[0]?.location, "non précisé");
  assert.equal(r.findings[0]?.role, "developpeur");
});

test("validateReview accepte un tableau avec le rôle par défaut", () => {
  const r = validateReview([{ severity: "mineur", category: "ambiguite", message: "x" }], "testeur.json", "testeur");
  assert.equal(r.role, "testeur");
});

test("validateReview refuse une gravité inconnue avec un message clair", () => {
  assert.throws(
    () => validateReview({ role: "testeur", findings: [{ severity: "critique", category: "manque", message: "x" }] }, "t.json"),
    /constat n° 1.*severity/,
  );
});

test("validateReview refuse l'absence de rôle", () => {
  assert.throws(() => validateReview([], "inconnu.json"), /rôle introuvable/);
});

test("validateReview refuse un message vide", () => {
  assert.throws(
    () => validateReview({ role: "testeur", findings: [{ severity: "mineur", category: "manque", message: "  " }] }, "t.json"),
    /message manquant/,
  );
});

test("similarity : identique = 1, sans rapport = 0", () => {
  assert.equal(similarity("format date export", "format date export"), 1);
  assert.equal(similarity("format date export", "paiement carte refusé"), 0);
});

test("mergeFindings regroupe un même problème signalé par deux rôles", () => {
  const merged = mergeFindings([
    f({ role: "testeur" }),
    f({ role: "developpeur", message: "Le format de la date d'export est absent.", suggestion: "Préciser ISO 8601." }),
  ]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0]?.roles, ["testeur", "developpeur"]);
  assert.equal(merged[0]?.suggestion, "Préciser ISO 8601.");
});

test("deux relecteurs sur un mineur l'escaladent en majeur", () => {
  const merged = mergeFindings([f({ role: "testeur" }), f({ role: "utilisateur" })]);
  assert.equal(merged[0]?.severity, "majeur");
});

test("le lint plus un relecteur n'escalade pas", () => {
  const merged = mergeFindings([f({ role: "lint" }), f({ role: "testeur" })]);
  assert.equal(merged[0]?.severity, "mineur");
});

test("la gravité retenue est la plus forte", () => {
  const merged = mergeFindings([f({ role: "testeur", severity: "bloquant" }), f({ role: "developpeur", severity: "mineur" })]);
  assert.equal(merged[0]?.severity, "bloquant");
});

test("deux constats du lint sur des termes différents restent séparés", () => {
  const merged = mergeFindings([
    f({ role: "lint", location: "ligne 10", message: "Terme vague « rapidement » : chacun l'interprétera." }),
    f({ role: "lint", location: "ligne 10", message: "Terme vague « intuitive » : chacun l'interprétera." }),
  ]);
  assert.equal(merged.length, 2);
});

test("des problèmes de catégories différentes ne fusionnent pas", () => {
  const merged = mergeFindings([f({}), f({ role: "developpeur", category: "cas-limite" })]);
  assert.equal(merged.length, 2);
});

test("le tri place les bloquants d'abord", () => {
  const merged = mergeFindings([
    f({ severity: "mineur", message: "alpha beta gamma delta" }),
    f({ severity: "bloquant", message: "epsilon zeta theta kappa", location: "story 2" }),
  ]);
  assert.equal(merged[0]?.severity, "bloquant");
});

test("verdict : bloque > a-revoir > ok", () => {
  assert.equal(verdict(mergeFindings([f({ severity: "bloquant" })])), "bloque");
  assert.equal(verdict(mergeFindings([f({ severity: "majeur" })])), "a-revoir");
  assert.equal(verdict(mergeFindings([f({ severity: "mineur" })])), "ok");
  assert.equal(verdict([]), "ok");
});

test("renderReport affiche verdict, tableau et constats", () => {
  const md = renderReport(mergeFindings([f({ severity: "majeur", suggestion: "Préciser ISO 8601." })]), {
    specName: "story.md",
    roles: ["testeur"],
  });
  assert.match(md, /# Rapport de relecture : story\.md/);
  assert.match(md, /À REVOIR/);
  assert.match(md, /\| majeur \| 1 \|/);
  assert.match(md, /Piste : Préciser ISO 8601\./);
});

test("renderReport sans constat", () => {
  const md = renderReport([], { specName: "s.md", roles: ["lint"] });
  assert.match(md, /PRÊT/);
  assert.match(md, /Aucun constat/);
});
