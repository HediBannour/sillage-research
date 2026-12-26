import { BotAvatars, type Bot, type BotMood } from "@/effects/bot-avatars";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const TEAM: Bot[] = [
  { id: "billing", name: "Facturation", mood: "thinking" },
  { id: "reminders", name: "Relances", mood: "speaking" },
  { id: "tests", name: "Tests", mood: "calm" },
  { id: "migration", name: "Migration", mood: "puzzled" },
  { id: "accounts", name: "Comptes", mood: "asleep" },
];
// #endregion

const cast = (mood: string) => (mood === "chacun la sienne" ? TEAM : TEAM.map((bot) => ({ ...bot, mood: mood as BotMood })));

export default defineDemo({
  controls: {
    mood: { kind: "select", label: "Humeur", options: ["chacun la sienne", "calm", "listening", "thinking", "speaking", "glad", "puzzled", "asleep"], value: "chacun la sienne" },
    size: { kind: "range", label: "Taille", min: 32, max: 140, step: 4, value: 104, unit: "px" },
    showNames: { kind: "toggle", label: "Noms et états", value: true },
  },
  presets: [
    { label: "Équipe au travail", set: { mood: "chacun la sienne" } },
    { label: "Tous à l’écoute", set: { mood: "listening" } },
    { label: "Mission terminée", set: { mood: "glad" } },
    { label: "La nuit", set: { mood: "asleep" } },
  ],
  render: ({ mood, size, showNames }) => <BotAvatars bots={cast(mood)} size={size} showNames={showNames} className="gap-8" />,
  usage: ({ mood, size, showNames }) => ({
    jsx: tag("BotAvatars", [mood === "chacun la sienne" ? "bots={TEAM}" : `bots={TEAM.map((bot) => ({ ...bot, mood: "${mood}" }))}`, prop("size", size, 72), prop("showNames", showNames, false), 'className="gap-8"']),
  }),
});
