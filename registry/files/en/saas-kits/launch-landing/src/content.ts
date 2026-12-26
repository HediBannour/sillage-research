import type { BillingPeriod, PricingPlan } from "@/components/sillage/interactions/pricing-switcher";
import type { StoryStep } from "@/components/sillage/interactions/scroll-story";
import { meanGap, RESIDUE } from "./color";

/** Every word of the page is here, prices included. The other files contain none. */
const PRICE = "€149";

export const PAGE = {
  brand: "Trueglass",
  nav: "On this page",
  title: "Your screen lies a little",
  lead: "Trueglass measures by how much, then corrects it. One minute, resting on the glass.",
  /** These four sections also make up the menu. */
  sections: {
    principle: { short: "Principle", title: "How it goes about it" },
    proof: {
      short: "Proof",
      title: "The same file, on the same screen",
      text: "On the left, an office screen out of its box: too cold, the reds dimmed. On the right, the same one after a measurement. The image is drawn by this page, with the difference measured above.",
    },
    pricing: {
      short: "Pricing",
      title: "The sensor, then the app",
      text: `The sensor is bought once, ${PRICE}. The app that corrects is paid by the month or by the year, and the one that measures is free.`,
    },
    questions: { short: "Questions", title: "Before you decide" },
  },
  sides: ["Your screen", "With Trueglass"],
  gap: "Average difference",
  closing: "Send to print what you have really seen.",
  legal: "Trueglass is a fictional product, written for this page template.",
} as const;

/** What the buttons and the window say, depending on whether you sell or notify. */
export interface Offer {
  call: string;
  note: string;
  title: string;
  /** `plan`: the name of the plan chosen in the grid, if there is one. */
  text: (plan: string | null) => string;
  send: string;
  sent: (email: string) => string;
}
export const OFFERS: Record<"open" | "soldout", Offer> = {
  open: {
    call: `Reserve, ${PRICE}`,
    note: "Delivered in March 2027. Charged on shipping.",
    title: "Reserve a sensor",
    text: (plan) => `${PRICE}, charged on shipping, in March 2027.${plan ? ` With the ${plan} app.` : ""}`,
    send: "Reserve",
    sent: (email) => `A single message will go to ${email}, the day your sensor is ready.`,
  },
  soldout: {
    call: "Be told about the next batch",
    note: "First batch sold out in three days.",
    title: "Be told about the next batch",
    text: () => "The first batch went in three days. The second one is planned for June 2027.",
    send: "Notify me",
    sent: (email) => `A single message will go to ${email}, the day the second batch opens.`,
  },
};
export const FORM = { email: "Email address", example: "you@example.com", sending: "Sending…", done: "All noted", failed: "Sending failed. Nothing was sent, try again." };

const number = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 1 });

export const STORY: StoryStep[] = [
  { id: "place", title: "Rest it on the glass", text: "Each square shows two colors: at the top the one in the file, at the bottom the one your screen displays." },
  { id: "read", title: "It reads twenty-four colors", text: `One minute, without touching anything. The average difference of this screen: ${number(meanGap(0))}. Above 3, a customer sees the difference on paper.` },
  { id: "correct", title: "It straightens the three curves", text: "Red, green and blue do not respond the same way. The correction is written in the computer, not in your images." },
  { id: "show", title: "The two colors become one", text: `Remaining difference: ${number(meanGap(RESIDUE))}. What you approve on screen is what will come off the press.` },
];

export const PLANS: PricingPlan[] = [
  { id: "notebook", name: "Notebook", audience: "To know where your screen stands.", monthly: 0, yearly: 0, action: "Get started", features: ["Difference measurement", "One screen", "Reminder every three months"] },
  { id: "studio", name: "Studio", audience: "For those who deliver images to others.", monthly: 9, yearly: 7, action: "Choose Studio", features: ["Correction written into the system", "Three screens", "Proof from your printer", "History of the measurements"] },
  { id: "fleet", name: "Fleet", audience: "For a team in front of different screens.", monthly: 39, yearly: 31, action: "Choose Fleet", features: ["Thirty screens", "Same rendering from one workstation to another", "Alert when a screen drifts", "Answer within a day"] },
];

export const QUESTIONS = [
  { id: "screens", title: "Which screens does it work with?", content: "Computer screens with an LCD or OLED panel, on macOS 13, Windows 11 and Linux. Not phones: their system does not let anyone touch their colors." },
  { id: "files", title: "Are my files modified?", content: "No. The correction lives in the screen profile. Remove it, and your images display as before." },
  { id: "often", title: "How often should I do it again?", content: "Every three months. A screen wears out and yellows, slowly enough that you do not notice." },
  { id: "stop", title: "What if I stop the subscription?", content: "The last correction stays in place. The sensor still measures, only the updates stop." },
  { id: "returns", title: "Can I return it?", content: "Within thirty days, shipping included, even opened. After that, it has a five-year warranty." },
];

export interface Reservation {
  email: string;
  /** The plan chosen in the grid, and its billing. Null if the person comes from another button. */
  plan: { id: string; period: BillingPeriod } | null;
  /** True when the batch is sold out: it is a request to be told, not a sale. */
  waiting: boolean;
}
/** To your sending service. Reject the promise if nothing was sent: its message shows under the field. */
export type Reserve = (asked: Reservation) => Promise<void>;
