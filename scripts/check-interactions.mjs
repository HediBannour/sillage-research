#!/usr/bin/env node
/** Comportements vérifiés dans un navigateur, sur la page isolée de chaque composant (serveur de dev lancé). */
import { clip } from "./browser.mjs";
import { focused, has, lands, report, scene, until } from "./scene.mjs";

const WORST = "la plus forte chute";

await Promise.all([
  scene("tool-call-card", async (page, expect) => {
    const second = page.locator("article").nth(1).getByRole("button").first();
    expect("fermée au départ", (await second.getAttribute("aria-expanded")) === "false");
    await second.focus();
    await page.keyboard.press("Enter");
    expect("Entrée ouvre", (await has(page, "CMD-20418")) && (await second.getAttribute("aria-expanded")) === "true");
  }, { query: "?defaultOpen=false" }),
  scene("tool-call-card", async (page, expect) => {
    expect("erreur visible sans ouvrir", await page.getByRole("alert").isVisible());
    await page.getByRole("button", { name: "Relancer" }).click();
    await page.waitForTimeout(500);
    expect("relance : état en cours et chronomètre", /En cours\s*[\d,]+ s/.test(await page.locator("article").nth(1).innerText()));
    const place = () => page.getByText("En cours", { exact: true }).evaluate((el) => el.getBoundingClientRect().left);
    const from = await place();
    await page.waitForTimeout(900);
    expect("le mot ne saute pas quand le temps passe", Math.abs((await place()) - from) < 1, `${from} puis ${await place()}`);
  }, { query: "?status=error&defaultOpen=false" }),

  scene("approval-card", async (page, expect) => {
    const button = page.getByRole("button", { name: /Maintenir|Appuyer encore/ });
    const box = await button.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.dblclick(box.x + 20, box.y + 20);
    await page.waitForTimeout(600);
    expect("un double-clic n'approuve pas", await button.isVisible());
    // La première pression courte a préparé la seconde : on attend qu'elle soit oubliée.
    await page.getByRole("button", { name: /Maintenir/ }).waitFor({ timeout: 6000 });
    await page.mouse.down();
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(800);
    expect("relâcher trop tôt n'approuve pas", await button.isVisible());
    await page.mouse.down();
    await page.waitForTimeout(900);
    await page.mouse.up();
    expect("appui maintenu approuve", await has(page, "Approuvé"));
  }),
  scene("approval-card", async (page, expect) => {
    expect("aucun bouton n'a le focus d'office", (await page.evaluate(() => document.activeElement === document.body)));
    await page.getByRole("button", { name: /Maintenir/ }).focus();
    await page.keyboard.press("Enter");
    expect("clavier : première activation demande confirmation", await has(page, "Appuyer encore"));
    await page.keyboard.press("Enter");
    await page.waitForTimeout(550);
    expect("clavier : deux appuis coup sur coup ne valent pas accord", await page.getByRole("button", { name: /Appuyer encore/ }).isVisible());
    await page.keyboard.press("Enter");
    expect("clavier : un second appui distinct approuve", await has(page, "Approuvé"));
  }),
  scene("approval-card", async (page, expect) => {
    await page.getByRole("button", { name: "Refuser" }).click();
    expect("le champ de raison reçoit le focus", await page.evaluate(() => document.activeElement?.tagName === "INPUT"));
    await page.keyboard.type("Archiver au lieu de supprimer");
    await page.keyboard.press("Enter");
    expect("la raison est transmise", await has(page, "Archiver au lieu de supprimer"));
  }),

  scene("agent-tree", async (page, expect) => {
    await page.getByRole("button", { name: "Voir" }).click();
    await page.waitForTimeout(150);
    expect("« Voir » place le focus sur l'agent bloqué", ...(await lands(page, "Migration")));
    await page.keyboard.press("Home");
    await page.waitForTimeout(80);
    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(80);
    expect("flèche gauche replie la racine", (await page.getByRole("treeitem").count()) === 1);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(80);
    expect("flèche bas suit l'arbre", ...(await lands(page, "Relecture")));
    await page.keyboard.press("Enter");
    expect("Entrée sélectionne", (await page.locator('[aria-selected="true"]').innerText()).startsWith("Relecture"));
  }),

  scene("trace-waterfall", async (page, expect) => {
    const dimmed = () => page.locator(".opacity-20").count();
    expect("le chemin critique estompe les étapes parallèles", (await dimmed()) === 3, await dimmed());
    await page.getByRole("checkbox").uncheck();
    expect("décoché : plus rien d'estompé", (await dimmed()) === 0);
    await page.getByRole("treeitem").nth(3).click();
    expect("clic : le détail s'affiche", await has(page, "Une seule requête suffirait"));
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(80);
    expect("flèche bas déplace le focus", (await page.evaluate(() => document.activeElement?.getAttribute("data-id"))) === "similar");
  }),

  scene("streaming-citation", async (page, expect) => {
    const early = await page.locator("[aria-busy=true]").first().innerText();
    expect("aucun marqueur brut pendant le flux", !early.includes("[["), early);
    await page.getByRole("button", { name: "Réécrire la réponse" }).and(page.locator(":enabled")).waitFor({ timeout: 8000 });
    const all = await page.locator("[aria-busy=false]").first().innerText();
    expect("aucun marqueur brut à la fin", !all.includes("[["));
    await page.getByRole("button", { name: "Source 2" }).focus();
    await page.waitForTimeout(300);
    expect("au focus, la carte de source s'ouvre", await has(page, "enlevé gratuitement sous 3 jours"));
    expect("la phrase soutenue s'éclaire", (await page.locator(".bg-note").count()) === 1);
    expect("phrase sans source signalée", (await page.getByTitle("Phrase sans source").count()) === 1);
  }),

  scene("cohort-retention-chart", async (page, expect) => {
    await page.locator('[data-cell="0-0"]').focus();
    for (const key of ["ArrowDown", "ArrowRight", "ArrowRight"]) await page.keyboard.press(key);
    expect("lecture au clavier en phrase", await has(page, "Juin, mois 2 : 55 %, soit 147 sur 268"));
    // 0 : 100 ; 7e mois : seule mesure inachevée, donc absente de la moyenne.
    expect("mois inachevé hors moyenne", (await page.locator("tfoot td").count()) === 7, await page.locator("tfoot td").count());
  }),
  scene("delta-bar-chart", async (page, expect) => {
    const first = await page.locator("li").first().innerText();
    expect("trié par ampleur", first.startsWith("Recherche"));
    expect("sous le seuil : stable", (await page.locator("li").last().innerText()).includes("stable"));
  }),

  scene("fluid-segmented-control", async (page, expect) => {
    const radios = page.getByRole("radio");
    await radios.nth(1).focus();
    await page.keyboard.press("ArrowRight");
    expect("l'option désactivée est sautée", (await radios.nth(3).getAttribute("aria-checked")) === "true");
    await page.keyboard.press("ArrowRight");
    expect("les flèches bouclent", (await radios.nth(0).getAttribute("aria-checked")) === "true");
    await page.waitForTimeout(500);
    const a = await radios.nth(0).boundingBox();
    const d = await radios.nth(3).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + 10);
    await page.mouse.down();
    await page.mouse.move(d.x + d.width / 2, d.y + 10, { steps: 8 });
    await page.mouse.up();
    expect("le glissement choisit la cible", (await radios.nth(3).getAttribute("aria-checked")) === "true");
  }, { query: "?disabled=true" }),

  scene("command-palette", async (page, expect) => {
    await page.getByRole("button", { name: "Ouvrir la palette" }).click();
    await page.keyboard.type("impaye");
    expect("synonyme sans accent", (await page.getByRole("option").first().innerText()).startsWith("Relancer un client"));
    await page.getByRole("combobox").fill("gl");
    expect("initiales", (await page.getByRole("option").first().innerText()).includes("grand livre"), await page.getByRole("option").first().innerText());
    await page.getByRole("combobox").fill("zzz");
    expect("vide : message utile", await has(page, "Rien pour « zzz »"));
    await page.getByRole("combobox").fill("fact");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(250);
    expect("Entrée lance et ferme", (await has(page, "Lancé : Créer une facture")) && (await page.locator("dialog[open]").count()) === 0);
    await page.getByRole("button", { name: "Ouvrir la palette" }).click();
    await page.keyboard.press("ArrowUp");
    expect("flèche haut boucle vers la fin", (await page.locator('[aria-selected="true"]').innerText()).startsWith("Réglages"));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    expect("Échap ferme et rend le focus", ...(await lands(page, "Ouvrir la palette")));
  }),

  scene("copy-agent-prompt-button", async (page, expect) => {
    await page.getByRole("button", { name: /Copier/ }).first().click();
    await page.waitForTimeout(200);
    expect("confirmation affichée", await has(page, "Prompt copié"));
    const text = await clip(page);
    expect("le presse-papiers contient le prompt entier", text.includes("filtre de période") && text.includes("FluidSegmentedControl") && text.includes("adresse de la page"));
  }, { permissions: ["clipboard-read", "clipboard-write"] }),
  scene("copy-agent-prompt-button", async (page, expect) => {
    await page.getByRole("button", { name: /Copier/ }).first().click();
    await page.waitForTimeout(300);
    expect("refus : le texte s'ouvre, déjà sélectionné", (await page.evaluate(() => String(getSelection()).length)) > 100);
    expect("refus : consigne de copie manuelle", await page.getByRole("alert").isVisible());
  }, { init: () => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("refus")) } }) }),

  scene("magnetic-dropzone", async (page, expect) => {
    const drag = (type, target, x, y, mime) =>
      page.evaluate(([type, target, x, y, mime]) => {
        const data = new DataTransfer();
        data.items.add(new File([new Uint8Array(400_000)], mime === "application/zip" ? "archive.zip" : "contrat.pdf", { type: mime }));
        const el = target === "zone" ? document.querySelector(".rounded-panel") : document.body;
        el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: data }));
      }, [type, target, x, y, mime]);
    await drag("dragenter", "body", 40, 40, "application/zip");
    await page.waitForTimeout(50);
    expect("type refusé signalé avant le lâcher", await has(page, "n’est pas accepté"));
    await drag("drop", "body", 40, 40, "application/zip");
    await drag("dragenter", "body", 40, 40, "application/pdf");
    await drag("dragover", "body", 300, 100, "application/pdf");
    await page.waitForTimeout(50);
    expect("réagit dès l'entrée dans la fenêtre", await has(page, "Déposer le fichier"));
    const lean = await page.evaluate(() => parseFloat(document.querySelector('[style*="--pull-x"]').style.getPropertyValue("--pull-x")));
    expect("penche vers le fichier (à gauche)", lean < -0.5, lean);
    await drag("drop", "zone", 450, 300, "application/pdf");
    await page.waitForTimeout(200);
    expect("le fichier apparaît avec sa progression", (await has(page, "contrat.pdf")) && (await page.getByRole("progressbar").count()) === 1);
    await page.getByRole("button", { name: /Envoyé|Retirer contrat/ }).waitFor({ timeout: 6000 });
    expect("envoi terminé", await has(page, "Envoyé"));
    await page.locator('input[type="file"]').setInputFiles({ name: "lourd.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(11_000_000) });
    expect("fichier trop lourd expliqué", await has(page, "Trop lourd : 10 Mo au plus"));
  }),

  scene("relief-globe", async (page, expect) => {
    const globe = page.getByRole("group", { name: "Accès rapides" });
    const point = (name) => globe.getByRole("button", { name });
    const at = (name) => point(name).evaluate((e) => {
      const [a, b] = [e.firstElementChild.getBoundingClientRect(), e.closest('[role="group"]').getBoundingClientRect()];
      return Math.round(a.x + a.width / 2 - b.x - b.width / 2);
    });
    await until(() => page.locator("canvas").count(), (n) => n === 1);
    expect("chaque point est un vrai bouton nommé", (await globe.getByRole("button").count()) === 8);
    const box = await globe.boundingBox();
    const start = await at("Traces");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    const pulled = await until(() => at("Traces"), (x) => x < start - 50);
    expect("glisser fait tourner le globe", pulled < start - 50, `${start} puis ${pulled}`);
    await page.keyboard.press("Tab");
    await point("Journal").focus();
    const centred = await until(() => at("Journal"), (x) => Math.abs(x) < 12, 8000);
    expect("au clavier, le point visé vient de face", Math.abs(centred) < 12, centred);
    await page.waitForTimeout(900);
    expect("et il y reste, même après un lancer", Math.abs(await at("Journal")) < 12, await at("Journal"));
    expect("et son nom se lit", (await point("Journal").locator("span").nth(2).evaluate((e) => getComputedStyle(e).opacity)) === "1");
  }, { query: "?spin=0" }),
  scene("relief-globe", async (page, expect) => {
    const point = page.getByRole("button", { name: "Journal" });
    const x = async () => (await point.locator("span").first().boundingBox()).x;
    await page.keyboard.press("Tab");
    await point.focus();
    const moved = async (from, ms) => (await page.waitForTimeout(ms), Math.abs((await x()) - from));
    // Sans carte graphique, le globe met plusieurs secondes à venir de face : on attend qu'il se pose, puis qu'il le reste.
    await until(async () => moved(await x(), 600), (d) => d === 0, 12000);
    const before = await x();
    const held = await moved(before, 900);
    await point.evaluate((e) => e.blur());
    const freed = await until(() => moved(before, 100), (d) => d > 8, 6000);
    expect("le point choisi au clavier arrête la rotation, qui reprend ensuite", held < 1 && freed > 8, `${held.toFixed(1)} puis ${freed.toFixed(1)}`);
  }, { query: "?spin=12" }),
  scene("relief-globe", async (page, expect) => {
    const globe = page.getByRole("group", { name: "Accès rapides" });
    const point = globe.getByRole("button", { name: "Journal" });
    await page.keyboard.press("Tab");
    await point.focus();
    const [a, b] = [await point.locator("span").first().boundingBox(), await globe.boundingBox()];
    const gap = Math.round(a.x + a.width / 2 - b.x - b.width / 2);
    expect("sans WebGL, le point visé vient quand même de face", (await page.locator("canvas").count()) === 0 && Math.abs(gap) < 12, gap);
  }, { query: "?spin=0&sans=webgl", init: () => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === "webgl2" ? null : get.call(this, kind, ...rest); };
  } }),
  // Carte graphique trop lente, simulée : chaque image attend en proportion de ses pixels. Le vrai dessin est retiré : seule la lenteur voulue compte, sur toute machine.
  scene("relief-globe", async (page, expect) => {
    const width = () => page.locator("canvas").evaluate((c) => c.width / c.getBoundingClientRect().width);
    await page.locator("canvas").waitFor();
    const start = await width();
    const end = await until(width, (w) => w <= 0.51, 12000);
    expect("sur une machine lente, la résolution baisse de moitié", start > 0.99 && Math.abs(end - 0.5) < 0.01, `${start.toFixed(2)} puis ${end.toFixed(2)}`);
    await page.waitForTimeout(2500);
    expect("et pas davantage", Math.abs((await width()) - 0.5) < 0.01, await width());
  }, { query: "?spin=20&lente=image", init: () => {
    WebGL2RenderingContext.prototype.drawArrays = () => {};
    const raf = window.requestAnimationFrame.bind(window);
    const part = () => {
      const canvas = document.querySelector("canvas");
      return canvas ? canvas.width / canvas.getBoundingClientRect().width : 1;
    };
    window.requestAnimationFrame = (cb) => raf((t) => setTimeout(() => raf(cb), 90 * part() ** 2, t));
  } }),
  // La même attente, quelle que soit la taille de l'image : la lenteur vient d'ailleurs.
  scene("relief-globe", async (page, expect) => {
    const width = () => page.locator("canvas").evaluate((c) => c.width / c.getBoundingClientRect().width);
    await page.locator("canvas").waitFor();
    const low = await until(width, (w) => w <= 0.51, 12000);
    const end = await until(width, (w) => w > 0.99, 8000);
    expect("quand baisser la résolution n'accélère rien, l'image redevient nette", Math.abs(low - 0.5) < 0.01 && end > 0.99, `${low.toFixed(2)} puis ${end.toFixed(2)}`);
    await page.waitForTimeout(2500);
    expect("et elle le reste", (await width()) > 0.99, await width());
  }, { query: "?spin=20&lente=ailleurs", init: () => {
    WebGL2RenderingContext.prototype.drawArrays = () => {};
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => setTimeout(() => raf(cb), 60, t));
  } }),
  scene("voice-sonar", async (page, expect) => {
    expect("l'état est annoncé", (await page.getByRole("status").first().innerText()) === "Vous écoute");
    // Une seconde de voix : l'image doit changer d'un instant à l'autre.
    const shot = async () => (await page.locator("canvas").first().screenshot()).toString("base64");
    await page.locator("canvas").first().waitFor();
    const first = await shot();
    expect("les ondes bougent avec la voix", (await until(shot, (s) => s !== first, 4000)) !== first);
    expect("le micro n'est ouvert que sur demande", await page.evaluate(() => window.__asked === undefined));
    await page.getByRole("button", { name: "Essayer avec mon micro" }).click();
    expect("micro refusé : c'est dit, et la scène continue", await until(() => has(page, "Micro refusé"), Boolean));
  }, { query: "?state=listening", init: () => {
    navigator.mediaDevices.getUserMedia = () => {
      window.__asked = true;
      return Promise.reject(new DOMException("refusé", "NotAllowedError"));
    };
  } }),
  scene("wave-transition", async (page, expect) => {
    const send = page.getByRole("button", { name: "Envoyer le virement" });
    await send.focus();
    // Relevé à chaque image : la nouvelle vue ne doit jamais se montrer entière avant la fin.
    await page.evaluate(() => {
      window.__clips = [];
      const look = () => {
        if (document.querySelector("[inert]")) window.__clips.push(document.querySelector("[inert] + div")?.style.clipPath.slice(0, 7) ?? "");
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.keyboard.press("Enter");
    await until(() => page.evaluate(() => window.__clips.includes("polygon")), Boolean);
    const during = await page.evaluate(() => ({
      inert: document.querySelector("[inert]")?.textContent.includes("Facture 2026-118") ?? false,
      clips: [...new Set(window.__clips)],
    }));
    expect("pendant la vague, l'ancienne vue est inerte", during.inert);
    expect("la nouvelle vue est découpée par le front dès la première image", during.clips.includes("polygon") && !during.clips.includes(""), during.clips.join(", "));
    expect("ensuite, l'ancienne vue est retirée", await until(() => page.locator("[inert]").count(), (n) => n === 0, 6000) === 0 && (await send.count()) === 0);
    expect("le focus passe à la nouvelle vue", (await focused(page)).startsWith("Virement envoyé"), await focused(page));
    await page.keyboard.press("Tab");
    expect("Tab mène au bouton suivant", (await focused(page)) === "Faire un autre virement", await focused(page));
    expect("aucun canvas ne reste", (await until(() => page.locator("canvas").count(), (n) => n === 0)) === 0);
  }, { query: "?duration=2400" }),
  scene("wave-transition", async (page, expect) => {
    await page.getByRole("button", { name: "Envoyer le virement" }).click();
    await page.waitForTimeout(60);
    expect("mouvement réduit : le changement est immédiat", (await page.locator("canvas, [inert]").count()) === 0 && (await has(page, "Virement envoyé")));
  }, { query: "?motion=reduce&duration=2400" }),
  scene("skeleton-resolve", async (page, expect) => {
    const peak = await page.evaluate(async () => {
      [...document.querySelectorAll("button")].find((b) => b.textContent.includes("rapide")).click();
      let max = 0;
      const end = performance.now() + 600;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        max = Math.max(max, +getComputedStyle(document.querySelector("[data-skeleton]")).opacity);
      }
      return max;
    });
    expect("réponse rapide : le squelette n'apparaît pas", peak < 0.35, peak);
  }, { kind: "transitions" }),

  // Au chargement, la sélection est déjà à sa place : relevée à chaque image depuis le montage.
  scene("fluid-segmented-control", async (page, expect) => {
    const seen = await until(() => page.evaluate(() => window.__edges), (all) => all.length > 5);
    const places = seen.map(parseFloat);
    // Quelques pixels d'écart sont admis : la police du texte arrive après la première image.
    expect("la première position s'affiche sans glisser", places.length > 0 && Math.max(...places) - Math.min(...places) < 6, [...new Set(seen)].slice(0, 4).join(" | "));
    const moving = await page.evaluate(async () => {
      const el = document.querySelector('[role="radiogroup"]');
      [...el.querySelectorAll('[role="radio"]')].at(-1).click();
      const list = [];
      for (let i = 0; i < 12; i++) {
        await new Promise(requestAnimationFrame);
        list.push(getComputedStyle(el).getPropertyValue("--seg-start"));
      }
      return new Set(list).size;
    });
    expect("un choix, lui, glisse", moving > 2, moving);
  }, {
    init: () => {
      window.__edges = [];
      const look = () => {
        const el = document.querySelector('[role="radiogroup"]');
        const copy = el?.querySelector('[aria-hidden="true"]');
        if (copy && getComputedStyle(copy).visibility === "visible") window.__edges.push(getComputedStyle(el).getPropertyValue("--seg-start"));
        if (window.__edges.length < 30) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    },
  }),
  scene("plan-card", async (page, expect) => {
    const titles = () => page.locator("[data-step]").evaluateAll((rows) => rows.map((r) => r.dataset.step).join());
    const handle = page.getByRole("button", { name: /^Déplacer/ });
    await handle.first().focus();
    await page.keyboard.press("ArrowDown");
    expect("flèche bas descend l'étape", (await titles()) === "column,read,fill,switch,tests", await titles());
    expect("et l'annonce", /Lire le schéma actuel.*2/.test(await page.getByRole("status").innerText()), await page.getByRole("status").innerText());
    expect("le focus suit la poignée", ((await page.evaluate(() => document.activeElement.getAttribute("aria-label"))) ?? "").includes("Lire le schéma"));
    // On vise une ligne une fois posée : elle glisse encore du geste précédent.
    const settled = () => until(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect.target.matches("[data-step]")).length), (n) => n === 0);
    await settled();
    const [from, to] = [await handle.nth(4).boundingBox(), await page.locator("[data-step]").first().boundingBox()];
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2, to.y + 4, { steps: 24 });
    await page.mouse.up();
    expect("la souris remonte l'étape en tête", (await titles()).startsWith("tests,"), await titles());
    // Un geste vif, relâché au-delà de la liste.
    const end = await page.locator("[data-step]").last().boundingBox();
    for (const [nth, y, way, wanted] of [[0, end.y + end.height + 60, "bas", /,tests$/], [4, to.y - 60, "haut", /^tests,/]]) {
      await settled();
      const grip = await handle.nth(nth).boundingBox();
      await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
      await page.mouse.down();
      await page.mouse.move(grip.x + grip.width / 2, y, { steps: 2 });
      await page.mouse.up();
      expect(`un geste vif vers le ${way} va jusqu'au bout`, wanted.test(await until(titles, (t) => wanted.test(t), 600)), await titles());
    }
    await page.getByRole("button", { name: /^Retirer/ }).nth(1).click();
    expect("retirer une étape", (await page.locator("[data-step]").count()) === 4);
    await page.waitForTimeout(60);
    expect("le focus reste dans la liste", await page.evaluate(() => document.activeElement?.hasAttribute("data-remove")));
    await page.getByRole("button", { name: /Rétablir|Revenir/ }).click();
    expect("le plan d'origine revient", (await titles()) === "read,column,fill,switch,tests", await titles());
    await page.getByRole("button", { name: /^Lire le schéma actuel/ }).click();
    await page.keyboard.press("Control+a");
    await page.keyboard.type("Lire le schéma et ses index");
    await page.keyboard.press("Enter");
    expect("une étape se réécrit sur place", await has(page, "Lire le schéma et ses index"));
  }),
  scene("agent-composer", async (page, expect) => {
    const field = page.getByRole("textbox", { name: "Message à l’agent" });
    await field.fill("");
    await field.press("End");
    await page.keyboard.type("Relis @sch");
    expect("@ propose les pièces", (await page.getByRole("option").first().innerText()).startsWith("schema.sql"));
    await page.keyboard.press("Enter");
    expect("Entrée joint la pièce au lieu d'envoyer", await page.getByRole("button", { name: /Retirer.*schema\.sql/ }).isVisible());
    expect("la mention quitte le texte", (await field.inputValue()).trim() === "Relis", await field.inputValue());
    await page.getByRole("button", { name: "Joindre" }).click();
    await page.waitForTimeout(60);
    await page.keyboard.type("late");
    await page.keyboard.press("Enter");
    expect("le bouton Joindre mène à la même liste", await page.getByRole("button", { name: /Retirer.*late\.ts/ }).isVisible());
    await page.getByRole("button", { name: "Envoyer" }).click();
    expect("envoyé : le champ est vide, l'agent travaille", (await field.inputValue()) === "" && (await page.getByRole("button", { name: "Arrêter l’agent" }).isVisible()));
    await field.fill("Et ajoute un test.");
    await page.keyboard.press("Enter");
    expect("pendant le travail, le message se met en file", (await page.getByRole("list", { name: "En file" }).innerText()).includes("Et ajoute un test."));
  }, { query: "?joined=0&used=0" }),
  scene("agent-composer", async (page, expect) => {
    expect("fenêtre dépassée : c'est dit, et l'envoi est fermé", (await has(page, "Le contexte dépasse la mémoire du modèle")) && (await page.getByRole("button", { name: "Envoyer" }).isDisabled()));
    await page.getByRole("button", { name: /Retirer.*export-2025/ }).click();
    expect("retirer la pièce lourde rouvre l'envoi", await page.getByRole("button", { name: "Envoyer" }).isEnabled());
  }, { query: "?joined=3&used=90000" }),

  scene("otp-input", async (page, expect) => {
    const field = page.getByRole("textbox", { name: "Code reçu par SMS" });
    await field.focus();
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text", "Votre code est 111 222. Il expire dans 10 min.");
      document.activeElement.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
    });
    expect("un message entier collé remplit les cases", (await field.inputValue()) === "111222", await field.inputValue());
    expect("code faux : dit et sélectionné", (await until(() => has(page, "n’est pas le bon"), Boolean)) && (await field.evaluate((e) => e.selectionStart === 0 && e.selectionEnd === 6)));
    await page.keyboard.type("482913");
    expect("la frappe suivante remplace le code, qui est accepté", await until(() => has(page, "Code accepté"), Boolean));
    expect("accepté : le champ se ferme", (await field.getAttribute("readonly")) !== null);
  }),
  scene("toast-stack", async (page, expect) => {
    const region = page.getByRole("region", { name: "Notifications" });
    const live = () => region.locator("li:not([inert])").count();
    expect("fermée : seul le message du dessus se touche", (await live()) === 1, await live());
    await region.hover();
    expect("ouverte : tous les messages se touchent", (await until(live, (n) => n === 3)) === 3, await live());
    const tops = await until(() => region.locator("li").evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).map((b) => [b.top, b.bottom])), (all) => all.every(([, bottom], i) => i === 0 || bottom <= all[i - 1][0] + 1));
    expect("ouverte : aucun ne recouvre l'autre", tops.every(([, bottom], i) => i === 0 || bottom <= tops[i - 1][0] + 1), JSON.stringify(tops));
    await region.getByRole("button", { name: /^Fermer/ }).first().focus();
    await page.keyboard.press("Escape");
    expect("Échap ferme le message visé", (await until(() => region.locator("li").count(), (n) => n === 2)) === 2);
    expect("le focus passe au message suivant", await until(() => page.evaluate(() => document.activeElement?.closest("li") !== null), Boolean));
  }, { query: "?position=bottom-center" }),
  scene("morphing-tabs", async (page, expect) => {
    const tabs = page.getByRole("tab");
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    expect("flèche droite ouvre l'onglet suivant", (await tabs.nth(1).getAttribute("aria-selected")) === "true" && (await has(page, "Total hors taxes")));
    await page.keyboard.press("End");
    expect("Fin mène au dernier", (await focused(page)) === "Notes internes");
    await page.keyboard.press("ArrowRight");
    expect("puis la boucle reprend au premier", (await focused(page)) === "Suivi");
    expect("le panneau porte le nom de l'onglet", await page.getByRole("tabpanel", { name: "Suivi" }).isVisible());
  }),
  scene("interactive-card", async (page, expect) => {
    const card = page.getByRole("button");
    await card.focus();
    const before = await card.getAttribute("aria-pressed");
    await page.keyboard.press("Enter");
    expect("Entrée retourne la carte, et c'est annoncé", (await until(() => card.getAttribute("aria-pressed"), (v) => v !== before)) !== before, before);
    await page.waitForTimeout(900);
    const facing = await page.evaluate(() => {
      const [x, y] = [innerWidth / 2, innerHeight / 2];
      return document.elementsFromPoint(x, y).some((el) => el.textContent?.includes("Dix emprunts"));
    });
    expect("le verso est devant", facing);
  }),
  scene("presence-stack", async (page, expect) => {
    const names = await page.getByRole("listitem").evaluateAll((all) => all.map((li) => li.getAttribute("aria-label")));
    expect("les personnes au-delà de la quatrième sont nommées", names.at(-1) === "Et Samir Haddad, Nadia Benali", names.at(-1));
    await page.getByRole("listitem").first().focus();
    expect("au focus, on lit qui c'est et ce qu'elle fait", await until(() => page.getByText("modifie le titre").evaluate((el) => getComputedStyle(el.parentElement).opacity), (o) => o === "1") === "1");
    expect("la date d'enregistrement s'annonce", (await page.getByRole("status").innerText()).startsWith("Enregistré"));
  }),
  scene("presence-stack", async (page, expect) => {
    const state = page.getByRole("status");
    expect("un échec se dit", (await state.innerText()) === "Pas enregistré", await state.innerText());
    await page.getByRole("button", { name: "Réessayer" }).click();
    const after = await until(() => state.innerText(), (t) => t.startsWith("Enregistré"));
    expect("on relance d'ici", after.startsWith("Enregistré") && (await page.getByRole("button", { name: "Réessayer" }).count()) === 0, after);
  }, { query: "?sync=failed" }),
  scene("sparkline-metric", async (page, expect) => {
    const plot = page.getByRole("slider");
    await plot.focus();
    await page.keyboard.press("Home");
    const first = await plot.getAttribute("aria-valuetext");
    await page.keyboard.press("ArrowRight");
    const second = await plot.getAttribute("aria-valuetext");
    expect("la courbe se lit point par point au clavier", /1 novembre/.test(first ?? "") && /2 novembre/.test(second ?? ""), `${first} puis ${second}`);
  }),
  scene("funnel-chart", async (page, expect) => {
    const read = () => page.locator("ol").innerText();
    expect("la pire étape est nommée", (await read()).split(/(?=Ajoute au panier)/)[1]?.includes(WORST));
    const before = await read();
    await page.getByText("le départ").click();
    expect("la base change les pourcentages", (await read()) !== before);
  }),
  scene("bot-avatars", async (page, expect) => {
    const face = page.locator("[data-bot]").first();
    const pose = () => face.evaluate((e) => e.getAttribute("style") ?? e.outerHTML.slice(0, 400));
    const box = await face.boundingBox();
    await page.mouse.move(box.x - 200, box.y);
    await page.waitForTimeout(120);
    const left = await pose();
    await page.mouse.move(box.x + 400, box.y + 200);
    await page.waitForTimeout(120);
    expect("le regard suit le pointeur", (await pose()) !== left, left);
  }),
  scene("voice-glow", async (page, expect) => {
    expect("le micro n'est ouvert que sur demande", await page.evaluate(() => window.__asked === undefined));
    await page.getByRole("button", { name: /micro/i }).first().click();
    expect("micro refusé : c'est dit", await until(() => has(page, "Micro refusé"), Boolean));
  }, { query: "?simulate=true", init: () => {
    navigator.mediaDevices.getUserMedia = () => {
      window.__asked = true;
      return Promise.reject(new DOMException("refusé", "NotAllowedError"));
    };
  } }),
]);

await report("comportements conformes");
