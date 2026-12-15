import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { canEncodeAsQr } from '../utils/shareQr';
import { useLanguage } from './useLanguage';
import { Character } from '../types';
import {
    exportCharacterAsJSON,
    importCharacterFileAsNew,
    copyStatBlockToClipboard,
    printCharacterSheet,
} from '../utils/characterExport';
import { buildShareLink, copyTextToClipboard, type ShareLinkResult } from '../utils/shareLink';
import { flushCharacterStorage } from '../utils/characterStorage';
import { getPrintRoutePath } from '../utils/printRoute';
import { showActionNotice } from '../utils/actionNotice';

/**
 * Export, sharing and cloud actions of the sheet's main menu.
 */
export function useCharacterMenuActions(
    character: Character,
    _onCharacterUpdate?: (character: Character) => void,
) {
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [shareQrUrl, setShareQrUrl] = useState<string | null>(null);

    const handleExportJSON = () => {
        exportCharacterAsJSON(character);
    };

    const handleImportJSON = async (file: File) => {
        try {
            // Import as a NEW character (new id); the current character is left untouched
            const { character: newChar, missingCustom: missing, saved } = await importCharacterFileAsNew(file);
            // Custom content the file referenced but did not carry (and the library does not have): tell the user, never vanish silently
            const warning = missing.length > 0
                ? `\n\n${t('menu.importMissingCustom').replace('{count}', String(missing.length)).replace('{ids}', missing.join(', '))}`
                : '';
            // Local write failed (storage full/blocked): no success message; the sheet still opens from memory
            const importedText = t('menu.importedAsNew') || 'Character imported as a new character.';
            if (!saved.ok) alert(t('share.import.error.save'));
            else if (warning) alert(importedText + warning); // the warning must be read: stays an alert
            else showActionNotice(importedText); // clean success: a notice on the new sheet, no dialog
            navigate(`/sheet/${newChar.id}`);
        } catch {
            alert(t('menu.importError') || 'Failed to import character');
        }
    };

    const handleCopyStatBlock = async () => {
        try {
            await copyStatBlockToClipboard(character);
            alert(t('menu.copiedToClipboard') || 'Stat block copied to clipboard!');
        } catch {
            alert(t('menu.copyError') || 'Failed to copy stat block');
        }
    };

    const handlePrintPDF = () => {
        // Vista di stampa dedicata (pagine A4) in una scheda a parte, che apre da sola il dialogo di stampa.
        // La scheda nuova legge il personaggio dal localStorage: prima si scrive l'eventuale modifica in attesa.
        flushCharacterStorage();
        const opened = window.open(getPrintRoutePath(character.id, { autoPrint: true }), '_blank');
        // Finestra bloccata dal browser: ripiego sulla stampa della scheda viva (Ctrl+P)
        if (!opened) printCharacterSheet();
    };

    /** Copy the link (or show it in a prompt when copying fails) and tell the user. Returns when the message is closed. */
    const deliverLink = async (url: string, copiedMessage: string, promptExtra?: string) => {
        if (await copyTextToClipboard(url)) {
            alert(copiedMessage);
        } else {
            // Last resort: a prompt shows the whole link in a selectable field (alert() would truncate and not allow copying)
            window.prompt(promptExtra ? `${t('menu.linkCopyFailed')}\n${promptExtra}` : t('menu.linkCopyFailed'), url);
        }
    };

    /**
     * Share link: a SHORT link (snapshot stored in the cloud, needs a Google login) when possible, otherwise the long
     * link that carries the whole character. Every cloud problem falls back to the long link.
     */
    const handleShareLink = async () => {
        let reason: 'signedOut' | 'offline' | 'tooLarge' | 'failed' = 'signedOut';
        try {
            // Loaded on demand: the cloud service pulls Firebase, which a plain long link does not need
            const cloud = await import('../services/shareCloud');
            const short = await cloud.createShortShare(character);
            await deliverLink(short.url, t('menu.linkShortCopied').replace('{days}', String(cloud.SHARE_TTL_DAYS)));
            return;
        } catch (error) {
            const code = error instanceof Error && error.name === 'ShortShareCreateError' ? (error as Error & { code?: string }).code : undefined;
            reason = code === 'not-signed-in' ? 'signedOut'
                : code === 'offline' ? 'offline'
                : code === 'too-large' ? 'tooLarge'
                : 'failed';
            if (reason === 'failed') console.error('Failed to create short share link:', error);
        }

        let link: ShareLinkResult;
        try {
            link = await buildShareLink(character);
        } catch (error) {
            console.error('Failed to generate share link:', error);
            alert(t('menu.linkError'));
            return;
        }
        let message: string;
        if (reason === 'signedOut') {
            message = link.tooLong
                ? t('menu.linkSignInHintLong').replace('{length}', String(link.length))
                : t('menu.linkSignInHint');
        } else {
            const why = t(`menu.linkShortReason.${reason}`);
            message = (link.tooLong ? t('menu.linkShortFailedLong') : t('menu.linkShortFailed'))
                .replace('{reason}', why)
                .replace('{length}', String(link.length));
        }
        await deliverLink(link.url, message, reason === 'signedOut' ? t('menu.linkSignInTip') : undefined);
    };

    /** QR del link: il link corto (se c'è il login) o quello lungo; se è troppo lungo per un QR leggibile lo si dice. */
    const handleShareQr = async () => {
        let url: string | null = null;
        try {
            const cloud = await import('../services/shareCloud');
            url = (await cloud.createShortShare(character)).url;
        } catch {
            // nessun login o rete: ripiego sul link lungo
        }
        if (!url) {
            try {
                url = (await buildShareLink(character)).url;
            } catch (error) {
                console.error('Failed to generate share link:', error);
                alert(t('menu.linkError'));
                return;
            }
        }
        if (!canEncodeAsQr(url)) {
            alert(t('share.qr.tooLong'));
            return;
        }
        setShareQrUrl(url);
    };

    return {
        shareQrUrl,
        closeShareQr: () => setShareQrUrl(null),
        handleShareQr,
        handleExportJSON,
        handleImportJSON,
        handleCopyStatBlock,
        handlePrintPDF,
        handleShareLink,
    };
}
