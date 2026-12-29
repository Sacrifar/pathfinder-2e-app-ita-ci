import { describe, expect, it } from 'vitest';
import { ancestries, getFeatById } from '../data';
import { getBattleForms } from '../data/battleForms';
import { incantesimo, personaggio, talento } from '../pages/personaggioTestUtils';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { makePrintTranslator } from './printSheet';
import { repertoireSpellRanks } from './spellHeightening';
import { getBattleFormChoices } from './battleFormTab';
import { checkPrerequisites } from './prereqValidator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { recalculateCharacter } from './characterRecalculator';
import { activateStance, deactivateStance as exitGuardianStance, getActiveStanceDetails } from './guardianTaunt';
import { getActiveStrikeStance, getGrantedUnarmedStrikes, setStrikeStance } from './grantedUnarmedStrikes';
import { listOptionalRollModifiers } from './situationalEffects';
import { isToggleOn, setSituationToggle } from './situationalToggles';
import { activateArcaneCascade, deactivateArcaneCascade } from './magusHybridStudy';
import { activateStance as monkStance, deactivateStance as exitMonkStance } from './monkStances';
import { clearActiveFighterStance, setActiveFighterStance } from './fighterStanceSystem';
import type { Character } from '../types';

describe('L4.10 stessa posizione dalla barra, dal pannello e dalla finestra', () => {
    const human = () => ancestries.find(a => a.name === 'Human')!.id;
    const cases = [
        ['Gorilla Stance', 'Gorilla Pound', 'Gorilla Slam'],
        ['Stoked Flame Stance', 'Inner Fire (Monk)', 'Flashing Spark'],
        ['Twisting Petal Stance', 'Scattering in Spring', 'Gale Blossom'],
    ];
    for (const [stance, feat, strike] of cases) {
        const slug = stance.toLowerCase().replace(/ /g, '-');
        const bar = 'stance:' + slug;
        const effect = 'self:effect:' + slug;
        const panel = feat === 'Scattering in Spring' ? 'scattering-in-spring' : effect;
        const fromBar = (c: Character, on = true) => recalculateCharacter(setStrikeStance(c, bar, on));
        const fromPanel = (c: Character) => recalculateCharacter(setSituationToggle(c, panel, true));
        const strikes = (c: Character) => getGrantedUnarmedStrikes(c).map(w => w.name);
        const check = (c: Character, on: boolean) => {
            expect.soft(strikes(c).filter(name => name === strike)).toHaveLength(on ? 1 : 0);
            expect.soft(isToggleOn(c, effect)).toBe(on);
            if (feat === 'Gorilla Pound') {
                expect.soft(c.speed.climb ?? 0).toBe(on ? 15 : 0);
                const climb = listOptionalRollModifiers(c).filter(m => m.source === stance && m.selectors.includes('skill-athletics'));
                expect.soft(climb.map(m => m.bonus)).toEqual(on ? [2] : []);
            } else if (feat === 'Inner Fire (Monk)') {
                for (const type of ['cold', 'fire']) {
                    expect.soft(c.resistances.filter(r => r.type === type && !r.conditional).map(r => r.value)).toEqual(on ? [8] : []);
                }
            } else {
                expect.soft(c.buffs.filter(b => b.selector === 'ac' && b.source?.includes(feat)).map(b => b.bonus)).toEqual(on ? [2] : []);
                expect.soft(isToggleOn(c, panel)).toBe(on);
            }
        };
        for (const cls of ['Monk', 'Fighter']) {
            it(`${cls} / ${feat} in entrambi gli ordini e alla riapertura`, () => {
                const feats = cls === 'Monk' ? [talento(stance, 1), talento(feat, 8)]
                    : [talento('Monk Dedication', 2), talento(stance, 4), talento(feat, 16)];
                const base = personaggio(cls, { level: 16, ancestryId: human(), feats });
                const panelOnly = fromPanel(base);
                expect(strikes(panelOnly)).not.toContain(strike);
                const barOnly = fromBar(base);
                for (const both of [fromPanel(barOnly), fromBar(panelOnly),
                    prepareStoredCharacter({ ...panelOnly, activeToggles: [bar, ...panelOnly.activeToggles!] })]) {
                    check(both, true);
                    const saved = prepareStoredCharacter(both);
                    check(saved, true);
                    if (feat === 'Inner Fire (Monk)') {
                        expect.soft(saved.speed.land).toBe(55);
                    }
                    check(fromBar(saved, false), false);
                    check(recalculateCharacter(setSituationToggle(saved, bar, false)), false);
                }
            });
        }
        it(`${feat} su vecchia scheda doppia, uscita da ciascun comando`, () => {
            const base = personaggio('Monk', { level: 16, ancestryId: human(), feats: [talento(stance, 1), talento(feat, 8)] });
            const old = prepareStoredCharacter({ ...monkStance(base, slug), activeToggles: [...new Set([bar, effect, panel, 'held-object'])] });
            check(old, true);
            for (const off of [exitMonkStance(old), setStrikeStance(old, bar, false)]) {
                const saved = prepareStoredCharacter(off);
                check(saved, false);
                expect.soft(saved.activeToggles).toEqual(['held-object']);
                expect.soft(saved.activeMonkStance).toBeFalsy();
                expect.soft(fromBar(saved).activeToggles).not.toContain(panel);
            }
        });
    }

    it('Gru salvata sia nella finestra sia sulla barra, uscita da entrambe le vie', () => {
        const pg = personaggio('Monk', { feats: [talento('Crane Stance', 1)] });
        const old = prepareStoredCharacter({ ...monkStance(pg, 'crane-stance'), activeToggles: ['stance:crane-stance'] });
        for (const off of [exitMonkStance(old), setStrikeStance(old, 'stance:crane-stance', false)]) {
            expect.soft(getGrantedUnarmedStrikes(prepareStoredCharacter(off)).map(w => w.name)).not.toContain('Crane Wing');
        }
    });

    it('passando a una posizione diversa da ogni via rimane solo quella nuova, anche dopo due riaperture', () => {
        const pg = personaggio('Magus', { level: 16, ancestryId: human(), classSpecializationId: 'study_laughing_shadow',
            feats: [talento('Guardian Dedication', 2), talento('Covering Stance', 4), talento('Crane Stance', 6),
                talento('Everstand Stance', 8), talento('Gorilla Stance', 10), talento('Gorilla Pound', 12)] });
        const enter: [string, (c: Character) => Character][] = [
            ['gorilla-stance', c => setSituationToggle(setStrikeStance(c, 'stance:gorilla-stance', true), 'self:effect:gorilla-stance', true)],
            ['crane-stance', c => monkStance(c, 'crane-stance')],
            ['crane-stance', c => setStrikeStance(c, 'stance:crane-stance', true)],
            ['everstand-stance', c => setActiveFighterStance(c, 'everstand-stance')],
            ['covering-stance', c => activateStance(c, 'covering-stance')],
            ['arcane-cascade', activateArcaneCascade],
            ['arcane-cascade', c => setSituationToggle(c, 'self:effect:arcane-cascade', true)],
        ];
        for (const [from, first] of enter) {
            const start = first({ ...pg, activeToggles: ['held-object'] });
            for (const [to, next] of enter) {
                if (from === to) continue;
                const changed = next(start);
                for (const c of [changed, prepareStoredCharacter(prepareStoredCharacter(changed))]) {
                    const active = [c.activeMonkStance?.stanceId, c.activeFighterStance, c.guardianTaunt?.activeStance,
                        c.magusHybridStudy?.cascadeActive && 'arcane-cascade',
                        ...c.activeToggles!.filter(t => t !== 'held-object').map(t => t.split(':').pop())];
                    expect(new Set(active.filter(Boolean)), from + ' → ' + to).toEqual(new Set([to]));
                    expect(c.activeToggles).toContain('held-object');
                }
            }
        }
    });

    it('uscita dalla finestra con la spunta della stessa posizione salvata per Guerriero, Guardiano e Magus', () => {
        const fighter = personaggio('Fighter', { feats: [talento('Everstand Stance', 1)] });
        const guardian = personaggio('Guardian', { level: 4, feats: [talento('Covering Stance', 2)] });
        const magus = personaggio('Magus', { classSpecializationId: 'study_laughing_shadow' });
        const exits: [Character, string, (c: Character) => Character][] = [
            [setActiveFighterStance(fighter, 'everstand-stance'), 'everstand-stance', clearActiveFighterStance],
            [activateStance(guardian, 'covering-stance'), 'covering-stance', exitGuardianStance],
            [activateArcaneCascade(magus), 'arcane-cascade', deactivateArcaneCascade],
        ];
        for (const [pg, slug, leave] of exits) {
            const toggle = 'self:effect:' + slug;
            const old = prepareStoredCharacter({ ...pg, activeToggles: [toggle] });
            expect.soft(isToggleOn(prepareStoredCharacter(leave(old)), toggle), slug).toBe(false);
        }
    });

    for (const cls of ['Fighter', 'Monk']) {
        it(`${cls} all'8° riapre la Gru anche se la posizione del 12° è salvata`, () => {
            const fighter = cls === 'Fighter';
            const late = talento(fighter ? 'Lunging Stance' : 'Dragon Stance', 12);
            const base = personaggio(cls, { level: 12, feats: [talento('Crane Stance', 4), { ...late, choiceMap: { test: 'kept' } }] });
            const high = fighter ? setActiveFighterStance(base, 'lunging-stance') : monkStance(base, 'dragon-stance');
            const low = prepareStoredCharacter({ ...high, level: 8, activeToggles: ['stance:crane-stance'] });
            expect.soft(getGrantedUnarmedStrikes(low).map(w => w.name)).toContain('Crane Wing');
            const back = prepareStoredCharacter({ ...low, level: 12 });
            expect.soft(back.feats.some(f => f.choiceMap?.test === 'kept')).toBe(true);
            expect.soft(getActiveStrikeStance(back)?.toggle).toBe('stance:crane-stance');
        });
    }
});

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
