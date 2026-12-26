let due = 0;

/** Rend la main au navigateur, au plus toutes les huit millisecondes : la page répond pendant qu'un long calcul avance. */
export const breathe = () =>
  performance.now() < due
    ? undefined
    : new Promise<void>((done) =>
        setTimeout(() => {
          due = performance.now() + 8;
          done();
        }),
      );
