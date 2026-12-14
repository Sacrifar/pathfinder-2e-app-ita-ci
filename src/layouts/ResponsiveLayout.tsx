import { ReactNode, useEffect, useRef, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../contexts/AuthContext';
import { Icon } from '../components/common/Icon';
import { useLogoutConfirm } from '../components/common/useLogoutConfirm';
import {
    readSidebarPreferences,
    resolveSidebarCollapsed,
    sidebarSectionOf,
    withSidebarChoice,
    writeSidebarPreferences,
    type SidebarPreferences,
} from '../utils/sidebarCollapse';
import { usesGMMobileChrome } from '../utils/gmMobileView';
import '../styles/gm-mobile.css';

interface NavItem {
    path: string;
    labelKey: string;
    icon: ReactNode;
}

const navItems: NavItem[] = [
    { path: '/', labelKey: 'nav.home', icon: <Icon name="home" /> },
    { path: '/characters', labelKey: 'nav.characters', icon: <Icon name="group" /> },
    { path: '/sheet', labelKey: 'nav.new', icon: <Icon name="plus" /> },
    { path: '/browse', labelKey: 'nav.browse', icon: <Icon name="book" /> },
    { path: '/join', labelKey: 'gm.session', icon: <Icon name="wifi" /> },
    { path: '/gm/monsters', labelKey: 'gm.title', icon: <Icon name="crown" /> },
];

interface ResponsiveLayoutProps {
    children: ReactNode;
}

/** Profile photo with an initials fallback when the image cannot load (blocked referrer, offline). */
function UserAvatar({ photoURL, name, size = 24 }: { photoURL: string; name: string; size?: number }) {
    const [failed, setFailed] = useState(false);
    if (failed) {
        return <InitialAvatar name={name} size={size} />;
    }
    return <img src={photoURL} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: '50%' }} />;
}

/** Iniziale del nome su fondo blu scuro (bianco su #1a57c8 ≈ 6,5:1; il vecchio #4285F4 dava 3,56:1). */
function InitialAvatar({ name, size = 24 }: { name: string; size?: number }) {
    return <div aria-hidden="true" className="sidebar-avatar-initial" style={{ width: size, height: size }}>{(name || 'U')[0].toUpperCase()}</div>;
}

export function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
    const isDesktop = useMediaQuery('(min-width: 768px)');
    const location = useLocation();
    const { language, toggleLanguage, t } = useLanguage();
    const { user, login, loading: authLoading } = useAuth();
    const { requestLogout, dialog: logoutDialog } = useLogoutConfirm();

    // Barra laterale richiudibile: la scelta dell'utente si ricorda per sezione (/gm vs resto), il default è chiusa sotto /gm.
    const [sidebarPrefs, setSidebarPrefs] = useState<SidebarPreferences>(() => readSidebarPreferences());
    const collapsed = resolveSidebarCollapsed(location.pathname, sidebarPrefs);
    const isGmSection = sidebarSectionOf(location.pathname) === 'gm';
    const toggleSidebar = () => {
        const next = withSidebarChoice(location.pathname, sidebarPrefs, !collapsed);
        setSidebarPrefs(next);
        writeSidebarPreferences(next);
    };

    // Menu dell'avatar (rail): si chiude con clic fuori, Esc o cambiando rotta.
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const accountMenuRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!accountMenuOpen) return;
        const onPointerDown = (event: MouseEvent) => {
            if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) setAccountMenuOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setAccountMenuOpen(false); };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [accountMenuOpen]);
    useEffect(() => { setAccountMenuOpen(false); }, [location.pathname, collapsed]);

    // F6 L16-9. Su /gm/monsters da telefono la barra delle viste del pannello prende il posto della `mobile-nav` globale e
    // l'intestazione si riduce a una riga: la navigazione globale sta nel menu ☰ (chiuso con Esc, clic fuori o cambio rotta).
    const gmMobileChrome = usesGMMobileChrome(location.pathname);
    const [navMenuOpen, setNavMenuOpen] = useState(false);
    const navMenuRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!navMenuOpen) return;
        const onPointerDown = (event: MouseEvent) => {
            if (navMenuRef.current && !navMenuRef.current.contains(event.target as Node)) setNavMenuOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setNavMenuOpen(false); };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [navMenuOpen]);
    useEffect(() => { setNavMenuOpen(false); }, [location.pathname]);

    const isActive = (path: string) => {
        if (path === '/') return location.pathname === '/';
        return location.pathname.startsWith(path);
    };

    // Check if we're on the home page or characters page - render without sidebar/navigation
    const isHomePage = location.pathname === '/';
    const isCharactersPage = location.pathname === '/characters';

    if (isHomePage || isCharactersPage) {
        // Full-screen page without sidebar
        return (
            <div className="app-container app-fullscreen">
                <main className="main-content main-content-fullscreen">
                    {children}
                </main>
            </div>
        );
    }

    if (isDesktop) {
        // Desktop Layout with Sidebar
        return (
            <div className={`app-container${collapsed ? ' sidebar-collapsed' : ''}`}>
                <aside className={`main-sidebar${collapsed ? ' main-sidebar--collapsed' : ''}`}>
                    <div className="sidebar-header">
                        {!collapsed && (
                            <Link to="/" className="sidebar-logo">
                                Pathfinder 2e
                            </Link>
                        )}
                        <button
                            type="button"
                            className="sidebar-toggle"
                            onClick={toggleSidebar}
                            title={collapsed ? t('nav.expand') : t('nav.collapse')}
                            aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
                            aria-expanded={!collapsed}
                        >
                            <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} size="1.1rem" />
                        </button>
                    </div>
                    <nav className="sidebar-nav">
                        {navItems.map(item => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                                title={collapsed ? t(item.labelKey) : undefined}
                                aria-label={collapsed ? t(item.labelKey) : undefined}
                            >
                                {item.icon}
                                {!collapsed && <span>{t(item.labelKey)}</span>}
                            </Link>
                        ))}
                    </nav>
                    {collapsed ? (
                        <div className="sidebar-footer sidebar-footer--rail" ref={accountMenuRef}>
                            {user ? (
                                <>
                                    <button
                                        type="button"
                                        className="sidebar-rail-btn"
                                        onClick={() => setAccountMenuOpen(open => !open)}
                                        title={user.displayName || user.email || t('auth.account')}
                                        aria-label={t('auth.account')}
                                        aria-haspopup="menu"
                                        aria-expanded={accountMenuOpen}
                                    >
                                        {user.photoURL ? (
                                            <UserAvatar photoURL={user.photoURL} name={user.displayName || user.email || ''} />
                                        ) : (
                                            <InitialAvatar name={user.displayName || user.email || ''} />
                                        )}
                                    </button>
                                    {accountMenuOpen && (
                                        <div className="sidebar-account-menu" role="menu">
                                            <div className="sidebar-account-name">{user.displayName || user.email}</div>
                                            <button
                                                type="button"
                                                role="menuitem"
                                                className="btn btn-ghost sidebar-account-logout"
                                                onClick={() => { setAccountMenuOpen(false); requestLogout(); }}
                                            >
                                                {t('auth.logout') || 'Esci'}
                                            </button>
                                        </div>
                                    )}
                                    {logoutDialog}
                                </>
                            ) : authLoading ? (
                                <div role="status" aria-live="polite" className="sidebar-sr-only">{t('auth.checking')}</div>
                            ) : (
                                <button
                                    type="button"
                                    className="sidebar-rail-btn"
                                    data-auth-login onClick={() => login().catch(console.error)}
                                    title={t('auth.loginGoogle') || 'Accedi con Google'}
                                    aria-label={t('auth.loginGoogle') || 'Accedi con Google'}
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                                    </svg>
                                </button>
                            )}
                            <button
                                type="button"
                                className="sidebar-rail-btn"
                                onClick={toggleLanguage}
                                title={language === 'en' ? 'Switch to Italian' : 'Passa a Inglese'}
                                aria-label={language === 'en' ? 'Switch to Italian' : 'Passa a Inglese'}
                            >
                                <Icon name="globe" size="1.2rem" />
                            </button>
                        </div>
                    ) : (
                    <div className="sidebar-footer" style={{
                        padding: 'var(--space-4)',
                        borderTop: '1px solid var(--border-primary)',
                        marginTop: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--space-2)'
                    }}>
                        {user ? (
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '6px 10px',
                                background: 'var(--bg-elevated)',
                                borderRadius: '8px',
                                border: '1px solid var(--border-primary)',
                                fontSize: '13px'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                                    {user.photoURL ? (
                                        <UserAvatar photoURL={user.photoURL} name={user.displayName || user.email || ''} />
                                    ) : (
                                        <InitialAvatar name={user.displayName || user.email || ''} />
                                    )}
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100px' }}>
                                        {user.displayName?.split(' ')[0] || user.email}
                                    </span>
                                </div>
                                <button onClick={requestLogout} className="btn btn-ghost" style={{ padding: '2px 6px', fontSize: '11px', color: 'var(--text-secondary)', cursor: 'pointer' }} title={t('auth.logout')}>
                                    {t('auth.logout') || 'Esci'}
                                </button>
                                {logoutDialog}
                            </div>
                        ) : authLoading ? (
                            <div role="status" aria-live="polite" style={{ padding: '8px 12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                {t('auth.checking')}
                            </div>
                        ) : (
                            <button
                                data-auth-login onClick={() => login().catch(console.error)}
                                className="btn btn-secondary"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(66, 133, 244, 0.4)',
                                    background: 'rgba(66, 133, 244, 0.1)',
                                    color: '#93c5fd',
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    width: '100%'
                                }}
                            >
                                <svg viewBox="0 0 24 24" width="16" height="16" style={{ flexShrink: 0 }}>
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                                </svg>
                                <span>{t('auth.loginGoogle') || 'Accedi con Google'}</span>
                            </button>
                        )}
                        <button
                            onClick={toggleLanguage}
                            className="btn btn-ghost"
                            style={{
                                width: '100%',
                                justifyContent: 'flex-start',
                                gap: 'var(--space-3)'
                            }}
                        >
                            <Icon name="globe" />
                            <span>{language === 'en' ? 'English' : 'Italiano'}</span>
                        </button>
                    </div>
                    )}
                </aside>
                <main className={`main-content${isGmSection ? ' main-content--wide' : ''}`}>
                    {children}
                </main>
            </div>
        );
    }

    // Mobile Layout with Bottom Navigation
    return (
        <div className={`app-container${gmMobileChrome ? ' app-container--gm-mobile' : ''}`}>
            <header className="mobile-header">
                {gmMobileChrome ? (
                    <div className="gm-mobile-menu-wrap" ref={navMenuRef}>
                        <button
                            type="button"
                            className="btn btn-ghost btn-icon gm-mobile-menu-btn"
                            onClick={() => setNavMenuOpen(open => !open)}
                            title={t('nav.menu')}
                            aria-label={t('nav.menu')}
                            aria-expanded={navMenuOpen}
                            aria-controls="gm-mobile-menu"
                        >
                            <Icon name="menu" size="1.3rem" />
                        </button>
                        <span className="gm-mobile-header-title">{t('gm.title')}</span>
                        {navMenuOpen && (
                            <nav id="gm-mobile-menu" className="gm-mobile-menu" aria-label={t('nav.menu')}>
                                {navItems.map(item => (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        className={`gm-mobile-menu-item${isActive(item.path) ? ' active' : ''}`}
                                        aria-current={isActive(item.path) ? 'page' : undefined}
                                        onClick={() => setNavMenuOpen(false)}
                                    >
                                        {item.icon}
                                        <span>{t(item.labelKey)}</span>
                                    </Link>
                                ))}
                            </nav>
                        )}
                    </div>
                ) : (
                    <Link to="/" className="sidebar-logo" style={{ fontSize: 'var(--font-size-lg)' }}>
                        PF2e Builder
                    </Link>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {user ? (
                        <>
                            <button onClick={requestLogout} className="btn btn-ghost" style={{ padding: '8px', marginLeft: 8, cursor: 'pointer' }} title={t('auth.account')} aria-label={t('auth.account')} aria-haspopup="dialog">
                                {user.photoURL ? (
                                    <UserAvatar photoURL={user.photoURL} name={user.displayName || user.email || ''} />
                                ) : (
                                    <Icon name="user" size="1.1rem" />
                                )}
                            </button>
                            {logoutDialog}
                        </>
                    ) : authLoading ? null : (
                        <button data-auth-login onClick={() => login().catch(console.error)} className="btn btn-ghost" style={{ padding: '4px', cursor: 'pointer' }} title={t('auth.loginGoogle')} aria-label={t('auth.loginGoogle')}>
                            <svg viewBox="0 0 24 24" width="20" height="20">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                            </svg>
                        </button>
                    )}
                    <button
                        onClick={toggleLanguage}
                        className="btn btn-ghost btn-icon"
                        title={language === 'en' ? 'Switch to Italian' : 'Passa a Inglese'}
                        aria-label={language === 'en' ? 'Switch to Italian' : 'Passa a Inglese'}
                    >
                        <Icon name="globe" size="1.2rem" />
                    </button>
                </div>
            </header>
            <main className="main-content">
                {children}
            </main>
            {!gmMobileChrome && (
                <nav className="mobile-nav">
                    {navItems.map(item => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`mobile-nav-item ${isActive(item.path) ? 'active' : ''}`}
                        >
                            {item.icon}
                            <span>{t(item.labelKey)}</span>
                        </Link>
                    ))}
                </nav>
            )}
        </div>
    );
}
