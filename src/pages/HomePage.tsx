import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../contexts/AuthContext';
import { createEmptyCharacter } from '../types';
import { upsertCharacter } from '../utils/characterStorage';
import { Icon } from '../components/common/Icon';
import { GameDataGate } from '../components/common/GameDataGate';
import { scheduleGameDataPrefetch } from '../data/gameDataPrefetch';
import { useLogoutConfirm } from '../components/common/useLogoutConfirm';

const CustomPackModal = lazy(() => import('../components/desktop/CustomPackModal').then(m => ({ default: m.CustomPackModal })));

export function HomePage() {
    const [showCustomPack, setShowCustomPack] = useState(false);
    const navigate = useNavigate();
    const { t, language, toggleLanguage } = useLanguage();
    const { user, login, loading: authLoading } = useAuth();
    const { requestLogout, dialog: logoutDialog } = useLogoutConfirm();

    // La home non scarica i dati di gioco per mostrarsi (fase 8): a pagina libera li prepara, cosi' la scheda o il browser
    // dei contenuti che si aprono dopo trovano il gate gia' risolto. Salta con risparmio dati / connessione lenta.
    useEffect(() => scheduleGameDataPrefetch(), []);

    const handleCreateCharacter = () => {
        // Create a new empty character
        const newCharacter = createEmptyCharacter();

        // Save it to localStorage
        upsertCharacter(newCharacter, { immediate: true });

        // Navigate directly to the character sheet
        navigate(`/sheet/${newCharacter.id}`);
    };

    return (
        <div className="home-page home-page-minimal">
            {/* Top Bar with Auth */}
            <div className="home-top-bar">
                {user ? (
                    <div className="home-auth-user">
                        {user.photoURL ? (
                            <img
                                src={user.photoURL}
                                alt={user.displayName || 'Google user'}
                                className="home-user-avatar"
                            />
                        ) : (
                            <div className="home-user-avatar-placeholder">
                                {(user.displayName || user.email || 'U')[0].toUpperCase()}
                            </div>
                        )}
                        <span className="home-user-name">
                            {user.displayName || user.email}
                        </span>
                        <button
                            onClick={requestLogout}
                            className="btn btn-ghost home-logout-btn"
                            title={t('auth.logout') || 'Esci'}
                        >
                            {t('auth.logout') || 'Esci'}
                        </button>
                        {logoutDialog}
                    </div>
                ) : authLoading ? (
                    <span role="status" aria-live="polite" className="home-user-name">{t('auth.checking')}</span>
                ) : (
                    <button
                        onClick={() => login().catch(console.error)}
                        className="btn btn-secondary home-login-btn"
                    >
                        <svg viewBox="0 0 24 24" width="18" height="18" style={{ flexShrink: 0 }}>
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                        </svg>
                        <span>{t('auth.loginGoogle') || 'Accedi con Google'}</span>
                    </button>
                )}
            </div>
            {/* Hero Section - Centered */}
            <section className="hero-minimal">
                <h1 className="hero-title">
                    {t('home.title')}
                </h1>
                <p className="hero-subtitle">
                    {t('home.subtitle')}
                </p>

                <div className="hero-buttons">
                    <button onClick={handleCreateCharacter} className="btn btn-primary btn-xl">
                        <Icon name="plus" size={24} />
                        {t('home.createCharacter') || 'Crea Personaggio'}
                    </button>
                    <button onClick={() => navigate('/characters')} className="btn btn-secondary btn-xl">
                        <Icon name="folder" size={24} />
                        {t('home.loadCharacter') || 'Carica Personaggio'}
                    </button>
                    <button onClick={() => navigate('/join')} className="btn btn-secondary btn-xl">
                        <Icon name="wifi" size={24} />
                        {t('gm.sessionJoin') || 'Partecipa a Sessione'}
                    </button>
                    <button onClick={() => navigate('/gm/monsters')} className="btn btn-secondary btn-xl">{t('gm.title')}</button>
                    <button onClick={() => setShowCustomPack(true)} className="btn btn-secondary btn-xl">{t('customPackUi.open')}</button>
                </div>
            </section>

            {/* Language Toggle - Bottom */}
            <div className="language-toggle-container">
                <button
                    className="btn btn-ghost language-toggle-btn"
                    onClick={toggleLanguage}
                >
                    <span className="language-flag"><Icon name="globe" /></span>
                    <span className="language-label">
                        {language === 'en' ? 'English' : 'Italiano'}
                    </span>
                </button>
            </div>
            {showCustomPack && (
                <GameDataGate overlay onClose={() => setShowCustomPack(false)}>
                    <Suspense fallback={null}><CustomPackModal onClose={() => setShowCustomPack(false)} /></Suspense>
                </GameDataGate>
            )}
        </div>
    );
}

