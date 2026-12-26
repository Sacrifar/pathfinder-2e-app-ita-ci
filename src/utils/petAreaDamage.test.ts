/**
 * Danni d'area dei compagni (soffi, esplosioni, travolgimenti): dadi, tipo, tiro salvezza e CD di ogni effetto. Prima erano solo testo.
 * Fonti: descrizioni delle capacità (data/pets.ts, data/eidolonTemplates.ts), Impossible Magic (Soffio del Drago, Campo di Radici),
 * Rage of Elements (Scoppio Elementale), description dei talenti (Calpestio, Posizione del Cavaliere da Guerra, Carica Calpestante, Alla Guerra!, Creatura del Mito).
 */
import { describe, expect, it } from 'vitest';
import { classes } from '../data';
import { createAnimalCompanion, createEidolon } from '../data/pets';
import { createEmptyCharacter, type Character, type CharacterFeat, type Pet } from '../types/character';
import { getMagusSpellDC } from './magusSpellstrikeStrike';
import { getPetAreaDamage, type PetAreaOptions } from './petAreaDamage';
import { calculateCompanionStats, calculateEidolonStats, isAnimalCompanionPet, isEidolonPet } from './petStats';

const feat = (featId: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class', ...extra } as CharacterFeat);

const make = (pet: Pet, level: number, extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), level, pets: [pet], ...extra } as Character);

const areas = (character: Character, options?: PetAreaOptions) => {
    const pet = character.pets![0];
    const stats = isEidolonPet(pet) ? calculateEidolonStats(pet, character)! : isAnimalCompanionPet(pet) ? calculateCompanionStats(pet, character)! : undefined;
    return getPetAreaDamage(character, pet, stats!, options);
};

const summoner = (type: string, level: number, data: object = {}, extra: Partial<Character> = {}): Character => {
    const pet = createEidolon('Eido', type, level);
    return make({ ...pet, data: { ...(pet.data as object), ...data } } as Pet, level, {
        classId: classes.find(c => c.name === 'Summoner')!.id,
        abilityScores: { str: 10, dex: 12, con: 14, int: 10, wis: 12, cha: 18 },
        spellcasting: { tradition: 'primal', spellcastingType: 'spontaneous', proficiency: 'trained', keyAbility: 'cha', knownSpells: [], spellSlots: {} } as never,
        ...extra,
    });
};
const mount = (type: string, level: number, data: object = {}, feats: CharacterFeat[] = []): Character => {
    const pet = createAnimalCompanion('', type, level);
    return make({ ...pet, data: { ...(pet.data as object), ...data } } as Pet, level, { feats });
};
const incredible = feat('incredible-companion-druid', 8);
// Le Dedizioni richieste dai talenti d'archetipo provati qui: senza, il talento non ha effetto
const drakeRider = feat('drake-rider-dedication', 2);
const mammothLord = feat('mammoth-lord-dedication', 4);
const cavalier = feat('cavalier-dedication', 2);

it('draghetto senza livello: il soffio mantiene i dadi e perde il livello solo nella CD', () => {
    const c = mount('riding-drake', 10, { stage: 'nimble' }, [incredible]);
    const [normal] = areas(c);
    expect(areas({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: true } })[0])
        .toMatchObject({ formula: '5d6', dc: normal.dc! - 10 });
});

describe('danni d\'area dei compagni', () => {
    it('draghetto: Soffio di Fuoco solo da agile/selvaggio, 1d6 ogni 2 livelli, base su Riflessi, CD addestrata di Costituzione', () => {
        expect(areas(mount('riding-drake', 6))).toEqual([]);
        const character = mount('riding-drake', 8, { stage: 'nimble' }, [incredible]);
        const pet = character.pets![0];
        const con = isAnimalCompanionPet(pet) ? calculateCompanionStats(pet, character)!.attributes.con! : 0;
        const [breath] = areas(character);
        expect(breath).toMatchObject({ id: 'drake-fire-breath', formula: '4d6', damageType: 'fire', save: 'reflex', basic: true, dc: 10 + con + 8 + 2 });
        expect(breath.name.it).toBe('Soffio di Fuoco');
        expect(breath.detail.it).toContain('cono di 9 m');
    });

    it('eidolon drago: dadi pari a metà livello per eccesso, CD degli incantesimi, tipo e area scelti', () => {
        const character = summoner('dragon', 7);
        const [breath] = areas(character);
        expect(breath).toMatchObject({ formula: '4d6', damageType: 'fire', save: 'reflex', basic: true, dc: getMagusSpellDC(character) });
        expect(breath.dc).toBeGreaterThan(10);
        expect(breath.detail.it).toContain('cono di 9 m');
        const [acid] = areas(summoner('dragon', 7, { breathDamageType: 'acid', breathShape: 'line' }));
        expect(acid.damageType).toBe('acid');
        expect(acid.detail.it).toContain('linea di 18 m');
    });

    it('Soffio Potenziato (17°): dadi e area raddoppiati solo con la spunta', () => {
        expect(areas(summoner('dragon', 17))[0]).toMatchObject({ formula: '9d6', canEmpower: true });
        const [empowered] = areas(summoner('dragon', 17), { empowered: true });
        expect(empowered.formula).toBe('18d6');
        expect(empowered.detail.it).toContain('cono di 18 m');
        expect(areas(summoner('dragon', 16))[0].canEmpower).toBeFalsy();
    });

    it('elementale: Scoppio Elementale dal 7°, livello - 1 dadi (minimo 6), tipo dell\'attacco primario o fuoco', () => {
        expect(areas(summoner('elemental', 6))).toEqual([]);
        const [burst] = areas(summoner('elemental', 9, { primaryDamageType: 'piercing' }));
        expect(burst).toMatchObject({ id: 'eid-elemental-burst', formula: '8d6', damageType: 'piercing', save: 'reflex', basic: true });
        expect(burst.detail.it).toContain('9 PF');
        expect(areas(summoner('elemental', 9, { primaryDamageType: 'fire' }))[0].damageType).toBe('fire');
    });

    it('aberrazione: Mente Insondabile, danni mentali con base su Volontà', () => {
        const [mind] = areas(summoner('aberrant', 9));
        expect(mind).toMatchObject({ id: 'eid-aberrant-unfathomable-mind', formula: '5d6', damageType: 'mental', save: 'will', basic: true });
    });

    it('pianta: Campo di Radici, i danni del Colpo più forte, tiro salvezza non base', () => {
        const character = summoner('plant', 17);
        const pet = character.pets![0];
        const strikes = isEidolonPet(pet) ? calculateEidolonStats(pet, character)!.attacks : [];
        const [roots] = areas(character);
        expect(roots).toMatchObject({ id: 'eid-plant-field-of-roots', save: 'reflex', basic: false });
        expect(strikes.map(a => a.damage)).toContain(roots.formula);
        expect(roots.formula).toBe(strikes[0].damage);
    });

    it('Calpestio dell\'Eidolon (16°): i danni dell\'attacco secondario, contundenti', () => {
        const character = summoner('angel', 16, {}, { feats: [feat("eidolon's-trample", 16)] });
        const pet = character.pets![0];
        const secondary = isEidolonPet(pet) ? calculateEidolonStats(pet, character)!.attacks[1] : undefined;
        const trample = areas(character).find(a => a.id === 'eidolons-trample')!;
        expect(trample).toMatchObject({ formula: secondary!.damage, damageType: 'bludgeoning', save: 'reflex', basic: true });
        expect(areas(summoner('angel', 16))).toEqual([]);
    });

    it('Posizione del Cavaliere da Guerra: i dadi del supporto del draghetto, CD di Atletica del draghetto', () => {
        const character = mount('riding-drake', 6, {}, [drakeRider, feat('war-rider-stance', 6)]);
        const [aura] = areas(character);
        expect(aura).toMatchObject({ id: 'war-rider-stance', formula: '1d4', damageType: 'fire', save: 'reflex', basic: true });
        expect(aura.dc).toBeGreaterThan(10);
        expect(areas(mount('wolf', 6, {}, [drakeRider, feat('war-rider-stance', 6)]))).toEqual([]);
    });

    it('Posizione del Cavaliere da Guerra con un draghetto megafauna: 2d4 da selvaggio, 1d4 da indomabile (il supporto raddoppia solo ad agile e selvaggio)', () => {
        const feats = [drakeRider, mammothLord, feat('war-rider-stance', 6), feat('mature-megafauna-companion', 6), feat('incredible-megafauna-companion', 8)];
        const aura = (stage: string) => areas(mount('riding-drake', 8, { megafauna: true, stage }, feats)).find(a => a.id === 'war-rider-stance')!;
        expect(aura('savage').formula).toBe('2d4');
        expect(aura('indomitable').formula).toBe('1d4');
    });

    it('Carica Calpestante: un tiro per ogni Colpo in mischia della cavalcatura con un attacco di zampa', () => {
        const character = mount('horse', 10, {}, [cavalier, feat('trampling-charge', 10)]);
        const pet = character.pets![0];
        const attacks = isAnimalCompanionPet(pet) ? calculateCompanionStats(pet, character)!.attacks : [];
        const rows = areas(character).filter(a => a.id.startsWith('trampling-charge'));
        expect(rows.map(r => r.formula)).toEqual(attacks.map(a => a.damage));
        expect(rows[0].detail.it).toContain('Impreparato');
        // il lupo ha solo le fauci: nessun attacco di zampa
        expect(areas(mount('wolf', 10, {}, [cavalier, feat('trampling-charge', 10)]))).toEqual([]);
    });

    it('Alla Guerra!: solo la cavalcatura apocalittica', () => {
        const feats = [feat('apocalypse-rider-dedication', 10), feat('to-war!', 16)];
        const rows = areas(mount('horse', 16, {}, feats)).filter(a => a.id.startsWith('to-war'));
        expect(rows.length).toBeGreaterThan(0);
        expect(rows[0]).toMatchObject({ save: 'reflex', basic: true });
        expect(areas(mount('horse', 16, {}, [feat('to-war!', 16)]))).toEqual([]);
    });

    it('Creatura del Mito, Corpo Funesto: 14d6 del tipo scelto, solo per un compagno specializzato', () => {
        const myth = feat('creature-of-myth', 18, { choiceMap: { creatureOfMyth: 'baleful-body', creatureOfMythDamageType: 'poison' } } as Partial<CharacterFeat>);
        const specialized = feat('specialized-companion-druid', 14);
        const [spew] = areas(mount('wolf', 18, { specializations: ['wrecker'] }, [incredible, specialized, myth]));
        expect(spew).toMatchObject({ id: 'creature-of-myth', formula: '14d6', damageType: 'poison', save: 'reflex', basic: true });
        expect(areas(mount('wolf', 18, {}, [incredible, myth]))).toEqual([]);
        const flight = feat('creature-of-myth', 18, { choiceMap: { creatureOfMyth: 'magnificent-flight' } } as Partial<CharacterFeat>);
        expect(areas(mount('wolf', 18, { specializations: ['wrecker'] }, [incredible, specialized, flight]))).toEqual([]);
    });

    it('i talenti valgono anche salvati col _id Foundry, e non sopra il livello del personaggio', () => {
        expect(areas(mount('horse', 10, {}, [cavalier, feat('t6sey3cyV8n7a78l', 10)])).map(a => a.id)).toEqual(['trampling-charge:Hoof']);
        expect(areas(mount('riding-drake', 6, {}, [drakeRider, feat('ht9ctVLibKCaFQdc', 6)])).map(a => a.id)).toEqual(['war-rider-stance']);
        expect(areas(summoner('angel', 16, {}, { feats: [feat('7GGxxoYNA4YrtML9', 16)] })).map(a => a.id)).toEqual(['eidolons-trample']);
        // the slug the sheet stores keeps the apostrophe and the exclamation mark (migrateFeatIds)
        expect(areas(summoner('angel', 16, {}, { feats: [feat("eidolon's-trample", 16)] })).map(a => a.id)).toEqual(['eidolons-trample']);
        expect(areas(mount('horse', 16, {}, [feat('apocalypse-rider-dedication', 10), feat('to-war!', 16)])).some(a => a.id.startsWith('to-war'))).toBe(true);
        expect(areas(mount('horse', 9, {}, [cavalier, feat('trampling-charge', 10)]))).toEqual([]);
    });

    it('un compagno senza capacità d\'area non ne ha', () => {
        expect(areas(mount('wolf', 8, { stage: 'nimble' }, [incredible]))).toEqual([]);
        expect(areas(summoner('angel', 20))).toEqual([]);
    });
});
