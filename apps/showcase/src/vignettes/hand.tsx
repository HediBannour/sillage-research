import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

/** Un élément de la scène : son sélecteur, avec son rang s'ils sont plusieurs (-1 : le dernier), ou de quoi le trouver. */
export type Target = string | readonly [selector: string, rank: number] | ((scene: HTMLElement) => Element | null | undefined);
/** Un point d'un élément, en parts de sa largeur et de sa hauteur : [0.5, 0.5] est son milieu. */
export type Spot = readonly [x: number, y: number];

/** Ce que la main sait faire. Elle envoie de vrais évènements : la pièce répond comme à une personne. */
export interface Hand {
  wait: (ms: number) => Promise<void>;
  /** La suite se fait au doigt : rien ne se passe avant qu'il touche. */
  finger: () => void;
  /** Va sur un élément, et y reste. */
  over: (target: Target, spot?: Spot, ms?: number) => Promise<void>;
  /** Passe de point en point sur un élément, sans appuyer. */
  sweep: (target: Target, spots: readonly Spot[], ms?: number) => Promise<void>;
  /** Suit d'un trait une courbe qui passe par ces points, à allure égale. `ms` : le temps de toute la courbe. */
  trace: (target: Target, spots: readonly Spot[], ms?: number) => Promise<void>;
  /** `ms` : le temps que dure l'appui. */
  press: (target: Target, spot?: Spot, ms?: number) => Promise<void>;
  /** Prend un élément et le mène de point en point. Les points se comptent sur `on`, ou sur l'élément là où il était. */
  drag: (target: Target, to: Spot | readonly Spot[], options?: { from?: Spot; on?: Target; ms?: number }) => Promise<void>;
  /** Écrit lettre après lettre, à la suite du champ ou à la place de ce qui y est sélectionné. */
  type: (target: Target, text: string, ms?: number) => Promise<void>;
  /** Colle un texte d'un coup, à la suite du champ. */
  paste: (target: Target, text: string) => Promise<void>;
  /** Efface les dernières lettres d'un champ. */
  erase: (target: Target, count: number, ms?: number) => Promise<void>;
  key: (target: Target, key: string) => Promise<void>;
  /** Quitte le champ, comme avec la touche Tabulation. */
  tab: () => Promise<void>;
  /** Mène un curseur natif jusqu'à une valeur. */
  slide: (target: Target, value: number, ms?: number) => Promise<void>;
  /** Fait défiler un cadre jusqu'à une part de sa course. */
  scroll: (target: Target, share: number, ms?: number) => Promise<void>;
  /** Apporte un fichier du bord de la carte, en passant par ces points. Le lâche sur le dernier, ou repart avec si `give` est faux. */
  carry: (file: File, target: Target, spots?: readonly Spot[], give?: boolean) => Promise<void>;
  /** S'efface. */
  leave: () => Promise<void>;
}
export type Act = (hand: Hand) => Promise<void>;

interface Point {
  x: number;
  y: number;
}
const MIDDLE: Spot = [0.5, 0.5];
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const smooth = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
/** Un départ et une arrivée doux, une allure égale entre les deux. */
const cruise = (t: number) => (t < 0.1 ? t ** 2 / 0.18 : t > 0.9 ? 1 - (1 - t) ** 2 / 0.18 : (t - 0.05) / 0.9);
/** Une courbe douce entre `b` et `c`, qui tient compte des points d'avant et d'après. */
const curve = (a: number, b: number, c: number, d: number, t: number) => b + (t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) / 2;

/** Une attente qui s'arrête net quand la carte quitte l'écran. */
function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((done, stop) => {
    if (signal.aborted) return stop(signal.reason);
    const end = () => {
      clearTimeout(timer);
      stop(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", end);
      done();
    }, ms);
    signal.addEventListener("abort", end, { once: true });
  });
}
/** Appelle `step` de 0 à 1, image après image. */
function during(ms: number, step: (share: number) => void, signal: AbortSignal) {
  return new Promise<void>((done, stop) => {
    if (signal.aborted) return stop(signal.reason);
    let frame = 0;
    const from = performance.now();
    const end = () => {
      cancelAnimationFrame(frame);
      stop(signal.reason);
    };
    const tick = (now: number) => {
      const share = clamp((now - from) / ms, 0, 1);
      step(share);
      if (share < 1) frame = requestAnimationFrame(tick);
      else {
        signal.removeEventListener("abort", end);
        done();
      }
    };
    signal.addEventListener("abort", end, { once: true });
    frame = requestAnimationFrame(tick);
  });
}

/** Une pièce qui amène une ligne sous les yeux fait défiler sa liste. Dans une carte, elle ne doit pas entraîner la page avec elle. */
function holdPage() {
  const { scrollIntoView: bring } = Element.prototype;
  Element.prototype.scrollIntoView = function (how) {
    const card = this.parentElement?.closest("[data-plate]");
    if (!card) return bring.call(this, how);
    for (let port = this.parentElement; port && port !== card; port = port.parentElement) {
      if (port.scrollHeight <= port.clientHeight + 1 || getComputedStyle(port).overflowY === "visible") continue;
      const [one, frame] = [this.getBoundingClientRect(), port.getBoundingClientRect()];
      port.scrollTop += Math.min(0, one.top - frame.top) + Math.max(0, one.bottom - frame.bottom);
    }
  };
}
// Les pages s'écrivent d'avance dans Node, où rien de tout cela n'existe.
if (typeof Element !== "undefined") holdPage();

/** Des numéros que le navigateur ne donne à aucun pointeur. */
let nextId = 900_000;

/** Ce que la main copie ne va pas dans le presse-papiers du visiteur. Une pièce peut n'y écrire qu'un instant après le clic : on ne le rend qu'ensuite. */
let hushed = 0;
function hush() {
  hushed++;
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.resolve() } });
  return () => queueMicrotask(() => void (--hushed === 0 && Reflect.deleteProperty(navigator, "clipboard")));
}

/** Écrit dans un champ que React tient : par le navigateur, sinon il ne le saurait pas. */
function write(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const kind = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, "value")?.set?.call(field, value);
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
}

/** `scene` : ce que la main peut toucher. `pen` : le pointeur dessiné, dans le même cadre. */
function handOn(scene: HTMLElement, pen: HTMLElement, signal: AbortSignal): Hand {
  const id = nextId++;
  const frame = pen.offsetParent ?? document.body;
  const scaled = pen.parentElement;
  const zoom = Number(scaled && getComputedStyle(scaled).zoom) || 1;
  let at: Point | null = null;
  let under: Element | null = null;
  let holder: Element | null = null;
  let focused: Element | null = null;
  let down = false;
  let keyboard = false;
  let touch = false;
  /** Le fichier que la main porte, et ce qu'elle a dessous. */
  let load: DataTransfer | null = null;
  let beneath: Element | null = null;

  /** Un navigateur récent compte l'échelle de la carte dans ses mesures, un ancien non. */
  const ratio = () => {
    const wide = scaled?.offsetWidth;
    return wide && scaled ? zoom / (scaled.getBoundingClientRect().width / wide) : 1;
  };
  const toFrame = ({ x, y }: Point): Point => {
    const box = frame.getBoundingClientRect();
    const k = ratio();
    return { x: x * k - box.left + frame.scrollLeft, y: y * k - box.top + frame.scrollTop };
  };
  const toPage = ({ x, y }: Point): Point => {
    const box = frame.getBoundingClientRect();
    const k = ratio();
    return { x: (x + box.left - frame.scrollLeft) / k, y: (y + box.top - frame.scrollTop) / k };
  };
  const pointOf = (box: DOMRect, [x, y]: Spot): Point => ({ x: box.left + box.width * x, y: box.top + box.height * y });
  /** Ce que la main va toucher doit se voir en entier : où la carte doit défiler pour cela. */
  const view = (el: Element, spot: Spot = MIDDLE) => {
    const box = el.getBoundingClientRect();
    const [top, middle, bottom] = [box.top, pointOf(box, spot).y, box.bottom].map((y) => toFrame({ x: 0, y }).y) as [number, number, number];
    const [low, high] = bottom - top < frame.clientHeight - 32 ? [top - 16, bottom + 16] : [middle - 36, middle + 36];
    return clamp(Math.max(Math.min(frame.scrollTop, low), high - frame.clientHeight), 0, Math.max(0, frame.scrollHeight - frame.clientHeight));
  };
  const paint = (point: Point) => {
    at = point;
    pen.style.translate = `${point.x / zoom}px ${point.y / zoom}px`;
    pen.style.scale = String(1 / zoom);
  };

  const look = (target: Target): Element | null | undefined => {
    if (typeof target === "function") return target(scene);
    const [selector, rank] = typeof target === "string" ? [target, 0] : target;
    // `:scope` : la carte est elle-même dans une liste, et « ul button » désignerait tous ses boutons. Ce qui ne s'affiche pas ne compte pas.
    return [...scene.querySelectorAll(`:scope ${selector}`)].filter((one) => one.getClientRects().length > 0).at(rank);
  };
  /** Une pièce peut mettre un instant à montrer ce qu'on vise. */
  const find = async (target: Target): Promise<HTMLElement> => {
    for (let tries = 0; tries < 50; tries++) {
      const found = look(target);
      if (found instanceof Element) return found as HTMLElement;
      await pause(60, signal);
    }
    throw new Error(`introuvable\u00a0: ${typeof target === "string" ? target : typeof target === "function" ? String(target) : target.join(", ")}`);
  };

  const holds = (el: Element, { x, y }: Point) => {
    const box = el.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  };
  /** Ce qu'un vrai pointeur toucherait : le plus profond, et le dernier dessiné. */
  const hit = (from: Element, point: Point) => [...from.querySelectorAll("*")].findLast((one) => holds(one, point) && getComputedStyle(one).pointerEvents !== "none") ?? null;
  /** Une carte est inerte : le navigateur n'y trouve rien sous un point, et n'y donne pas le focus. Le temps d'un évènement, la main répond à sa place. Et le téléphone du visiteur ne vibre pas pour elle. */
  const send = (el: Element, event: Event) => {
    const { focus: real } = HTMLElement.prototype;
    document.elementFromPoint = (x, y) => hit(scene, { x, y });
    navigator.vibrate = () => true;
    HTMLElement.prototype.focus = function (this: HTMLElement, ...how) {
      if (scene.contains(this)) focus(this);
      else real.apply(this, how);
    };
    try {
      return el.dispatchEvent(event);
    } finally {
      HTMLElement.prototype.focus = real;
      Reflect.deleteProperty(document, "elementFromPoint");
      Reflect.deleteProperty(navigator, "vibrate");
    }
  };
  const fire = (el: Element, type: string, more: PointerEventInit = {}) => {
    const { x, y } = toPage(at ?? { x: 0, y: 0 });
    return send(el, new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, view: window, pointerId: id, pointerType: touch ? "touch" : "mouse", isPrimary: true, clientX: x, clientY: y, buttons: down ? 1 : 0, ...more }));
  };
  const chain = (el: Element | null) => {
    const up: Element[] = [];
    for (let one = el; one && one !== scene; one = one.parentElement) up.push(one);
    return up;
  };
  const mark = (name: string, from: Element | null, to: Element | null) => {
    const kept = new Set(chain(to));
    for (const one of chain(from)) if (!kept.has(one)) one.removeAttribute(name);
    for (const one of kept) one.setAttribute(name, "");
  };
  /** Passe d'un élément à l'autre : `pointerenter` et `pointerleave` en découlent. */
  const shift = (el: Element | null) => {
    if (el === under) return;
    const old = under?.isConnected ? under : null;
    under = el;
    if (old) fire(old, "pointerout", { relatedTarget: el });
    if (el) fire(el, "pointerover", { relatedTarget: old });
    if (!touch) mark("data-hand-over", old, el);
  };
  /** Un fichier qu'on apporte n'est plus un pointeur : le navigateur n'envoie que des évènements de dépôt. */
  const tell = (el: Element, type: string) => {
    const { x, y } = toPage(at ?? { x: 0, y: 0 });
    send(el, new DragEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, dataTransfer: load }));
  };
  const haul = (el: Element | null) => {
    if (el !== beneath) {
      const old = beneath;
      beneath = el;
      if (el) tell(el, "dragenter");
      if (old) tell(old, "dragleave");
    }
    if (el) tell(el, "dragover");
  };
  const move = (aim: Element) => {
    if (load) return haul(at && holds(aim, toPage(at)) ? aim : scene);
    if (holder) {
      fire(holder, "pointermove");
      return;
    }
    // Un doigt en l'air ne touche rien.
    if (!at || (touch && !down)) return;
    const point = toPage(at);
    // Enfoncé, le pointeur traverse tout ce qu'il rencontre. Sinon il ne réveille que sa cible et ce qui l'entoure : un groupe se sent approcher avant ses boutons.
    const inside = down ? hit(scene, point) : ((holds(aim, point) && hit(aim, point)) || chain(aim).find((one) => holds(one, point)));
    shift(inside ?? null);
    if (inside) fire(inside, "pointermove");
  };
  /** Un trajet se courbe un peu, comme celui d'un poignet. La cible peut bouger en route, et la carte défiler avec la main. */
  const go = async (aim: Element, goal: () => Point, ms?: number, bow = 0.07, port = frame.scrollTop) => {
    if (!at) {
      const box = frame.getBoundingClientRect();
      paint({ x: box.width * 0.82, y: box.height * 0.96 });
      pen.style.opacity = "1";
    }
    const from = at ?? { x: 0, y: 0 };
    const rest = frame.scrollTop;
    const first = goal();
    const far = Math.hypot(first.x - from.x, first.y - from.y);
    if (far < 1) return move(aim);
    await during(
      ms ?? clamp(240 + far * 1.5, 320, 820),
      (share) => {
        const to = goal();
        const t = smooth(share);
        if (port !== rest) frame.scrollTop = rest + (port - rest) * t;
        const bend = Math.sin(Math.PI * t) * bow;
        paint({ x: from.x + (to.x - from.x) * t - (to.y - from.y) * bend, y: from.y + (to.y - from.y) * t + (to.x - from.x) * bend });
        move(aim);
      },
      signal,
    );
  };
  const reach = (el: Element, spot: Spot, ms?: number) => go(el, () => toFrame(pointOf(el.getBoundingClientRect(), spot)), ms, undefined, view(el, spot));
  /** Fait défiler un cadre. Ce qui défile passe sous la main, qui ne bouge pas. */
  const glide = (el: Element, to: number, ms: number) => {
    const from = el.scrollTop;
    const still = at && toPage(at);
    return during(
      ms,
      (t) => {
        el.scrollTop = from + (to - from) * smooth(t);
        if (still) paint(toFrame(still));
      },
      signal,
    );
  };

  const focus = (el: Element | null) => {
    if (el === focused) return;
    const old = focused?.isConnected ? focused : null;
    focused = el;
    old?.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: el }));
    old?.removeAttribute("data-hand-focus");
    old?.removeAttribute("data-hand-ring");
    el?.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: old }));
    el?.setAttribute("data-hand-focus", "");
    // Un champ garde son contour tant qu'on y écrit ; un bouton pris à la souris n'en a pas.
    if (keyboard || el?.matches("input:not([type=radio], [type=checkbox], [type=range]), textarea")) el?.setAttribute("data-hand-ring", "");
  };
  /** Rend l'élément touché : c'est lui qu'il faudra relâcher. */
  const grab = (aim: Element) => {
    const el = (at && hit(aim, toPage(at))) || aim;
    if (touch) shift(el);
    down = true;
    keyboard = false;
    pen.dataset.down = "";
    mark("data-hand-down", null, el);
    // Le navigateur refuse de retenir un pointeur qu'il ne connaît pas : la main s'en souvient à sa place.
    for (const one of chain(el)) {
      one.setPointerCapture = () => void (holder = one);
      one.releasePointerCapture = () => void (holder = null);
      one.hasPointerCapture = () => holder === one;
    }
    // Une pièce qui retient l'appui garde le champ où il était : une proposition se choisit sans quitter la saisie.
    if (fire(el, "pointerdown", { button: 0, buttons: 1 })) focus(el.closest("input, textarea, button, [tabindex]"));
    return el;
  };
  const drop = (el: Element) => {
    down = false;
    delete pen.dataset.down;
    mark("data-hand-down", el, null);
    // Une carte soulevée a pu quitter sa liste : on relâche alors sur ce qu'il y a dessous.
    const last = holder ?? (el.isConnected ? el : at && hit(scene, toPage(at))) ?? scene;
    fire(last, "pointerup", { button: 0 });
    if (holder) fire(last, "lostpointercapture", { bubbles: false });
    holder = null;
    // Relâché, le pointeur est là où on l'a mené : ce qu'il survolait en partant s'éteint.
    shift(touch || !at ? null : hit(scene, toPage(at)));
  };
  const click = (el: Element) => {
    const speak = hush();
    fire(el, "click", { button: 0, detail: 1 });
    speak();
  };
  const field = async (target: Target) => (await find(target)) as HTMLInputElement | HTMLTextAreaElement;
  /** Entre dans un champ : d'un appui, ou d'emblée si la main est déjà dessus, comme quand un texte devient un champ. */
  const enter = async (el: HTMLElement) => {
    if (focused !== el) {
      if (at && holds(el, toPage(at))) focus(el);
      else return hand.press(() => el, [0.8, 0.6]);
    }
    const port = view(el);
    if (Math.abs(port - frame.scrollTop) > 1) await glide(frame, port, 420);
  };

  const hand: Hand = {
    wait: (ms) => pause(ms, signal),
    finger: () => {
      touch = true;
      pen.dataset.finger = "";
    },
    over: async (target, spot = MIDDLE, ms) => reach(await find(target), spot, ms),
    sweep: async (target, spots, ms = 900) => {
      const el = await find(target);
      for (const [i, spot] of spots.entries()) await reach(el, spot, i ? ms : undefined);
    },
    trace: async (target, spots, ms = 4000) => {
      const el = await find(target);
      await reach(el, spots[0] ?? MIDDLE);
      const last = spots.length - 1;
      const spot = (i: number) => spots[clamp(i, 0, last)] ?? MIDDLE;
      await during(
        ms,
        (share) => {
          const along = cruise(share) * last;
          const i = Math.min(last - 1, Math.floor(along));
          const [a, b, c, d] = [spot(i - 1), spot(i), spot(i + 1), spot(i + 2)];
          paint(toFrame(pointOf(el.getBoundingClientRect(), [curve(a[0], b[0], c[0], d[0], along - i), curve(a[1], b[1], c[1], d[1], along - i)])));
          move(el);
        },
        signal,
      );
    },
    press: async (target, spot = MIDDLE, ms = 120) => {
      const el = await find(target);
      await reach(el, spot);
      await pause(90, signal);
      const hold = grab(el);
      await pause(ms, signal);
      drop(hold);
      if (hold.isConnected) click(hold);
      await pause(120, signal);
    },
    drag: async (target, to, { from = MIDDLE, on, ms = 900 } = {}) => {
      const el = await find(target);
      await reach(el, from);
      await pause(120, signal);
      // L'élément pris se déplace : les points se comptent là où il était.
      const rail = on ? await find(on) : null;
      const still = el.getBoundingClientRect();
      const home = frame.getBoundingClientRect();
      const place = (spot: Spot) => {
        if (rail) return toFrame(pointOf(rail.getBoundingClientRect(), spot));
        const now = frame.getBoundingClientRect();
        return toFrame(pointOf(new DOMRect(still.x + now.x - home.x, still.y + now.y - home.y, still.width, still.height), spot));
      };
      const hold = grab(el);
      await pause(90, signal);
      for (const spot of (typeof to[0] === "number" ? [to] : to) as readonly Spot[]) await go(el, () => place(spot), ms, 0.02);
      await pause(120, signal);
      drop(hold);
      await pause(120, signal);
    },
    type: async (target, text, ms = 74) => {
      const el = await field(target);
      await enter(el);
      // Ce qui est sélectionné se remplace dès la première lettre, et la suite s'écrit là.
      const [from, to] = [el.selectionStart ?? 0, el.selectionEnd ?? 0];
      let head = from < to ? el.value.slice(0, from) : null;
      const tail = el.value.slice(to);
      for (const [i, letter] of [...text].entries()) {
        const now = (look(target) ?? el) as typeof el;
        if (head === null) write(now, now.value + letter);
        else write(now, (head += letter) + tail);
        // Une frappe régulière se remarque : celle-ci hésite un peu.
        await pause(ms * (0.7 + ((i * 7) % 10) / 14), signal);
      }
    },
    paste: async (target, text) => {
      const el = await field(target);
      await enter(el);
      await pause(160, signal);
      write(el, el.value + text);
      await pause(160, signal);
    },
    erase: async (target, count, ms = 46) => {
      const el = await field(target);
      await enter(el);
      for (let i = 0; i < count; i++) {
        const now = (look(target) ?? el) as typeof el;
        write(now, now.value.slice(0, -1));
        await pause(ms, signal);
      }
    },
    key: async (target, key) => {
      const el = await find(target);
      keyboard = true;
      focus(el);
      const free = send(el, new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      // Entrée dans un champ envoie son formulaire, Fin mène le curseur au bout : un navigateur ne le fait que pour une vraie touche.
      if (free && key === "Enter" && el instanceof HTMLInputElement) el.form?.requestSubmit();
      if (free && key === "End" && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) el.setSelectionRange(el.value.length, el.value.length);
      await pause(70, signal);
      if (el.isConnected) send(el, new KeyboardEvent("keyup", { key, bubbles: true, cancelable: true }));
    },
    tab: async () => {
      focus(null);
      await pause(160, signal);
    },
    slide: async (target, value, ms = 900) => {
      const el = (await field(target)) as HTMLInputElement;
      const [low, high] = [Number(el.min || 0), Number(el.max || 100)];
      const start = Number(el.value);
      const spot = (one: number): Spot => {
        const share = (one - low) / (high - low);
        const right = getComputedStyle(el).direction === "rtl" ? 1 - share : share;
        // Le bouton d'un curseur s'arrête aux bords de sa piste, pas son milieu.
        const half = Math.min(0.5, 9 / el.getBoundingClientRect().width);
        return [half + right * (1 - half * 2), 0.5];
      };
      await reach(el, spot(start));
      await pause(90, signal);
      grab(el);
      await during(
        ms,
        (share) => {
          const now = start + (value - start) * smooth(share);
          write(el, String(now));
          paint(toFrame(pointOf(el.getBoundingClientRect(), spot(now))));
          fire(el, "pointermove");
        },
        signal,
      );
      drop(el);
      el.dispatchEvent(new Event("change", { bubbles: true }));
      await pause(120, signal);
    },
    scroll: async (target, share, ms = 1200) => {
      const el = await find(target);
      await glide(el, (el.scrollHeight - el.clientHeight) * share, ms);
    },
    carry: async (file, target, spots = [MIDDLE], give = true) => {
      const el = await find(target);
      const sheet = pen.querySelector<HTMLElement>("[data-sheet]");
      // Il vient de plus loin que la carte.
      if (at) await hand.leave();
      load = new DataTransfer();
      load.items.add(file);
      if (sheet) sheet.textContent = file.name;
      for (const spot of spots) {
        await reach(el, spot, 900);
        await pause(260, signal);
      }
      if (give) {
        tell(el, "drop");
        await sheet?.animate({ opacity: [1, 0], scale: [1, 0.7] }, { duration: 160, easing: "ease-in" }).finished;
      } else {
        await reach(el, [1.06, 1.3], 620);
        haul(null);
      }
      if (sheet) sheet.textContent = "";
      load = beneath = null;
      await pause(120, signal);
    },
    leave: async () => {
      if (!at) return;
      shift(null);
      focus(null);
      pen.style.opacity = "0";
      await pause(220, signal);
      at = null;
    },
  };
  return hand;
}

/** Deux cartes voisines ne partent pas ensemble : l'œil suit l'une, puis l'autre. */
let turn = 0;

/**
 * Joue un geste sur la vraie pièce, en boucle, tant que `play` est vrai. À la fin, et quand la carte quitte l'écran, la pièce revient à son premier état.
 * Rien ici ne prend le focus ni ne sort de la carte.
 */
export function Acted({ play, act, children }: { play: boolean; act: Act; children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(play);
  if (playing !== play) {
    setPlaying(play);
    if (!play) setRound((r) => r + 1);
  }
  useEffect(() => {
    const [box, drawn] = [scene.current, pen.current];
    if (!play || !box || !drawn) return;
    const veil = drawn.parentElement;
    const stop = new AbortController();
    const { signal } = stop;
    const run = async () => {
      drawn.offsetParent?.scrollTo(0, 0);
      if (round) veil?.animate({ opacity: [0, 1] }, { duration: 260, easing: "ease-out" });
      await pause(round ? 420 : 260 + (turn++ % 5) * 210, signal);
      const hand = handOn(box, drawn, signal);
      await act(hand);
      await hand.leave();
      await pause(900, signal);
      await veil?.animate({ opacity: [1, 0] }, { duration: 220, easing: "ease-in" }).finished;
      if (!signal.aborted) setRound((r) => r + 1);
    };
    run().catch((why: unknown) => {
      // Une carte qui quitte l'écran n'est pas une erreur. Une cible introuvable en est une : le contrôle la lit ici, et la pièce reprend au début.
      if (signal.aborted) return;
      drawn.dataset.lost = why instanceof Error ? why.message : String(why);
      pause(1800, signal).then(() => setRound((r) => r + 1), () => undefined);
    });
    return () => {
      stop.abort();
      drawn.offsetParent?.scrollTo(0, 0);
      drawn.style.opacity = "0";
      delete drawn.dataset.finger;
      for (const sheet of drawn.querySelectorAll("[data-sheet]")) sheet.textContent = "";
    };
  }, [play, round, act]);
  return (
    <>
      {/* Un lien pressé par la main ne mène nulle part, et un formulaire ne part pas. */}
      <div ref={scene} className="contents" onClick={(e) => e.target instanceof Element && e.target.closest("a") && e.preventDefault()} onSubmit={(e) => e.preventDefault()}>
        <Fragment key={round}>{children}</Fragment>
      </div>
      <Pen ref={pen} round={round} />
    </>
  );
}

/** Une flèche à la souris. Un doigt sur un écran tactile, et là où le geste se fait au doigt. */
const Pen = ({ ref, round }: { ref: RefObject<HTMLSpanElement | null>; round: number }) => (
  <span ref={ref} data-pen="" data-round={round} className="group/pen pointer-events-none absolute top-0 left-0 z-50 size-0 opacity-0 transition-opacity duration-200" dir="ltr">
    <span className="absolute -inset-4 scale-50 rounded-full border-2 border-ink opacity-0 transition-[scale,opacity] duration-(--sr-dur-slow) ease-enter group-data-down/pen:scale-100 group-data-down/pen:opacity-70 group-data-down/pen:duration-75" />
    <svg viewBox="0 0 20 22" className="absolute -top-0.5 -left-0.5 h-5.5 w-5 origin-top-left overflow-visible fill-ink stroke-paper transition-[scale] duration-(--sr-dur-quick) group-data-down/pen:scale-88 group-data-finger/pen:hidden pointer-coarse:hidden" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M1.5 1.2v15.6l4-3.7 2.6 6 3-1.3-2.6-5.9h5.6Z" />
    </svg>
    <span className="absolute -inset-3 hidden rounded-full border border-ink bg-ink/25 transition-[scale,background-color] duration-(--sr-dur-quick) group-data-down/pen:scale-85 group-data-down/pen:bg-ink/45 group-data-finger/pen:block pointer-coarse:block" />
    {/* Le fichier que la main apporte : son nom, sous une feuille au coin plié. */}
    <span data-sheet="" className="absolute top-4 left-3 flex w-max -rotate-3 items-center gap-2 rounded-control border border-rule-strong bg-paper px-3 py-2 text-sm font-medium text-ink shadow-float before:h-4.5 before:w-3.5 before:rounded-[2px] before:rounded-tr-[6px] before:border-[1.5px] before:border-current empty:hidden" />
  </span>
);
