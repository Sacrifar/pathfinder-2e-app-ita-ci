// @vitest-environment happy-dom
/**
 * Archetipo Rianimatore (Book of the Dead pp. 34-35): firma di Evoca Non Morto per gli spontanei, sostituzione di uno slot per i preparati,
 * +1 di status alla creatura animata, rituale di Virtuoso Macabro, Legami di Morte, prerequisito della Dedicazione.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { ArchetypeSpellcastingEntry, Character } from '../../types/character';
import { buildQaFixture, qaSpellId, type QaFeatSpec, type QaSpec } from '../../utils/__fixtures__/qaFixtureBuilder';
import { getFeatById, getSpellById } from '../../data/pf2e-loader';
import { createGMMonster, type GMMonster } from '../../data/gmMonsters';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { resetSpellSlotUsage, updateSpellSlotsForLevel } from '../../utils/spellcastingInitializer';
import { migrateCharacter } from '../../types/character';
import { checkPrerequisites } from '../../utils/prereqValidator';
import { getSpontaneousHeightenedSpells, isSignatureSpell } from '../../utils/spellHeightening';
import { canMakeSignatureSpell, toggleSignatureSpellOf } from '../../utils/spellsPanelState';
import { getCountedSignatureSpells } from '../../utils/reanimatorFeats';
import { getReanimatorSwapSlots, getReanimatorSwapSpellId, swapForSummonUndead } from '../../utils/reanimator';
import { getBondedUndeadSummons, sustainBondedUndead } from '../../utils/reanimatorBonds';
import { canRepeatLastPreparation, castPreparedSlot } from '../../utils/preparedSlots';
import { getSummonSourceRanks, getSummonSpellSources } from '../../utils/summonSources';
import { addSummon, createSummonedPet, getSummons, type SummonPet } from '../../utils/summonedCreatures';
import { getAvailableSummonModifiers, getSummonModifiers, sanitizeSummonModifiers, toggleSummonRemains } from '../../utils/summonModifiers';
import { getArchetypeEntryView } from '../../utils/spellListData';
import { isReanimatorArchetypeSignature } from '../../utils/reanimatorFeats';
import { getOptionalRollModifiers } from '../../utils/situationalEffects';
import { ARCHETYPE_SPELL_PICK_FLAG } from '../../utils/archetypeSpellPicks';
import { secondaryClassView } from '../../utils/secondaryClassView';
import { getFocusSpellStats, spellRowTradition } from '../../utils/spellPanelStats';
import { getSpellcastingStats } from '../../utils/spellStats';
import { SpellsPanel } from './SpellsPanel';
import { SummonModifiersPanel } from './SummonModifiersPanel';
import { PetsPanel } from './PetsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const DEDICATION: QaFeatSpec = { feat: 'Reanimator Dedication', level: 2 };
const undead = () => qaSpellId('Summon Undead');

function sorcerer(level = 5, extra: Partial<QaSpec> = {}): Character {
    return buildQaFixture({
        file: 'test-rianimatore', no: 999, name: 'Rianimatore', cls: 'Sorcerer', level, classKey: 'cha',
        feats: [DEDICATION], spells: { known: ['Summon Undead', 'Force Barrage'] }, ...extra,
    });
}

function wizard(extra: Partial<QaSpec> = {}): Character {
    return buildQaFixture({
        file: 'test-rianimatore-mago', no: 999, name: 'Rianimatore mago', cls: 'Wizard', level: 5, classKey: 'int',
        feats: [DEDICATION], spells: { known: ['Summon Undead', 'Force Barrage'], prepared: { 3: ['Force Barrage', 'Force Barrage'] } }, ...extra,
    });
}

const heightenedIds = (c: Character, rank: number) =>
    getSpontaneousHeightenedSpells(c, c.spellcasting!.knownSpells.map(id => getSpellById(id)!), rank).map(s => s.id);

const recalcAt = (c: Character, level: number) => recalculateCharacter(updateSpellSlotsForLevel({ ...c, level }));

describe('prerequisito', () => {
    it('Dedizione del Rianimatore: Evoca Non Morto (l\'animate dead del manuale) in un repertorio con slot', () => {
        const prereq = getFeatById('reanimator-dedication')!.prerequisites;
        expect(checkPrerequisites({ level: 2, prerequisites: prereq }, sorcerer()).met).toBe(true);
        expect(checkPrerequisites({ level: 2, prerequisites: prereq }, sorcerer(5, { spells: { known: ['Force Barrage'] } })).met).toBe(false);
    });
});

describe('spontaneo: Evoca Non Morto distintivo in più', () => {
    it('compare a ogni rango lanciabile, anche nel selettore delle evocazioni, senza occupare un posto', () => {
        const c = sorcerer();
        expect(c.spellcasting!.signatureSpells ?? []).toEqual([]);
        expect(isSignatureSpell(c, undead())).toBe(true);
        expect(heightenedIds(c, 3)).toEqual([undead()]);
        expect(getSummonSourceRanks(getSummonSpellSources(c), 'summon-undead')).toEqual([1, 2, 3]);
    });

    it('se il giocatore l\'aveva già spuntato, non conta nel limite', () => {
        const base = sorcerer();
        const c = { ...base, spellcasting: { ...base.spellcasting!, signatureSpells: [undead()] } };
        expect(getCountedSignatureSpells(c)).toEqual([]);
        expect(canMakeSignatureSpell(c, qaSpellId('Force Barrage'))).toBe(true);
        expect(toggleSignatureSpellOf(c, qaSpellId('Force Barrage'))!.spellcasting!.signatureSpells).toEqual([undead(), qaSpellId('Force Barrage')]);
    });

    it('senza il talento o sotto il 2° livello non è distintivo; risalendo torna', () => {
        expect(isSignatureSpell(sorcerer(5, { feats: [] }), undead())).toBe(false);
        const low = recalcAt(sorcerer(), 1);
        expect(isSignatureSpell(low, undead())).toBe(false);
        expect(isSignatureSpell(recalcAt(low, 5), undead())).toBe(true);
    });

    it('repertorio d\'archetipo a parte: la stessa firma ai ranghi superiori', () => {
        const entry: ArchetypeSpellcastingEntry = {
            archetype: 'Bard', archetypeSlug: 'bard', tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
            spellSlots: { 1: { max: 1, used: 0 }, 2: { max: 1, used: 0 } }, knownSpells: [undead()], cantrips: 2,
        };
        const c = sorcerer();
        const view = getArchetypeEntryView(entry, getSpellById, id => isReanimatorArchetypeSignature(c, entry, id));
        expect(view.spellsAtRank(2).map(s => s.id)).toEqual([undead()]);
        expect(getArchetypeEntryView(entry, getSpellById).spellsAtRank(2)).toEqual([]);
    });
});

describe('preparato: sostituzione con la contemplazione', () => {
    it('mago con l\'incantesimo nel libro: lo slot diventa Evoca Non Morto allo stesso rango e la preparazione di prima si può ripetere', () => {
        const c = wizard();
        expect(getReanimatorSwapSpellId(c)).toBe(undead());
        expect(getReanimatorSwapSlots(c, 3).map(s => s.index)).toEqual([0, 1]);
        const after = swapForSummonUndead(c, 3, 1);
        expect(after.spellcasting!.preparedSlots![3].map(s => s.spellId)).toEqual([qaSpellId('Force Barrage'), undead()]);
        expect(canRepeatLastPreparation(after)).toBe(true);
        expect(getReanimatorSwapSlots(after, 3).map(s => s.index)).toEqual([0]);
    });

    it('sostituzione e poi lancio (anche dello slot sostituito): la preparazione salvata resta quella scelta', () => {
        const barrage = qaSpellId('Force Barrage');
        const swapped = swapForSummonUndead(wizard(), 3, 1);
        for (const index of [0, 1]) {
            const cast = castPreparedSlot(swapped, 3, index);
            expect(cast.spellcasting!.lastPreparedSlots![3], `lancio dello slot ${index}`).toEqual([{ spellId: barrage }, { spellId: barrage }]);
        }
    });

    it('al riposo (preparazione successiva) lo slot torna com\'era, speso o no', () => {
        const barrage = qaSpellId('Force Barrage');
        const swapped = swapForSummonUndead(wizard(), 3, 1);
        for (const c of [swapped, castPreparedSlot(swapped, 3, 1)]) {
            const rested = resetSpellSlotUsage(c);
            expect(rested.spellcasting!.preparedSlots![3]).toEqual([{ spellId: barrage }, { spellId: barrage }]);
        }
    });

    it('lo slot sostituito ricorda l\'incantesimo anche dopo il ricarico; un valore non valido si scarta', () => {
        const swapped = swapForSummonUndead(wizard(), 3, 1);
        const reload = (c: Character) => migrateCharacter(JSON.parse(JSON.stringify(c))).spellcasting!.preparedSlots![3][1];
        expect(reload(swapped)).toEqual({ spellId: undead(), swappedFrom: qaSpellId('Force Barrage') });
        const broken = { ...swapped, spellcasting: { ...swapped.spellcasting!, preparedSlots: { 3: [{ spellId: null }, { spellId: undead(), swappedFrom: 7 }] } } } as unknown as Character;
        expect(reload(broken)).toEqual({ spellId: undead() });
    });

    it('uno slot speso non si sostituisce; senza talento o senza l\'incantesimo nel libro niente', () => {
        const c = wizard();
        const spent = { ...c, spellcasting: { ...c.spellcasting!, preparedSlots: { 3: [{ spellId: qaSpellId('Force Barrage'), expended: true }] } } };
        expect(getReanimatorSwapSlots(spent, 3)).toEqual([]);
        expect(swapForSummonUndead(spent, 3, 0)).toBe(spent);
        expect(getReanimatorSwapSpellId(wizard({ feats: [] }))).toBeUndefined();
        expect(getReanimatorSwapSpellId(wizard({ spells: { known: ['Force Barrage'] } }))).toBeUndefined();
    });

    it('chierico (lista divina) sì, druido (primeva, non ha Evoca Non Morto) no', () => {
        const list = (cls: string) => buildQaFixture({ file: 'test-rianimatore-lista', no: 999, name: cls, cls, level: 5, classKey: 'wis', feats: [DEDICATION] });
        expect(getReanimatorSwapSpellId(list('Cleric'))).toBe(undead());
        expect(getReanimatorSwapSpellId(list('Druid'))).toBeUndefined();
    });
});

const skeleton = (): GMMonster => ({
    ...createGMMonster(), name: 'Skeleton Guard', level: -1, ac: 16, fortitude: 2, reflex: 8, will: 2, perception: 2, hp: 4,
    skills: 'Acrobatics +6, Athletics +3 (+5 to Climb), Stealth -1',
    attacks: [{ name: 'Scimitar', bonus: 6, damage: '1d6+2 slashing', traits: '' }],
});

const summoned = (id: string, sourceId = 'summon-undead'): SummonPet =>
    createSummonedPet(skeleton(), { creatureId: 'skeleton', sourceKind: 'spell', sourceId, castRank: 1, id });

describe('+1 di status con i resti intatti', () => {
    it('alza CA, tiri salvezza, attacchi e abilità; non la Percezione; spento ripristina', () => {
        const pet = summoned('a');
        const on = toggleSummonRemains(pet);
        expect(on.data.statblock).toMatchObject({ ac: 17, fortitude: 3, reflex: 9, will: 3, perception: 2, skills: 'Acrobatics +7, Athletics +4 (+6 to Climb), Stealth +0' });
        expect(on.data.statblock.attacks[0].bonus).toBe(7);
        expect(toggleSummonRemains(on).data.statblock).toEqual(pet.data.statblock);
    });

    it('l\'interruttore c\'è solo con la Dedicazione e solo su Evoca Non Morto, e sopravvive al ricarico', () => {
        const c = sorcerer();
        expect(getAvailableSummonModifiers(c, summoned('a')).remains).toBe(true);
        expect(getAvailableSummonModifiers(c, summoned('b', 'summon-animal')).remains).toBe(false);
        expect(getAvailableSummonModifiers(sorcerer(5, { feats: [] }), summoned('a')).remains).toBe(false);
        const saved = getSummonModifiers(toggleSummonRemains(summoned('a')));
        expect(sanitizeSummonModifiers(JSON.parse(JSON.stringify(saved)))).toMatchObject({ remains: true, baseStatblock: { ac: 16 } });
    });
});

describe('Legami di Morte', () => {
    const bonds: QaFeatSpec = { feat: 'Bonds of Death', level: 8 };
    const withSummons = (count: number, feats = [DEDICATION, bonds]) =>
        Array.from({ length: count }, (_, i) => summoned(`s${i}`)).reduce((c, pet) => addSummon(c, pet), sorcerer(8, { feats }));

    it('con due Evoca Non Morto attivi un\'azione li sostiene entrambi', () => {
        const idle = { ...withSummons(2), pets: getSummons(withSummons(2)).map(p => ({ ...p, data: { ...p.data, sustained: false } })) };
        expect(getBondedUndeadSummons(idle)).toHaveLength(2);
        expect(getSummons(sustainBondedUndead(idle)).map(p => p.data.sustained)).toEqual([true, true]);
    });

    it('niente tasto con una sola creatura o senza il talento', () => {
        expect(getBondedUndeadSummons(withSummons(1))).toEqual([]);
        expect(getBondedUndeadSummons(withSummons(2, [DEDICATION]))).toEqual([]);
    });
});

describe('Virtuoso Macabro', () => {
    const virtuoso: QaFeatSpec = { feat: 'Macabre Virtuoso', level: 6 };
    const ritual = () => qaSpellId('Create Undead');

    it('il rituale entra col talento, esce sotto il 6° e torna risalendo', () => {
        const c = sorcerer(6, { feats: [DEDICATION, virtuoso] });
        expect(c.spellcasting!.rituals).toContain(ritual());
        const low = recalcAt(c, 5);
        expect(low.spellcasting!.rituals).not.toContain(ritual());
        expect(recalcAt(low, 6).spellcasting!.rituals).toContain(ritual());
    });

    it('+2 di circostanza facoltativo su Arcano, Occultismo e Religione per creare non morti', () => {
        const c = sorcerer(6, { feats: [DEDICATION, virtuoso] });
        for (const skill of ['skill-arcana', 'skill-occultism', 'skill-religion']) {
            expect(getOptionalRollModifiers(c, skill), skill).toEqual([expect.objectContaining({ bonus: 2, bonusType: 'circumstance', conditions: ['action:create-undead'] })]);
        }
        expect(getOptionalRollModifiers(c, 'skill-nature')).toEqual([]);
        expect(getOptionalRollModifiers(sorcerer(6), 'skill-arcana')).toEqual([]);
    });

    it('Dual Class: il rituale e il suo segno restano nel blocco condiviso, e la seconda classe stregone ha la firma', () => {
        const fighter = buildQaFixture({
            file: 'test-rianimatore-dc', no: 999, name: 'Doppia classe', cls: 'Fighter', level: 6, classKey: 'str', feats: [DEDICATION, virtuoso],
        });
        const dual = recalculateCharacter(recalculateCharacter({
            ...fighter, variantRules: { ...fighter.variantRules, dualClass: true }, secondaryClassId: sorcerer().classId,
        }));
        expect(dual.spellcasting!.rituals).toContain(ritual());
        expect(dual.spellcasting!.reanimatorRitual).toBe(true);
        const view = secondaryClassView(dual)!;
        const second = { ...view, spellcasting: { ...view.spellcasting!, knownSpells: [undead()] } };
        expect(isSignatureSpell(second, undead())).toBe(true);
        const low = recalcAt(dual, 5);
        expect(low.spellcasting!.rituals).not.toContain(ritual());
        expect(low.spellcasting!.reanimatorRitual).toBeUndefined();
    });

    it('un rituale imparato a mano resta', () => {
        const base = sorcerer(6);
        const learned = recalculateCharacter({ ...base, spellcasting: { ...base.spellcasting!, rituals: [ritual()] } });
        expect(learned.spellcasting!.rituals).toContain(ritual());
        expect(learned.spellcasting!.reanimatorRitual).toBeUndefined();
    });
});

describe('Segreti Mortali e Signore dei Morti (già nella scheda)', () => {
    it('incantesimi di focalizzazione con la tradizione e la CD degli incantesimi dello stregone, un punto per talento', () => {
        const pick = (feat: string, level: number, spell: string): QaFeatSpec => ({ feat, level, choiceMap: { [ARCHETYPE_SPELL_PICK_FLAG]: spell } });
        const c = sorcerer(12, { feats: [DEDICATION, pick('Deathly Secrets', 6, 'Eyes of the Dead'), pick('Greater Deathly Secrets', 10, 'Grasping Grave'), { feat: 'Master of the Dead', level: 12 }] });
        for (const name of ['Eyes of the Dead', 'Grasping Grave', 'Shambling Horror']) {
            expect(c.spellcasting!.focusSpells, name).toContain(qaSpellId(name));
            expect(spellRowTradition(c, qaSpellId(name), true), name).toBe(c.spellcasting!.tradition);
            expect(getFocusSpellStats(c, qaSpellId(name)).spellDC, name).toBe(getSpellcastingStats(c, { kind: 'class' }).spellDC);
        }
        expect(c.spellcasting!.focusPool!.max).toBe(3);
        // Il punto di Segreti Mortali si vede anche da solo: lo stregone ne ha 1 dalla stirpe, il talento porta a 2.
        // Senza stirpe non ha incantesimi di focalizzazione e quindi nemmeno la Riserva (Player Core p. 298)
        const specialization = 'bloodline_draconic';
        const alone = sorcerer(6, { specialization, feats: [DEDICATION, pick('Deathly Secrets', 6, 'Eyes of the Dead')] });
        expect(sorcerer(6, { specialization }).spellcasting!.focusPool!.max).toBe(1);
        expect(alone.spellcasting!.focusPool!.max).toBe(2);
    });
});

describe('interfaccia', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem('pf2e-language', 'it');
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
    });

    const render = async (node: ReactElement) => {
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>); });
    };
    const openRank = async (rank: number) => {
        const toggle = container.querySelector<HTMLElement>(`[aria-controls="spell-rank-rows-${rank}"]`)!;
        if (toggle.getAttribute('aria-expanded') !== 'true') await act(async () => { toggle.click(); });
        return container.querySelector<HTMLElement>(`#spell-rank-rows-${rank}`)!;
    };

    it('spontaneo: al rango 3 c\'è la riga di Evoca Non Morto con la casella spuntata e bloccata', async () => {
        await render(<SpellsPanel character={sorcerer()} onCharacterUpdate={vi.fn()} />);
        const rows = await openRank(3);
        const box = rows.querySelector<HTMLInputElement>('input[type="checkbox"][aria-label$="Evoca Non Morto"]')!;
        expect(box.checked).toBe(true);
        expect(box.disabled).toBe(true);
        expect(box.title).toBe('Incantesimo distintivo di Dedizione del Rianimatore, oltre ai soliti');
    });

    it('preparato: il menu del rango sostituisce lo slot scelto', async () => {
        const onUpdate = vi.fn();
        await render(<SpellsPanel character={wizard()} onCharacterUpdate={onUpdate} />);
        const rows = await openRank(3);
        const select = rows.querySelector<HTMLSelectElement>('[data-testid="reanimator-swap-3"]')!;
        expect([...select.options].map(o => o.textContent)).toEqual(['Scegli un incantesimo preparato…', '1. Sbarramento di Forza', '2. Sbarramento di Forza']);
        await act(async () => { select.value = '0'; select.dispatchEvent(new Event('change', { bubbles: true })); });
        expect(onUpdate.mock.calls[0][0].spellcasting.preparedSlots[3][0].spellId).toBe(undead());
    });

    it('compagni: il tasto di Legami di Morte sostiene le due creature', async () => {
        const base = sorcerer(8, { feats: [DEDICATION, { feat: 'Bonds of Death', level: 8 }] });
        const idle = (id: string): SummonPet => { const p = summoned(id); return { ...p, data: { ...p.data, sustained: false } }; };
        const onUpdate = vi.fn();
        await render(<PetsPanel character={addSummon(addSummon(base, idle('a')), idle('b'))} onCharacterUpdate={onUpdate} />);
        const button = container.querySelector<HTMLButtonElement>('[data-testid="reanimator-bonds"]')!;
        expect(button.textContent).toBe('Legami di Morte: Sostieni entrambi');
        await act(async () => { button.click(); });
        expect(getSummons(onUpdate.mock.calls[0][0]).map(p => p.data.sustained)).toEqual([true, true]);
    });

    it('scheda della creatura: interruttore «Resti intatti»', async () => {
        const onChange = vi.fn();
        await render(<SummonModifiersPanel pet={summoned('a')} character={sorcerer()} onChange={onChange} />);
        const box = container.querySelector<HTMLInputElement>('#summon-mod-a-remains')!;
        expect(container.textContent).toContain('Resti intatti (Dedizione del Rianimatore)');
        await act(async () => { box.click(); });
        expect((onChange.mock.calls[0][0] as (p: SummonPet) => SummonPet)(summoned('a')).data.statblock.ac).toBe(17);
    });
});
