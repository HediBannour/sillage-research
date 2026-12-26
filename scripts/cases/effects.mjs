import assert from "node:assert/strict";

/** Lumière totale d'un dessin : ce qu'il montre vraiment, pas ce qu'il annonce. */
const ink = (page, host) =>
  page.locator(`${host} canvas`).first().evaluate((source) => {
    const copy = new OffscreenCanvas(source.width, source.height);
    const pen = copy.getContext("2d");
    pen.drawImage(source, 0, 0);
    const { data } = pen.getImageData(0, 0, copy.width, copy.height);
    let lit = 0;
    let light = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 8) continue;
      lit += 1;
      light += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    return { lit, light: lit ? light / lit : 0 };
  });

/** Un appareil sans carte graphique, ou un navigateur qui la refuse. */
const flat = () => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    return kind.startsWith("webgl") ? null : get.call(this, kind, ...rest);
  };
};

export const cases = [
  ["Fonds : posé avec « absolute inset-0 », chaque effet remplit son parent", "backdrops", async ({ page }) => {
    const boxes = await page.locator("[data-backdrop]").evaluateAll((all) => all.map((host) => [host.dataset.backdrop, host.firstElementChild.offsetWidth === host.clientWidth && host.firstElementChild.offsetHeight === host.clientHeight]));
    assert.ok(boxes.length > 9);
    assert.deepEqual(boxes.filter(([, full]) => !full).map(([name]) => name), []);
  }, { quiet: ["Failed to load resource"] }],
  ["Fonds : sans WebGL, chacun garde un dessin fixe", "backdrops", async ({ page }) => {
    const drawn = (el) => el.matches("svg, img, canvas") || [getComputedStyle(el).backgroundImage, getComputedStyle(el).maskImage].some((image) => image !== "none") || el.textContent.trim() !== "";
    const empty = await page.locator("[data-backdrop]").evaluateAll((all, test) => {
      const shows = new Function(`return ${test}`)();
      return all.filter((host) => ![...host.querySelectorAll("*")].some(shows)).map((host) => host.dataset.backdrop);
    }, drawn.toString());
    assert.deepEqual(empty, []);
  }, { quiet: ["Failed to load resource"], init: flat }],
  ["Modèle 3D : sans WebGL, il dit la vraie raison et ne télécharge rien", "model", async ({ page, soon }) => {
    await soon(async () => assert.match(await page.locator("#scene").innerText(), /n’affiche pas la 3D/));
    assert.equal(await page.getByRole("button").count(), 0);
    assert.equal(await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => /three|GLTF|DRACO/i.test(r.name)).length), 0);
  }, { init: flat }],
  ["Modèle 3D : un fichier absent se dit, et se retente", "model", async ({ page, soon }) => {
    await soon(async () => assert.match(await page.getByRole("alert").innerText(), /pas pu être chargé/), 9000);
    assert.equal(await page.getByRole("button", { name: "Réessayer" }).count(), 1);
  }, { quiet: ["Failed to load resource", "404", "GPU stall"] }],
  ["Voile de grain : il laisse passer les clics, et se fait oublier des lecteurs d'écran", "veil", async ({ page, told }) => {
    await page.getByRole("button", { name: "Sous le grain" }).click();
    assert.deepEqual(await told(), ["cliqué"]);
    assert.ok(await page.locator("#scene [aria-hidden=true]").count() > 0);
  }],
  ["Voile de grain : plus de contraste demandé, plus de grain", "veil", async ({ page }) => {
    const shown = await page.locator("#scene [aria-hidden=true]").evaluateAll((all) => all.filter((el) => el.checkVisibility({ checkOpacity: true })).length);
    assert.equal(shown, 0);
  }, { contrast: "more" }],
  ["Faisceau : une valeur impossible puis une vraie, il s'allume", "beam", async ({ page, wait }) => {
    await page.click("#half");
    await wait(1800);
    assert.ok((await ink(page, "#stage")).lit > 40);
  }],
  ["Vague : en mouvement réduit, la fin n'est annoncée qu'une fois", "wave", async ({ page, wait, value }) => {
    await page.click("#change");
    await wait(1200);
    assert.equal(await value(), "1");
  }, { reducedMotion: "reduce" }],
  ["Vague : la fin n'est annoncée qu'une fois", "wave", async ({ page, wait, value }) => {
    await page.click("#change");
    await wait(3000);
    assert.equal(await value(), "1");
  }],
  ["Lueur : un flux sans piste de son ne plante pas", "glow", async ({ page }) => assert.equal(await page.locator("#scene canvas").count(), 1)],
  ["Sonar : un flux sans piste de son ne plante pas", "sonar", async ({ page }) => assert.ok((await page.locator("#scene").innerHTML()).length > 40)],
  ["Anneaux : un avancement impossible ne s'écrit pas", "rings", async ({ page, text }) => {
    assert.match(await text(), /Import/);
    assert.doesNotMatch(await page.locator("#scene").innerHTML(), /NaN/);
  }],
  ["Mosaïque : une image absente se dit", "mosaic", async ({ page, wait }) => {
    await wait(800);
    assert.match(await page.locator("#scene").innerText(), /Image indisponible/);
  }, { quiet: ["Failed to load resource"] }],
  ["Points : un changement de thème sans transition les recolore", "dots", async ({ page, wait }) => {
    await page.waitForFunction(() => (document.querySelector("#stage canvas")?.width ?? 0) > 0);
    await wait(900);
    const dark = await ink(page, "#stage");
    // Les bibliothèques de thème coupent les transitions le temps du changement.
    await page.evaluate(() => {
      const cut = document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "*,*::before,*::after{transition:none!important}" }));
      document.documentElement.dataset.mode = "light";
      void getComputedStyle(document.body).color;
      setTimeout(() => cut.remove(), 1);
    });
    await wait(1200);
    const light = await ink(page, "#stage");
    assert.ok(dark.light - light.light > 40, `clarté des points : ${Math.round(dark.light)} puis ${Math.round(light.light)}`);
  }],
  ["Globe : le contexte 3D perdu puis rendu, il se redessine", "globe", async ({ page, wait }) => {
    await page.waitForFunction(() => (document.querySelector("#stage canvas")?.width ?? 0) > 0);
    await wait(1500);
    const shot = async () => (await page.locator("#stage").screenshot()).length;
    const before = await shot();
    const lost = await page.locator("#stage canvas").first().evaluate(async (canvas) => {
      const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      const handle = gl?.getExtension("WEBGL_lose_context");
      if (!handle) return false;
      handle.loseContext();
      await new Promise((done) => setTimeout(done, 400));
      handle.restoreContext();
      return true;
    });
    assert.equal(lost, true);
    await wait(1800);
    // Une image vide se compresse en presque rien.
    assert.ok((await shot()) > before * 0.6, `image de ${before} puis ${await shot()} octets`);
  }, { quiet: ["Context Lost", "context lost", "CONTEXT_LOST"] }],
];
