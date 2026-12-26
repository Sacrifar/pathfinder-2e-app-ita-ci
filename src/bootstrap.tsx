import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { LanguageProvider } from './hooks/useLanguage'
import App from './App.tsx'
import { loadGameData } from './data/gameDataLoader'
import { resolveInitialLanguage } from './utils/defaultLanguage'
import './styles/index.css'
import './styles/desktop.css'

// Run data validation and load translation checker in development mode.
// Dynamic imports inside the DEV branch: static imports would pull the whole PF2e dataset
// into the startup chunk of production builds (Home and character list included).
// They read the game data, which load after the app starts (phase 8): wait for loadGameData() (in dev this also preloads the data).
if (import.meta.env.DEV) {
    loadGameData().then(() => {
        import('./data/devValidation');
        import('./data/translationChecker');
    }).catch(err => console.error('Dev validation skipped: game data failed to load', err));
}

// In Italian the creature texts (abilities, descriptions) are not in the startup gate: they load on demand when a creature opens
// (useCreatureTexts) and, here, when the browser is idle, so they are in memory and in the service-worker cache for use offline at the table.
// Same source as the provider and the game-data loader (a new user with an Italian browser has no saved key yet).
if (resolveInitialLanguage() === 'it') import('./utils/summonTexts').then(({ preloadCreatureTextsAtIdle }) => preloadCreatureTextsAtIdle()).catch(() => undefined);

console.log('Main file executing');
const rootElement = document.getElementById('root');
console.log('Root element:', rootElement);

createRoot(rootElement!).render(
    <StrictMode>
        <BrowserRouter>
            <LanguageProvider>
                <App />
            </LanguageProvider>
        </BrowserRouter>
    </StrictMode>,
)
