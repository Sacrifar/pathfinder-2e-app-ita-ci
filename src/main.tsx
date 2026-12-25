// Tiny entry point: the real app (providers, App, validators) lives in ./bootstrap and is imported dynamically.
// The game data (~24 MB blob, see data/gameDataLoader.ts) and the Italian bulk translations (~12 MB) are NOT awaited here
// any more (phase 8, lot 2): the routes that use the pf2e-loader getters are wrapped in <GameDataGate> (App.tsx), which waits
// for loadGameData() before rendering them (the loader bakes nameIt/descriptionIt at first use and throws
// GameDataNotReadyError until the data is set). The home and the 404 open without downloading the data.
// Promise chain instead of top-level await: the default Vite build target does not support TLA.
import { pwaUpdates } from './utils/pwaUpdates';
import { installChunkRecovery } from './utils/chunkRecoveryRuntime';
import { clearBootstrapReloadMark, handleBootstrapFailure } from './utils/bootstrapRetry';
import './styles/icons.css';

// Start before loading the app, so updates are checked even on a slow startup.
if (import.meta.env.PROD) pwaUpdates.start();
// A chunk of an old build gone after a deploy (`vite:preloadError`): one guarded reload on the new build, else a notice (lotto H9, utils/chunkRecovery.ts)
installChunkRecovery();

// A stale cached main may point to a chunk that no longer exists after a deploy: reload once by itself (guarded in sessionStorage).
const getStorage = () => window.sessionStorage;

import('./bootstrap')
    .then(() => clearBootstrapReloadMark(getStorage))
    .catch((err) => {
        console.error('App bootstrap failed', err);
        handleBootstrapFailure({
            getStorage,
            now: () => Date.now(),
            reload: () => window.location.reload(),
            requestUpdate: () => {
                try {
                    return navigator.serviceWorker?.getRegistration()?.then((r) => r?.update());
                } catch {
                    return undefined;
                }
            },
            showMessage: () => {
                const root = document.getElementById('root');
                if (root) root.textContent = 'Impossibile avviare l\'app. Controlla la connessione e ricarica la pagina. / Could not start the app. Check your connection and reload the page.';
            },
        });
    });
