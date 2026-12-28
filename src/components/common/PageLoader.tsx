import { useLanguage } from '../../hooks/useLanguage';

/**
 * Fallback di caricamento delle rotte lazy e del gate dei dati di gioco (stesso aspetto).
 * Il testo segue la lingua dell'interfaccia: il `LanguageProvider` sta sopra `App` (bootstrap.tsx), quindi anche il
 * `Suspense` di App.tsx e il `GameDataGate` rendono questo componente dentro il provider.
 */
export function PageLoader() {
    const { t } = useLanguage();
    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            fontSize: '1.2rem',
            color: '#666'
        }}>
            {t('ui.loading')}
        </div>
    );
}
