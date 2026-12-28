import { describe, expect, it } from 'vitest';
import { getFeatById } from '../data';
import { getBattleForms } from '../data/battleForms';
import { incantesimo, personaggio, talento } from '../pages/personaggioTestUtils';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { makePrintTranslator } from './printSheet';
import { repertoireSpellRanks } from './spellHeightening';
import { getBattleFormChoices } from './battleFormTab';
import { checkPrerequisites } from './prereqValidator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { recalculateCharacter } from './characterRecalculator';
import { activateStance, getActiveStanceDetails } from './guardianTaunt';
import { getActiveStrikeStance, setStrikeStance } from './grantedUnarmedStrikes';
import { isToggleOn, setSituationToggle } from './situationalToggles';
import { activateArcaneCascade } from './magusHybridStudy';
import { activateStance as monkStance } from './monkStances';
import { setActiveFighterStance } from './fighterStanceSystem';

describe('Privilegi e forme di classe', () => {
    it('L4.4 il piano conserva il grado del prestito alla riapertura, lo sospende e lo rilascia al cambio', () => {
        const pg = personaggio('Sorcerer', { level: 8, classSpecializationId: 'bloodline_imperial',
            feats: [talento('Arcane Evolution', 4)] });
        const fireball = incantesimo('Fireball');
        const plan = (c: typeof pg, key: string) => getFeaturePlanChoices(c, {
            t: makePrintTranslator('it'), language: 'it', getName: s => s.name,
        }).find(slot => slot.id.startsWith('arcane-evolution-' + key + '-'))!;
        const base = recalculateCharacter(plan(pg, 'spell').select(pg, fireball));
        const ranked = prepareStoredCharacter(recalculateCharacter(plan(base, 'rank').select(base, '4')));
        expect(repertoireSpellRanks(ranked).get(fireball)).toMatchObject({ placed: 4, signature: false });
        const low = recalculateCharacter({ ...ranked, level: 6 });
        expect(repertoireSpellRanks(low).has(fireball)).toBe(false);
        const back = recalculateCharacter({ ...low, level: 8 });
        expect(repertoireSpellRanks(back).get(fireball)?.placed).toBe(4);
        const changed = recalculateCharacter(plan(back, 'spell').select(back, incantesimo('Fear')));
        expect(repertoireSpellRanks(changed).has(fireball)).toBe(false);
        expect(changed.spellcasting?.spellRanks?.[fireball]).toBeUndefined();
    });

    it('L4.10 cambia postura in entrambi i versi senza spegnere altre spunte', () => {
        const c = personaggio('Guardian', { level: 8, feats: [talento('Covering Stance', 2), talento('Crane Stance', 4)] });
        const base = { ...c, activeToggles: ['self:effect:heroism', 'raise-haft'] };
        const crane = setStrikeStance(base, 'stance:crane-stance', true);
        expect(getActiveStrikeStance(crane)).toBeDefined();
        const guardian = activateStance(crane, 'covering-stance');
        expect(getActiveStanceDetails(guardian)).toBeTruthy();
        expect.soft(getActiveStrikeStance(guardian)).toBeUndefined();
        expect.soft(guardian.activeToggles).toEqual(base.activeToggles);
        const back = recalculateCharacter(setStrikeStance(guardian, 'stance:crane-stance', true));
        expect(getActiveStanceDetails(back)).toBeNull();
        expect(getActiveStrikeStance(back)).toBeDefined();
    });

    it('L4.10 Cascata, Guardiano, Gru e posizioni della scheda si escludono nei due versi e al caricamento', () => {
        const pg = personaggio('Magus', { level: 8, classSpecializationId: 'study_laughing_shadow',
            feats: [talento('Guardian Dedication', 2), talento('Covering Stance', 4), talento('Crane Stance', 6), talento('Everstand Stance', 8)] });
        const kept = ['self:effect:heroism', 'raise-haft', 'terrain:forest'];
        const base = { ...pg, activeToggles: kept };
        const cascade = 'self:effect:arcane-cascade';
        const active = activateArcaneCascade(base);
        expect(isToggleOn(active, cascade)).toBe(true);
        const enter = [
            (c: typeof pg) => activateStance(c, 'covering-stance'),
            (c: typeof pg) => setStrikeStance(c, 'stance:crane-stance', true),
            (c: typeof pg) => monkStance(c, 'crane-stance'),
            (c: typeof pg) => setActiveFighterStance(c, 'everstand-stance'),
            (c: typeof pg) => setSituationToggle(c, 'self:effect:crane-stance', true),
        ];
        const other = (c: typeof pg) => !!(getActiveStanceDetails(c) || getActiveStrikeStance(c)
            || c.activeFighterStance || c.activeToggles?.includes('self:effect:crane-stance'));
        for (const stance of enter) {
            const changed = recalculateCharacter(stance(active));
            expect(other(changed)).toBe(true);
            expect.soft(isToggleOn(changed, cascade)).toBe(false);
            expect(changed.activeToggles).toEqual(expect.arrayContaining(kept));
            const back = recalculateCharacter(setSituationToggle(changed, cascade, true));
            expect(isToggleOn(back, cascade)).toBe(true);
            expect.soft(other(back)).toBe(false);
            expect.soft(back.activeToggles).toEqual(kept);
            const saved = prepareStoredCharacter({ ...stance(base), magusHybridStudy: active.magusHybridStudy });
            expect.soft([other(saved), isToggleOn(saved, cascade)].filter(Boolean)).toHaveLength(1);
            expect(prepareStoredCharacter(saved).activeToggles).toEqual(saved.activeToggles);
        }
    });

    it('L4.12 vecchio salvataggio, con o senza la spunta nuova: +4 una sola volta e spegnibile', () => {
        const base = personaggio('Animist', { level: 8, feats: [talento('Relinquish Control', 1)] });
        const atom = 'self:effect:relinquish-control-save';
        const bonuses = (c: typeof base) => c.buffs.filter(b => b.source?.includes('Relinquish Control') && b.bonus === 4);
        for (const activeToggles of [[], [atom]]) {
            const pg = prepareStoredCharacter({ ...base, activeToggles, animistApparitions: { boundApparitions: [], relinquishControlActive: true } });
            expect(bonuses(pg)).toHaveLength(1);
            expect(pg.activeToggles?.filter(t => t === atom)).toHaveLength(1);
            expect(bonuses(prepareStoredCharacter({ ...pg, activeToggles: [] }))).toHaveLength(0);
        }
    });

    it('L4.5 il Credo della Battaglia non concede il requisito di Maker of Miracles', () => {
        const cleric = personaggio('Cleric', { level: 20 });
        const feat = getFeatById('maker-of-miracles')!;
        expect(checkPrerequisites(feat, cleric).met).toBe(true);
        const credo = { ...cleric, classSpecializationId: 'doctrine_battle_creed' };
        expect(checkPrerequisites(feat, credo)).toMatchObject({ met: false, unmet: ['miraculous spell'] });
    });

    it('L4.6 opzioni mostruose solo al grado 8 con talento e apparizione in sintonia', () => {
        const def = getBattleForms().find(f => f.name === 'Devouring Dark Form')!;
        const pg = personaggio('Animist', { level: 16 });
        const feat = talento('Monstrous Inclinations', 16);
        const choices = (feats = [feat], boundApparitions = ['lurker-in-devouring-dark'], rank = 8, level = 16) =>
            getBattleFormChoices({ ...pg, feats, level, animistApparitions: { boundApparitions } }, def, 'spell', rank)
                .flatMap(c => c.options.map(o => o.key));
        const extra = ['cave-worm', 'sea-serpent'];
        expect(choices()).toEqual(expect.arrayContaining(extra));
        expect(choices([{ ...feat, featId: 'monstrous-inclinations' }])).toEqual(choices());
        for (const list of [choices([]), choices([feat], []), choices([feat], undefined, 7), choices([feat], undefined, 8, 15)]) {
            expect(list).toContain('shark');
            expect(list.filter(s => extra.includes(s))).toEqual([]);
        }
    });
});
