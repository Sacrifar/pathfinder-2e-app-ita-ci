/**
 * Catalogo delle abilità del famiglio (causa N03): le voci sono quelle del pacchetto Foundry `familiar-abilities`; le abilità con un effetto
 * sulla scheda del famiglio (Player Core pp. 212-213) lo applicano; le 6 abilità inventate dall'app restano come «non riconosciute».
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { createFamiliar, getFamiliarAbilities } from '../data/pets';
import { createEmptyCharacter, migrateCharacter, type Character, type CharacterFeat, type FamiliarData } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { calculateFamiliarStats, isFamiliarPet } from './petStats';
import { computeFamiliarEffects } from './familiarEffects';
import { getFamiliarAbilityLimit, getFixedFamiliarAbilities } from './runesmithFamiliar';
import { canToggleAbility, countLimitedAbilities, filterAvailableFamiliarAbilities } from './leshyFamiliar';
import { buildReference } from './__reference__/buildReference';
import { readSheet } from './__reference__/readSheet';
import wizardSpec from './__reference__/specs/wizard';

const PACK = path.resolve(__dirname, '../data/pf2e/familiar-abilities');
const packFiles = () => fs.readdirSync(PACK, { withFileTypes: true })
    .filter(e => e.isFile() && e.name.endsWith('.json') && e.name !== '_folders.json')
    .map(e => ({ slug: e.name.replace(/\.json$/, ''), name: (JSON.parse(fs.readFileSync(path.join(PACK, e.name), 'utf8')) as { name: string }).name }));

const INVENTED = ['fam-babble', 'fam-mage-hand', 'fam-labrador', 'fam-draw-from-hat', 'fam-embarrassing-secret', 'fam-quick-cache'];

function pg(className: string, level: number, feats: string[] = []): Character {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level });
    // Le caratteristiche si impostano dopo il ricalcolo, che le ricostruisce dagli aumenti
    return {
        ...base,
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 14 },
        feats: feats.map(featId => ({ featId, level: 1, source: 'bonus' }) as CharacterFeat),
    };
}

function familiar(selected: string[], choices?: Record<string, string[]>) {
    const pet = createFamiliar('Pip', selected, undefined, choices);
    if (!isFamiliarPet(pet)) throw new Error('expected familiar');
    return pet;
}

const effects = (selected: string[], choices?: Record<string, string[]>, master = pg('Wizard', 7)) => computeFamiliarEffects(familiar(selected, choices).data, master);

describe('catalogo delle abilità del famiglio', () => {
    it('contiene tutte e sole le abilità del pacchetto Foundry, con il nome inglese di Foundry', () => {
        const expected = packFiles().map(a => [`fam-${a.slug}`, a.name]).sort();
        expect(getFamiliarAbilities().map(a => [a.id, a.name]).sort()).toEqual(expected);
    });

    it('ogni voce ha nome e testo italiani senza piedi, e testo inglese senza annotazioni Foundry', () => {
        for (const ability of getFamiliarAbilities()) {
            expect(ability.nameIt, ability.id).toBeTruthy();
            expect(ability.descriptionIt, ability.id).toBeTruthy();
            expect(ability.descriptionIt, ability.id).not.toMatch(/\b(feet|foot|ft)\b|@|<|\[\[/);
            expect(ability.description, ability.id).toBeTruthy();
            expect(ability.description, ability.id).not.toMatch(/@UUID|@Damage|@Check|@Template|<[a-z]/i);
        }
    });

    it('usa i nomi italiani approvati', () => {
        const name = (id: string) => getFamiliarAbilities().find(a => a.id === id)?.nameIt;
        expect(name('fam-flier')).toBe('Volante');
        expect(name('fam-tough')).toBe('Robusto');
        expect(name('fam-scent')).toBe('Fiuto');
        expect(name('fam-lifelink')).toBe('Vincolo Vitale');
        expect(name('fam-familiar-focus')).toBe('Focalizzazione del Famiglio');
        expect(name('fam-elemental-familiar-air')).toBe('Famiglio Elementale (Aria)');
    });

    it('un famiglio nuovo non copia il catalogo dentro il salvataggio', () => {
        expect(familiar(['fam-flier']).data.abilities).toEqual([]);
    });
});

describe('effetti sulla scheda del famiglio', () => {
    it('di base: Velocità 7,5 m e niente sensi, abilità o resistenze aggiunti', () => {
        expect(effects([])).toEqual({ speeds: { land: 25 }, senses: [], skills: [], resistances: [], immunities: [], hpBonus: 0 });
    });

    it('Velocità: volatore, scalatore, scavatore, anfibio e movimento rapido', () => {
        expect(effects(['fam-flier', 'fam-climber', 'fam-burrower']).speeds).toEqual({ land: 25, fly: 25, climb: 25, burrow: 5 });
        expect(effects(['fam-amphibious']).speeds).toEqual({ land: 25, swim: 25 });
        expect(effects(['fam-flier', 'fam-fast-movement'], { 'fam-fast-movement': ['fly'] }).speeds).toEqual({ land: 25, fly: 40 });
        // Anfibio: le due Velocità valgono la più alta
        expect(effects(['fam-amphibious', 'fam-fast-movement'], { 'fam-fast-movement': ['land'] }).speeds).toEqual({ land: 40, swim: 40 });
        // Movimento rapido su una Velocità che il famiglio non ha: nessun effetto
        expect(effects(['fam-fast-movement'], { 'fam-fast-movement': ['fly'] }).speeds).toEqual({ land: 25 });
    });

    it('sensi con acuità e portata', () => {
        const ids = ['fam-darkvision', 'fam-echolocation', 'fam-scent', 'fam-tremorsense', 'fam-wavesense', 'fam-soul-sight'];
        expect(effects(ids).senses).toEqual([
            { id: 'darkvision' },
            { id: 'echolocation', acuity: 'precise', range: 20 },
            { id: 'scent', acuity: 'imprecise', range: 30 },
            { id: 'tremorsense', acuity: 'imprecise', range: 30 },
            { id: 'wavesense', acuity: 'imprecise', range: 30 },
            { id: 'lifesense', range: 30 },
        ]);
    });

    it('Abile: livello + caratteristica degli incantesimi, anche in più abilità', () => {
        const wizard = buildReference(wizardSpec, 7);
        const modifier = 7 + readSheet(wizard).mods.int;
        expect(effects(['fam-skilled'], { 'fam-skilled': ['arcana', 'stealth', 'diplomacy'] }, wizard).skills)
            .toEqual([{ skill: 'arcana', modifier }, { skill: 'diplomacy', modifier }]);
        expect(effects(['fam-skilled']).skills).toEqual([]);
        // Senza incantesimi: Carisma
        expect(effects(['fam-skilled'], { 'fam-skilled': ['arcana'] }, pg('Fighter', 7)).skills).toEqual([{ skill: 'arcana', modifier: 9 }]);
    });

    it('ogni abilità in più di Abile occupa una scelta del giorno', () => {
        expect(countLimitedAbilities(['fam-skilled', 'fam-flier'], { 'fam-skilled': ['arcana', 'nature'] })).toBe(3);
        expect(countLimitedAbilities(['fam-skilled'])).toBe(1);
        // Una scelta rimasta per un'abilità non più selezionata non conta
        expect(countLimitedAbilities(['fam-flier'], { 'fam-skilled': ['arcana', 'nature'] })).toBe(1);
    });

    it('Resistenza: due tipi, metà livello (minimo 1), poi 3 + metà e infine il livello', () => {
        const choices = { 'fam-resistance': ['fire', 'cold'] };
        expect(effects(['fam-resistance'], choices).resistances).toEqual([{ type: 'fire', value: 3 }, { type: 'cold', value: 3 }]);
        expect(effects(['fam-resistance'], choices, pg('Wizard', 1)).resistances.map(r => r.value)).toEqual([1, 1]);
        expect(effects(['fam-resistance', 'fam-greater-resistance'], choices).resistances.map(r => r.value)).toEqual([6, 6]);
        expect(effects(['fam-resistance', 'fam-major-resistance'], choices, pg('Wizard', 9)).resistances.map(r => r.value)).toEqual([9, 9]);
        // Resistenza Superiore senza Resistenza non ha niente da aumentare
        expect(effects(['fam-greater-resistance'], choices).resistances).toEqual([]);
    });

    it('Famiglio Elementale (Terra e Metallo) e Radioso danno le loro resistenze', () => {
        expect(effects(['fam-elemental-familiar-earth']).resistances).toEqual([{ type: 'physical', value: 3, qualifier: 'except-adamantine' }]);
        expect(effects(['fam-elemental-familiar-metal']).resistances).toEqual([{ type: 'physical', value: 3, qualifier: 'metal-weapons' }]);
        expect(effects(['fam-radiant'], undefined, pg('Sorcerer', 7, ['divine-emissary'])).resistances).toEqual([{ type: 'evil', value: 3 }, { type: 'void', value: 3 }]);
    });

    it('Elementale: immunità fisse più quella dell\'elemento scelto', () => {
        expect(effects(['fam-elemental'], { 'fam-elemental': ['water'] }).immunities).toEqual(['bleed', 'paralyzed', 'poison', 'sleep', 'water']);
    });

    it('Evitamento Danni mostra il tiro salvezza scelto', () => {
        expect(effects(['fam-damage-avoidance'], { 'fam-damage-avoidance': ['reflex'] }).damageAvoidance).toBe('reflex');
    });

    it('Robusto: +2 PF per livello, una volta sola anche col famiglio glifo', () => {
        const master = pg('Wizard', 7);
        expect(calculateFamiliarStats(familiar(['fam-tough']), master).hp).toBe(5 * 7 + 14);
        const glyph = pg('Wizard', 7, ['glyph-familiar']);
        expect(calculateFamiliarStats(familiar([]), glyph).hp).toBe(5 * 7 + 14);
        expect(calculateFamiliarStats(familiar(['fam-tough']), glyph).hp).toBe(5 * 7 + 14);
        expect(computeFamiliarEffects(familiar([]).data, glyph).speeds).toEqual({ land: 25, fly: 25 });
    });
});

describe('abilità fisse e riservate', () => {
    const offered = (master: Character) => filterAvailableFamiliarAbilities(master, getFamiliarAbilities()).map(a => a.id);

    it('famiglio glifo e alchemico: le abilità fisse sono quelle del catalogo e non si scelgono di nuovo', () => {
        expect(getFixedFamiliarAbilities(pg('Wizard', 7, ['jabzOhd6ltoiQLpz'])).map(a => a.id)).toEqual(['fam-construct', 'fam-flier', 'fam-tough']);
        const alchemist = pg('Alchemist', 7, ['alchemical-familiar']);
        expect(getFixedFamiliarAbilities(alchemist).map(a => a.id)).toEqual(['fam-construct']);
        expect(offered(alchemist)).not.toContain('fam-construct');
        expect(offered(pg('Wizard', 7))).toContain('fam-construct');
    });

    it('un\'abilità già scelta che non si offre più resta in elenco, così si può togliere', () => {
        const glyph = pg('Wizard', 7, ['glyph-familiar']);
        const ids = filterAvailableFamiliarAbilities(glyph, getFamiliarAbilities(), ['fam-flier', 'fam-familiar-of-balanced-luck']).map(a => a.id);
        expect(ids).toContain('fam-flier');
        expect(ids).toContain('fam-familiar-of-balanced-luck');
        expect(ids).not.toContain('fam-tough');
    });

    it('le abilità dei patroni solo alla Strega, una sola e fuori dal limite', () => {
        expect(offered(pg('Wizard', 7))).not.toContain('fam-familiar-of-balanced-luck');
        const witch = pg('Witch', 1);
        expect(offered(witch)).toContain('fam-familiar-of-balanced-luck');
        expect(countLimitedAbilities(['fam-familiar-of-balanced-luck'])).toBe(0);
        expect(canToggleAbility(witch, ['fam-familiar-of-balanced-luck'], 'fam-familiar-of-keen-senses', 3)).toBe(false);
        expect(canToggleAbility(witch, ['fam-flier', 'fam-scent', 'fam-speech'], 'fam-familiar-of-keen-senses', 3)).toBe(true);
    });

    it.each([
        ['psychopomp-familiar', 3, ['fam-flier'], ['fam-speech', 'fam-soul-sight']],
        ['GkPbsX5RZWyI0qFj', 3, ['fam-flier'], ['fam-speech', 'fam-spirit-touch']],
        ['enhanced-psychopomp-familiar', 4, ['fam-flier'], ['fam-augury', 'fam-spirit-touch']],
        ['draconic-familiar', 4, ['fam-flier', 'fam-scent', 'fam-climber'], ['fam-dragon']],
    ])('%s: %i scelte, quelle riservate non si usano per altro', (feat, limit, free, reserved) => {
        const feats = feat === 'enhanced-psychopomp-familiar' ? ['psychopomp-familiar', feat] : [feat];
        const master = pg('Wizard', 12, feats);
        expect(getFamiliarAbilityLimit(master)).toBe(limit);
        const extraSpeech = feat === 'enhanced-psychopomp-familiar' ? ['fam-speech'] : [];
        const full = [...extraSpeech, ...free];
        expect(canToggleAbility(master, full, 'fam-burrower', limit)).toBe(false);
        for (const id of reserved) expect(canToggleAbility(master, full, id, limit), id).toBe(true);
    });

    it('Famiglio Emissario: +2 scelte, una riservata a Sincronizzare lo Spirito', () => {
        const master = pg('Wizard', 7, ['emissary-familiar']);
        expect(getFamiliarAbilityLimit(master)).toBe(4);
        expect(canToggleAbility(master, ['fam-flier', 'fam-scent', 'fam-climber'], 'fam-burrower', 4)).toBe(false);
        expect(canToggleAbility(master, ['fam-flier', 'fam-scent', 'fam-climber'], 'fam-synchronize-spirit', 4)).toBe(true);
    });

    it('Famiglio Elementale: +1 solo per un\'abilità elementale, mai due', () => {
        const master = pg('Wizard', 7, ['elemental-familiar']);
        expect(offered(pg('Wizard', 7))).not.toContain('fam-elemental-familiar-air');
        expect(offered(master)).toContain('fam-elemental-familiar-air');
        expect(getFamiliarAbilityLimit(master)).toBe(3);
        expect(canToggleAbility(master, ['fam-flier', 'fam-scent'], 'fam-climber', 3)).toBe(false);
        expect(canToggleAbility(master, ['fam-flier', 'fam-scent'], 'fam-elemental-familiar-air', 3)).toBe(true);
        expect(canToggleAbility(master, ['fam-elemental-familiar-air'], 'fam-elemental-familiar-fire', 3)).toBe(false);
    });
});

describe('abilità inventate nei salvataggi', () => {
    const saved = () => ({
        ...createEmptyCharacter(),
        pets: [{
            id: 'p1', name: 'Pip', type: 'familiar' as const,
            data: {
                abilities: [
                    { id: 'fam-babble', name: 'Babble', nameIt: 'Borbottio', description: 'x', type: 'passive' },
                    { id: 'fam-scent', name: 'Scent', nameIt: 'Olfatto', description: 'vecchio', type: 'passive' },
                    { id: 'construct', name: 'Construct', nameIt: 'Costrutto', description: 'x', type: 'passive' },
                    { id: 'fam-custom-ombra-special-0', name: 'Mia', description: 'y', type: 'passive' },
                ],
                selectedAbilities: ['fam-babble', 'fam-scent', 'fam-quick-cache', 'fam-custom-ombra-special-0'],
                masterAbilitiesCount: 2, familiarAbilitiesCount: 0,
            } as FamiliarData,
        }],
    });

    it('restano come voci non riconosciute, senza occupare scelte, e le copie del vecchio catalogo si tolgono', () => {
        const data = migrateCharacter(saved()).pets![0].data as FamiliarData;
        expect(data.selectedAbilities).toEqual(['fam-scent', 'fam-custom-ombra-special-0']);
        expect(data.unrecognizedAbilities).toEqual([
            { id: 'fam-babble', name: 'Babble', nameIt: 'Borbottio' },
            { id: 'fam-quick-cache', name: 'Quick Cache', nameIt: 'Riposto Rapido' },
        ]);
        expect(data.abilities.map(a => a.id)).toEqual(['construct', 'fam-custom-ombra-special-0']);
    });

    it('la migrazione ripetuta non cambia niente', () => {
        const once = migrateCharacter(saved());
        expect(migrateCharacter(once).pets).toEqual(once.pets);
    });

    it('un famiglio nuovo non può riceverle (nemmeno da un famiglio del Custom Pack)', () => {
        const data = familiar([...INVENTED, 'fam-flier']).data;
        expect(data.selectedAbilities).toEqual(['fam-flier']);
        expect(data.unrecognizedAbilities?.map(a => a.id)).toEqual(INVENTED);
    });
});
