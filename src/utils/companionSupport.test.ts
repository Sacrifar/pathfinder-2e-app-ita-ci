/**
 * Beneficio di supporto del compagno animale (Player Core p. 206, azione Support: «You gain the benefits listed in the companion type's Support
 * Benefit entry», fino all'inizio del turno seguente). Prima era solo testo sulla carta del compagno: ora è una spunta sui Colpi del personaggio.
 * - danno «also deal … persistent» (uccello, cinghiale, scorpione, triceratopo): è danno del Colpo, quindi tiro persistente col critico ×2 / ×3;
 * - danno «takes … damage from the [animal]» (orso, squalo, draghetto): danno del compagno, tiro a parte mai moltiplicato dal critico del Colpo;
 * - cavallo: bonus di circostanza pari al doppio dei dadi dell'arma sul Colpo in mischia (con giostra il bonus del tratto sale di 2 per dado);
 * - gli altri: nessun numero, un promemoria sul Colpo.
 */
import { describe, expect, it } from 'vitest';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { createAnimalCompanion, getAnimalCompanionTemplates } from '../data/pets';
import { stackOptionalBonus } from './optionalRollStore';
import { createEmptyCharacter, type Character, type Pet } from '../types/character';
import { COMPANION_FEAT_IDS } from './animalCompanion';
import { getSupportCompanions, getSupportStrikeNotes } from './companionSupport';
import { isCompanionSupporting, setCompanionSupport } from './companionSupportState';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { recalculateCharacter } from './characterRecalculator';
import { applyCombatResetEffects, applyTurnStartEffects } from './turnEffects';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const incredible = { featId: 'incredible-companion-druid', level: 8, source: 'class', slotType: 'class' } as unknown as Character['feats'][number];

const companion = (type: string, name = ''): Pet => ({ ...createAnimalCompanion(name, type, 5), id: `pet-${type}` });
const character = (pets: Pet[], extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), level: 5, pets, ...extra } as Character);
/** Un compagno agile (nimble): talento Compagno Incredibile del Druido all'8° */
const advanced = (type: string): Character => {
    const pet = companion(type);
    return character([{ ...pet, data: { ...(pet.data as object), stage: 'nimble' } } as Pet], { level: 8, feats: [incredible] });
};
const supporting = (c: Character): Character => (c.pets ?? []).reduce((acc, pet) => setCompanionSupport(acc, pet.id, true), c);

const mods = (c: Character, weaponName: string, runes?: { strikingRune?: string }) =>
    getWeaponOptionalModifiers(c, weapon(weaponName), runes as never, undefined, 'w1').filter(m => m.id.includes('support:'));
const buttons = (c: Character, weaponName: string) => persistentStrikeButtons(mods(c, weaponName));

describe('spunta «il compagno ti Supporta»', () => {
    it('distingue Wolf e Lupo in entrambe le lingue e traduce il modello solo se manca il nome', () => {
        const pets = [companion('wolf', 'Wolf'), { ...companion('wolf', 'Lupo'), id: 'secondo-lupo' }];
        expect(getSupportCompanions(character(pets)).map(s => s.label)).toEqual([
            { it: 'Tendini Lacerati (Wolf)', en: 'Tearing Tendons (Wolf)' },
            { it: 'Tendini Lacerati (Lupo)', en: 'Tearing Tendons (Lupo)' },
        ]);
        expect(getSupportCompanions(character([companion('wolf')]))[0].label)
            .toEqual({ it: 'Tendini Lacerati (Lupo)', en: 'Tearing Tendons (Wolf)' });
    });

    it('con un\'arma Misericordiosa il danno del compagno resta: non è danno dell\'arma', () => {
        const c = supporting(character([companion('bear')]));
        const runes = { propertyRunes: ['merciful'] } as never;
        expect(persistentStrikeButtons(getWeaponOptionalModifiers(c, weapon('Longsword'), runes, undefined, 'w1')).map(b => [b.formula, b.fromCompanion])).toEqual([['1d8', true]]);
    });

    it('elenca i compagni animali che hanno un beneficio di supporto, anche quello di classe', () => {
        const list = getSupportCompanions(character([companion('boar', 'Grufolo')]));
        expect(list.map(s => [s.petId, s.label.it, s.label.en])).toEqual([['pet-boar', 'Zanne Squarcianti (Grufolo)', 'Goring Tusks (Grufolo)']]);

        const ranger = character([], { classId: classes.find(c => c.name === 'Ranger')!.id, level: 5, feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class', slotType: 'class' } as never], rangerCompanion: { companionTypeId: 'wolf', hitPoints: { current: 0, max: 0 } } });
        expect(getSupportCompanions(ranger).map(s => s.label.it)).toEqual(['Tendini Lacerati (Lupo)']);
    });

    it('beneficio senza nome proprio (megafauna legacy, unicorno): l\'etichetta è il compagno, senza «Supporto» ripetuto', () => {
        for (const [type, en, it] of [['unicorn', 'Unicorn', 'Unicorno'], ['elephant', 'Elephant', 'Elefante'], ['triceratops', 'Triceratops', 'Triceratopo']]) {
            const [support] = getSupportCompanions(character([companion(type)]));
            expect(support.label, type).toEqual({ en, it });
        }
    });

    it('compagno megafauna (Signore dei Mammut) su un tipo base: stesso supporto del tipo, dadi doppi da selvaggio ma non da indomabile', () => {
        const pet = companion('boar');
        const feat = { featId: 'incredible-megafauna-companion', level: 8, source: 'class', slotType: 'class' } as unknown as Character['feats'][number];
        const dedication = { ...feat, featId: 'mammoth-lord-dedication', level: 4 }; // la richiede il talento
        const mega = (stage: string) => character([{ ...pet, data: { ...(pet.data as object), megafauna: true, stage } } as Pet], { level: 8, feats: [dedication, feat] });
        // il testo del supporto raddoppia «se agile o selvaggio»; indomabile è un avanzamento a parte (World Guide, megafauna)
        expect(getSupportCompanions(mega('indomitable'))[0].advanced).toBe(false);
        expect(buttons(supporting(mega('indomitable')), 'Longsword')[0]).toMatchObject({ formula: '1d6', damageType: 'bleed' });
        expect(buttons(supporting(mega('savage')), 'Longsword')[0]).toMatchObject({ formula: '2d6', damageType: 'bleed' });
    });

    it('spenta di partenza: nessun effetto sui Colpi', () => {
        const c = character([companion('boar')]);
        expect(isCompanionSupporting(c, 'pet-boar')).toBe(false);
        expect(mods(c, 'Longsword')).toEqual([]);
        expect(getSupportStrikeNotes(c)).toEqual([]);
    });

    it('cinghiale: sanguinamento persistente 1d6 (2d6 se agile), raddoppiato e triplicato col critico', () => {
        const young = buttons(supporting(character([companion('boar')])), 'Longsword');
        expect(young.map(b => [b.kind, b.formula, b.damageType, b.multiply?.factor])).toEqual([
            ['base', '1d6', 'bleed', undefined], ['critical', '1d6', 'bleed', 2], ['triple', '1d6', 'bleed', 3],
        ]);
        expect(young[0].sourceIt).toBe('Zanne Squarcianti (Cinghiale)');
        expect(young[0].requirement?.it).toBe('bersaglio nella portata del compagno');
        expect(buttons(supporting(advanced('boar')), 'Longsword')[0].formula).toBe('2d6');
    });

    it('uccello 1d4 sanguinamento, scorpione 1d6 veleno, triceratopo 1d8 solo contro un Prono', () => {
        expect(buttons(supporting(character([companion('bird')])), 'Longsword')[0]).toMatchObject({ formula: '1d4', damageType: 'bleed' });
        expect(buttons(supporting(character([companion('scorpion')])), 'Longsword')[0]).toMatchObject({ formula: '1d6', damageType: 'poison' });
        const horns = buttons(supporting(character([companion('triceratops')])), 'Longsword')[0];
        expect(horns).toMatchObject({ formula: '1d8', damageType: 'bleed' });
        expect(horns.requirement?.it).toBe('bersaglio Prono nella portata del compagno');
    });

    it('orso e draghetto: danno del compagno, un solo pulsante (mai moltiplicato dal critico del Colpo)', () => {
        const bear = buttons(supporting(character([companion('bear')])), 'Longsword');
        expect(bear.map(b => [b.formula, b.damageType, b.fromCompanion, b.multiply])).toEqual([['1d8', 'slashing', true, undefined]]);
        expect(buttons(supporting(advanced('bear')), 'Longsword')[0].formula).toBe('2d8');
        const drake = buttons(supporting(character([companion('riding-drake')])), 'Longsword');
        expect(drake.map(b => [b.formula, b.damageType])).toEqual([['1d4', 'fire']]);
        expect(drake[0].requirement?.it).toBe('in sella al compagno, bersaglio nella sua portata');
    });

    it('squalo: solo sui Colpi che possono fare danni taglienti o perforanti', () => {
        const c = supporting(character([companion('shark')]));
        expect(buttons(c, 'Longsword').map(b => b.formula)).toEqual(['1d8']);
        expect(buttons(c, 'Club')).toEqual([]);
    });

    it('cavallo: +2 per dado d\'arma, di circostanza, solo in mischia; con giostra +3 per dado', () => {
        const c = supporting(character([companion('horse')]));
        const [sword] = mods(c, 'Longsword');
        expect(sword).toMatchObject({ bonus: 2, bonusType: 'circumstance', selectors: ['damage'] });
        expect(sword.sourceIt).toBe('Carica (Cavallo)');
        expect(mods(c, 'Longsword', { strikingRune: 'striking' })[0].bonus).toBe(4);
        expect(mods(c, 'Lance')[0].bonus).toBe(3);
        expect(mods(c, 'Shortbow')).toEqual([]);
    });

    it('i supporti senza numeri non aggiungono spunte: un promemoria sull\'esito del Colpo', () => {
        const wolf = supporting(character([companion('wolf')]));
        expect(mods(wolf, 'Longsword')).toEqual([]);
        const notes = getSupportStrikeNotes(wolf);
        expect(notes.map(n => [n.outcomes, n.sourceIt])).toEqual([
            [['success'], 'Tendini Lacerati (Lupo)'], [['criticalSuccess'], 'Tendini Lacerati (Lupo)'],
        ]);
        expect(notes[0].textIt).toContain('-1,5 m');
        expect(notes[1].textIt).toContain('-3 m');
        for (const type of ['cat', 'snake', 'ape', 'arboreal-sapling', 'badger', 'bat', 'crocodile', 'dromaeosaur', 'unicorn', 'elephant', 'rhinoceros', 'tyrannosaurus']) {
            const c = supporting(character([companion(type)]));
            expect(mods(c, 'Longsword'), type).toEqual([]);
            expect(getSupportStrikeNotes(c).length, type).toBeGreaterThan(0);
        }
    });

    it('cavallo con arma da giostra: la spunta del tratto e quella del cavallo non si sommano (3 per dado)', () => {
        const c = supporting(character([companion('horse')]));
        const both = getWeaponOptionalModifiers(c, weapon('Lance'), { strikingRune: 'striking' } as never, undefined, 'w1')
            .filter(m => m.id.includes('support:') || m.id.endsWith('trait-jousting'));
        expect(both).toHaveLength(2);
        expect(stackOptionalBonus(both, 'damage')).toBe(6);
    });

    it('serpente, dromeosauro e unicorno valgono anche se il Colpo manca: promemoria su ogni esito', () => {
        for (const type of ['snake', 'dromaeosaur', 'unicorn']) {
            const [note] = getSupportStrikeNotes(supporting(character([companion(type)])));
            expect(note.outcomes, type).toEqual(['criticalSuccess', 'success', 'failure', 'criticalFailure']);
        }
    });

    it('ogni tipo di compagno animale ha un effetto (numero o promemoria)', () => {
        for (const template of getAnimalCompanionTemplates()) {
            const c = supporting(character([companion(template.id)]));
            expect(mods(c, 'Longsword').length + getSupportStrikeNotes(c).length, template.id).toBeGreaterThan(0);
        }
    });

    it('si spegne all\'inizio del proprio turno e alla fine del combattimento', () => {
        const c = recalculateCharacter(supporting(character([companion('boar')])));
        expect(isCompanionSupporting(c, 'pet-boar')).toBe(true);
        expect(isCompanionSupporting(applyTurnStartEffects(c), 'pet-boar')).toBe(false);
        expect(isCompanionSupporting(applyCombatResetEffects(c), 'pet-boar')).toBe(false);
    });
});
