import "@fontsource-variable/sofia-sans";
import "@fontsource/commit-mono";
import "./styles/app.css";
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { App } from "~/app";
import { bare } from "~/lib/lang";
import { startPulse } from "~/lib/pulse";
import { prepare } from "~/lib/route";
import { takeOver } from "~/lib/takeover";

async function start(host: HTMLElement) {
  // Un hébergeur sans vraie page 404 rend l'accueil pour toute adresse : ce contenu-là n'est pas le bon.
  const { page } = host.dataset;
  if (page && page !== "404" && page !== bare(location.pathname)) host.replaceChildren();
  // Écrite d'avance, la page se lit déjà. L'application attend d'avoir tout ce qu'elle montre, puis la remplace d'un coup.
  if (host.firstElementChild) await prepare(location.pathname);
  const giveBack = takeOver(host);
  flushSync(() =>
    createRoot(host).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
  giveBack();
}

const host = document.getElementById("root");
// Si un fichier manque, la page écrite d'avance reste lisible et ses liens fonctionnent. L'erreur, elle, remonte comme toute autre.
if (host) void start(host).then(startPulse);
