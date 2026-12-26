let due = 0;

/** Gives control back to the browser, at most every eight milliseconds: the page answers while a long computation moves on. */
export const breathe = () =>
  performance.now() < due
    ? undefined
    : new Promise<void>((done) =>
        setTimeout(() => {
          due = performance.now() + 8;
          done();
        }),
      );
