/**
 * QA n242 (docs/report/fix-qa-n242-testi.md): le note delle abilità dei mostri rimaste in inglese («Inganno +15 (+19 to Impersonate a human
 * version of themselves)» di Drusilla), tradotte nella tabella SKILL_NOTES_IT per tutte le creature dell'indice.
 */
import { describe, expect, it } from 'vitest';
import { monsterSkillsTextIt } from './monsterTextIt';

describe('QA n242: note delle abilità in italiano', () => {
    it('Drusilla, Huldra, Speaker of Svaryr: «+19 to Impersonate a human version of themselves»', () => {
        expect(monsterSkillsTextIt('Deception +15 (+19 to Impersonate a human version of themselves)'))
            .toBe('Inganno +15 (+19 a Impersonare una versione umana di sé)');
    });

    it('altre note con «to», «with», «for», «against» e due note nella stessa parentesi', () => {
        expect(monsterSkillsTextIt('Athletics +12 (+14 to Disarm, Grapple, or avoid being Disarmed)')).toBe('Atletica +12 (+14 a Disarmare, Afferrare o evitare di essere disarmato)');
        expect(monsterSkillsTextIt('Diplomacy +10 (+12 with demons)')).toBe('Diplomazia +10 (+12 con i demoni)');
        expect(monsterSkillsTextIt('Crafting +9 (+11 to Craft Traps and Snares)')).toBe('Artigianato +9 (+11 a Fabbricare trappole e trappole artigianali)');
        expect(monsterSkillsTextIt('Stealth +8 (+10 in animal form, +12 in pest form)')).toBe('Furtività +8 (+10 in forma animale, +12 in forma di parassita)');
        expect(monsterSkillsTextIt('Art Lore (+13 for visual arts) +11')).toBe('Conoscenza (Arte) (+13 per le arti visive) +11');
    });
});
