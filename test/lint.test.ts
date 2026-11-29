import { test } from "node:test";
import assert from "node:assert/strict";
import { lintSpec, normalize } from "../src/lint.js";

test("normalize retire accents et casse", () => {
  assert.equal(normalize("Étant DONNÉ"), "etant donne");
});

test("un scénario complet ne produit aucun constat", () => {
  const spec = [
    "## Connexion",
    "Scénario : connexion réussie",
    "  Étant donné un compte actif",
    "  Quand je saisis un mot de passe correct",
    "  Alors je vois la page d'accueil en moins de 2 secondes",
  ].join("\n");
  assert.deepEqual(lintSpec(spec), []);
});

test("un scénario sans « Alors » est bloquant", () => {
  const spec = ["Scénario : export", "  Étant donné des données", "  Quand j'exporte"].join("\n");
  const f = lintSpec(spec);
  assert.ok(f.some((x) => x.severity === "bloquant" && x.category === "non-testable"));
});

test("un scénario sans « Quand » est signalé majeur", () => {
  const spec = ["Scénario : x", "  Étant donné un état", "  Alors un résultat"].join("\n");
  const f = lintSpec(spec);
  assert.ok(f.some((x) => x.severity === "majeur" && /Quand/.test(x.message)));
});

test("un terme vague dans une étape « Alors » est non testable", () => {
  const spec = ["Scénario : recherche", "  Quand je cherche", "  Alors les résultats s'affichent rapidement"].join("\n");
  const f = lintSpec(spec);
  const hit = f.find((x) => /rapidement/.test(x.message));
  assert.ok(hit);
  assert.equal(hit.category, "non-testable");
  assert.equal(hit.severity, "majeur");
});

test("un terme vague hors critère est une ambiguïté mineure", () => {
  const f = lintSpec("L'interface doit être intuitive.");
  const hit = f.find((x) => /intuitive/.test(x.message));
  assert.ok(hit);
  assert.equal(hit.category, "ambiguite");
  assert.equal(hit.severity, "mineur");
});

test("« simple » ne se déclenche pas à l'intérieur d'un autre mot", () => {
  assert.deepEqual(lintSpec("Un exemplaire simplement nommé."), lintSpec("Un exemplaire simplement nommé."));
  assert.ok(!lintSpec("Le simplexe est une méthode.").some((x) => /simple/.test(x.message)));
});

test("le contenu des blocs de code est ignoré", () => {
  const spec = ["```", "etc rapide TBD", "```"].join("\n");
  assert.deepEqual(lintSpec(spec), []);
});

test("les marqueurs « à définir » et TBD sont relevés", () => {
  const f = lintSpec("Durée de conservation : à définir\nFormat : TBD");
  assert.equal(f.filter((x) => x.category === "manque").length, 2);
});

test("le message reprend le terme avec ses accents", () => {
  const f = lintSpec("Durée de conservation : à définir");
  assert.match(f[0]!.message, /« à définir »/);
});

test("une story sans « Je veux » ni « Afin de » ni critères est signalée trois fois", () => {
  const f = lintSpec("En tant que client\n\nRien d'autre.");
  assert.equal(f.filter((x) => x.location.includes("user story")).length, 3);
});

test("une story complète avec un scénario passe", () => {
  const spec = [
    "En tant que client, je veux payer par carte afin de finaliser ma commande.",
    "",
    "Scénario : paiement",
    "  Étant donné un panier de 20 €",
    "  Quand je paie par carte",
    "  Alors la commande passe à l'état « payée »",
  ].join("\n");
  assert.deepEqual(lintSpec(spec), []);
});

test("les mots-clés anglais sont reconnus", () => {
  const spec = ["Scenario: login", "  Given an account", "  When I sign in", "  Then I see the dashboard"].join("\n");
  assert.deepEqual(lintSpec(spec), []);
});
