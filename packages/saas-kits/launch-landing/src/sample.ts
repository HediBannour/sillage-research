import type { Reserve } from "./content";

export type Scene = "live" | "soldout" | "error";
/** Un envoi d'exemple : il attend, puis réussit ou échoue. À supprimer une fois le vôtre branché. */
export const sampleReserve =
  (scene: Scene): Reserve =>
  async () => {
    await new Promise((done) => setTimeout(done, 700));
    if (scene === "error") throw new Error("Votre adresse n’a pas pu être enregistrée. Rien n’a été envoyé, réessayez.");
  };
