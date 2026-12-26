import { createContext } from 'react';
import type { BuildChoice } from '../desktop/LevelSidebar';

/** Read-only detail shown by the touch sheet's own DetailModal (outside the swipe track, so the overlay covers the whole screen). */
export interface SheetDetail {
    title: string;
    html: string;
    action?: BuildChoice['featAction'];
    /** Closes the detail and opens the picker («Edit») */
    edit?: () => void;
    note?: string;
    characterLevel?: number;
    featLevel?: number;
    /** Called by the sheet when it closes this detail («Close» or «Edit»): the owner stops keeping it up to date */
    onClose?: () => void;
}

/**
 * Provided by MobileCharacterSheet: panels rendered inside its swipe track ask it to open the detail instead of drawing their own modal.
 * A panel can call it again with a fresh detail while it is open (the character changed underneath), or with `null` to withdraw it.
 */
export const SheetDetailContext = createContext<((detail: SheetDetail | null) => void) | null>(null);
