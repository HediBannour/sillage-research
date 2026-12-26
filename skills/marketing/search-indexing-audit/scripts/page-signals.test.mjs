import assert from "node:assert/strict";
import { test } from "node:test";
import { doors, headerRules, matches, parseRobots, readPage, robotsRule, walk } from "./page-signals.mjs";

const at = "https://exemple.fr/salon/chaise";
const page = (head, body = "mot ".repeat(80)) => readPage(`<html><head>${head}</head><body>${body}</body></html>`);
const look = (extra) => doors({ asked: at, url: at, status: 200, page: page(`<link rel="canonical" href="${at}">`), robots: parseRobots(""), ...extra });

test("les chemins suivent les exemples publiés par Google", () => {
  const cases = [
    ["/fish", ["/fish", "/fish.html", "/fishheads/a"], ["/Fish.asp", "/catfish", "/desert/fish"]],
    ["/fish*", ["/fish.html"], ["/catfish"]],
    ["/fish/", ["/fish/", "/fish/salmon.htm"], ["/fish", "/animals/fish/"]],
    ["/*.php", ["/index.php", "/a/b.php?x=1", "/file.php5"], ["/", "/windows.PHP"]],
    ["/*.php$", ["/a/file.php"], ["/file.php?x=1", "/file.php5", "/file.php/"]],
    ["/fish*.php", ["/fishheads/catfish.php?id=1"], ["/Fish.PHP"]],
    ["/$", ["/"], ["/a"]],
    ["/café", ["/caf%C3%A9/menu"], ["/cafe"]],
  ];
  for (const [pattern, yes, no] of cases) {
    for (const path of yes) assert.ok(matches(pattern, path), `${pattern} doit viser ${path}`);
    for (const path of no) assert.ok(!matches(pattern, path), `${pattern} ne doit pas viser ${path}`);
  }
});
test("un robots.txt piégé ne fait pas tourner le programme en rond", () => {
  assert.equal(matches(`/${"*a".repeat(500)}$`, `/${"a".repeat(499)}b`), false);
});
test("le groupe le plus précis l'emporte seul, puis la règle la plus longue", () => {
  const robots = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nCrawl-delay: 5\nDisallow: /a\nAllow: /a/b # sauf ici\nAllow: /c\nDisallow: /c\nSitemap: https://exemple.fr/plan.xml");
  assert.equal(robotsRule(robots, "/z").allowed, true);
  assert.equal(robotsRule(robots, "/z", "autrebot").allowed, false);
  assert.deepEqual(robotsRule(robots, "/a/x"), { allowed: false, rule: "Disallow: /a" });
  assert.equal(robotsRule(robots, "/a/b/c").allowed, true);
  assert.equal(robotsRule(robots, "/c").allowed, true, "à égalité, la règle qui autorise");
  assert.equal(robotsRule(robots, "/a/x", "Googlebot-News").allowed, false);
  assert.deepEqual(robots.sitemaps, ["https://exemple.fr/plan.xml"]);
});
test("deux noms à la suite partagent leurs règles, et un Disallow vide permet tout", () => {
  const robots = parseRobots("User-agent: bingbot\nUser-agent: googlebot/2.1\nDisallow: /x\nUser-agent: *\nDisallow:");
  assert.equal(robotsRule(robots, "/x").allowed, false);
  assert.equal(robotsRule(robots, "/x", "autrebot").allowed, true);
});
test("lit la page quel que soit l'ordre des attributs, et ignore ce qui est en commentaire", () => {
  const read = readPage(`<head><!-- <meta name="robots" content="noindex"> --><script>'<meta name="robots" content="noindex">'</script>
    <TITLE>Chaise &amp; table</TITLE><link href='/salon/chaise?a=1&amp;b=2' rel=canonical><meta content="NOFOLLOW, max-snippet:20" name=Robots>
    <link rel="alternate" hreflang="fr-BE" href="/be"></head><body><h1>Une <em>chaise</em></h1></body>`);
  assert.deepEqual(read, { title: "Chaise & table", h1: ["Une chaise"], robots: ["nofollow", "max-snippet:20"], canonical: ["/salon/chaise?a=1&b=2"], languages: [{ lang: "fr-BE", href: "/be" }], words: 2 });
});
test("un en-tête qui vise un autre robot ne nous concerne pas", () => {
  assert.deepEqual(headerRules("autrebot: noindex, nofollow"), []);
  assert.deepEqual(headerRules("nofollow, googlebot: noindex"), ["nofollow", "noindex"]);
  assert.deepEqual(headerRules("max-snippet: 20"), ["max-snippet: 20"]);
  assert.deepEqual(headerRules(null), []);
});
test("s'arrête à la première porte fermée", () => {
  assert.equal(look({}).first, null);
  const both = look({ robots: parseRobots("User-agent: *\nDisallow: /salon"), page: page('<meta name="robots" content="noindex">') });
  assert.equal(both.first.name, "Lue");
  assert.match(both.first.why, /noindex n'est donc jamais lu/);
  assert.equal(look({ header: "noindex" }).first.name, "Autorisée");
  assert.equal(look({ page: page('<link rel="canonical" href="https://exemple.fr/">') }).first.name, "Choisie");
  assert.equal(look({ page: page('<link rel="canonical" href="/a"><link rel="canonical" href="/b">') }).first.name, "Choisie");
  assert.equal(look({ status: 404, page: null }).first.name, "Lue");
  assert.equal(look({ robots: { groups: [], failed: 503 } }).first.name, "Lue");
});
test("un refus adressé à ce programme ne prouve rien pour Google", () => {
  const refused = look({ status: 403, page: null });
  assert.equal(refused.first, null);
  assert.equal(refused.doors[0].state, "à vérifier");
});
test("une page presque vide est signalée sans être condamnée", () => {
  const empty = look({ page: page(`<link rel="canonical" href="${at}">`, '<div id="root"></div>') });
  assert.equal(empty.first, null);
  assert.equal(empty.doors.at(-1).name, "Gardée");
});
test("suit les redirections, voit la boucle et la chaîne trop longue", async () => {
  const site = (map) => async (url) => {
    const to = map(new URL(url).pathname);
    return { status: to ? 301 : 200, headers: new Headers(to ? { location: to } : {}), body: "" };
  };
  const end = await walk("https://a.fr/1", site((p) => ({ "/1": "/2", "/2": "https://b.fr/3" })[p]));
  assert.equal(end.url, "https://b.fr/3");
  assert.equal(end.hops.length, 2);
  assert.match((await walk("https://a.fr/1", site((p) => (p === "/1" ? "/2" : "/1")))).stuck, /en rond/);
  assert.match((await walk("https://a.fr/1", site((p) => `/${Number(p.slice(1)) + 1}`))).stuck, /Plus de 10/);
});
