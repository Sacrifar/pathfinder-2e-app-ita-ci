import { useBackToClose } from '../../hooks/useBackToClose';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { Character } from '../../types';
import { ancestries, classes } from '../../data';
import { useAuth } from '../../contexts/AuthContext';
import { Icon } from '../common/Icon';
import { useLogoutConfirm } from '../common/useLogoutConfirm';
import { activeSession, cancelPendingEntry, joinSession, leaveSession, type Member } from '../../services/gmSession';
import { sessionErrorKey } from '../../services/sessionFeedback';
import { useSessionEntry } from '../../hooks/useSessionEntry';
import { SessionAlert } from '../common/SessionAlert';
import { useSessionClosed } from '../../hooks/useSessionClosed';
import { getSessionCharacterStats } from '../../services/gmSessionCharacter';
import { memberNames } from '../../utils/sessionPlayerNames';
import { SessionSheetSwitch } from './SessionSheetSwitch';
import type { PhoneInterface } from '../mobile-nuova/usePhoneInterface';

interface MainMenuProps {
    mobile?: boolean;
    phoneInterface?: { current: PhoneInterface; choose: (value: PhoneInterface) => void };
    isOpen: boolean;
    character: Character;
    onClose: () => void;
    onExportJSON: () => void;
    onImportJSON: (file: File) => void;
    onCopyStatBlock: () => void;
    onPrintPDF: () => void;
    onShareLink: () => Promise<void>;
    /** Mostra il codice QR del link di condivisione (opzionale: senza, il pulsante non compare). */
    onShareQr?: () => Promise<void>;
    onShowVariantRules?: () => void;
    onShowCustomSlots?: () => void;
    onShowCustomPack?: () => void;
}

// The same sheet may have been reopened while the member write was queued.
const menuEntry = React.createRef<HTMLDivElement>();

export const MainMenu: React.FC<MainMenuProps> = ({
    mobile = false,
    phoneInterface,
    isOpen,
    character,
    onClose,
    onExportJSON,
    onImportJSON,
    onCopyStatBlock,
    onPrintPDF,
    onShareLink,
    onShareQr,
    onShowVariantRules,
    onShowCustomSlots,
    onShowCustomPack,
}) => {
    useBackToClose(isOpen, onClose);
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const navigate = useNavigate();
    const { user, login, loading: authLoading } = useAuth();
    const { requestLogout, dialog: logoutDialog } = useLogoutConfirm();
    const [sessionActive, setSessionActive] = React.useState(activeSession());
    // QA #302 (2): the session box says it when the GM closed the table (watched only while the menu is open)
    const sessionClosed = useSessionClosed(isOpen ? sessionActive?.code : undefined);
    const [sessionCodeInput, setSessionCodeInput] = React.useState('');
    const { start, busy: isJoining } = useSessionEntry();
    const [isSharing, setIsSharing] = React.useState(false);
    const [sessionError, setSessionError] = React.useState<ReturnType<typeof sessionErrorKey> | false>(false);
    const [importJSONText, setImportJSONText] = React.useState('');
    const drawer = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        if (!mobile || !isOpen) return;
        const previousFocus = document.activeElement as HTMLElement | null;
        const focusable = () => Array.from(drawer.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href]') || []);
        focusable()[0]?.focus();
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
            if (event.key !== 'Tab') return;
            const elements = focusable();
            const next = event.shiftKey ? elements[elements.length - 1] : elements[0];
            const boundary = event.shiftKey ? elements[0] : elements[elements.length - 1];
            if (document.activeElement === boundary) { event.preventDefault(); next?.focus(); }
        };
        document.addEventListener('keydown', handleKey);
        return () => { document.removeEventListener('keydown', handleKey); previousFocus?.focus(); };
    }, [mobile, isOpen, onClose]);

    React.useEffect(() => {
        const update = () => {
            const active = activeSession();
            setSessionActive(active);
            if (active) {
                setSessionError(false);
                setSessionCodeInput('');
            }
        };
        window.addEventListener('pf2e-session', update);
        update();
        return () => window.removeEventListener('pf2e-session', update);
    }, [user]);

    const handleJoinFromMenu = async () => {
        if (!user) {
            await login();
            return;
        }
        const cleanCode = sessionCodeInput.trim().toUpperCase();
        if (!/^[A-F0-9]{8}$/.test(cleanCode)) return;
        setSessionError(false);
        try {
            const member: Member = {
                uid: user.uid,
                characterId: character.id,
                ...getSessionCharacterStats(character),
                ...memberNames(user.uid, character.name, user.displayName),
                connected: true,
            };
            await start('join', async () => {
                await joinSession(cleanCode, member, () => menuEntry.current?.dataset.characterId === member.characterId);
                setSessionCodeInput('');
            });
        } catch (err) {
            console.error('Failed to join session from menu:', err);
            setSessionError(sessionErrorKey(err));
        }
    };

    const handleLeaveFromMenu = async () => {
        try {
            await leaveSession();
        } catch (err) {
            console.error('Failed to leave session from menu:', err);
        }
    };

    // Get ancestry and class names for display
    const ancestryName = (() => { const a = ancestries.find(a => a.id === character.ancestryId); return a ? getName(a) : character.ancestryId; })();
    const className = (() => { const c = classes.find(c => c.id === character.classId); return c ? getName(c) : character.classId; })();

    if (!isOpen) return null;

    const handleImportClick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file) {
                onImportJSON(file);
            }
        };
        input.click();
    };

    const handleExportJSON = () => {
        onExportJSON();
        onClose();
    };

    const handleCopyStatBlock = () => {
        onCopyStatBlock();
        onClose();
    };

    const handlePrintPDF = () => {
        onPrintPDF();
        onClose();
    };

    const handleShareLink = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isSharing) return;
        setIsSharing(true);
        onShareLink().catch((err) => {
            console.error('Share link error:', err);
        }).finally(() => {
            setIsSharing(false);
            onClose();
        });
    };

    const handleShareQr = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isSharing || !onShareQr) return;
        setIsSharing(true);
        onShareQr().catch((err) => {
            console.error('Share QR error:', err);
        }).finally(() => {
            setIsSharing(false);
            onClose();
        });
    };

    const buttonStyle = {
        width: '100%',
        padding: '12px 20px',
        background: 'none',
        border: 'none',
        color: 'var(--text-primary, #fff)',
        textAlign: 'left' as const,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        fontSize: '14px',
    };

    return (
        <>
            <div
                className="main-menu-overlay"
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.5)',
                    zIndex: 9999,
                }}
                onClick={onClose}
            />
            <div
                className="main-menu-sidebar"
                ref={drawer}
                role={mobile ? 'dialog' : undefined}
                aria-modal={mobile || undefined}
                aria-label={mobile ? t('menu.title') : undefined}
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '320px',
                    maxWidth: '90%',
                    height: '100%',
                    background: 'var(--bg-elevated, #1a1a1a)',
                    borderRight: '1px solid var(--border-primary, #333)',
                    overflowY: 'auto',
                    zIndex: 10000,
                    pointerEvents: 'auto',
                }}
            >
                {/* Header */}
                <div style={{
                    padding: '20px',
                    borderBottom: '1px solid var(--border-primary, #333)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                }}>
                    <h2 style={{
                        margin: 0,
                        fontSize: '20px',
                        color: 'var(--text-primary, #fff)',
                    }}>
                        {t('menu.title') || 'Menu'}
                    </h2>
                    <button
                        onClick={onClose}
                        aria-label={t('ui.close') || 'Close'}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-secondary, #888)',
                            fontSize: '24px',
                            cursor: 'pointer',
                            padding: '4px 8px',
                        }}
                    >
                        <Icon name="close" size={24} />
                    </button>
                </div>

                {/* Character Info */}
                <div style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border-primary, #333)',
                }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                    }}>
                        <div style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            background: 'var(--color-primary, #3b82f6)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: 'white',
                        }}>
                            {character.level}
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{
                                fontSize: '16px',
                                fontWeight: 'bold',
                                color: 'var(--text-primary, #fff)',
                            }}>
                                {character.name || t('character.unnamed')}
                            </div>
                            <div style={{
                                fontSize: '14px',
                                color: 'var(--text-secondary, #888)',
                            }}>
                                {ancestryName} • {className}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Menu Sections */}
                <div style={{ padding: '8px 0' }}>
                    {/* Navigation Section */}
                    <div style={{ marginBottom: '16px' }}>
                        <div style={{
                            padding: '8px 20px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            textTransform: 'uppercase',
                            color: 'var(--text-muted, #666)',
                            letterSpacing: '0.5px',
                        }}>
                            {t('menu.navigation') || 'Navigation'}
                        </div>

                        {/* Back to Home */}
                        <button
                            onClick={() => {
                                navigate('/');
                                onClose();
                            }}
                            style={buttonStyle}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                            <Icon name="home" size={18} />
                            <span>{t('menu.backToHome') || 'Back to Home'}</span>
                        </button>
                    </div>

                    {mobile && <div>
                        {phoneInterface && <fieldset className="phone-ui-choice">
                            <legend>{t('phone.interface')}</legend>
                            {(['nuova', 'attuale'] as const).map(value => (
                                <button key={value} type="button" aria-pressed={phoneInterface.current === value}
                                    onClick={() => { phoneInterface.choose(value); onClose(); }}>
                                    {t(`phone.${value}`)}
                                </button>
                            ))}
                        </fieldset>}
                        <button type="button" style={buttonStyle} onClick={() => { navigate('/characters'); onClose(); }}><Icon name="user" size={18} /><span>{t('nav.characters')}</span></button>
                        <button type="button" style={buttonStyle} onClick={() => { navigate('/browse/feats'); onClose(); }}><Icon name="search" size={18} /><span>{t('actions.browseFeat')}</span></button>
                    </div>}

                    {/* Remote GM Session Section */}
                    <div style={{ marginBottom: '16px' }}>
                        <div style={{
                            padding: '8px 20px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            textTransform: 'uppercase',
                            color: 'var(--text-muted, #666)',
                            letterSpacing: '0.5px',
                        }}>
                            {t('menu.remoteSession') || 'Remote GM Session'}
                        </div>

                        {sessionActive && sessionActive.uid === user?.uid ? (
                            <div style={{
                                padding: '12px 16px',
                                margin: '0 12px',
                                background: 'rgba(16, 185, 129, 0.1)',
                                borderRadius: '8px',
                                border: '1px solid rgba(16, 185, 129, 0.3)',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <div style={{ fontSize: '13px', color: sessionClosed ? 'var(--desktop-text-secondary)' : '#10b981', fontWeight: 600 }}>
                                        <Icon name={sessionClosed ? 'status-dot' : 'online'} /> {sessionClosed ? t('mobileSheet.session.closed') : t('menu.sessionActive') || 'Session active'}
                                    </div>
                                    <span style={{
                                        fontFamily: 'monospace',
                                        fontWeight: 'bold',
                                        background: 'rgba(0,0,0,0.3)',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        color: '#e5e7eb'
                                    }}>
                                        {sessionActive.code}
                                    </span>
                                </div>
                                <SessionSheetSwitch character={character} />
                                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate('/join');
                                            onClose();
                                        }}
                                        className="btn btn-secondary"
                                        style={{ flex: 1, padding: '6px 10px', fontSize: '12px' }}
                                    >
                                        {t('menu.openSessionDetails') || 'Dettagli'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleLeaveFromMenu}
                                        title={sessionActive.gm ? t('gm.leaveGmHint') : t('gm.disconnectHint')}
                                        className="btn btn-ghost"
                                        style={{ padding: '6px 10px', fontSize: '12px', color: '#ef4444' }}
                                    >
                                        {sessionActive.gm ? t('gm.leaveGm') : t('gm.disconnect') || 'Esci'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div style={{ padding: '0 12px' }}>
                                {!user && authLoading ? (
                                    <div role="status" aria-live="polite" style={{ padding: '10px 14px', fontSize: '12px', color: 'var(--text-muted, #888)' }}>
                                        {t('auth.checking')}
                                    </div>
                                ) : !user ? (
                                    <button
                                        type="button"
                                        data-auth-login
                                        onClick={() => login()}
                                        style={{
                                            ...buttonStyle,
                                            padding: '10px 14px',
                                            borderRadius: '6px',
                                            background: 'rgba(255, 255, 255, 0.04)',
                                            color: '#93c5fd',
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'}
                                    >
                                        <Icon name="wifi" size={16} />
                                        <span>{t('auth.loginGoogle') || 'Accedi per connetterti'}</span>
                                    </button>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <div className="menu-session-entry" ref={menuEntry} data-character-id={character.id}>
                                            <input
                                                type="text"
                                                maxLength={8}
                                                placeholder={t('menu.joinSessionCode') || 'Codice (8 car.)'}
                                                value={sessionCodeInput}
                                                disabled={isJoining}
                                                onChange={e => {
                                                    cancelPendingEntry();
                                                    setSessionError(false);
                                                    setSessionCodeInput(e.target.value.toUpperCase());
                                                }}
                                                style={{
                                                    flex: 1,
                                                    padding: '6px 8px',
                                                    fontSize: '12px',
                                                    fontFamily: 'monospace',
                                                    background: 'rgba(0,0,0,0.3)',
                                                    border: '1px solid var(--border-primary, #333)',
                                                    borderRadius: '6px',
                                                    color: '#fff',
                                                    textTransform: 'uppercase',
                                                }}
                                            />
                                            <button
                                                type="button"
                                                onClick={handleJoinFromMenu}
                                                disabled={isJoining || !/^[A-F0-9]{8}$/.test(sessionCodeInput.trim().toUpperCase())}
                                                className="btn btn-primary"
                                                style={{ padding: '6px 10px', fontSize: '12px', whiteSpace: 'nowrap' }}
                                            >
                                                {t(isJoining ? 'gm.sessionJoining' : 'menu.joinSession')}
                                            </button>
                                        </div>
                                        {sessionError && <SessionAlert>{t(sessionError)}</SessionAlert>}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Variant Rules Section */}
                    {onShowVariantRules && (
                        <div style={{ marginBottom: '16px' }}>
                            <div style={{
                                padding: '8px 20px',
                                fontSize: '12px',
                                fontWeight: 'bold',
                                textTransform: 'uppercase',
                                color: 'var(--text-muted, #666)',
                                letterSpacing: '0.5px',
                            }}>
                                {t('menu.variantRules') || 'Variant Rules'}
                            </div>

                            <button
                                onClick={() => {
                                    // This menu item unmounts. The mobile drawer already restores its opener.
                                    if (!mobile) document.querySelector<HTMLElement>('.topbar-menu-btn')?.focus({ preventScroll: true });
                                    onShowVariantRules();
                                    onClose();
                                }}
                                style={buttonStyle}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                                <Icon name="settings" size={18} />
                                <span>{t('menu.configureVariantRules') || 'Configure Variant Rules'}</span>
                            </button>

                            {onShowCustomSlots && (
                                <button
                                    onClick={() => {
                                        onShowCustomSlots();
                                        onClose();
                                    }}
                                    style={buttonStyle}
                                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                >
                                    <Icon name="settings" size={18} />
                                    <span>{t('menu.customSlots')}</span>
                                </button>
                            )}

                            {onShowCustomPack && (
                                <button
                                    onClick={() => {
                                        onShowCustomPack();
                                        onClose();
                                    }}
                                    style={buttonStyle}
                                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                >
                                    <Icon name="settings" size={18} />
                                    <span>{t('customPackUi.open')}</span>
                                </button>
                            )}

                            {/* Active variant rules indicators (the deck of critical cards is a table option, not counted: as in VariantRulesPanel) */}
                            {Object.values({ ...character.variantRules, criticalDeck: false, criticalDeckDeadly: false }).filter(Boolean).length > 0 && (
                                <div style={{
                                    padding: '8px 20px',
                                    fontSize: '11px',
                                    color: 'var(--color-warning, #f59e0b)',
                                }}>
                                    {Object.values({ ...character.variantRules, criticalDeck: false, criticalDeckDeadly: false }).filter(Boolean).length} {t('menu.activeVariantRules') || 'active'}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Export & Backup Section */}
                    <div>
                        <div style={{
                            padding: '8px 20px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            textTransform: 'uppercase',
                            color: 'var(--text-muted, #666)',
                            letterSpacing: '0.5px',
                        }}>
                            {t('menu.exportSection') || 'Export & Backup'}
                        </div>

                        {/* JSON Export */}
                        <button
                            onClick={handleExportJSON}
                            style={buttonStyle}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                            <Icon name="export" size={18} />
                            <span>{t('menu.exportJSON') || 'Export as JSON'}</span>
                        </button>

                        {/* JSON Import */}
                        <button
                            onClick={handleImportClick}
                            style={buttonStyle}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                            <Icon name="import" size={18} />
                            <span>{t('menu.importJSON') || 'Import from JSON'}</span>
                        </button>

                        <div style={{ padding: '8px 20px' }}>
                            <label style={{ display: 'block', fontSize: '13px' }}>
                                {t('menu.pasteJSON')}
                                <textarea
                                    value={importJSONText}
                                    onChange={(e) => setImportJSONText(e.target.value)}
                                    placeholder={t('menu.pasteJSON')}
                                    rows={5}
                                    spellCheck={false}
                                    style={{
                                        display: 'block',
                                        width: '100%',
                                        boxSizing: 'border-box',
                                        marginTop: '8px',
                                        padding: '8px',
                                        resize: 'vertical',
                                        background: 'var(--bg-secondary, #2a2a2a)',
                                        color: 'var(--text-primary, #fff)',
                                        border: '1px solid var(--desktop-border-light)',
                                        borderRadius: '4px',
                                    }}
                                />
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    // Reuse the file import pipeline.
                                    onImportJSON(new File([importJSONText.trim()], 'character.json', { type: 'application/json' }));
                                }}
                                style={{ ...buttonStyle, marginTop: '8px' }}
                            >
                                <Icon name="import" size={18} />
                                <span>{t('menu.importPastedJSON')}</span>
                            </button>
                        </div>

                        {/* Copy Stat Block */}
                        <button
                            onClick={handleCopyStatBlock}
                            style={buttonStyle}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                            <Icon name="clipboard" size={18} />
                            <span>{t('menu.copyStatBlock') || 'Copy Stat Block'}</span>
                        </button>

                        {/* Print PDF */}
                        <button
                            onClick={handlePrintPDF}
                            style={buttonStyle}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                            <Icon name="print" size={18} />
                            <span>{t('menu.printPDF') || 'Print / Save as PDF'}</span>
                        </button>
                    </div>

                    {/* Share & Cloud Section */}
                    <div style={{ marginTop: '16px' }}>
                        <div style={{
                            padding: '8px 20px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            textTransform: 'uppercase',
                            color: 'var(--text-muted, #666)',
                            letterSpacing: '0.5px',
                        }}>
                            {t('menu.shareSection') || 'Share & Cloud'}
                        </div>

                        {/* Google Auth Status / Login */}
                        {user ? (
                            <div style={{
                                padding: '10px 20px',
                                margin: '0 12px 10px 12px',
                                background: 'rgba(255, 255, 255, 0.05)',
                                borderRadius: '8px',
                                border: '1px solid var(--border-primary, #333)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '10px'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                                    {user.photoURL ? (
                                        <img
                                            src={user.photoURL}
                                            alt={user.displayName || 'Google user'}
                                            style={{ width: '28px', height: '28px', borderRadius: '50%' }}
                                        />
                                    ) : (
                                        <div style={{
                                            width: '28px',
                                            height: '28px',
                                            borderRadius: '50%',
                                            background: '#4285F4',
                                            color: 'white',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '13px',
                                            fontWeight: 'bold'
                                        }}>
                                            {(user.displayName || user.email || 'U')[0].toUpperCase()}
                                        </div>
                                    )}
                                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        <div style={{ fontSize: '13px', color: 'var(--text-primary, #fff)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {user.displayName || user.email}
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#10b981' }}>
                                            <Icon name="check" /> {t('auth.cloudStorage') || 'Cloud attivo'}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={requestLogout}
                                    className="btn btn-ghost"
                                    style={{
                                        padding: '4px 8px',
                                        fontSize: '11px',
                                        color: 'var(--text-secondary, #888)',
                                        cursor: 'pointer'
                                    }}
                                    title={t('auth.logout') || 'Esci'}
                                >
                                    {t('auth.logout') || 'Esci'}
                                </button>
                                {logoutDialog}
                            </div>
                        ) : authLoading ? (
                            <div role="status" aria-live="polite" style={{ margin: '0 12px 10px 12px', padding: '8px 12px', fontSize: '12px', color: 'var(--text-muted, #888)' }}>
                                {t('auth.checking')}
                            </div>
                        ) : (
                            <button
                                data-auth-login
                                onClick={async () => {
                                    try {
                                        await login();
                                    } catch (e) {
                                        console.error('Login error:', e);
                                    }
                                }}
                                style={{
                                    ...buttonStyle,
                                    margin: '0 12px 10px 12px',
                                    width: 'calc(100% - 24px)',
                                    background: 'rgba(66, 133, 244, 0.12)',
                                    border: '1px solid rgba(66, 133, 244, 0.4)',
                                    borderRadius: '8px',
                                    color: '#93c5fd',
                                    fontWeight: 500,
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(66, 133, 244, 0.22)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(66, 133, 244, 0.12)'}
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

                        {/* Share Link */}
                        <button
                            onClick={handleShareLink}
                            disabled={isSharing}
                            aria-busy={isSharing}
                            style={{ ...buttonStyle, ...(isSharing ? { opacity: 0.7, cursor: 'progress' } : {}) }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                            <Icon name="link" size={18} />
                            <span>{isSharing ? t('menu.linkCreating') : (t('menu.shareLink') || 'Share Link')}</span>
                        </button>

                        {/* QR of the share link */}
                        {onShareQr && (
                            <button
                                onClick={handleShareQr}
                                disabled={isSharing}
                                style={{ ...buttonStyle, ...(isSharing ? { opacity: 0.7, cursor: 'progress' } : {}) }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-secondary, #2a2a2a)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                                <Icon name="link" size={18} />
                                <span>{t('menu.shareQr')}</span>
                            </button>
                        )}
                    </div>

                    {/* Local Storage Info */}
                    <div style={{ marginTop: '16px', padding: '16px 20px' }}>
                        <div style={{
                            fontSize: '12px',
                            color: 'var(--text-secondary, #888)',
                            lineHeight: '1.5',
                        }}>
                            <div><Icon name="save" /> {t('menu.autoSave') || 'Auto-save enabled'}</div>
                            <div style={{ marginTop: '4px', fontSize: '11px', opacity: 0.7 }}>
                                {t('menu.lastSaved') || 'Last saved'}: {new Date(character.updatedAt).toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default MainMenu;
