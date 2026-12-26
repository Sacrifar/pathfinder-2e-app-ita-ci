// Build e server Vite usa e getta dentro il processo (API JS): build di produzione in una cartella FUORI dal repo (mai `dist/`,
// che è quella del deploy) e `vite preview` su una porta libera, chiuso con `chiudi()`. Niente processo figlio: su Windows un
// `npx vite` lanciato a parte può lasciare un node.exe orfano. La build, e non il dev server, perché ogni schermata si ricarica da
// zero: in sviluppo sono oltre 1000 richieste e 6-20 s a schermata, e i CSS escono in un ordine diverso da quello del deploy.
import net from 'node:net';
import path from 'node:path';

/** 5173 = dev server di sviluppo; 5181 e 5182 = sessione QA con login (mai toccarle). */
export const PORTE_VIETATE = new Set([5173, 5181, 5182]);

const risponde = (port, host) => new Promise((resolve) => {
  const socket = net.connect({ port, host });
  const chiudi = (esito) => { socket.destroy(); resolve(esito); };
  socket.once('connect', () => chiudi(true));
  socket.once('error', () => chiudi(false));
  socket.setTimeout(500, () => chiudi(false));
});
// Su Windows un server in ascolto su 0.0.0.0 non impedisce di aprirne uno su `localhost`: si prova a collegarsi su IPv4 e IPv6
const occupata = async (port) => (await Promise.all([risponde(port, '127.0.0.1'), risponde(port, '::1')])).some(Boolean);

const comune = (root) => ({ root, configFile: path.join(root, 'vite.config.ts'), clearScreen: false });

/** Build di produzione in `outDir` (percorso fuori dal repo) con gli eventuali plugin aggiunti. */
export async function costruisci(root, outDir, plugins = []) {
  const dentro = path.relative(root, outDir);
  if (!dentro.startsWith('..') && !path.isAbsolute(dentro)) throw new Error(`la build di QA non va dentro il repo: ${outDir}`);
  const { build } = await import('vite');
  await build({ ...comune(root), logLevel: 'error', plugins, build: { outDir, emptyOutDir: true, reportCompressedSize: false } });
}

/** Server della build in `outDir`. @returns {Promise<{port: number, chiudi: () => Promise<void>}>} */
export async function avviaAnteprima(root, outDir, { da = 5310, a = 5390 } = {}) {
  const { preview } = await import('vite');
  for (let port = da; port <= a; port++) {
    if (PORTE_VIETATE.has(port) || await occupata(port)) continue;
    try {
      const server = await preview({ ...comune(root), logLevel: 'error', build: { outDir }, preview: { port, strictPort: true, host: 'localhost' } });
      return { port, chiudi: () => new Promise((resolve) => { server.httpServer.closeAllConnections?.(); server.httpServer.close(() => resolve()); }) };
    } catch (err) {
      if (!/in use|EADDRINUSE/i.test(String(err?.message))) throw err;
    }
  }
  throw new Error(`nessuna porta libera fra ${da} e ${a}`);
}
