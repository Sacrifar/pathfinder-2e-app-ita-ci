import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries } from '../data';
import { ALLY_BUFF_CATALOG, getAllyBuffEntry } from '../data/allyBuffCatalog';
import { effectNameIt, getEffectById, getEffectByName, type EffectDef } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { validateOffer } from '../services/allyOffersValidation';
import { getOfferableAllyBuffs, allyOfferRanks } from '../components/desktop/MyAllyOffersSection';
import { recalculateCharacter } from './characterRecalculator';
import { acceptAllyOffer, allyEffectHidesRank, reconcileAllyEffects } from './allyEffects';
import { addManualAllyOffer, getAllyOffers, normalizeManualAllyOffer, type PublishedOffer, type ReceivedOffer } from './allyOffers';
import { createActiveEffect, effectFollowsSheetLevel, effectLevelOnSheet, instantiateEffect } from './effectInstances';
import { activateEffect } from './effectActivation';
import { effectFromGift } from './sessionGift';

// Lotto 3 «Impulsi del Cinetista»: condivisione con gli alleati. L'offerta di un impulso a livello (`rankIsLevel`) porta il LIVELLO del concedente.

const kineticist = getClassIdByName('Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const featEntry = (name: string, level: number) => {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`feat ${name} missing`);
    return { featId: feat.rawId ?? feat.id, level, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
};
const build = (level: number, feats: Array<[string, number]> = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist, ancestryId: human, level,
        feats: feats.map(([n, l]) => featEntry(n, l)), ...extra,
    } as Character);
const at = (c: Character, level: number): Character => recalculateCharacter({ ...c, level });
const resist = (c: Character, type: string): number =>
    Math.max(0, ...c.resistances.filter(r => r.type === type && r.source?.kind === 'effect').map(r => Number(r.value)));

/** Le offerte che il concedente pubblicherebbe (come le legge chi riceve), con l'offerta di `key` appena fatta */
const offeredBy = (granter: Character, key: string, extra: Record<string, unknown> = {}): { granter: Character; published: PublishedOffer } => {
    const next = addManualAllyOffer(granter, { key, ...extra });
    const published = getAllyOffers(next).find(o => o.key === key);
    if (!published) throw new Error(`${key} non pubblicata`);
    return { granter: next, published };
};
const received = (published: PublishedOffer): ReceivedOffer => ({ ...published, fromUid: 'u-kin', fromName: 'Kira' });
const accept = (receiver: Character, published: PublishedOffer): Character => recalculateCharacter(acceptAllyOffer(receiver, received(published)));

const LEVEL_KEYS = [
    'ability:kineticist:fresh-produce', 'ability:kineticist:oceans-balm', 'ability:kineticist:spike-skin',
    'ability:kineticist:kindle-inner-flames', 'ability:kineticist:orchards-endurance', 'ability:kineticist:thermal-nimbus',
];
const IMPULSE_KEYS = [
    'ability:kineticist:cyclonic-ascent', 'ability:kineticist:born-to-the-trees', 'ability:kineticist:ghosts-in-the-storm',
    'ability:kineticist:sea-glass-guardians', 'ability:kineticist:shattershields', ...LEVEL_KEYS,
];

describe('Lotto 3 impulsi: allineamento catalogo alleati / libreria', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('le dieci voci degli impulsi sono nel catalogo, tutte `library` con effectId in libreria', () => {
        for (const key of IMPULSE_KEYS) {
            const entry = getAllyBuffEntry(key)!;
            expect(entry, key).toBeDefined();
            expect(entry.source.type, key).toBe('library');
            expect(entry.category, key).toBe('ability');
        }
        for (const entry of ALLY_BUFF_CATALOG) {
            if (entry.source.type === 'library') expect(getEffectById(entry.source.effectId), entry.key).toBeDefined();
        }
    });

    it('nome EN/IT di ogni voce = quello dell\'effetto in libreria', () => {
        for (const key of IMPULSE_KEYS) {
            const entry = getAllyBuffEntry(key)!;
            const def = getEffectById((entry.source as { effectId: string }).effectId)!;
            expect(entry.name, key).toBe(def.name);
            expect(entry.nameIt, key).toBe(effectNameIt(def));
        }
    });

    it('le voci a livello coincidono con l\'effetto: rankIsLevel, minimo = livello della voce, tetto = maxRank', () => {
        for (const key of IMPULSE_KEYS) {
            const entry = getAllyBuffEntry(key)!;
            const def = getEffectById((entry.source as { effectId: string }).effectId)!;
            expect(!!entry.rankIsLevel, key).toBe(!!def.rankIsLevel);
            if (entry.rankIsLevel) {
                expect(entry.minRank, key).toBe(def.level);
                expect(entry.maxRank, key).toBe(def.maxRank);
            } else {
                expect(entry.maxRank, key).toBeUndefined();
            }
        }
    });

    it('Steam Knight, Lava Leap e Body of Air ("You gain" / "on you") non sono nel catalogo', () => {
        const names = ALLY_BUFF_CATALOG.map(e => e.name);
        for (const n of ['Steam Knight', 'Lava Leap', 'Body of Air']) expect(names).not.toContain(n);
    });

    it('durata come nel testo: 10 minuti = 100 round, 1 minuto = 10 round, posture senza durata', () => {
        const rounds = Object.fromEntries(IMPULSE_KEYS.map(k => [k.split(':')[2], getAllyBuffEntry(k)!.rounds]));
        expect(rounds).toEqual({
            'cyclonic-ascent': 100, 'born-to-the-trees': 100, 'ghosts-in-the-storm': undefined, 'sea-glass-guardians': undefined,
            'shattershields': undefined, 'fresh-produce': 100, 'oceans-balm': 10, 'spike-skin': 100,
            'kindle-inner-flames': undefined, 'orchards-endurance': undefined, 'thermal-nimbus': undefined,
        });
    });

    it('distanze italiane in metri', () => {
        for (const key of IMPULSE_KEYS) expect(getAllyBuffEntry(key)!.rangeIt, key).not.toMatch(/\b(ft|feet|piedi)\b/i);
    });
});

describe('Lotto 3 impulsi: rankIsLevel nell\'offerta (livello del concedente)', () => {
    const spike = getAllyBuffEntry('ability:kineticist:spike-skin')!;

    it('concedente L12: grado richiesto 20 → 12, richiesto 9 → 9, nessuno → 12', () => {
        const c = { level: 12 };
        expect(normalizeManualAllyOffer(c, spike, { rank: 20 })?.rank).toBe(12);
        expect(normalizeManualAllyOffer(c, spike, { rank: 9 })?.rank).toBe(9);
        expect(normalizeManualAllyOffer(c, spike, {})?.rank).toBe(12);
    });

    it('il tetto è il livello (non ceil(livello/2)): L20 → 20; sotto il minimo (L7 per Spike Skin 8) non si offre', () => {
        expect(normalizeManualAllyOffer({ level: 20 }, spike, { rank: 20 })?.rank).toBe(20);
        expect(normalizeManualAllyOffer({ level: 7 }, spike, {})).toBeUndefined();
        expect(normalizeManualAllyOffer({ level: 8 }, spike, {})?.rank).toBe(8);
    });

    it('chi riceve: rank 12 ok, rank 21 scartato, rank sotto il minimo (7) scartato', () => {
        expect(validateOffer({ key: spike.key, rank: 12 })).toMatchObject({ key: spike.key, rank: 12, kind: 'ability' });
        expect(validateOffer({ key: spike.key, rank: 20 })?.rank).toBe(20);
        expect(validateOffer({ key: spike.key, rank: 21 })).toBeUndefined();
        expect(validateOffer({ key: spike.key, rank: 7 })).toBeUndefined();
    });

    it('selettore del grado vuoto per le voci a livello (il numero è imposto), badge «Livello N» sull\'effetto ricevuto', () => {
        expect(allyOfferRanks(spike, 12)).toEqual([]);
        const effect = { fromAlly: { uid: 'u', name: 'K', key: spike.key } } as ActiveEffect;
        expect(allyEffectHidesRank(effect)).toBe(false);
        // le altre voci `ability` (rank solo tecnico) continuano a nascondere il grado
        expect(allyEffectHidesRank({ fromAlly: { uid: 'u', name: 'K', key: 'ability:kineticist:shattershields' } } as ActiveEffect)).toBe(true);
    });

    it('Spike Skin da concedente L16 (grado 16) → 12 di resistenza fisica; da L12 → 8', () => {
        const target = build(10);
        const g16 = build(16, [['Spike Skin', 8]]);
        expect(resist(accept(target, offeredBy(g16, spike.key).published), 'physical')).toBe(12);
        const g12 = build(12, [['Spike Skin', 8]]);
        expect(resist(accept(target, offeredBy(g12, spike.key).published), 'physical')).toBe(8);
    });

    it('ogni voce a livello: offerta L12 accettata → numeri attesi', () => {
        const target = build(5);
        const accepted = (key: string, g: Character, extra: Record<string, unknown> = {}) => accept(target, offeredBy(g, key, extra).published);
        const feat = (n: string, l: number) => build(14, [[n, l]]);
        expect(resist(accepted('ability:kineticist:fresh-produce', feat('Fresh Produce', 1)), 'void')).toBe(14);
        expect(resist(accepted('ability:kineticist:oceans-balm', feat("Ocean's Balm", 1)), 'fire')).toBe(8);
        expect(resist(accepted('ability:kineticist:orchards-endurance', feat("Orchard's Endurance", 14)), 'bludgeoning')).toBe(5);
        const kindle = accepted('ability:kineticist:kindle-inner-flames', feat('Kindle Inner Flames', 8));
        // dal 12° livello del concedente il bonus di stato a Riflessi e Acrobatica è +2 (a L11 sarebbe +1)
        expect(kindle.buffs.filter(b => b.source?.startsWith('effect:')).map(b => b.bonus)).toEqual(expect.arrayContaining([2]));
        const nimbus = accepted('ability:kineticist:thermal-nimbus', feat('Thermal Nimbus', 4), { choices: { thermalNimbus: 'cold' } });
        expect(resist(nimbus, 'cold')).toBe(14);
        expect(resist(nimbus, 'fire')).toBe(0);
    });
});

describe('Lotto 3 impulsi: Thermal Nimbus da L12 a un ricevente di livello diverso', () => {
    it('ricevente L9 (anche con il talento): resistenza al fuoco 12; sale a L11 → resta 12', () => {
        const { published } = offeredBy(build(12, [['Thermal Nimbus', 4]]), 'ability:kineticist:thermal-nimbus', { choices: { thermalNimbus: 'fire' } });
        expect(published.rank).toBe(12);
        expect(published.choices).toEqual({ thermalNimbus: 'fire' });
        for (const receiver of [build(9), build(9, [['Thermal Nimbus', 4]])]) {
            const c = accept(receiver, published);
            expect(resist(c, 'fire')).toBe(12);
            expect(resist(at(c, 11), 'fire')).toBe(12);
            expect(resist(at(c, 20), 'fire')).toBe(12);
        }
    });

    it('l\'effetto ricevuto è fromAlly: effectLevelOnSheet non segue la scheda del ricevente', () => {
        const { published } = offeredBy(build(12, [['Thermal Nimbus', 4]]), 'ability:kineticist:thermal-nimbus', { choices: { thermalNimbus: 'fire' } });
        const receiver = accept(build(9, [['Thermal Nimbus', 4]]), published);
        const effect = receiver.activeEffects![0];
        const def = getEffectById(effect.effectId)!;
        expect(effect.fromAlly).toBeDefined();
        expect(effectLevelOnSheet(def, effect, at(receiver, 15))).toEqual({ level: 12, active: true });
    });
});

describe('Lotto 3 impulsi: salita di livello del concedente', () => {
    it('l\'effetto già accettato NON si aggiorna da solo; si rinnova con una nuova offerta (che il ricevente riconcilia)', () => {
        const key = 'ability:kineticist:spike-skin';
        const g12 = build(12, [['Spike Skin', 8]]);
        const first = offeredBy(g12, key);
        expect(first.published.rank).toBe(12);
        const receiver = accept(build(10), first.published);
        expect(resist(receiver, 'physical')).toBe(8);

        // il concedente sale a L14 senza ripetere l'offerta: la pubblicazione resta al livello a cui l'ha offerta
        const g14 = at(first.granter, 14);
        const stale = getAllyOffers(g14).find(o => o.key === key)!;
        expect(stale.rank).toBe(12);
        const same = reconcileAllyEffects(receiver, { 'u-kin': [stale] }, ['u-kin']);
        expect(recalculateCharacter(same).activeEffects![0].rank).toBe(12);
        expect(resist(recalculateCharacter(same), 'physical')).toBe(8);

        // nuova offerta a L14 → rank 14 → il ricevente (fresco, stesso concedente) lo riconcilia: resistenza 4 + 2 × floor((14 − 8) / 2) = 10
        const renewed = offeredBy(g14, key).published;
        expect(renewed.rank).toBe(14);
        const updated = recalculateCharacter(reconcileAllyEffects(receiver, { 'u-kin': [renewed] }, ['u-kin']));
        expect(updated.activeEffects![0].rank).toBe(14);
        expect(resist(updated, 'physical')).toBe(10);
    });

    it('se il concedente scende di livello l\'offerta si limita al livello attuale', () => {
        const g = offeredBy(build(14, [['Spike Skin', 8]]), 'ability:kineticist:spike-skin').granter;
        expect(getAllyOffers(at(g, 10)).find(o => o.key === 'ability:kineticist:spike-skin')?.rank).toBe(10);
        // sotto il minimo (8) non si pubblica più
        expect(getAllyOffers(at(g, 6)).find(o => o.key === 'ability:kineticist:spike-skin')).toBeUndefined();
    });
});

describe('Lotto 3 impulsi: Ascesa Ciclonica solo dal 14° livello', () => {
    const key = 'ability:kineticist:cyclonic-ascent';

    it('concedente L13: non offribile; L14: offribile', () => {
        const g13 = build(13, [['Cyclonic Ascent', 8]]);
        expect(getOfferableAllyBuffs(g13).map(o => o.entry.key)).not.toContain(key);
        expect(addManualAllyOffer(g13, { key })).toBe(g13);
        const g14 = build(14, [['Cyclonic Ascent', 8]]);
        expect(getOfferableAllyBuffs(g14).map(o => o.entry.key)).toContain(key);
        expect(getAllyOffers(addManualAllyOffer(g14, { key })).map(o => o.key)).toContain(key);
    });

    it('il ricevente vola a max(Velocità di terra, 9 m): 25 → 30, 35 → 35; solo il volo (nessun altro effetto)', () => {
        const published = offeredBy(build(14, [['Cyclonic Ascent', 8]]), key).published;
        expect(published.rank).toBeUndefined();
        const slow = accept(build(5), published);
        expect(slow.speed.land).toBe(25);
        expect(slow.speed.fly).toBe(30);
        const fast = accept(build(5, [], { ancestryId: ancestries.find(a => a.name === 'Elf')!.id, activeEffects: [createActiveEffect(getEffectByName("Cheetah's Elixir (Lesser)") as EffectDef, 'c')] }), published);
        expect(fast.speed.land).toBe(35);
        expect(fast.speed.fly).toBe(35);
        expect(slow.activeEffects).toHaveLength(1);
    });
});

describe('Lotto 3 impulsi: posture e impulsi senza numero a livello', () => {
    it('Shattershields: una sola voce nel pannello offerte (library), +1 di circostanza alla CA al ricevente', () => {
        const g = build(12, [['Shattershields', 12]]);
        const offerable = getOfferableAllyBuffs(g).map(o => o.entry.key);
        expect(offerable.filter(k => k === 'ability:kineticist:shattershields')).toHaveLength(1);
        const c = accept(build(5), offeredBy(g, 'ability:kineticist:shattershields').published);
        expect(c.buffs.find(b => b.selector === 'ac' && b.source?.startsWith('effect:'))).toMatchObject({ type: 'circumstance', bonus: 1 });
    });

    it('Sea Glass Guardians (+1 stato CA e TS), Ghosts in the Storm (Riflessi/Acrobatica +2), Born to the Trees (scalata = Velocità)', () => {
        const target = build(5);
        const sea = accept(target, offeredBy(build(12, [['Sea Glass Guardians', 12]]), 'ability:kineticist:sea-glass-guardians').published);
        expect(sea.buffs.find(b => b.selector === 'ac' && b.source?.startsWith('effect:'))).toMatchObject({ type: 'status', bonus: 1 });
        const ghosts = accept(target, offeredBy(build(12, [['Ghosts in the Storm', 12]]), 'ability:kineticist:ghosts-in-the-storm').published);
        expect(ghosts.buffs.some(b => b.source?.startsWith('effect:') && b.bonus === 2)).toBe(true);
        const born = accept(target, offeredBy(build(8, [['Born to the Trees', 4]]), 'ability:kineticist:born-to-the-trees').published);
        expect(born.speed.climb).toBe(born.speed.land);
    });

    it('le voci non offribili senza il talento: nessuna delle dieci compare per un Cinetista che non le possiede', () => {
        expect(getOfferableAllyBuffs(build(20)).map(o => o.entry.key).filter(k => IMPULSE_KEYS.includes(k))).toEqual([]);
    });
});

describe('Ritocchi Lotto 2', () => {
    const spike = (): EffectDef => getEffectByName('Spike Skin')!;

    it('(a) chi possiede il talento: il numero segue la scheda e il selettore di livello non serve; chi non lo possiede lo sceglie', () => {
        expect(effectFollowsSheetLevel(spike(), build(12, [['Spike Skin', 8]]))).toBe(true);
        expect(effectFollowsSheetLevel(spike(), build(12))).toBe(false);
        expect(effectFollowsSheetLevel(getEffectByName('Aura of Life') as EffectDef, build(12))).toBe(false);
    });

    it('(b) sotto il livello minimo l\'effetto è inattivo e lo dice con il livello che serve (minLevel)', () => {
        const c = build(7, [['Spike Skin', 8]]);
        const effect = createActiveEffect(spike(), 'x', { rank: 8 });
        expect(effectLevelOnSheet(spike(), effect, c)).toMatchObject({ active: false, minLevel: 8 });
        expect(effectLevelOnSheet(spike(), effect, at(c, 8))).toMatchObject({ active: true, minLevel: 8 });
        // un effetto scelto a mano senza talento non ha un minimo: sempre attivo
        expect(effectLevelOnSheet(spike(), effect, build(7))).toEqual({ level: 8, active: true });
    });

    it('(c) il ramo senza fonte nominata vale solo per Aura Junction (Water): un altro effetto a livello senza fonte tiene il rango scelto', () => {
        const junction = { 5: { choice: 'expand_the_portal', junctionIds: ['water_gate_aura_junction'] } };
        const c = build(12, [], { kineticistGateMode: 'single', kineticistJunctions: junction } as Partial<Character>);
        const water = getEffectByName('Aura Junction (Water)')!;
        expect(effectFollowsSheetLevel(water, c)).toBe(true);
        const other: EffectDef = { ...water, id: 'other', name: 'Altro effetto a livello', sources: [] };
        expect(effectFollowsSheetLevel(other, c)).toBe(false);
        const effect = { id: 'i', effectId: 'other', rank: 6 } as ActiveEffect;
        expect(effectLevelOnSheet(other, effect, c)).toEqual({ level: 6, active: true });
    });

    it('(d) un effetto applicato dal GM tiene il rank inviato (8) anche se il ricevente ha il talento a L10', () => {
        const def = spike();
        const c = build(10, [['Spike Skin', 8]]);
        const effect = effectFromGift(def, { effectId: def.id, rank: 8 }, 'gm:g1');
        expect(effect.rank).toBe(8);
        expect(effect.rankFixed).toBe(true);
        const got = recalculateCharacter(activateEffect(c, effect));
        expect(resist(got, 'physical')).toBe(4);
        expect(instantiateEffect(effect, got)!.itemLevel).toBe(8);
        // al salire del livello resta 8; l'effetto proprio dello stesso personaggio, invece, segue la scheda
        expect(resist(at(got, 14), 'physical')).toBe(4);
        const own = recalculateCharacter(activateEffect(c, createActiveEffect(def, 'own', { rank: 8 })));
        expect(resist(own, 'physical')).toBe(6);
    });

    it('(d) un effetto non a livello non porta il marcatore', () => {
        const plain = getEffectByName('Bless') as EffectDef;
        expect(effectFromGift(plain, { effectId: plain.id, rank: 1 }, 'gm:g2').rankFixed).toBeUndefined();
    });
});

describe('Correttivi Lotto 3: migrateCharacter', () => {
    const stored = (effects: unknown[]): Character => migrateCharacter({ ...createEmptyCharacter(), activeEffects: effects } as object);

    it('rankFixed:true (regalo del GM) sopravvive al ricaricamento; assente o non booleano resta assente', () => {
        const migrated = stored([
            { id: 'gm:1', effectId: 'e1', rank: 8, rankFixed: true },
            { id: 'own', effectId: 'e2', rank: 8 },
            { id: 'falso', effectId: 'e3', rank: 8, rankFixed: 'si' },
        ]);
        expect(migrated.activeEffects![0]).toEqual({ id: 'gm:1', effectId: 'e1', rank: 8, rankFixed: true });
        expect('rankFixed' in migrated.activeEffects![1]).toBe(false);
        expect('rankFixed' in migrated.activeEffects![2]).toBe(false);
    });

    it('regalo del GM ricaricato: il rank inviato (8) resta anche con il talento a L10', () => {
        const def = getEffectByName('Spike Skin')!;
        const sent = effectFromGift(def, { effectId: def.id, rank: 8 }, 'gm:g1');
        const reloaded = migrateCharacter(JSON.parse(JSON.stringify(activateEffect(build(10, [['Spike Skin', 8]]), sent))));
        expect(reloaded.activeEffects![0].rankFixed).toBe(true);
        expect(resist(recalculateCharacter(reloaded), 'physical')).toBe(4);
    });

    it('Shattershields accettato prima della conversione (ally-rules:…): effectId di libreria e +1 alla CA calcolato', () => {
        const old = migrateCharacter({
            ...build(5),
            activeEffects: [{ id: 'ally:u-kin:ability:kineticist:shattershields', effectId: 'ally-rules:ability:kineticist:shattershields', fromAlly: { uid: 'u-kin', name: 'Kira', key: 'ability:kineticist:shattershields' } }],
        } as object);
        expect(old.activeEffects![0].effectId).toBe('6hh788S8hznyD66m');
        expect(getEffectById(old.activeEffects![0].effectId)?.name).toBe('Shattershields');
        const c = recalculateCharacter(old);
        expect(c.buffs.find(b => b.selector === 'ac' && b.source?.startsWith('effect:'))).toMatchObject({ type: 'circumstance', bonus: 1 });
        // la riaccettazione non duplica: la stessa (uid, chiave) è già presente
        expect(acceptAllyOffer(c, { key: 'ability:kineticist:shattershields', kind: 'ability', fromUid: 'u-kin', fromName: 'Kira' })).toBe(c);
        // gli altri id non si toccano
        expect(stored([{ id: 'a', effectId: 'ally-rules:spell:benediction' }]).activeEffects![0].effectId).toBe('ally-rules:spell:benediction');
    });
});
