/**
 * Lotto E2: gli EphemeralEffect «Impreparato» sul bersaglio dell'iniziativa e della capriola (Surprise Attack, Solo Dancer, Voice of Authority,
 * Eagle Knight Dedication, Callow May, Tumble Behind dello Spadaccino) sono la stessa spunta +2 al tiro per colpire di Opportune Opening, Tumble Behind
 * del Ladro e We Are One (strikeActionTicks.ts): alternative tra loro (Impreparato non si cumula). Il rilevatore K16 le legge per nome del talento.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';

const FEATS: Array<[name: string, id: string]> = [
    ['Surprise Attack', 'surprise-attack'], ['Solo Dancer', 'solo-dancer'], ['Voice of Authority', 'voice-of-authority'],
    ['Eagle Knight Dedication', 'eagle-knight-dedication'], ['Callow May', 'callow-may'], ['Tumble Behind (Swashbuckler)', 'tumble-behind-swashbuckler'],
];
const feat = (name: string) => getFeats().find(x => x.name === name)!;
const entry = (featId: string, name: string) => ({ featId, level: Number(feat(name).level) || 1, source: 'class', slotType: 'class' });
/** La Dedizione che i talenti d'archetipo della tabella richiedono (prerequisiti dei dati): senza, il talento non ha effetto. */
const DEDICATION_OF: Record<string, string> = {
    'Surprise Attack': 'Assassin Dedication', 'Solo Dancer': 'Fan Dancer Dedication', 'Voice of Authority': 'Vigilante Dedication',
};
const dedicationsOf = (names: string[]) => names.flatMap(n => DEDICATION_OF[n] ?? []).map(n => entry(feat(n).id, n));
/** `dedicationsFor`: i talenti di cui mettere la Dedizione (di norma quelli della scheda; la scheda «senza il talento» tiene quella del talento tolto). */
const build = (names: string[], useRawId = false, dedicationsFor = names): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, feats: [...dedicationsOf(dedicationsFor), ...names.map(n => entry(useRawId ? feat(n).rawId || feat(n).id : feat(n).id, n))] } as unknown as Character);
const rapier = () => getWeapons().find(w => w.name === 'Rapier')!;
const ticks = (c: Character) => getWeaponOptionalModifiers(c, rapier(), undefined, undefined, 'w1').filter(m => /strike-off-guard-/.test(m.id));

afterEach(() => clearArmedModifiers());

describe.each(FEATS)('%s: «il bersaglio è Impreparato» come spunta +2 sul Colpo', (name, id) => {
    it('con il talento: una spunta +2 senza tipo sul tiro per colpire, con il promemoria; senza il talento nessuna', () => {
        const [m, ...rest] = ticks(build([name]));
        expect(rest).toHaveLength(0);
        expect(m.id).toBe(`weapon:w1|strike-off-guard-${id}`);
        expect([m.bonus, m.bonusType, m.selectors]).toEqual([2, 'untyped', ['attack']]);
        expect(m.reminderText).toMatch(/off-guard/);
        expect(m.reminderTextIt).toMatch(/Impreparato/);
        expect(ticks(build([], false, [name]))).toEqual([]);
    });
    it('il talento vale sia con lo slug sia con l\'`_id` Foundry', () => {
        expect(ticks(build([name], true)).map(m => m.bonus)).toEqual([2]);
    });
    it('non armata non cambia il tiro; armata dà +2', () => {
        expect(getArmedModifiers()).toEqual([]);
        setArmedModifier(ticks(build([name]))[0], true);
        expect(getArmedModifiers()).toHaveLength(1);
    });
});

describe('Surprise Attack: il talento dell\'Assassino, il privilegio del Ladro (senza Avenger) e Rogue Dedication (stessa condizione dell\'iniziativa)', () => {
    const withClass = (cls: string, names: string[], extra: Partial<Character> = {}): Character =>
        recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level: 12, feats: [...dedicationsOf(names), ...names.map(n => entry(feat(n).id, n))], ...extra } as unknown as Character);
    const ids = (c: Character) => ticks(c).map(m => m.id.replace(/^weapon:w1\|/, ''));
    it('Ladro: il privilegio di classe dà la spunta anche senza il talento', () => {
        expect(ids(withClass('Rogue', []))).toContain('strike-off-guard-surprise-attack');
    });
    it('Ladro Avenger: il privilegio è sostituito da Hunt Prey, nessuna spunta', () => {
        expect(ids(withClass('Rogue', [], { classSpecializationId: 'racket_avenger' } as Partial<Character>))).not.toContain('strike-off-guard-surprise-attack');
    });
    it('talento dell\'Assassino (Guerriero con il talento): la spunta', () => {
        expect(ids(withClass('Fighter', ['Surprise Attack']))).toContain('strike-off-guard-surprise-attack');
    });
    it('Rogue Dedication: la spunta; senza, un Guerriero non ce l\'ha', () => {
        expect(ids(withClass('Fighter', ['Rogue Dedication']))).toContain('strike-off-guard-surprise-attack');
        expect(ids(withClass('Fighter', []))).not.toContain('strike-off-guard-surprise-attack');
    });
    it('il testo di Solo Dancer parla di chi agisce dopo di te, non dell\'abilità', () => {
        const [m] = ticks(build(['Solo Dancer']));
        expect(m.reminderText).toMatch(/acts after you in the initiative order/);
        expect(m.reminderTextIt).toMatch(/agisce dopo di te nell'iniziativa/);
        expect(m.reminderText).not.toMatch(/rolled/);
    });
});

describe('Impreparato non si cumula: tutte le spunte «Impreparato» sono alternative', () => {
    it('armarle tutte ne lascia una sola (+2, non +12)', () => {
        const all = ticks(build(FEATS.map(([n]) => n)));
        expect(all).toHaveLength(FEATS.length);
        for (const m of all) setArmedModifier(m, true);
        expect(getArmedModifiers()).toHaveLength(1);
    });
});
