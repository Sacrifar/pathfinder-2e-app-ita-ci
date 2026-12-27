import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ChunkBoundary } from './components/common/ChunkBoundary';
import { NoticeBoundary } from './components/common/NoticeBoundary';
import { NoticeClearance } from './utils/noticeClearance';
import { GameDataGate } from './components/common/GameDataGate';
import { PageLoader } from './components/common/PageLoader';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ResponsiveLayout } from './layouts/ResponsiveLayout';
import { GlobalDiceDisplay } from './components/common/GlobalDiceDisplay';
import { DiceRollerProvider } from './hooks/useDiceRoller';
import { useEscapeToClose } from './hooks/useEscapeToClose';
import { useDialogSwipe } from './hooks/useDialogSwipe';

import { SessionQueueGate } from './components/desktop/SessionQueueGate';
import { SessionRemovedNotice } from './components/common/SessionRemovedNotice';
import { PwaUpdateNotice } from './components/common/PwaUpdateNotice';
import { ChunkRecoveryNotice } from './components/common/ChunkRecoveryNotice';
import { StorageErrorNotice } from './components/common/StorageErrorNotice';
import { ShareLinkImport } from './components/common/ShareLinkImport';
import './styles/bottom-notices.css';
const GMSessionPage = lazy(() => import('./pages/GMSessionPage').then(m => ({ default: m.GMSessionPage })));

// Lazy load all page components for code splitting
const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const CharacterListPage = lazy(() => import('./pages/CharacterListPage').then(m => ({ default: m.CharacterListPage })));
const GMMonstersPage = lazy(() => import('./pages/GMMonstersPage').then(m => ({ default: m.GMMonstersPage })));
const BrowsePage = lazy(() => import('./pages/BrowsePage').then(m => ({ default: m.BrowsePage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const CharacterSheetPage = lazy(() => import('./pages/CharacterSheetPage'));
// Printable sheet (A4 pages), its own chunk: only loaded when the print view is opened
const PrintSheet = lazy(() => import('./components/print/PrintSheet'));

import { AuthProvider } from './contexts/AuthContext';

/** Rotte che usano i dati di gioco: i figli si rendono solo dopo `loadGameData()` (fase 8, lotto 2) */
function GameDataRoutes() {
    return <GameDataGate><Outlet /></GameDataGate>;
}

function BuilderRedirect() {
    const { characterId } = useParams<{ characterId: string }>();
    return <Navigate to={`/sheet/${characterId}`} replace />;
}

/** A lazy page whose chunk is gone (old build after a deploy): the error stops here, the page changes → the boundary resets (lotto H9b) */
function RouteChunkBoundary({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    return <ChunkBoundary resetKey={pathname}>{children}</ChunkBoundary>;
}

function App() {
    useEscapeToClose();
    useDialogSwipe();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    useEffect(() => {
        // Also covers the print view and a sheet still waiting for authentication.
        if (!/^\/(sheet|builder)(\/|$)/.test(pathname)) return;
        const leave = () => navigate('/characters', { replace: true });
        window.addEventListener('pf2e-archive-closed', leave);
        return () => window.removeEventListener('pf2e-archive-closed', leave);
    }, [navigate, pathname]);
    console.log('App component rendering');
    return (
        <>
        {/* The update / missing-content notices sit OUTSIDE the top-level boundary: if it ever shows its full-screen fallback they stay (lotto H9b) */}
        <NoticeBoundary>
        <div className="pwa-notice-stack">
            <PwaUpdateNotice />
            <ChunkRecoveryNotice />
        </div>
        <NoticeClearance />
        </NoticeBoundary>
        <ErrorBoundary>
        <AuthProvider>
            <StorageErrorNotice />
            <ShareLinkImport />
            <DiceRollerProvider>
                <GlobalDiceDisplay />
                <SessionQueueGate />
                <SessionRemovedNotice />
                <RouteChunkBoundary>
                <Suspense fallback={<PageLoader />}>
                    <Routes>
                        {/* Game-data gate: these routes wait for loadGameData(); the home and the 404 stay outside it */}
                        <Route element={<GameDataRoutes />}>
                            {/* Desktop Character Sheet - fullscreen, no wrapper */}
                            <Route path="/sheet" element={<CharacterSheetPage />} />
                            <Route path="/sheet/:id" element={<CharacterSheetPage />} />
                            {/* Print view: A4 pages, no layout around it */}
                            <Route path="/sheet/:id/print" element={<PrintSheet />} />
                        </Route>

                        {/* Main app with responsive layout */}
                        <Route path="/*" element={
                            <ResponsiveLayout>
                                {/* Inside the layout: a lazy page whose chunk is gone leaves the navigation in place */}
                                <RouteChunkBoundary>
                                <Routes>
                                    <Route path="/" element={<HomePage />} />
                                    <Route element={<GameDataRoutes />}>
                                        <Route path="/characters" element={<CharacterListPage />} />
                                        {/* The creation wizard was removed: old /builder links open the sheet */}
                                        <Route path="/builder" element={<Navigate to="/sheet" replace />} />
                                        <Route path="/builder/:characterId" element={<BuilderRedirect />} />
                                        <Route path="/gm/session" element={<GMSessionPage />} />
                                        <Route path="/join" element={<GMSessionPage />} />
                                        <Route path="/gm/monsters" element={<GMMonstersPage />} />
                                        <Route path="/browse" element={<BrowsePage />} />
                                        <Route path="/browse/:category" element={<BrowsePage />} />
                                    </Route>
                                    <Route path="*" element={<NotFoundPage />} />
                                </Routes>
                                </RouteChunkBoundary>
                            </ResponsiveLayout>
                        } />
                    </Routes>
                </Suspense>
                </RouteChunkBoundary>
            </DiceRollerProvider>
        </AuthProvider>
        </ErrorBoundary>
        </>
    );
}

export default App;

