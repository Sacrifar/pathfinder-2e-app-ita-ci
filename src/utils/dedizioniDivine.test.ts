/**
 * Cosa danno Dedizione del Campione e Dedizione del Chierico a chi non è né Campione né Chierico.
 * Campione (AoN, Feats 6196): «gain the champion's aura and sanctification as described in the champion class».
 * Chierico: «can receive that deity's divine sanctification»; il tratto è della creatura, non dei Colpi (l'AdjustStrike è del Campione).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { getConditions, getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { buildSheetFacts } from './activeRules';
import { isToggleOn, setSituationToggle } from './situationalToggles';
import { getMinionCards, type MinionNature } from './minionModifiers';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';
import { getStrikeRows } from './printStrikes';
import { getStrikeSanctificationTrait } from './sanctificationTrait';
import { classCompanionPets } from './classCompanionPets';
import { getAllyOffers } from './allyOffers';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { createAnimalCompanion, createEidolon, getEidolonTemplates } from '../data/pets';

const AURA = 'self:effect:champions-aura';
type What = 'holy' | 'unholy';
const deity = (modal: 'must' | 'can', what: What) =>
    getDeities().find(d => d.sanctification?.modal === modal && d.sanctification.what.includes(what))!;
const feat = (id: string, level: number) => ({ featId: getFeats().find(f => f.id === id)!.id, level, slotType: 'class', source: 'class' });
const fighter = (feats: unknown[], extra: Record<string, unknown> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter'), deityId: deity('must', 'holy').id, level: 12, feats, ...extra,
} as unknown as Character);
const traits = (c: Character) => [...buildSheetFacts(c).ancestryTraits].filter(t => t === 'holy' || t === 'unholy');

describe('Dedizione del Campione: l\'aura del Campione', () => {
    it('è accesa di partenza, si sospende, finisce da privi di sensi e non c\'è sotto il livello della Dedizione', () => {
        const c = fighter([feat('champion-dedication', 2)]);
        expect([isToggleOn(c, AURA), isToggleOn(c, 'champions-aura')]).toEqual([true, true]);

        const off = recalculateCharacter(setSituationToggle(c, AURA, false));
        expect([isToggleOn(off, AURA), isToggleOn(off, 'champions-aura')]).toEqual([false, false]);

        const unconscious = getConditions().find(x => x.name === 'Unconscious')!;
        expect(isToggleOn(fighter([feat('champion-dedication', 2)], { conditions: [{ id: unconscious.id }] }), AURA)).toBe(false);
        expect(isToggleOn(fighter([feat('champion-dedication', 2)], { level: 1 }), AURA)).toBe(false);
    });

    it('arriva agli alleati: con il Giuramento del Difensore (la sua regola Aura non ha il nome dell\'aura) il compagno la riceve', () => {
        const oath = { ...feat('oath-of-the-defender', 4), choiceMap: { oathOfTheDefender: 'undead' } };
        const c = fighter([feat('champion-dedication', 2), oath], { pets: [{ id: 'wolf', name: 'Fido', type: 'animal' }] });
        const animal: MinionNature = { level: 5, mindless: false, speaks: false, immunities: [] };
        const auraKeys = (x: Character) => getMinionCards(x, 'wolf', animal).filter(y => y.kind === 'aura').map(y => y.key);
        expect(auraKeys(c)).toContain('aura:champion:oath-of-the-defender');
        expect(auraKeys(setSituationToggle(c, AURA, false))).toEqual([]);
    });

    it('senza Dedizione un Guerriero non ha aura', () => {
        expect(isToggleOn(fighter([]), AURA)).toBe(false);
    });
});

describe('L\'aura del Campione ha la sua riga nel pannello situazionale, con il raggio', () => {
    const champion = (feats: unknown[], extra: Record<string, unknown> = {}) => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Champion'), deityId: deity('must', 'holy').id, level: 14, feats, ...extra,
    } as unknown as Character);
    const rows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === AURA);
    const areas = (c: Character) => rows(c).flatMap(g => g.effects.map(e => e.alterationProperty)).filter(p => p?.startsWith('champion-aura'));
    const dedication = [feat('champion-dedication', 2)];
    // Il Giuramento del Difensore arriva al compagno: è il caso in cui l'interruttore cambia qualcosa senza talenti che toccano la scheda
    const oath = { ...feat('oath-of-the-defender', 4), choiceMap: { oathOfTheDefender: 'undead' } };
    const wolf = { pets: [{ id: 'wolf', name: 'Fido', type: 'animal' }] };

    it.each([
        ['Guerriero con la Dedizione', () => fighter([...dedication, oath], wolf)],
        ['Campione', () => champion([oath], wolf)],
    ] as const)('%s con un compagno che riceve l\'aura: una riga, accesa, con il raggio', (_who, build) => {
        const c = build();
        expect(rows(c).map(g => g.on)).toEqual([true]);
        expect(areas(c)).toEqual(['champion-aura']);
    });

    it('il destriero del Campione (compagno di classe, fuori da `pets`) riceve l\'aura: la riga c\'è', () => {
        const c = champion([feat('faithful-steed', 1), oath], { championCompanion: { companionTypeId: 'horse', name: 'Fulmine' } });
        expect(c.pets ?? []).toEqual([]);
        expect(classCompanionPets(c).map(p => p.id)).toEqual(['class-companion-champion']);
        expect(areas(c)).toEqual(['champion-aura']);
    });

    it.each([
        ['Campione senza talenti d\'aura né compagni', () => champion([])],
        ['Campione con un compagno che non riceve nulla', () => champion([], wolf)],
        ['Guerriero con la Dedizione senza compagni', () => fighter([...dedication, oath])],
    ] as const)('%s: nessuna riga (non cambierebbe nulla), l\'aura resta accesa', (_who, build) => {
        const c = build();
        expect(rows(c)).toEqual([]);
        expect(isToggleOn(c, AURA)).toBe(true);
    });

    it('con un talento d\'aura che cambia un numero (Aura della Determinazione) la riga è una sola, con il raggio', () => {
        const c = champion([feat('aura-of-determination', 14)]);
        expect(rows(c)).toHaveLength(1);
        expect(rows(c)[0].effects.length).toBeGreaterThan(1);
        expect(areas(c)).toEqual(['champion-aura']);
    });

    it('spenta, la riga resta e si può riaccendere', () => {
        const off = recalculateCharacter(setSituationToggle(fighter([...dedication, oath], wolf), AURA, false));
        expect(rows(off).map(g => g.on)).toEqual([false]);
        expect(rows(recalculateCharacter(setSituationToggle(off, AURA, true))).map(g => g.on)).toEqual([true]);
    });

    it('con Espandere l\'Aura la riga dice anche il raggio esteso', () => {
        expect(areas(fighter([...dedication, oath, feat('expand-aura', 12)], wolf))).toEqual(['champion-aura-expand']);
    });

    it('senza Dedizione, sotto il suo livello o da privi di sensi non c\'è', () => {
        const unconscious = getConditions().find(x => x.name === 'Unconscious')!;
        expect(rows(fighter([oath], wolf))).toEqual([]);
        expect(rows(fighter([...dedication, oath], { ...wolf, level: 1 }))).toEqual([]);
        expect(rows(fighter([...dedication, oath], { ...wolf, conditions: [{ id: unconscious.id }] }))).toEqual([]);
    });

    it('non diventa un modificatore facoltativo dei tiri', () => {
        const ids = listOptionalRollModifiers(fighter([...dedication, oath], wolf), { forStrike: true }).map(m => m.id);
        expect(ids.filter(id => id.includes('champions-aura'))).toEqual([]);
    });
});

describe('Aura del Campione spenta: niente offerte agli alleati della sessione', () => {
    const oath = { ...feat('oath-of-the-defender', 4), choiceMap: { oathOfTheDefender: 'undead' } };
    const offers = (c: Character) => getAllyOffers(c).map(o => o.key).filter(k => k.startsWith('aura:champion:'));
    const champion = () => fighter([feat('champion-dedication', 2), oath]);

    it('accesa le offre; spenta o da privi di sensi no; riaccesa tornano', () => {
        const unconscious = getConditions().find(x => x.name === 'Unconscious')!;
        expect(offers(champion())).toContain('aura:champion:oath-of-the-defender');
        const off = recalculateCharacter(setSituationToggle(champion(), AURA, false));
        expect(offers(off)).toEqual([]);
        expect(offers(recalculateCharacter(setSituationToggle(off, AURA, true)))).toContain('aura:champion:oath-of-the-defender');
        expect(offers(recalculateCharacter({ ...champion(), conditions: [{ id: unconscious.id }] }))).toEqual([]);
    });

    it('ogni voce aura:champion del catalogo chiede l\'interruttore dell\'aura', () => {
        const entries = ALLY_BUFF_CATALOG.filter(e => e.key.startsWith('aura:champion:'));
        expect(entries.length).toBeGreaterThan(0);
        expect(entries.filter(e => e.requiresToggle !== AURA).map(e => e.key)).toEqual([]);
    });
});

describe('Aure continue: «acceso» non si salva', () => {
    const oath = { ...feat('oath-of-the-defender', 4), choiceMap: { oathOfTheDefender: 'undead' } };
    const feats = [feat('champion-dedication', 2), oath];
    const wolf = createAnimalCompanion('Fido', 'wolf', 5);
    const champion = () => fighter(feats, { pets: [wolf] });
    const unconscious = () => [{ id: getConditions().find(x => x.name === 'Unconscious')!.id }];
    const nature: MinionNature = { level: 5, mindless: false, speaks: false, immunities: [] };
    const reaches = (c: Character) => ({
        on: isToggleOn(c, AURA),
        allies: getAllyOffers(c).some(o => o.key.startsWith('aura:champion:')),
        minion: getMinionCards(c, wolf.id, nature).some(card => card.key.startsWith('aura:champion:')),
    });
    const nothing = { on: false, allies: false, minion: false };

    it('spenta e riaccesa torna, senza salvare l\'atomo; poi da privi di sensi non c\'è', () => {
        const off = recalculateCharacter(setSituationToggle(champion(), AURA, false));
        const again = recalculateCharacter(setSituationToggle(off, AURA, true));
        expect(reaches(again)).toEqual({ on: true, allies: true, minion: true });
        expect(again.activeToggles ?? []).toEqual([]);
        expect(reaches(recalculateCharacter({ ...again, conditions: unconscious() }))).toEqual(nothing);
    });

    it.each([
        ['da privi di sensi', () => ({ conditions: unconscious() })],
        ['sotto il livello della Dedizione', () => ({ level: 1 })],
    ] as const)('un salvataggio con l\'atomo già scritto non la tiene accesa %s', (_when, change) => {
        expect(reaches(recalculateCharacter({ ...champion(), activeToggles: [AURA], ...change() }))).toEqual(nothing);
    });

    it('spegnendo la Classe Doppia l\'atomo salvato non tiene l\'aura del Campione seconda classe', () => {
        const c = createEmptyCharacter();
        const dual = (dualClass: boolean) => recalculateCharacter({
            ...c, classId: getClassIdByName('Wizard'), secondaryClassId: getClassIdByName('Champion'), level: 5, activeToggles: [AURA],
            variantRules: { ...c.variantRules, dualClass },
        } as unknown as Character);
        expect(isToggleOn(dual(true), AURA)).toBe(true);
        expect(isToggleOn(dual(false), AURA)).toBe(false);
    });

    it.each(['commanders-banner', 'self:effect:eternal-blessing', 'has-sarangay-head-gem'])('%s salvato su chi non ha più la fonte non resta acceso', atom => {
        expect(isToggleOn(fighter([], { activeToggles: [atom] }), atom)).toBe(false);
    });

    it('un Campione privo di sensi con un talento d\'aura non ha la riga: non si potrebbe riaccendere', () => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Champion'), level: 14, feats: [feat('aura-of-determination', 14)], conditions: unconscious(),
        } as unknown as Character);
        expect(collectSituationalEffects(c).groups.filter(g => g.toggle === AURA || g.toggle === 'champions-aura')).toEqual([]);
    });
});

describe('L\'eidolon non riceve l\'aura', () => {
    const oath = { ...feat('oath-of-the-defender', 4), choiceMap: { oathOfTheDefender: 'undead' } };
    const rows = (pets: unknown[]) => collectSituationalEffects(fighter([feat('champion-dedication', 2), oath], { pets })).groups.filter(g => g.toggle === AURA);

    it('solo l\'eidolon: nessuna riga; con un compagno animale sì', () => {
        const eidolon = createEidolon('Ombra', getEidolonTemplates()[0].id, 5);
        expect(rows([eidolon])).toEqual([]);
        expect(rows([eidolon, createAnimalCompanion('Fido', 'wolf', 5)])).toHaveLength(1);
    });
});

describe('Classe Doppia con il Campione come seconda classe', () => {
    const dual = (dualClass: boolean, extra: Record<string, unknown> = {}) => {
        const c = createEmptyCharacter();
        return recalculateCharacter({
            ...c, classId: getClassIdByName('Wizard'), secondaryClassId: getClassIdByName('Champion'), deityId: deity('must', 'holy').id, level: 5,
            variantRules: { ...c.variantRules, dualClass }, ...extra,
        } as unknown as Character);
    };

    it('i Colpi hanno il tratto della santificazione, e lo perdono spegnendo la Classe Doppia', () => {
        expect(getStrikeSanctificationTrait(dual(true))).toBe('holy');
        const strikeTraits = (c: Character) => getStrikeRows(c, { language: 'it' }).flatMap(r => r.traits);
        expect(strikeTraits(dual(true))).toContain('Sacro');
        const withOath = {
            pets: [{ id: 'wolf', name: 'Fido', type: 'animal' }],
            feats: [{ ...feat('oath-of-the-defender', 2), slotType: 'secondClass', source: 'secondClass', choiceMap: { oathOfTheDefender: 'undead' } }],
        };
        const auraRows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === AURA).map(g => g.on);
        expect(auraRows(dual(true, withOath))).toEqual([true]);
        expect(auraRows(dual(false, withOath))).toEqual([]);
        expect(getStrikeSanctificationTrait(dual(false))).toBeNull();
        expect(strikeTraits(dual(false))).not.toContain('Sacro');
    });
});

describe('Dedizione del Chierico: la santificazione', () => {
    const cleric = [feat('cleric-dedication', 2)];

    it.each(['holy', 'unholy'] as const)('con una divinità che la impone (%s) dà il tratto alla creatura, ma non ai Colpi', what => {
        const c = fighter(cleric, { deityId: deity('must', what).id });
        expect(traits(c)).toEqual([what]);
        expect(getStrikeSanctificationTrait(c)).toBeNull();
    });

    it('con una divinità che la permette si sceglie', () => {
        const id = deity('can', 'holy').id;
        expect(traits(fighter(cleric, { deityId: id }))).toEqual([]);
        expect(traits(fighter(cleric, { deityId: id, sanctification: 'holy' }))).toEqual(['holy']);
    });

    it('le due Dedizioni valgono anche salvate con il _id Foundry', () => {
        const rawId = (featId: string) => ({ ...feat(featId, 2), featId: getFeats().find(f => f.id === featId)!.rawId! });
        expect(traits(fighter([rawId('cleric-dedication')]))).toEqual(['holy']);
        const champion = fighter([rawId('champion-dedication')]);
        expect(traits(champion)).toEqual(['holy']);
        expect(isToggleOn(champion, AURA)).toBe(true);
    });

    it('sotto il livello della Dedizione, o senza, niente', () => {
        expect(traits(fighter(cleric, { level: 1 }))).toEqual([]);
        expect(traits(fighter([]))).toEqual([]);
    });
});
