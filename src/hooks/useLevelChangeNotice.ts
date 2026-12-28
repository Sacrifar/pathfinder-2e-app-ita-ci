import { useEffect, useRef, useState } from 'react';
import type { Character } from '../types';
import { announceLevelChange, buildLevelSections, type LevelSectionsContext } from '../components/desktop/levelSections';

/** Quiet time after the last level change before the "Level N: K choices to make" notice (quick clicks on "+" give one notice, for the final level) */
const LEVEL_NOTICE_SETTLE_MS = 350;

type BuildSectionsInput = Omit<LevelSectionsContext, 'character'>;
type LevelSections = ReturnType<typeof buildLevelSections>;

interface UseLevelChangeNoticeParams {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** Sections of the plan of the character the plan has caught up with (empty when the plan is not needed) */
    buildSections: LevelSections;
    /** Character the plan was computed for (it follows `character` in slices) */
    planCharacter: Character;
    sectionsNeeded: boolean;
    /** Input of `buildLevelSections` for the character the sheet holds now (used when the plan is hidden) */
    sectionsInput: BuildSectionsInput;
}

/**
 * The single point where the level changes (top bar +/−, plan sidebar +/−, mobile level field): updates the character and
 * raises the level notice, so every control announces the same way. Returns `changeLevel`.
 */
export function useLevelChangeNotice({
    character, onCharacterUpdate, buildSections, planCharacter, sectionsNeeded, sectionsInput,
}: UseLevelChangeNoticeParams): (requestedLevel: number) => void {
    // Level the sheet was just moved to and has not announced yet (raised by the effect after `changeLevel`)
    const pendingLevelNotice = useRef<number | null>(null);
    // Level the sheet had before the first change of the current burst of clicks (a burst that ends there announces nothing)
    const levelNoticeBase = useRef<number>(1);
    // Level whose burst of clicks has settled (no further change for LEVEL_NOTICE_SETTLE_MS): only then is it announced
    const [settledLevelNotice, setSettledLevelNotice] = useState<number | null>(null);
    const levelNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => { if (levelNoticeTimer.current !== null) clearTimeout(levelNoticeTimer.current); }, []);

    const changeLevel = (requestedLevel: number) => {
        if (!Number.isFinite(requestedLevel)) return;
        const newLevel = Math.max(1, Math.min(20, Math.trunc(requestedLevel)));
        if (newLevel === (character.level || 1)) return;
        // Preserve ALL choices for builder mode/retraining
        // The character data keeps all selections regardless of level
        // recalculateCharacter handles applying only what's active at newLevel
        const updatedCharacter = {
            ...character,
            level: newLevel,
            // Keep all feats, boosts, and skillIncreases for builder mode
            feats: character.feats || [],
            abilityBoosts: character.abilityBoosts,
            skillIncreases: character.skillIncreases || {},
        };
        // The sheet's update handler recalculates (HP, skill proficiencies, other derived stats): doing it here too
        // would rebuild the whole character twice per click
        onCharacterUpdate(updatedCharacter);
        // The notice is raised by the effect below, once the sheet holds the character of the new level (see there).
        // Quick successive changes (two "+" in a row) restart the wait and are announced once, for the final level.
        // A burst starts from the character's level at its first click. A pending notice whose level the character no longer holds
        // (the level was changed from outside during the wait: another tab, cloud sync) belongs to a dead burst: start a new one.
        const currentLevel = character.level || 1;
        if (pendingLevelNotice.current === null || pendingLevelNotice.current !== currentLevel) levelNoticeBase.current = currentLevel;
        pendingLevelNotice.current = newLevel;
        setSettledLevelNotice(null);
        if (levelNoticeTimer.current !== null) clearTimeout(levelNoticeTimer.current);
        levelNoticeTimer.current = setTimeout(() => { levelNoticeTimer.current = null; setSettledLevelNotice(newLevel); }, LEVEL_NOTICE_SETTLE_MS);
    };

    // The "N choices to make" count of the level notice comes from the plan of the character the sheet now holds, i.e. the very
    // sections the badge counts, so notice and badge always agree. Plan visible (or mobile): wait until the plan has caught up with
    // that character (`planCharacter === character`, it is computed in slices) and reuse `buildSections`: nothing is rebuilt for the
    // notice. Plan hidden: `buildSections` is empty by design, so the plan is built once, here, for the notice only (a hidden plan
    // never reads as "no choices"). Cheap guard until a notice is pending.
    useEffect(() => {
        const level = pendingLevelNotice.current;
        if (level === null || settledLevelNotice !== level) return;
        // The burst settled but the sheet no longer holds that level (changed from outside during the wait): there is nothing
        // to announce, and a pending notice left here would block the next burst
        if ((character.level || 1) !== level) { pendingLevelNotice.current = null; return; }
        if (sectionsNeeded && planCharacter !== character) return;
        pendingLevelNotice.current = null;
        // + then − back to where the burst started: nothing changed, nothing to announce (same rule as a request for the current level)
        if (level === levelNoticeBase.current) return;
        const noticeSections = sectionsNeeded ? buildSections : buildLevelSections({ character, ...sectionsInput });
        announceLevelChange(noticeSections, level, sectionsInput.t);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- sectionsInput is rebuilt every render; its members change with the character, the language and the plan
    }, [character, settledLevelNotice, sectionsNeeded, planCharacter, buildSections, sectionsInput.t, sectionsInput.language, sectionsInput.getName, sectionsInput.choiceSummary,
        sectionsInput.ancestryName, sectionsInput.className, sectionsInput.secondaryClassName, sectionsInput.backgroundName,
        sectionsInput.heritageName, sectionsInput.selectedAncestry, sectionsInput.selectedBackground, sectionsInput.selectedClass,
        sectionsInput.onOpenSelection, sectionsInput.onOpenFeatBrowser]);

    return changeLevel;
}
