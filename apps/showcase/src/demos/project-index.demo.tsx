import type { ReactNode } from "react";
import { ProjectIndex, type IndexedProject } from "@/sections/project-index";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Un objet posé sur un fond uni : deux tons, une ombre au sol. */
const Still = ({ ground, children }: { ground: string; children: ReactNode }) => (
  <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full" strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 0h400v300H0z" fill={ground} /><path d="M0 226h400v74H0z" fill="#000" opacity="0.14" />{children}
  </svg>
);
const PROJECTS: IndexedProject[] = [
  { id: "stool", title: "Tabouret Trois Pieds", meta: "Frêne", href: "#tabouret", scene: <Still ground="#d9482b"><ellipse cx="200" cy="250" rx="92" ry="9" opacity="0.25" /><path d="M160 112 128 248M240 112l32 136M200 116v130" stroke="#f6dcc0" strokeWidth="13" /><path d="M147 178h106" stroke="#d9b48f" strokeWidth="8" /><rect x="122" y="92" width="156" height="26" rx="13" fill="#ffeedb" /></Still> },
  { id: "lamp", title: "Lampe Équerre", meta: "Acier plié", href: "#lampe", scene: <Still ground="#1c3a34"><path d="M236 128 128 250h196z" fill="#ffe9a8" opacity="0.32" /><ellipse cx="136" cy="250" rx="58" ry="9" fill="#0c1d1a" /><path d="M136 246V84h100" fill="none" stroke="#e9e4d6" strokeWidth="10" /><path d="M206 84h60l22 44H184z" fill="#f2c14e" /></Still> },
  { id: "vase", title: "Vase Deux Mains", meta: "Grès", href: "#vase", scene: <Still ground="#e8d8c3"><ellipse cx="200" cy="251" rx="78" ry="9" opacity="0.2" /><path d="M172 84h56c-4 34 44 50 44 100 0 42-30 66-72 66s-72-24-72-66c0-50 48-66 44-100z" fill="#2b4c8c" /><path d="M200 84h28c-4 34 44 50 44 100 0 42-30 66-72 66z" fill="#1f3a70" /><path d="M200 84C196 44 224 30 236 14M200 84c-4-30-22-40-40-46" fill="none" stroke="#4c7a4a" strokeWidth="5" /><circle cx="238" cy="14" r="13" fill="#e4572e" /><circle cx="158" cy="38" r="11" fill="#f2a541" /></Still> },
  { id: "clock", title: "Horloge Sans Chiffres", meta: "Laiton", href: "#horloge", scene: <Still ground="#262330"><circle cx="200" cy="138" r="98" fill="#c99a4b" /><circle cx="200" cy="138" r="84" fill="#f4eee2" /><path d="M200 138V78" stroke="#262330" strokeWidth="8" /><path d="m200 138 42 26" stroke="#262330" strokeWidth="8" /><path d="m200 138-34 52" stroke="#d9482b" strokeWidth="3" /><circle cx="200" cy="138" r="7" fill="#262330" /></Still> },
  { id: "shelf", title: "Étagère Qui Penche", meta: "Bouleau", href: "#etagere", scene: <Still ground="#7fa7c4"><ellipse cx="206" cy="251" rx="106" ry="9" opacity="0.2" /><path d="m118 250 26-206M270 250l26-206" stroke="#f3e3c8" strokeWidth="11" /><path d="M126 200h158M134 134h158M142 68h158" stroke="#fff6e6" strokeWidth="10" /><path d="M152 194v-42h15v42zm19 0v-34h13v34zM232 128V92h40v36z" fill="#d9482b" /><circle cx="196" cy="46" r="17" fill="#1f3a70" /></Still> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: { size: { kind: "range", label: "Largeur de l’image", min: 180, max: 460, step: 10, value: 320, unit: "px" } },
  act: async (hand) => {
    for (const [rank, x] of [[0, 0.42], [1, 0.3], [2, 0.48], [3, 0.34], [4, 0.44], [2, 0.36]] as const) {
      await hand.over(["nav a", rank], [x, 0.5], 620);
      await hand.wait(760);
    }
  },
  render: ({ size }, mini) => <div className={`grid w-full content-center ${mini ? "p-4" : "min-h-[34rem] p-6 sm:p-10"}`}><ProjectIndex label="Travaux choisis" projects={PROJECTS} size={size} /></div>,
  usage: ({ size }) => ({ jsx: tag("ProjectIndex", ['label="Travaux choisis"', "projects={PROJECTS}", prop("size", size, 320), 'className="w-full max-w-5xl"']) }),
});
