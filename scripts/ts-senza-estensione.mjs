// Node legge i .ts da solo, ma non trova gli import relativi scritti senza estensione (`from './armorAttackLabels'`), che nell'app
// sono la norma perché li risolve Vite. Da importare per i suoi effetti, prima di caricare un file di src/ con `await import(...)`:
// un import statico si risolve prima che questo modulo parta. Riguarda solo gli import relativi che partono da un file .ts/.tsx e
// che Node non trova da solo; se manca davvero, resta l'errore di Node con il percorso scritto nel sorgente.
import { registerHooks } from 'node:module';

const PROVE = ['.ts', '.tsx', '/index.ts', '/index.tsx'];

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (errore) {
      const nonTrovato = errore?.code === 'ERR_MODULE_NOT_FOUND' || errore?.code === 'ERR_UNSUPPORTED_DIR_IMPORT';
      if (!nonTrovato || !/^\.\.?(\/|$)/.test(specifier) || !/\.tsx?$/.test(context.parentURL ?? '')) throw errore;
      for (const coda of PROVE) {
        try { return nextResolve(specifier + coda, context); } catch { /* si prova la prossima */ }
      }
      throw errore;
    }
  },
});
