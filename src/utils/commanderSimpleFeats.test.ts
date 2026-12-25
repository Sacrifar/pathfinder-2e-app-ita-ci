import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { getFeatById } from '../data/pf2e-loader';
import { COMMANDER_SHIELD_BLOCK_GRANT, ensureCommanderShieldBlock, getCommanderFeatCount, getCommanderFeats } from './commanderSimpleFeats';

beforeAll(async () => { await loadContentTranslations(); });

const commander = (level: number, feats: unknown[] = []): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Commander')!, level, feats,
} as Character);
const taken = (featId: string, level: number) => ({ featId, level, source: 'class' as const, slotType: 'class' as const });

// B599: a feat granted by another feat is as old as that feat; its own sub-choices are bounded by the same level.
describe('Commander: level of the granted feats', () => {
    it('Deceptive Tactics taken at level 4: Lengthy Diversion is granted at level 4', () => {
        const c = ensureCommanderShieldBlock(commander(10, [taken('deceptive-tactics', 4)]));
        expect(c.feats.find(f => f.grantedBy === 'feat:deceptive-tactics:lengthy-diversion')?.level).toBe(4);
    });

    it('the grant starts only when the parent is effective: Deceptive Tactics taken at L4 gives nothing to an L2 Commander, Lengthy Diversion at L4 from L4; parent entry untouched', () => {
        const LD = 'feat:deceptive-tactics:lengthy-diversion';
        const low = ensureCommanderShieldBlock(commander(2, [taken('deceptive-tactics', 4)]));
        expect(low.feats.filter(f => f.grantedBy === LD)).toHaveLength(0);
        expect(low.feats.filter(f => f.featId === 'deceptive-tactics')).toHaveLength(1);
        const at = ensureCommanderShieldBlock({ ...low, level: 4 });
        expect(at.feats.filter(f => f.grantedBy === LD).map(f => f.level)).toEqual([4]);
        // risalendo/riscendendo: la concessione sparisce di nuovo, il genitore resta
        const down = ensureCommanderShieldBlock({ ...at, level: 2 });
        expect(down.feats.filter(f => f.grantedBy === LD)).toHaveLength(0);
        expect(down.feats.filter(f => f.featId === 'deceptive-tactics')).toHaveLength(1);
        // stessa regola per Officer's Medical Training / Battle Medicine
        const BM = 'feat:officers-medical-training:battle-medicine';
        expect(ensureCommanderShieldBlock(commander(1, [taken('officer\'s-medical-training', 2)])).feats.filter(f => f.grantedBy === BM)).toHaveLength(0);
        expect(ensureCommanderShieldBlock(commander(2, [taken('officer\'s-medical-training', 2)])).feats.filter(f => f.grantedBy === BM).map(f => f.level)).toEqual([2]);
    });

    it("Officer's Medical Training taken at level 2: Battle Medicine is granted at level 2", () => {
        const c = ensureCommanderShieldBlock(commander(10, [taken('officer\'s-medical-training', 2)]));
        expect(c.feats.find(f => f.grantedBy === 'feat:officers-medical-training:battle-medicine')?.level).toBe(2);
    });

    it('Shield Block is a level 1 class feature: stays at level 1 at level 10', () => {
        const c = ensureCommanderShieldBlock(commander(10));
        expect(c.feats.find(f => f.grantedBy === COMMANDER_SHIELD_BLOCK_GRANT)?.level).toBe(1);
    });

    it('a stale entry saved at level 1 is realigned to the parent level, once only', () => {
        const stale = commander(10, [taken('deceptive-tactics', 4),
            { featId: 'lengthy-diversion', level: 1, source: 'bonus', slotType: 'skill', grantedBy: 'feat:deceptive-tactics:lengthy-diversion' }]);
        const fixed = ensureCommanderShieldBlock(stale);
        expect(fixed.feats.find(f => f.featId === 'lengthy-diversion')?.level).toBe(4);
        expect(ensureCommanderShieldBlock(fixed)).toBe(fixed);
    });
});

// SF2 L-m: stessa regola di Exemplar/Taumaturgo (L-k): slug e _id Foundry, copia propria ridondante solo se level <= concessione.
describe('Commander: concessioni e copie proprie (slug / _id, livello)', () => {
    const grantsOf = (c: Character, grant: string) => c.feats.filter(f => f.grantedBy === grant);
    const SB = 'jM72TjJ965jocBV8';
    const gen = (featId: string, level: number) => ({ featId, level, source: 'general' as const, slotType: 'general' as const });

    it('Shield Block salvato per _id: nessuna seconda voce, stesso oggetto', () => {
        const c0 = commander(10, [gen(SB, 1)]);
        const c = ensureCommanderShieldBlock(c0);
        expect(grantsOf(c, COMMANDER_SHIELD_BLOCK_GRANT)).toHaveLength(0);
        expect(c).toBe(c0);
    });

    it('Shield Block manuale al 10: la concessione viene aggiunta al 1 e la copia resta; idempotente', () => {
        const c = ensureCommanderShieldBlock(commander(10, [gen('shield-block', 10)]));
        expect(grantsOf(c, COMMANDER_SHIELD_BLOCK_GRANT).map(f => f.level)).toEqual([1]);
        expect(c.feats.filter(f => f.featId === 'shield-block' && !f.grantedBy).map(f => f.level)).toEqual([10]);
        expect(ensureCommanderShieldBlock(c)).toBe(c);
    });

    it('Shield Block manuale al 10 (per _id): concessione attiva a livello 2 e copia conservata', () => {
        const c = ensureCommanderShieldBlock(commander(2, [gen(SB, 10)]));
        const g = grantsOf(c, COMMANDER_SHIELD_BLOCK_GRANT);
        expect(g).toHaveLength(1);
        expect(g[0].level).toBe(1);
        expect(c.feats).toHaveLength(2);
    });

    it('copia propria a livello <= concessione: nessun doppione (slug e _id)', () => {
        const a = ensureCommanderShieldBlock(commander(5, [gen('shield-block', 1)]));
        expect(grantsOf(a, COMMANDER_SHIELD_BLOCK_GRANT)).toHaveLength(0);
        const b = ensureCommanderShieldBlock(commander(5, [gen(SB, 1)]));
        expect(grantsOf(b, COMMANDER_SHIELD_BLOCK_GRANT)).toHaveLength(0);
    });

    it('concessione gia\' presente e copia propria aggiunta a livello <= concessione: la voce concessa viene tolta', () => {
        const granted = ensureCommanderShieldBlock(commander(5));
        expect(grantsOf(granted, COMMANDER_SHIELD_BLOCK_GRANT)).toHaveLength(1);
        const withOwn = ensureCommanderShieldBlock({ ...granted, feats: [...granted.feats, gen(SB, 1)] });
        expect(grantsOf(withOwn, COMMANDER_SHIELD_BLOCK_GRANT)).toHaveLength(0);
        expect(withOwn.feats.filter(f => f.featId === SB)).toHaveLength(1);
        expect(ensureCommanderShieldBlock(withOwn)).toBe(withOwn);
    });

    it('Battle Medicine per _id al livello del genitore: nessun doppione; copia al 10 e genitore al 2: concessione aggiunta', () => {
        const BM = 'wYerMk6F1RZb0Fwt';
        const skill = (featId: string, level: number) => ({ featId, level, source: 'skill' as const, slotType: 'skill' as const });
        const same = ensureCommanderShieldBlock(commander(10, [taken('officer\'s-medical-training', 2), skill(BM, 2)]));
        expect(grantsOf(same, 'feat:officers-medical-training:battle-medicine')).toHaveLength(0);
        const high = ensureCommanderShieldBlock(commander(10, [taken('officer\'s-medical-training', 2), skill('battle-medicine', 10)]));
        expect(grantsOf(high, 'feat:officers-medical-training:battle-medicine').map(f => f.level)).toEqual([2]);
        expect(high.feats.filter(f => f.featId === 'battle-medicine' && !f.grantedBy).map(f => f.level)).toEqual([10]);
        expect(ensureCommanderShieldBlock(high)).toBe(high);
    });

    it('Lengthy Diversion per _id al livello del genitore: nessun doppione', () => {
        const LD = 'HEBXaS656MZTiWFu';
        const skill = { featId: LD, level: 4, source: 'skill' as const, slotType: 'skill' as const };
        const c = ensureCommanderShieldBlock(commander(10, [taken('deceptive-tactics', 4), skill]));
        expect(grantsOf(c, 'feat:deceptive-tactics:lengthy-diversion')).toHaveLength(0);
    });
});

// SF2 talenti-classe: scheda Talenti del modale Comandante (stessa regola di getExemplarFeats): solo tratto commander,
// livello della voce <= livello del PG, nome localizzato, niente doppioni slug/_id.
describe('getCommanderFeats (scheda Talenti del modale Comandante)', () => {
    const twirl = () => getFeatById('banner-twirl')!;
    const claim = () => getFeatById('claim-the-field')!;
    const fleet = { featId: 'fleet', level: 3, source: 'general' as const, slotType: 'general' as const };
    const feats = () => [taken('banner-twirl', 4), taken('claim-the-field', 6), fleet];

    it('L5 in italiano: solo il talento preso al 4, con il nome italiano; niente Fleet', () => {
        expect(twirl().nameIt).toBeTruthy();
        expect(getCommanderFeats(commander(5, feats()), 'it')).toEqual([twirl().nameIt]);
    });

    it('L6 in italiano: compare anche il talento preso al 6', () => {
        expect(getCommanderFeats(commander(6, feats()), 'it')).toEqual([twirl().nameIt, claim().nameIt]);
    });

    it('in inglese i nomi dei dati, non gli slug formattati', () => {
        expect(getCommanderFeats(commander(6, feats()), 'en')).toEqual(['Banner Twirl', 'Claim the Field']);
        expect(getCommanderFeats(commander(6, feats()))).toEqual(['Banner Twirl', 'Claim the Field']);
    });

    it('slug e _id Foundry sono lo stesso talento (nessun doppione)', () => {
        const rawId = twirl().rawId!;
        const c = commander(5, [taken(rawId, 4), taken('banner-twirl', 4)]);
        expect(getCommanderFeats(c, 'en')).toEqual(['Banner Twirl']);
    });

    it('prese ripetute di un talento ripetibile (Tactical Expansion al 2 e al 4): una riga per voce', () => {
        const c = commander(10, [taken('tactical-expansion', 2), taken('tactical-expansion', 4)]);
        expect(getCommanderFeats(c, 'en')).toEqual(['Tactical Expansion', 'Tactical Expansion']);
        expect(getCommanderFeatCount(c)).toBe(2);
        // sotto il livello della seconda presa resta solo la prima
        expect(getCommanderFeats({ ...c, level: 3 }, 'en')).toEqual(['Tactical Expansion']);
    });

    it('stessa presa salvata come slug e come _id allo stesso livello: una riga; ripetuta al livello dopo: due', () => {
        const rawId = getFeatById('tactical-expansion')!.rawId!;
        const dup = commander(10, [taken('tactical-expansion', 2), taken(rawId, 2)]);
        expect(getCommanderFeats(dup, 'en')).toEqual(['Tactical Expansion']);
        const both = commander(10, [taken('tactical-expansion', 2), taken(rawId, 2), taken(rawId, 4)]);
        expect(getCommanderFeats(both, 'en')).toHaveLength(2);
    });

    it('talento ignoto ai dati, senza tratto commander o di un\'altra classe non compare', () => {
        const c = commander(20, [taken('non-esiste', 1), fleet, taken('wizard-dedication', 2)]);
        expect(getCommanderFeats(c, 'en')).toEqual([]);
    });

    it('una classe diversa non ha l\'elenco; con la Dedizione Comandante sì (Addestramento sul Campo)', () => {
        const fighter = { ...commander(10, feats()), classId: getClassIdByName('Fighter')! };
        expect(getCommanderFeats(fighter, 'it')).toEqual([]);
        const dedicated = { ...fighter, feats: [taken('commander-dedication', 2), ...fighter.feats] };
        expect(getCommanderFeats(dedicated, 'en')).toEqual(getCommanderFeats(commander(10, feats()), 'en'));
    });

    it('builder: scendere di livello non cancella la voce, risalire la restituisce', () => {
        const c = commander(6, feats());
        expect(getCommanderFeats({ ...c, level: 5 }, 'en')).toHaveLength(1);
        expect(c.feats).toHaveLength(3);
        expect(getCommanderFeats({ ...c, level: 6 }, 'en')).toHaveLength(2);
    });
});
