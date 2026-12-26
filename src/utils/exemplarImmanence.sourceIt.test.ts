import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { ancestries } from '../data';
import { IKON, exemplarFlatNameIt, getExemplarRollModifiers, getExemplarStrikeEffects } from './exemplarImmanence';
import { sparkTranscend, getImbueDef, setImbue } from './exemplarSpark';
import { calculateDamageBreakdown } from './damageBreakdown';
import { getWeapons } from '../data/pf2e-loader';

/** Seguito FL-5 (lotto «seguiti testi»): le spunte sotto le carte dell'Esemplare che avevano ancora il testo inglese */
function exemplar(level: number, ikons: string[], active: string, feats: string[] = []): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = level;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    c.feats = feats.map(featId => ({ featId, level: getImbueDef(featId)?.level ?? 1, source: 'class' as const }));
    c.exemplarIkons = { selectedIkons: ikons, activeIkon: active };
    return c;
}
const bow = { id: 'longbow', instanceId: 'longbow', name: 'Longbow', traits: [], range: 100 as number | null, damageDice: 2, damage: '1d8' };
const dagger = { id: 'dagger', instanceId: 'dagger', name: 'Dagger', traits: ['thrown-10'], range: 10, damageDice: 1, damage: '1d4' };
const sword = { ...bow, id: 'sword', instanceId: 'sword', name: 'Longsword', range: null };
const toggle = (c: Character, ...atoms: string[]): Character => ({ ...c, activeToggles: atoms });
const ENGLISH = /\b(precision|critical|splash|bludgeoning|spirit|void|Strike|status|Escape)\b/i;

describe('FL-5 seguito: spunte dell\'Esemplare in italiano', () => {
    it('Mated Birds in Paired Flight (nessun ikon impresso): «Uccelli Accoppiati in Volo: +1d4»', () => {
        const c = toggle(exemplar(10, [IKON.blade, IKON.scar, IKON.sandals], IKON.scar, ['mated-birds-in-paired-flight']), 'rejoin-in-flight');
        const [m] = getExemplarStrikeEffects(c, dagger).optional;
        expect(m.source).toBe('Mated Birds in Paired Flight: +1d4');
        expect(m.sourceIt).toBe('Uccelli Accoppiati in Volo: +1d4');
    });
    it('Eternity-Incinerating Blaze: tipi di danno in italiano', () => {
        const c = toggle(exemplar(18, [IKON.blade, IKON.scar, IKON.sandals], IKON.scar, ['eternity-incinerating-blaze']), 'burn-out-of-time');
        const its = getExemplarStrikeEffects(c, sword).optional.map(o => o.sourceIt);
        expect(its).toEqual(["Fiamma che Incenerisce l'Eternità: +3d8 spirituale", "Fiamma che Incenerisce l'Eternità: +3d8 vuoto"]);
    });
    it('A Moment Unending (dopo la Trascendenza dello Sguardo): dadi di precisione', () => {
        const c = sparkTranscend(exemplar(10, [IKON.gaze, IKON.bands, IKON.blade], IKON.gaze));
        const m = getExemplarStrikeEffects(c, bow).optional.find(o => o.id.includes('gaze'))!;
        expect(m.sourceIt).toBe('Un Momento Senza Fine: +2d6 di precisione (prossimo Colpo che va a segno)');
    });
    it('Restless as the Tide: colpo critico con danni da spargimento', () => {
        const c = { ...exemplar(7, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), exemplarEpithets: { dominion: 'restless-as-the-tide' } };
        const m = getExemplarStrikeEffects(c, bow).optional.find(o => o.id.includes('restless'))!;
        // «sul colpo critico» lo dice il segno della riga (`critical: true`), non l'etichetta
        expect(m.sourceIt).toBe('Inquieto come la Marea: danni da spargimento (+2 contundenti)');
        expect(m.critical).toBe(true);
    });
    it('Break Free (Fasce di Prigionia): prova per Sfuggire', () => {
        const b = sparkTranscend(exemplar(3, [IKON.gaze, IKON.bands, IKON.blade], IKON.bands));
        expect(getExemplarRollModifiers(b)[0].sourceIt).toBe('Liberarsi (Fasce di Prigionia)');
        // `name` ≠ `source`: il registro dei tiri legge `nameIt`
        expect(getExemplarRollModifiers(b)[0].nameIt).toBe('Liberarsi: +2 di status alla prova per Sfuggire');
    });
    it('Il Cielo Porta una Fine: la penalità al Colpo a distanza ha il nome italiano per il registro dei tiri', () => {
        let c = exemplar(14, [IKON.bow, IKON.scar, IKON.sandals], IKON.scar, ['infinite-blades-celestial-arrow']);
        c = toggle(c, 'heaven-rains-an-ending');
        const m = getExemplarStrikeEffects(c, bow).optional.find(o => o.selectors[0] === 'ranged-attack')!;
        expect(m.nameIt).toBe('Il Cielo Porta una Fine: −2 al Colpo a distanza (tutti i danni diventano spirituali)');
        expect(m.nameIt).not.toMatch(/\b(ranged|Strike|damage|becomes|spirit)\b/);
    });
    it('voci fisse del danno del Colpo: nome italiano intero, non misto («Distorto dalla Furia (Enlarge)»)', () => {
        expect(exemplarFlatNameIt('Warped by Rage (Enlarge)')).toBe('Distorto dalla Furia (Ingrandire)');
        expect(exemplarFlatNameIt('Gleaming Blade')).toBe('Lama Scintillante');
        expect(exemplarFlatNameIt('Gleaming Blade (splash)')).toBe('Lama Scintillante (da spargimento)');
        expect(exemplarFlatNameIt('Precise Strike')).toBeUndefined();
        // nel dettaglio del danno: il testo italiano usa quel nome
        let c = exemplar(12, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar, ['warped-by-rage']);
        c = setImbue(c, 'warped-by-rage', IKON.scar);
        const melee = getWeapons().find(w => w.name === 'Longsword')!;
        const warped = calculateDamageBreakdown(c, melee).buffs.find(p => p.label === 'Warped by Rage (Enlarge)');
        expect(warped?.labelIt).toBe('Distorto dalla Furia (Ingrandire)');
    });
    it('nessuna di queste spunte lascia parole inglesi nel testo italiano', () => {
        const gaze = sparkTranscend(exemplar(10, [IKON.gaze, IKON.bands, IKON.blade], IKON.gaze));
        const restless = { ...exemplar(7, [IKON.scar, IKON.sandals, IKON.blade], IKON.scar), exemplarEpithets: { dominion: 'restless-as-the-tide' } };
        const texts = [...getExemplarStrikeEffects(gaze, bow).optional, ...getExemplarStrikeEffects(restless, bow).optional].map(o => o.sourceIt ?? '');
        expect(texts.length).toBeGreaterThan(0);
        for (const t of texts) expect(t).not.toMatch(ENGLISH);
    });
});
