import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { chosenFeats } from './__fixtures__/chosenFeats';

/**
 * Sterling Dynamo Dedication: un Colpo senz'armi «dynamo» (gruppo rissa, argento) il cui tipo si sceglie (ChoiceSet a 4 voci):
 *  - power driver, manuale:      1d8 contundente, spinta          (feature:dynamo:manual-power)
 *  - power driver, automatica:   1d6 contundente, spinta          (feature:dynamo:automatic-power)
 *  - percussive striker, manuale: 1d6 contundente, agile+accurato (feature:dynamo:manual-percussive)
 *  - percussive striker, automatica: 1d4 contundente, agile+accurato (feature:dynamo:automatic-percussive)
 * Il Colpo deve stare nel pannello armi (getEquippedStrikeItems) come il Pugno e gli altri Colpi dati dalle regole.
 */
const DEDICATION = 'sterling-dynamo-dedication';
const KINDS: Array<{ choice: string; damage: string; traits: string[] }> = [
    { choice: 'feature:dynamo:manual-power', damage: '1d8', traits: ['shove'] },
    { choice: 'feature:dynamo:automatic-power', damage: '1d6', traits: ['shove'] },
    { choice: 'feature:dynamo:manual-percussive', damage: '1d6', traits: ['agile', 'finesse'] },
    { choice: 'feature:dynamo:automatic-percussive', damage: '1d4', traits: ['agile', 'finesse'] },
];

const sheet = (level: number, feat: Record<string, unknown> | null, over: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
        feats: feat ? [{ featId: getFeatById(DEDICATION)!.rawId!, level: 2, source: 'archetype' as const, ...feat }] : [],
        ...over,
    } as unknown as Character);

type Line = { id?: string; weaponData?: { name: string; damage: string; damageType: string; traits: string[]; group?: string; category?: string }; isGranted?: boolean };
const strikes = (c: Character): Line[] => getEquippedStrikeItems(c, getWeapons()) as unknown as Line[];
const dynamo = (c: Character): Line | undefined => strikes(c).find(s => s.weaponData?.name === 'Sterling Dynamo');

describe('Colpo della dinamo Sterling nel pannello armi', () => {
    it.each(KINDS.map(k => [k.choice, k] as const))('%s', (_c, k) => {
        const line = dynamo(sheet(4, { choices: [k.choice] }));
        expect(line, 'il Colpo della dinamo manca nel pannello armi').toBeDefined();
        const w = line!.weaponData!;
        expect(w.damage).toBe(k.damage);
        expect(w.damageType).toBe('bludgeoning');
        expect(w.group).toBe('brawling');
        expect(w.category).toBe('unarmed');
        for (const t of ['unarmed', ...k.traits]) expect(w.traits, t).toContain(t);
        // i tratti dell'altro tipo non devono comparire
        const other = k.traits.includes('shove') ? ['agile', 'finesse'] : ['shove'];
        for (const t of other) expect(w.traits, `${t} non è di questo tipo`).not.toContain(t);
    });

    it('il Pugno resta e la dinamo è un Colpo in più (un solo Colpo dinamo)', () => {
        const c = sheet(4, { choices: [KINDS[0].choice] });
        expect(strikes(c).filter(s => s.weaponData?.name === 'Sterling Dynamo')).toHaveLength(1);
        expect(strikes(c).some(s => s.weaponData?.name === 'Fist')).toBe(true);
    });

    it('scelta assente: nessun Colpo (non si indovina un tipo)', () => {
        expect(dynamo(sheet(4, {}))).toBeUndefined();
        expect(dynamo(sheet(4, { choices: [] }))).toBeUndefined();
    });

    it('senza il talento: nessun Colpo', () => {
        expect(dynamo(sheet(4, null))).toBeUndefined();
    });

    it('slug come _id: stesso Colpo', () => {
        const viaSlug = dynamo(sheet(4, { featId: DEDICATION, choices: [KINDS[2].choice] }));
        const viaId = dynamo(sheet(4, { choices: [KINDS[2].choice] }));
        expect(viaSlug?.weaponData?.damage).toBe('1d6');
        expect(viaId?.weaponData?.damage).toBe(viaSlug?.weaponData?.damage);
    });

    it('livello che scende e risale (builder): il Colpo sparisce sotto il livello del talento e torna, il talento resta nella scheda', () => {
        const up = sheet(4, { choices: [KINDS[0].choice] });
        const down = recalculateCharacter({ ...up, level: 1 } as Character);
        expect(chosenFeats(down.feats)).toHaveLength(1);
        expect(dynamo(down)).toBeUndefined();
        expect(dynamo(recalculateCharacter({ ...down, level: 4 } as Character))?.weaponData?.damage).toBe('1d8');
    });

    it('archetipo spento (slot archetipo senza Free Archetype): nessun Colpo; con Free Archetype sì', () => {
        const feat = { slotType: 'archetype', choices: [KINDS[1].choice] };
        expect(dynamo(sheet(4, feat))).toBeUndefined();
        expect(dynamo(sheet(4, feat, { variantRules: { freeArchetype: true } } as unknown as Partial<Character>))?.weaponData?.damage).toBe('1d6');
    });

    it('argento: il Colpo della dinamo è d\'argento (AdjustStrike materials sul proprio oggetto); il Pugno no', () => {
        const c = sheet(4, { choices: [KINDS[0].choice] });
        expect((dynamo(c) as { weaponData?: { materials?: string[] } }).weaponData?.materials).toEqual(['silver']);
        const fist = strikes(c).find(s => s.weaponData?.name === 'Fist') as { weaponData?: { materials?: string[] } };
        expect(fist.weaponData?.materials ?? []).not.toContain('silver');
    });

    it('argento resta anche con i materiali del Monaco (Colpi di metallo al 9°): nessuna perdita, nessun doppione', () => {
        const c = sheet(10, { choices: [KINDS[0].choice] }, { classId: getClassIdByName('Monk')! });
        const mats = (dynamo(c) as { weaponData?: { materials?: string[] } }).weaponData?.materials ?? [];
        expect(mats).toContain('silver');
        expect(mats).toContain('cold-iron');
        expect(mats.filter(m => m === 'silver')).toHaveLength(1);
    });

    it('Dinamo Costrutto (12°): il Colpo della dinamo diventa magico (ItemAlteration su item:slug:sterling-dynamo); senza il talento no, il Pugno no', () => {
        const construct = { featId: getFeatById('construct-dynamo')!.rawId!, level: 12, source: 'archetype' as const };
        const withIt = recalculateCharacter({ ...sheet(12, { choices: [KINDS[0].choice] }), feats: [
            { featId: getFeatById(DEDICATION)!.rawId!, level: 2, source: 'archetype', choices: [KINDS[0].choice] }, construct] } as unknown as Character);
        expect(dynamo(withIt)!.weaponData!.traits).toContain('magical');
        expect(strikes(withIt).find(s => s.weaponData?.name === 'Fist')!.weaponData!.traits).not.toContain('magical');
        expect(dynamo(sheet(12, { choices: [KINDS[0].choice] }))!.weaponData!.traits).not.toContain('magical');
        // sotto il suo livello il talento resta ma non agisce
        expect(dynamo(recalculateCharacter({ ...withIt, level: 10 } as Character))!.weaponData!.traits).not.toContain('magical');
    });

    it('cambiare scelta sostituisce il Colpo (nessun residuo del tipo vecchio)', () => {
        const a = sheet(4, { choices: [KINDS[0].choice] });
        // cambiare una scelta SOSTITUISCE la voce del talento (invariante del builder): niente choiceMap vecchio
        const b = recalculateCharacter({ ...a, feats: [{ featId: a.feats[0].featId, level: a.feats[0].level, source: 'archetype', choices: [KINDS[3].choice] }] } as unknown as Character);
        expect(strikes(b).filter(s => s.weaponData?.name === 'Sterling Dynamo')).toHaveLength(1);
        expect(dynamo(b)?.weaponData?.damage).toBe('1d4');
    });
});
