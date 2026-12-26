import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassFeatureByName } from '../data/classFeatures';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { foundrySlug } from './activeRules';
import { getActiveDebilitations, getAvailableDebilitations, getDebilitatingStrikeModifiers } from './rogueDebilitations';

/**
 * La tabella dell'app contro l'elenco del dato: le sotto-opzioni della RollOption «debilitation» di Debilitating Strike dicono quale talento aggiunge
 * ogni debilitazione. L'app non legge quella regola (tabella scritta a mano), quindi l'audit K16 non puo' vedere una riga che manca.
 */
interface Suboption { value: string; predicate?: Array<string | { or: string[] }> }

const suboptions = (): Suboption[] => {
    const rule = (getClassFeatureByName('Debilitating Strike')!.rules as unknown as Array<{ key: string; suboptions?: Suboption[] }>)
        .find(r => r.key === 'RollOption')!;
    return rule.suboptions!;
};
/** I talenti che danno la debilitazione (slug); vuoto = sempre disponibile */
const gates = (option: Suboption): string[] => (option.predicate ?? [])
    .flatMap(p => (typeof p === 'string' ? [p] : p.or)).map(p => p.replace(/^feat:/, ''));
/** Nel dato la debolezza di Vicious si chiama «weakness», nell'app «weakness-vicious» (l'altra e' di Heartless) */
const appId = (value: string) => (value === 'weakness' ? 'weakness-vicious' : value);
const rawIdOf = (slug: string) => getFeats().find(f => foundrySlug(f.name) === slug)!.rawId!;

const rogue = (level: number, featIds: string[] = [], chosen: string[] = []): Character => ({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Rogue')!, rogueDebilitations: chosen,
    feats: featIds.map(featId => ({ featId, level: 10, source: 'class' as const, slotType: 'class' as const })),
});
const offered = (c: Character) => getAvailableDebilitations(c).map(d => d.id).sort();

describe('Colpo Debilitante: ogni debilitazione del dato si offre con il suo talento', () => {
    const cases = () => {
        const feats = [...new Set(suboptions().flatMap(gates))].sort();
        const always = suboptions().filter(o => gates(o).length === 0).map(o => appId(o.value));
        return feats.map(slug => [slug, [...always, ...suboptions().filter(o => gates(o).includes(slug)).map(o => appId(o.value))].sort()] as const);
    };

    it('il dato ha 15 debilitazioni e 8 talenti che ne aggiungono', () => {
        expect(suboptions()).toHaveLength(15);
        expect(cases()).toHaveLength(8);
    });

    it('senza talenti: solo quelle sempre disponibili', () => {
        expect(offered(rogue(20))).toEqual(suboptions().filter(o => gates(o).length === 0).map(o => appId(o.value)).sort());
    });

    it.each(cases())('%s (slug e _id): le base piu\' le sue', (slug, expected) => {
        expect(offered(rogue(20, [slug]))).toEqual(expected);
        expect(offered(rogue(20, [rawIdOf(slug)]))).toEqual(expected);
    });
});

describe('Debilitazioni Metodiche: «non puo\' fiancheggiare»', () => {
    const FLANKING = 'rogue:debilitating-strike:prevent-flanking';
    const METHODICAL = 'methodical-debilitations';

    it('la spunta sull\'arma c\'e\', in italiano e in inglese', () => {
        const [m] = getDebilitatingStrikeModifiers(rogue(10, [METHODICAL], ['prevent-flanking']));
        expect(m.id).toBe(FLANKING);
        expect(m.source).toBe('Debilitating Strike: Can\'t flank or contribute to flanking');
        expect(m.sourceIt).toBe('Colpo Debilitante: Non può fiancheggiare né contribuire al fiancheggiamento');
    });

    it('al 15° le due di Metodiche insieme', () => {
        const c = rogue(15, [METHODICAL], ['reduce-cover', 'prevent-flanking']);
        expect(getActiveDebilitations(c).map(d => d.id)).toEqual(['reduce-cover', 'prevent-flanking']);
    });

    it('livello abbassato sotto il talento e rialzato: la scelta salvata torna', () => {
        const c = rogue(10, [METHODICAL], ['prevent-flanking']);
        const low = { ...c, level: 9 };
        expect(getActiveDebilitations(low)).toEqual([]);
        expect(low.rogueDebilitations).toEqual(['prevent-flanking']);
        expect(getActiveDebilitations({ ...low, level: 10 }).map(d => d.id)).toEqual(['prevent-flanking']);
    });

    it('con Tattiche e Metodiche insieme compare una volta sola', () => {
        const ids = offered(rogue(20, [METHODICAL, 'tactical-debilitations']));
        expect(ids.filter(id => id === 'prevent-flanking')).toHaveLength(1);
    });

    it('Ladro come seconda classe (Classe Doppia)', () => {
        const base = rogue(10, [METHODICAL], ['prevent-flanking']);
        const dual: Character = {
            ...base, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!,
            variantRules: { ...base.variantRules, dualClass: true },
        };
        expect(getDebilitatingStrikeModifiers(dual).map(m => m.id)).toEqual([FLANKING]);
    });
});
