/**
 * Condividi Cacciatore, parte B: i quattro «Vantaggio del Cacciatore condiviso» (Fitta, Superare in Astuzia, Precisione, Giustiziere) nel catalogo
 * degli alleati. Offerta del Ranger (Shared Prey / Warden's Boon / Triple Threat, solo il vantaggio che ha) -> accettazione -> ricalcolo -> numeri
 * dei JSON `effect-share-hunters-edge-*` (versione base: il Masterful va solo al compagno).
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getWeapons } from './pf2e-loader';
import { loadContentTranslations } from './i18n';
import { ALLY_BUFF_CATALOG, buildAllyRulesEffectDef, getAllyBuffEntry } from './allyBuffCatalog';
import { effectNameIt } from './effectLibrary';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { acceptAllyOffer } from '../utils/allyEffects';
import { addManualAllyOffer, getAllyOffers, resolveAllyBuff, type ReceivedOffer } from '../utils/allyOffers';
import { getOfferableAllyBuffs } from '../components/desktop/MyAllyOffersSection';
import { collectSituationalEffects, getOptionalRollModifiers } from '../utils/situationalEffects';
import { getClassFeatureStrikeDamage, getStrikeMapModifiers } from '../utils/classFeatureStrikes';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier } from '../utils/optionalRollStore';
import { setSituationToggle } from '../utils/situationalToggles';
import { HUNTERS_EDGE_PRECISION_GROUP } from '../utils/sharedHuntersEdge';
import { getRangePenaltyRules } from '../utils/weaponRange';
import { formatRollAtom } from '../utils/rollAtomLabel';
import { it as itDict } from '../i18n/it';

const KEYS = {
    flurry: 'ability:ranger:shared-hunters-edge:flurry',
    outwit: 'ability:ranger:shared-hunters-edge:outwit',
    precision: 'ability:ranger:shared-hunters-edge:precision',
    vindication: 'ability:ranger:shared-hunters-edge:vindication',
} as const;
type Edge = keyof typeof KEYS;

const ranger = classes.find(c => c.name === 'Ranger')!;
const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;

const SHARED_PREY = 'Aqhsx5duEpBgaPB0';
const WARDENS_BOON = 'oHra9QanDFpAZ4hh';
const TRIPLE_THREAT = 'EHorYedQ8r05qAtk';

/** Un Ranger con il vantaggio dato e i talenti che concedono la preda (a livello `featLevel`) */
const rangerWith = (edge: Edge, level: number, feats: string[] = [SHARED_PREY]): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: ranger.id, level, ancestryId: human, classSpecializationId: `edge_${edge}`,
        feats: feats.map((featId, i) => ({ featId, level: 8, slotType: 'class' as const, id: `f${i}` })),
    } as unknown as Character);

const ally = (level = 8): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: human } as Character);
const offerOf = (edge: Edge, extra: Partial<ReceivedOffer> = {}): ReceivedOffer =>
    ({ key: KEYS[edge], kind: 'ability', fromUid: 'u-ranger', fromName: 'Rhea', ...extra });
const receive = (edge: Edge, extra: Partial<ReceivedOffer> = {}, from: Character = ally()): Character => recalculateCharacter(acceptAllyOffer(from, offerOf(edge, extra)));
const mods = (c: Character, rollId: string) => getOptionalRollModifiers(c, rollId);

describe('catalogo: forma delle quattro voci', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('chiavi, categoria, talenti che le danno, livello del concedente', () => {
        for (const key of Object.values(KEYS)) {
            const e = getAllyBuffEntry(key)!;
            expect(e, key).toBeDefined();
            expect(e.category).toBe('ability');
            expect(e.extraRuleKeys).toBe(true);
            expect(e.rankIsLevel).toBe(true);
            expect(e).toMatchObject({ minRank: 8, maxRank: 20 });
            expect(e.ownedBy).toEqual([
                { featSlug: 'shared-prey', featRawId: SHARED_PREY },
                { featSlug: "warden's-boon", featRawId: WARDENS_BOON },
                { featSlug: 'triple-threat', featRawId: TRIPLE_THREAT },
            ]);
            expect(resolveAllyBuff(e), key).toBeDefined();
            expect(buildAllyRulesEffectDef(e)).toMatchObject({ allyExtraRules: true, rankIsLevel: true, maxRank: 20 });
        }
        expect(new Set(ALLY_BUFF_CATALOG.map(e => e.key)).size).toBe(ALLY_BUFF_CATALOG.length);
    });

    it('il flag e\' solo di queste quattro voci', () => {
        // (+ i sei stendardi di danno sul critico, aure di oggetto: allyBuffCatalogC1cStrikeBanners.test.ts)
        // (+ Aura di Fede, aura di talento: AdjustStrike dei tratti, allyBuffCatalogC2Oaths.test.ts)
        const flagged = ALLY_BUFF_CATALOG.filter(e => e.extraRuleKeys && !e.grantedByItem && !e.grantedBy).map(e => e.key).sort();
        expect(flagged).toEqual(Object.values(KEYS).sort());
        for (const e of ALLY_BUFF_CATALOG.filter(x => !x.extraRuleKeys && x.source.type === 'rules')) {
            expect(buildAllyRulesEffectDef(e)?.allyExtraRules, e.key).toBeUndefined();
        }
    });

    it('nomi italiani: «Vantaggio del Cacciatore condiviso», uguali al nome dell\'effetto accettato', () => {
        for (const [edge, key] of Object.entries(KEYS)) {
            const e = getAllyBuffEntry(key)!;
            expect(e.nameIt, edge).toMatch(/^Vantaggio del Cacciatore condiviso \(/);
            expect(effectNameIt(buildAllyRulesEffectDef(e)!), edge).toBe(e.nameIt);
        }
    });
});

describe('«Offri agli alleati»: solo il vantaggio che il Ranger ha', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const keysOf = (c: Character) => getOfferableAllyBuffs(c).map(o => o.entry.key).filter(k => k.includes('shared-hunters-edge'));

    it.each(['flurry', 'outwit', 'precision'] as const)('Ranger con %s e Shared Prey (14) offre solo quella voce', edge => {
        expect(keysOf(rangerWith(edge, 14))).toEqual([KEYS[edge]]);
    });

    it('Warden\'s Boon (8) e Triple Threat (20) bastano da soli, anche con lo slug del loader (con l\'apostrofo); senza nessuno dei tre niente', () => {
        expect(keysOf(rangerWith('precision', 8, ["warden's-boon"]))).toEqual([KEYS.precision]);
        expect(keysOf(rangerWith('precision', 8, [WARDENS_BOON]))).toEqual([KEYS.precision]);
        expect(keysOf(rangerWith('precision', 20, [TRIPLE_THREAT]))).toEqual([KEYS.precision]);
        expect(keysOf(rangerWith('precision', 14, []))).toEqual([]);
    });

    it('builder-mode: sotto il livello del talento (Shared Prey a 14 preso al 14, il Ranger scende a 10) non si offre', () => {
        const c = recalculateCharacter({ ...rangerWith('precision', 14), level: 10, feats: [{ featId: SHARED_PREY, level: 14, slotType: 'class', id: 'x' }] } as unknown as Character);
        expect(keysOf(c)).toEqual([]);
    });

    it('l\'offerta esplicita porta il livello del Ranger come grado; se cambia vantaggio smette di essere pubblicata', () => {
        const c = addManualAllyOffer(rangerWith('precision', 14), { key: KEYS.precision });
        expect(getAllyOffers(c)).toEqual([{ key: KEYS.precision, kind: 'ability', rank: 14 }]);
        // Il vantaggio non e' piu' quello della voce: l'offerta non si pubblica (non e' un buff «della preda» sbagliato)
        expect(getAllyOffers({ ...c, classSpecializationId: 'edge_flurry' })).toEqual([]);
    });
});

describe('alleato: i numeri dei JSON effect-share-hunters-edge-* (base)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Hunt Prey: Seek e Track +2 circostanza, in conferma sul tiro (bersaglio marcato), non sempre attivi', () => {
        const c = receive('precision', { rank: 14 });
        expect(mods(c, 'perception').map(m => m.bonus)).toEqual([2]);
        expect(mods(c, 'skill-survival').map(m => m.bonus)).toEqual([2]);
        expect(c.buffs.filter(b => b.source?.startsWith('effect:') && ['perception', 'survival'].includes(b.selector))).toEqual([]);
    });

    it('Hunt Prey: l\'alleato ignora la penalita\' di gittata del 2° incremento solo mentre ha l\'effetto', () => {
        const bow = weapon('Longbow');
        expect(getRangePenaltyRules(ally(), bow).ignoreUpTo).toBe(0);
        expect(getRangePenaltyRules(receive('flurry', { rank: 14 }), bow).ignoreUpTo).toBe(2);
    });

    it('Fitta: PAM -3 (-2 agile) sul secondo attacco contro la preda, in conferma sul tiro', () => {
        const c = receive('flurry', { rank: 14 });
        const longsword = weapon('Longsword');
        const dagger = weapon('Dagger');
        expect(getStrikeMapModifiers(c, longsword).map(m => m.mapPenalty)).toEqual([3]);
        expect(getStrikeMapModifiers(c, dagger).map(m => m.mapPenalty)).toEqual([2]);
        expect(getStrikeMapModifiers(ally(), longsword)).toEqual([]);
    });

    it('Superare in Astuzia: +2 a Inganno, Intimidazione, Furtivita\' e Ricordare Conoscenze; +1 alla CA contro la preda', () => {
        const c = receive('outwit', { rank: 14 });
        for (const id of ['skill-deception', 'skill-intimidation', 'skill-stealth']) expect(mods(c, id).map(m => m.bonus), id).toEqual([2]);
        expect(mods(c, 'ac').map(m => m.bonus)).toEqual([1]);
        // La CA e' contro gli attacchi della preda: una conferma, mai un bonus fisso
        expect(c.buffs.some(b => b.source?.startsWith('effect:') && b.selector === 'ac')).toBe(false);
    });

    it('Superare in Astuzia: Ricordare Conoscenze +2 su una sola voce per prova (nessun doppione su Inganno)', () => {
        const c = receive('outwit', { rank: 14 });
        expect(mods(c, 'skill-arcana').map(m => m.bonus)).toEqual([2]);
        expect(mods(c, 'skill-arcana')[0].conditions).toContain('action:recall-knowledge');
        expect(mods(c, 'skill-deception')[0].conditions).not.toContain('action:recall-knowledge');
    });

    it('le due condizioni hanno un\'etichetta leggibile in italiano: «Bersaglio marcato: Preda condivisa», «Attaccante marcato: Preda condivisa»', () => {
        const ctx = { t: (k: string) => itDict[k] ?? k, language: 'it' as const };
        expect(formatRollAtom('target:mark:share-hunters-edge', ctx)).toBe('Bersaglio marcato: Preda condivisa');
        expect(formatRollAtom('origin:mark:share-hunters-edge', ctx)).toBe('Attaccante marcato: Preda condivisa');
        expect(formatRollAtom('origin:mark:hunted-prey', ctx)).toBe('Attaccante marcato: Preda cacciata');
    });

    it('l\'effetto accettato non ha durata in round: si ritira con l\'offerta del Ranger', () => {
        const effect = receive('flurry', { rank: 14 }).activeEffects?.find(e => e.fromAlly?.key === KEYS.flurry);
        expect(effect).toBeDefined();
        expect(effect!.roundsRemaining).toBeUndefined();
        // Solo Precisione dipende dal livello del Ranger: il grado si conserva li'
        expect(receive('precision', { rank: 14 }).activeEffects?.find(e => e.fromAlly?.key === KEYS.precision)?.rank).toBe(14);
    });

    it('Giustiziere: +1 stato ai tiri per colpire con incantesimo contro la preda', () => {
        const c = receive('vindication', { rank: 14 });
        expect(mods(c, 'spell-attack').map(m => m.bonus)).toEqual([1]);
    });
});

describe('pannello situazionale: niente righe doppione da confermare a mano', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it.each(['flurry', 'outwit', 'precision', 'vindication'] as const)('%s: le regole dell\'effetto non finiscono tra le conferme manuali (sono spunte sul tiro)', edge => {
        const c = receive(edge, { rank: 14 });
        const sources = collectSituationalEffects(c).unresolved.filter(e => e.source.name.startsWith("Share Hunter's Edge")).map(e => `${e.kind}:${(e.selectors ?? []).join(',')}`);
        expect(sources).toEqual([]);
    });

    it('la PAM di Fitta e\' solo la spunta del tiro: nessuna conferma manuale che ne faccia cadere la condizione (e riportare -5)', () => {
        const c = receive('flurry', { rank: 14 });
        // La spunta del tiro c'e' e porta la PAM ridotta
        expect(getStrikeMapModifiers(c, weapon('Longsword')).map(m => m.mapPenalty)).toEqual([3]);
        // ... e il pannello non offre la stessa regola come conferma manuale
        const { groups, unresolved } = collectSituationalEffects(c);
        expect([...unresolved, ...groups.flatMap(g => g.effects)].some(e => e.kind === 'map')).toBe(false);
    });
});

describe('Precisione: dadi dal livello del Ranger (rankIsLevel), non da quello dell\'alleato', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const dice = (c: Character) => getAllyDice(c);

    it.each([[8, '1d8'], [10, '1d8'], [11, '2d8'], [18, '2d8'], [19, '3d8'], [20, '3d8']])('Ranger di livello %i: %s di precisione alla 1ª botta', (rank, expected) => {
        // L'alleato e' di livello 8 ma il numero e' quello del Ranger
        expect(dice(receive('precision', { rank }))).toEqual([expected]);
    });

    describe('una sola spunta di dadi di precisione alla volta (la prima botta del round contro la preda e\' una)', () => {
        afterEach(() => clearArmedModifiers());
        const armedIds = () => getArmedModifiers().map(m => m.id);

        it('due Ranger che condividono Precisione: due spunte nel gruppo, accenderne una spegne l\'altra', () => {
            const once = receive('precision', { rank: 11 });
            const twice = recalculateCharacter(acceptAllyOffer(once, offerOf('precision', { rank: 19, fromUid: 'u-altro', fromName: 'Tarn' })));
            expect(twice.activeEffects?.filter(e => e.fromAlly?.key === KEYS.precision)).toHaveLength(2);
            const ticks = getOptionalRollModifiers(twice, 'damage').filter(m => m.dice);
            expect(ticks.map(m => m.dice).sort()).toEqual(['2d8', '3d8']);
            expect(ticks.every(m => m.exclusiveGroup === HUNTERS_EDGE_PRECISION_GROUP)).toBe(true);
            setArmedModifier(ticks[0], true);
            setArmedModifier(ticks[1], true);
            expect(armedIds()).toEqual([ticks[1].id]);
            setArmedModifier(ticks[0], true);
            expect(armedIds()).toEqual([ticks[0].id]);
        });

        it('un Ranger alleato con Precisione sua (preda cacciata) e la preda condivisa: i due dadi sono alternative', () => {
            const mine = recalculateCharacter(setSituationToggle(rangerWith('precision', 14), 'self:effect:hunt-prey', true));
            const both = recalculateCharacter(acceptAllyOffer(mine, offerOf('precision', { rank: 14 })));
            const own = getClassFeatureStrikeDamage(both, weapon('Shortbow')).optional.find(m => m.dice);
            const shared = getOptionalRollModifiers(both, 'damage').find(m => m.dice);
            expect(own?.exclusiveGroup).toBe(HUNTERS_EDGE_PRECISION_GROUP);
            expect(shared?.exclusiveGroup).toBe(HUNTERS_EDGE_PRECISION_GROUP);
            setArmedModifier(own!, true);
            setArmedModifier(shared!, true);
            expect(armedIds()).toEqual([shared!.id]);
            setArmedModifier(own!, true);
            expect(armedIds()).toEqual([own!.id]);
        });

        it('le altre spunte (Fitta, Superare in Astuzia) non sono nel gruppo', () => {
            const flurry = receive('flurry', { rank: 14 });
            expect(getStrikeMapModifiers(flurry, weapon('Longsword')).every(m => m.exclusiveGroup === undefined)).toBe(true);
            expect(mods(receive('outwit', { rank: 14 }), 'ac').every(m => m.exclusiveGroup === undefined)).toBe(true);
        });
    });

    it('senza offerta nessun dado', () => {
        expect(dice(ally())).toEqual([]);
    });
});

/** I dadi di precisione dell'effetto ricevuto, come li legge la scheda per il danno del Colpo */
function getAllyDice(c: Character): string[] {
    return getOptionalRollModifiers(c, 'damage').flatMap(m => (m.dice ? [m.dice] : []));
}
