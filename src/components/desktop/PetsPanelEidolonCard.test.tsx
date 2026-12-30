/**
 * Carta dell'eidolon (causa N05): tipo, modificatori delle abilità, taglia ed evoluzioni che si attivano al tavolo (Impossible Magic).
 *  - «They share your skill proficiencies» con le caratteristiche dell'eidolon; Studi Duplici: «these proficiencies are not shared».
 *  - Taglia «Medium or Small» per i tipi che lo dicono nella loro voce.
 *  - Shrink Down: «reduces to a smaller size of your choosing, to a minimum of size Small […] Their reach becomes 5 feet, or 10 feet if shrinking
 *    to Large with Towering Size»; Miniaturize: «reduce their size to Tiny. When Tiny, their reach is 0 feet».
 *  - Phase Out: «resistance to all damage (except force, spirit, and vitality) equal to half your level».
 *  - Weighty Impact: «Choose one of the eidolon's unarmed attacks that has the shove or trip trait. The attack gains the other trait as well».
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { setActiveLanguage } from '../../utils/defaultLanguage';
import { createEidolon, createFamiliar } from '../../data/pets';
import { createEmptyCharacter, migrateCharacter,type Character, type EidolonData, type Proficiency, type SkillProficiency } from '../../types/character';
import { calculateEidolonStats, isEidolonPet, type EidolonPet } from '../../utils/petStats';
import { PetsPanel } from './PetsPanel';
import { getClassIdByName } from '../../data/classMetadata';

afterEach(() => {
    vi.unstubAllGlobals();
    setActiveLanguage(null);
});

const render = (character: Character, language: 'en' | 'it') => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined, removeItem: () => undefined });
    return renderToStaticMarkup(createElement(LanguageProvider, null,
        createElement(DiceRollerProvider, null, createElement(PetsPanel, { character, onCharacterUpdate: () => undefined }))));
};
const visible = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

const skill = (name: string, proficiency: Proficiency, ability: SkillProficiency['ability'] = 'cha'): SkillProficiency => ({ name, proficiency, ability });

const owner = (level: number, feats: string[] = [], patch: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    level,
    feats: feats.map(featId => ({ featId, level: 1, source: 'class' as const, slotType: 'class' as const })),
    ...patch,
});

const eidolon = (type: string, data: Partial<EidolonData> = {}): EidolonPet => {
    const pet = createEidolon('Auriel', type, 7);
    if (!isEidolonPet(pet)) throw new Error('expected eidolon');
    return { ...pet, data: { ...pet.data, ...data } };
};

const stats = (master: Character, pet: EidolonPet) => calculateEidolonStats(pet, master)!;
const markup = (master: Character, pet: EidolonPet, language: 'en' | 'it' = 'en') => render({ ...master, pets: [pet] }, language);
const text = (master: Character, pet: EidolonPet, language: 'en' | 'it' = 'en') => visible(markup(master, pet, language));

describe('carta dell\'eidolon: tipo e abilità', () => {
    it('dice il tipo accanto a «Eidolon», prima delle statistiche', () => {
        expect(visible(markup(owner(7), eidolon('angel')).split('<h4')[0])).toContain('Eidolon · Angel');
        expect(visible(markup(owner(7), eidolon('angel'), 'it').split('<h4')[0])).toContain('Eidolon · Angelo');
    });

    const trained = owner(7, [], { skills: [skill('Diplomacy', 'master'), skill('Warfare Lore', 'trained', 'int')] });

    it('le abilità usano la competenza dell\'evocatore e le caratteristiche dell\'eidolon', () => {
        const shown = text(trained, eidolon('angel'));
        // Angelo, chiave Forza: Car +2, For +4, Int -1. Maestro al 7°: 6 + 7
        expect(shown).toContain('Diplomacy +15 (Master)');
        expect(shown).toContain('Athletics +4 (Untrained)');
        expect(shown).toMatch(/Warfare Lore [+-]\d+ \(Trained\)/);
    });

    it('in italiano i nomi sono italiani', () => {
        const shown = text(trained, eidolon('angel'), 'it');
        expect(shown).toContain('Diplomazia +15 (Maestro)');
        expect(shown).toContain('Atletica +4 (Senza addestramento)');
    });

    it('con la competenza senza livello il livello non si somma alle abilità', () => {
        const pwl = { ...trained, variantRules: { proficiencyWithoutLevel: true } as Character['variantRules'] };
        expect(text(pwl, eidolon('angel'))).toContain('Diplomacy +8 (Master)');
    });

    it('Studi Duplici: l\'abilità dell\'evocatore non passa all\'eidolon, quella dell\'eidolon compare una volta sola', () => {
        const base = owner(7, [], { skills: [skill('Society', 'expert', 'int')] });
        const dual: Character = {
            ...base,
            feats: [{ featId: 'dual-studies', level: 1, source: 'class', slotType: 'class', choices: ['Society', 'Stealth'] }],
        };
        const shown = stats(dual, eidolon('angel')).skills!;
        expect(shown.find(s => s.id === 'society')).toMatchObject({ rank: 'untrained' });
        // 7°: esperto (4 + 7) + Des 2
        expect(shown.find(s => s.id === 'stealth')).toMatchObject({ rank: 'expert', modifier: 13 });
        expect(text(dual, eidolon('angel')).match(/Stealth [+-]\d/g)).toHaveLength(1);
    });

    // QA n248: «Choose an eidolon type. You become trained in your eidolon's listed skills» (Impossible Magic). Finché la
    // scelta della classe manca l'evocatore non è addestrato, e la carta non deve dire «Abilità addestrate: Natura, Sopravvivenza»
    // sopra un elenco che le dà «Non addestrato».
    it('«Abilità addestrate» compare solo quando l\'elenco le dà addestrate', () => {
        const empty = text(owner(5), eidolon('elemental'), 'it');
        expect(empty).toContain('Tradizione: Primevo');
        expect(empty).not.toContain('Abilità addestrate');
        expect(empty).toMatch(/Natura [+-]\d+ \(Senza addestramento\)/);
        const chosen = owner(5, [], { skills: [skill('Nature', 'trained', 'wis'), skill('Survival', 'trained', 'wis')] });
        const shown = text(chosen, eidolon('elemental'), 'it');
        expect(shown).toContain('Abilità addestrate: Natura, Sopravvivenza');
        expect(shown).toMatch(/Natura [+-]\d+ \(Addestrato\)/);
    });

    // Fuori lista del QA su 49c708b65: il drago è addestrato anche nell'abilità della sua tradizione («the dragon adds the skill of its tradition»)
    it('drago: la carta nomina anche l\'abilità della tradizione, con la Dedizione e con la classe', () => {
        const skills = [skill('Intimidation', 'trained'), skill('Occultism', 'trained', 'int')];
        const dedication = owner(7, [], {
            feats: [{ featId: 'summoner-dedication', level: 2, source: 'class', slotType: 'class', choices: ['dragon', 'occult'] }],
            skills,
        });
        expect(text(dedication, eidolon('dragon'), 'it')).toContain('Abilità addestrate: Intimidazione, Occultismo');
        const summoner = owner(7, [], {
            classId: getClassIdByName('Summoner')!, classSpecializationId: 'JttI3raKFGG4C8up', eidolonTradition: 'occult', skills,
        });
        expect(text(summoner, eidolon('dragon'), 'it')).toContain('Abilità addestrate: Intimidazione, Occultismo');
        expect(text(summoner, eidolon('dragon'))).toContain('Trained skills: Intimidation, Occultism');
    });

    // Il modello del drago non ha una tradizione fissa: la carta dice quella scelta dal giocatore
    it('drago: la carta dice la tradizione scelta, con la Dedizione e con la classe', () => {
        const dedication = (choices: string[]) => owner(7, [], {
            feats: [{ featId: 'summoner-dedication', level: 2, source: 'class', slotType: 'class', choices }],
        });
        expect(text(dedication(['dragon', 'occult']), eidolon('dragon'), 'it')).toContain('Tradizione: Occulto');
        expect(text(dedication(['dragon', 'occult']), eidolon('dragon'))).toContain('Tradition: Occult');
        const summoner = owner(7, [], { classId: getClassIdByName('Summoner')!, classSpecializationId: 'JttI3raKFGG4C8up', eidolonTradition: 'primal' });
        expect(text(summoner, eidolon('dragon'), 'it')).toContain('Tradizione: Primevo');
        // Senza scelta la Dedizione non dà né abilità né tradizione; un drago che non è l'eidolon del personaggio non ne ha una
        expect(text(dedication(['dragon']), eidolon('dragon'), 'it')).not.toContain('Tradizione:');
        expect(text(owner(7), eidolon('dragon'), 'it')).not.toContain('Tradizione:');
    });
});

describe('carta dell\'eidolon: taglia', () => {
    const SMALL_OR_MEDIUM = ['aberrant', 'angel', 'anger-phantom', 'demon', 'devotion-phantom', 'fey', 'undead'];

    it.each(SMALL_OR_MEDIUM)('%s può essere Piccolo o Medio', type => {
        expect(markup(owner(7), eidolon(type))).toMatch(/<option value="small"/);
        expect(stats(owner(7), eidolon(type, { size: 'small' })).size).toBe('small');
    });

    it.each(['beast', 'dragon', 'construct'])('%s è solo Medio: nessuna scelta, e una taglia salvata non ammessa non vale', type => {
        expect(markup(owner(7), eidolon(type))).not.toMatch(/<option value="small"/);
        expect(stats(owner(7), eidolon(type, { size: 'small' })).size).toBe('medium');
    });

    it('un talento di taglia vince sulla taglia scelta', () => {
        expect(stats(owner(8, ['hulking-size']), eidolon('angel', { size: 'small' }))).toMatchObject({ size: 'large', reach: 10 });
    });
});

describe('carta dell\'eidolon: Shrink Down', () => {
    const shrunk = eidolon('beast', { shrunkTo: 'small' });

    it('spento non cambia niente, acceso riduce la taglia con portata 1,5 m', () => {
        expect(stats(owner(7, ['shrink-down']), eidolon('beast'))).toMatchObject({ size: 'medium', reach: undefined });
        expect(stats(owner(7, ['shrink-down']), shrunk)).toMatchObject({ size: 'small', reach: 5 });
    });

    it('senza il talento, o sotto il suo livello, la scelta salvata si ignora e non si perde', () => {
        expect(stats(owner(7), shrunk).size).toBe('medium');
        const lowLevel = owner(3, [], { feats: [{ featId: 'shrink-down', level: 4, source: 'class', slotType: 'class' }] });
        expect(stats(lowLevel, shrunk).size).toBe('medium');
        expect(shrunk.data.shrunkTo).toBe('small');
    });

    it('Minuscolo solo con Miniaturize, con portata 0', () => {
        const tiny = eidolon('beast', { shrunkTo: 'tiny' });
        expect(stats(owner(8, ['shrink-down']), tiny).size).toBe('medium');
        expect(stats(owner(8, ['shrink-down', 'miniaturize']), tiny)).toMatchObject({ size: 'tiny', reach: 0 });
    });

    it('con Towering Size, ridotto a Grande ha portata 3 m; a Medio 1,5 m', () => {
        const big = owner(12, ['shrink-down', 'hulking-size', 'towering-size']);
        expect(stats(big, eidolon('beast', { shrunkTo: 'large' }))).toMatchObject({ size: 'large', reach: 10 });
        expect(stats(big, eidolon('beast', { shrunkTo: 'medium' }))).toMatchObject({ size: 'medium', reach: 5 });
    });

    it('un eidolon già Piccolo non ha una taglia più piccola senza Miniaturize', () => {
        const small = eidolon('angel', { size: 'small', shrunkTo: 'small' });
        expect(stats(owner(7, ['shrink-down']), small)).toMatchObject({ size: 'small', reach: undefined });
        expect(markup(owner(7, ['shrink-down']), small)).not.toContain('data-testid="eidolon-shrink"');
    });
});

describe('carta dell\'eidolon: Phase Out', () => {
    const phased = eidolon('anger-phantom', { phaseOut: true });
    const feats = ['phase-out'];

    it('spento non dà nulla, acceso dà metà livello a tutti i danni tranne forza, spirituale e vitalità', () => {
        expect(text(owner(7, feats), eidolon('anger-phantom'))).not.toContain('all damage');
        expect(text(owner(7, feats), phased)).toContain('all damage (except force, spirit, vitality) 3');
        expect(text(owner(7, feats), phased, 'it')).toContain('tutti i danni (tranne forza, spirituale, vitalità) 3');
    });

    it('senza il talento l\'interruttore non c\'è e lo stato salvato non vale', () => {
        expect(markup(owner(7), phased)).not.toContain('data-testid="eidolon-phase-out"');
        expect(stats(owner(7), phased).resistances ?? []).toEqual([]);
        expect(markup(owner(7, feats), phased)).toContain('data-testid="eidolon-phase-out"');
    });

    it('con Rafforzare l\'Eidolon restano le due resistenze, diverse', () => {
        const both = eidolon('anger-phantom', { phaseOut: true, spellEffect: 'reinforce' });
        expect(stats(owner(7, feats), both).resistances).toEqual(['all-phased 3', 'all 2']);
    });
});

describe('carta dell\'eidolon: id Foundry, nomi italiani e salvataggio', () => {
    // Phase Out, Shrink Down, Weighty Impact, Miniaturize
    const ids = ['axGS5bBJ9vl5AePc', 'RonS3ZJs4poFTckH', 'K0gyvvX0S2FdJZ5T', 'bcExqs4CsG2Kc5Bs'];
    const active = eidolon('beast', { phaseOut: true, shrunkTo: 'tiny', evolution: { weightyAttack: 0 } });

    it('i talenti valgono anche col loro _id', () => {
        const shown = stats(owner(10, ids), active);
        expect(shown.resistances).toEqual(['all-phased 5']);
        expect(shown).toMatchObject({ size: 'tiny', reach: 0 });
        expect(shown.attacks[0].traits).toEqual(expect.arrayContaining(['shove', 'trip']));
    });

    it('in italiano le etichette portano i nomi italiani dei talenti', () => {
        const advanced = eidolon('beast', { ...active.data, evolution: { advancedTrait: 'trip', advancedAttack: 1 } });
        const shown = text(owner(10, [...ids, 'advanced-weaponry']), advanced, 'it');
        for (const name of ['Sfasamento:', 'Rimpicciolire:', 'Impatto Pesante:']) expect(shown).toContain(name);
    });

    it('caricando il salvataggio restano le scelte dell\'eidolon e i PF del famiglio', () => {
        const familiar = createFamiliar('Pip', []);
        const saved = { ...owner(10), pets: [active, { ...familiar, data: { ...familiar.data, hitPoints: { current: 12, max: 50 } } }] };
        const [loadedEidolon, loadedFamiliar] = migrateCharacter(JSON.parse(JSON.stringify(saved)) as Character).pets!;
        expect(loadedEidolon.data).toMatchObject({ phaseOut: true, shrunkTo: 'tiny', evolution: { weightyAttack: 0 } });
        expect(loadedFamiliar.data).toMatchObject({ hitPoints: { current: 12, max: 50 } });
    });
});

describe('carta dell\'eidolon: Weighty Impact', () => {
    const feats = ['weighty-impact'];
    const traits = (master: Character, pet: EidolonPet) => stats(master, pet).attacks.map(a => (a.traits ?? []).filter(t => t === 'shove' || t === 'trip').sort());

    it('il Colpo con Spingere prende anche Sgambettare, e viceversa', () => {
        expect(traits(owner(10, feats), eidolon('beast'))).toEqual([['shove', 'trip'], []]);
        expect(traits(owner(10, feats), eidolon('beast', { primaryTrait: 'trip' }))).toEqual([['shove', 'trip'], []]);
        expect(traits(owner(9), eidolon('beast'))).toEqual([['shove'], []]);
    });

    it('sceglie il Colpo che ha il tratto, anche quello dato da Armamento Avanzato; la scelta vale solo tra i Colpi idonei', () => {
        const advanced = owner(10, [...feats, 'advanced-weaponry']);
        const secondaryOnly = eidolon('beast', { primaryTrait: 'disarm', evolution: { advancedTrait: 'trip', advancedAttack: 1 } });
        expect(traits(advanced, secondaryOnly)).toEqual([[], ['shove', 'trip']]);
        const both = eidolon('beast', { evolution: { advancedTrait: 'trip', advancedAttack: 1, weightyAttack: 1 } });
        expect(traits(advanced, both)).toEqual([['shove'], ['shove', 'trip']]);
        expect(markup(advanced, both)).toContain('data-testid="eidolon-weighty-attack"');
    });

    it('nessun Colpo idoneo: non cambia niente', () => {
        expect(traits(owner(10, feats), eidolon('beast', { primaryTrait: 'disarm' }))).toEqual([[], []]);
        expect(markup(owner(10, feats), eidolon('beast', { primaryTrait: 'disarm' }))).not.toContain('data-testid="eidolon-weighty-attack"');
    });
});
