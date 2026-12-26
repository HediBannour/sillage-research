import type { Reserve } from "./content";

export type Scene = "live" | "soldout" | "error";
/** A sample submission: it waits, then succeeds or fails. Delete it once yours is connected. */
export const sampleReserve =
  (scene: Scene): Reserve =>
  async () => {
    await new Promise((done) => setTimeout(done, 700));
    if (scene === "error") throw new Error("Your address could not be saved. Nothing was sent, try again.");
  };
