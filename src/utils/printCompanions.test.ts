/**
 * Pagina dei compagni della scheda stampabile (utils/printCompanions.ts): per ogni compagno animale (carte di classe comprese), famiglio, eidolon,
 * costrutto ed evocazione attiva la carta stampa PF, CA, tiri salvezza, Percezione, Velocità, i Colpi (tiro per colpire, danno, tratti) e le capacità.
 * I numeri sono quelli della carta della scheda Compagni: ogni test confronta la stampa con le funzioni che la carta chiama.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../data/i18n';
import { createGMMonster } from '../data/gmMonsters';
import { animalCompanionTemplates, createAnimalCompanion, createEidolon } from '../data/pets';
import { classes } from '../data';
import { getConditions } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type Pet } from '../types/character';
import { COMPANION_FEAT_IDS } from './animalCompanion';
import { getMagusSpellstrikeDC } from './magusSpellstrikeStrike';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { recalculateCharacter } from './characterRecalculator';
import { calculateCompanionStats, calculateEidolonStats, calculateFamiliarStats, isAnimalCompanionPet, isEidolonPet, isFamiliarPet } from './petStats';
import { calculateConstructStats } from './inventorConstruct';
import { createSummonedPet } from './summonedCreatures';
import { classCompanionPets } from './classCompanionPets';
import {
    COMPANION_COL_MM, buildPrintPage5, companionBlockMm, getPrintCompanions, layoutCompanions,
    type PrintCompanion,
} from './printCompanions';

const FIXTURES = path.resolve(__dirname, '../../scripts/qa/fixtures');
function loadFixture(file: string): Character {
    const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8'));
    return prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw);
}

const stat = (companion: PrintCompanion, id: string) => companion.stats.find(s => s.id === id)?.text;
const line = (companion: PrintCompanion, id: string) => companion.lines.find(l => l.id === id)?.text;
const strike = (companion: PrintCompanion, name: string) => companion.strikes.find(s => s.name === name)!;
const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

describe('stampa dei compagni: compagni animali', () => {
    let druid: Character;
    beforeAll(async () => {
        await loadContentTranslations();
        druid = loadFixture('DCP6-druido-squalo-rinoceronte-L8.json');
    });

    it('DCP6: tre carte nell\'ordine della scheda Compagni (carta di classe per prima); il nome vuoto diventa il nome del tipo', () => {
        const it_ = getPrintCompanions(druid, 'it');
        expect(it_.map(c => [c.kind, c.name])).toEqual([['animal-companion', 'Squalo'], ['animal-companion', 'Corno'], ['animal-companion', 'Rollo']]);
        expect(getPrintCompanions(druid, 'en')[0].name).toBe('Shark');
        expect(it_[1].subtitle).toBe('Compagno animale · Rinoceronte · Grande · Agile');
        expect(getPrintCompanions(druid, 'en')[1].subtitle).toBe('Animal Companion · Rhinoceros · Large · Nimble');
    });

    it('PF, CA, tiri salvezza e Percezione sono quelli della carta (calculateCompanionStats)', () => {
        const printed = getPrintCompanions(druid, 'it');
        const pets = [...classCompanionPets(druid), ...(druid.pets ?? [])].filter(isAnimalCompanionPet);
        expect(pets).toHaveLength(3);
        pets.forEach((pet, index) => {
            const stats = calculateCompanionStats(pet, druid)!;
            const card = printed[index];
            expect(stat(card, 'hp')).toBe(String(stats.hitPoints.max));
            expect(stat(card, 'ac')).toBe(String(stats.armorClass));
            expect(stat(card, 'perception')).toBe(signed(stats.perception.modifier));
            expect(stat(card, 'fortitude')).toBe(signed(stats.saves.fortitude.modifier));
            expect(stat(card, 'reflex')).toBe(signed(stats.saves.reflex.modifier));
            expect(stat(card, 'will')).toBe(signed(stats.saves.will.modifier));
            expect(card.strikes.map(s => s.attack.split('/')[0])).toEqual(stats.attacks.map(a => signed(a.attackBonus)));
        });
        // numeri a mano della carta del rinoceronte (fix-danni-compagni, S9): PF 96, CA 24
        expect(printed[1].stats.map(s => `${s.label} ${s.text}`)).toEqual(['PF 96', 'CA 24', 'Percezione +15', 'Tempra +17', 'Riflessi +16', 'Volontà +15']);
    });

    it('Velocità con il nome del movimento, in metri in italiano e in piedi in inglese', () => {
        const [shark, rhino, croc] = getPrintCompanions(druid, 'it');
        expect(line(shark, 'speed')).toBe('nuoto 12 m');
        expect(line(rhino, 'speed')).toBe('9 m');
        expect(line(croc, 'speed')).toBe('6 m, nuoto 7,5 m');
        const en = getPrintCompanions(druid, 'en');
        expect(line(en[0], 'speed')).toBe('swim 40 ft');
        expect(line(en[2], 'speed')).toBe('20 ft, swim 25 ft');
    });

    it('Colpi: tiro per colpire con la penalità per attacchi multipli, danno con il tipo, tratti nella lingua', () => {
        const [, rhino, croc] = getPrintCompanions(druid, 'it');
        expect(strike(rhino, 'Corno')).toMatchObject({ attack: '+15/+10/+5', damage: '2d8+7 perforante', traits: ['Magico'] });
        // agile: -4 / -8
        expect(strike(croc, 'Coda')).toMatchObject({ attack: '+15/+11/+7', damage: '2d6+7 contundente', traits: ['Agile', 'Magico'] });
        const en = getPrintCompanions(druid, 'en');
        expect(strike(en[1], 'Horn')).toMatchObject({ attack: '+15/+10/+5', damage: '2d8+7 piercing', traits: ['Magical'] });
    });

    it('le capacità che sulla carta sono spunte del tiro o un tiro a parte stanno nelle note del Colpo', () => {
        const [shark, rhino, croc] = getPrintCompanions(druid, 'it');
        expect(strike(rhino, 'Corno').notes).toEqual(['Carica del Rinoceronte (+2d8)']);
        expect(strike(shark, 'Fauci').notes).toEqual(['Dilaniare: 2d8 tagliente']);
        expect(strike(croc, 'Fauci').notes).toEqual(['Rotolata Mortale (+2 al tiro per colpire)']);
        expect(strike(croc, 'Coda').notes).toEqual([]);
        const en = getPrintCompanions(druid, 'en');
        expect(strike(en[1], 'Horn').notes).toEqual(['Rhinoceros Charge (+2d8)']);
        expect(strike(en[0], 'Jaws').notes).toEqual(['Shred: 2d8 slashing']);
    });

    it('capacità con il costo in azioni; la manovra c\'è con il suo nome e il suo testo', () => {
        const [, rhino] = getPrintCompanions(druid, 'it');
        expect(rhino.abilities.map(a => [a.name, a.cost])).toEqual([
            ['Fiuto (impreciso, 9 m)', ''],
            ['Speciale: Cavalcatura', ''],
            ['Beneficio di Supporto', '1'],
            ['Manovra Avanzata: Carica del Rinoceronte', '2'],
        ]);
        expect(rhino.abilities[3].text).toMatch(/Corno/i);
        const en = getPrintCompanions(druid, 'en')[1];
        expect(en.abilities[3]).toMatchObject({ name: 'Advanced Maneuver: Rhinoceros Charge', cost: '2' });
        expect(en.abilities[3].text).toContain('horn Strike');
    });

    // Auspicious Mount (Player Core 2): «If the mount has the celestial trait […] weakness 5 to unholy. If it has the fiend trait […] weakness 5 to holy»
    it('la debolezza della cavalcatura auspicale si stampa come sulla carta; senza debolezze la riga non c\'è', () => {
        const mount = (auspiceTrait: string): Character => {
            const pet = createAnimalCompanion('Lampo', 'horse', 16) as Pet;
            return {
                ...createEmptyCharacter(), level: 16,
                feats: ['cavalier-dedication', 'incredible-mount', 'auspicious-mount'].map(featId => ({ featId, level: 16, source: 'class' as const })),
                pets: [{ ...pet, data: { ...pet.data, specializations: ['auspice'], auspiceTrait } } as Pet],
            };
        };
        const weakness = (character: Character, language: 'it' | 'en') => getPrintCompanions(character, language)[0].lines.find(l => l.id === 'weaknesses');
        expect(weakness(mount('celestial'), 'it')).toMatchObject({ label: 'Debolezze', text: 'Sacrilego 5' });
        expect(weakness(mount('celestial'), 'en')).toMatchObject({ label: 'Weaknesses', text: 'Unholy 5' });
        expect(weakness(mount('fiend'), 'it')?.text).toBe('Sacro 5');
        expect(weakness(mount('monitor'), 'it')).toBeUndefined();
    });

    it('AR4: anche il destriero del Campione (carta di classe) stampa la debolezza della sua carta', () => {
        // la fixture ha la specializzazione auspicio senza il «Tratto dei servitori»: finché non è scelto, nessuna debolezza
        const fixture = loadFixture('AR4-campione-destriero-auspicale-L18.json');
        expect(line(getPrintCompanions(fixture, 'it')[0], 'weaknesses')).toBeUndefined();
        const champion: Character = { ...fixture, championCompanion: { ...fixture.championCompanion!, auspiceTrait: 'celestial' } };
        const [steed] = classCompanionPets(champion).filter(isAnimalCompanionPet);
        expect(calculateCompanionStats(steed, champion)!.weaknesses).toEqual([{ type: 'unholy', value: 5 }]);
        expect(line(getPrintCompanions(champion, 'it')[0], 'weaknesses')).toBe('Sacrilego 5');
    });

    it('livello sotto la soglia del talento: il compagno torna giovane (un dado, nessuna manovra); risalendo torna com\'era', () => {
        const low = recalculateCharacter({ ...druid, level: 3 });
        const young = getPrintCompanions(low, 'it')[1];
        const stats = calculateCompanionStats((low.pets ?? []).filter(isAnimalCompanionPet)[0], low)!;
        expect(stats.stage).toBe('young');
        expect(strike(young, 'Corno').damage).toBe(`${stats.attacks[0].damage} perforante`);
        expect(strike(young, 'Corno').damage).toMatch(/^1d8/);
        expect(strike(young, 'Corno').notes).toEqual([]);
        expect(young.abilities.some(a => a.name.includes('Carica del Rinoceronte'))).toBe(false);
        expect(young.subtitle).toBe('Compagno animale · Rinoceronte · Grande · Giovane');
        const back = recalculateCharacter({ ...low, level: 8 });
        expect(strike(getPrintCompanions(back, 'it')[1], 'Corno').damage).toBe('2d8+7 perforante');
    });

    it('scorpione (DCP2): i dadi di un altro tipo restano nel danno, con il tipo nella lingua', () => {
        const scorpion = loadFixture('DCP2-druido-scorpione-L5.json');
        expect(strike(getPrintCompanions(scorpion, 'it')[0], 'Pungiglione').damage).toBe('1d6+3 perforante + 1d4 veleno');
        expect(strike(getPrintCompanions(scorpion, 'en')[0], 'Stinger').damage).toBe('1d6+3 piercing + 1d4 poison');
    });

    it('alberello agile (DCP11): la Roccia è un Colpo con incremento di gittata in metri', () => {
        const sapling = getPrintCompanions(loadFixture('DCP11-druido-alberello-agile-L8.json'), 'it')[0];
        expect(strike(sapling, 'Roccia')).toMatchObject({ attack: '+14/+9/+4', damage: '2d6+5 contundente' });
        expect(strike(sapling, 'Roccia').traits).toContain('Incremento di gittata 9 m');
        expect(sapling.abilities.find(a => a.name.includes('Lancio di Roccia'))).toMatchObject({ cost: 'reaction' });
    });
});

describe('stampa dei compagni: megafauna', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('rinoceronte indomito: la Carica stampata è +1d8 (il +2d8 è di agile e selvaggio)', () => {
        const druid = loadFixture('DCP6-druido-squalo-rinoceronte-L8.json');
        const base = createAnimalCompanion('Megacorno', 'rhinoceros', 8);
        const character: Character = {
            ...druid,
            pets: [{ ...base, data: { ...base.data, megafauna: true } } as Pet],
            feats: [...druid.feats, ...(['mammoth-lord-dedication', 'mature-megafauna-companion', 'incredible-megafauna-companion'])
                .map((featId, index) => ({ featId, level: 4 + index * 2, source: 'class' as const }))],
        };
        const rhino = getPrintCompanions(character, 'it').find(c => c.name === 'Megacorno')!;
        expect(rhino.subtitle).toContain('Indomabile');
        expect(strike(rhino, 'Corno').notes).toEqual(['Carica del Rinoceronte (+1d8)']);
    });
});

describe('stampa dei compagni: cavalcatura apocalittica', () => {
    let rider: Character;
    beforeAll(async () => {
        await loadContentTranslations();
        rider = loadFixture('AR1-guerriero-cavalcatura-apocalisse-L16.json');
    });
    const withBoost = (character: Character, attack: string | undefined): Character => ({
        ...character,
        pets: (character.pets ?? []).map((pet, index) => (index === 0 ? { ...pet, data: { ...pet.data, apocalypseAttack: attack } } as Pet : pet)),
    });

    it('il dado più grande di Apocalypse Rider (scelta «Energie daimoniche») è nel danno stampato', () => {
        const plain = getPrintCompanions(withBoost(rider, undefined), 'it')[0];
        expect(strike(plain, 'Zoccolo').damage).toBe('2d6+7 contundente');
        const boosted = withBoost(rider, 'Hoof');
        const stats = calculateCompanionStats((boosted.pets ?? []).filter(isAnimalCompanionPet)[0], boosted)!;
        expect(stats.attacks[0].damage).toBe('2d8+7');
        expect(strike(getPrintCompanions(boosted, 'it')[0], 'Zoccolo').damage).toBe('2d8+7 contundente');
    });

    it('volo di Terrore Notturno nella Velocità, e le capacità della cavalcatura apocalittica nell\'elenco', () => {
        const mount = getPrintCompanions(rider, 'it')[0];
        expect(line(mount, 'speed')).toBe('12 m, volo 12 m');
        expect(mount.abilities.map(a => a.name)).toEqual(expect.arrayContaining(['Cavalcatura Apocalittica', 'Terrore Notturno', 'Manovra Avanzata: Galoppo']));
        expect(line(getPrintCompanions(rider, 'en')[0], 'speed')).toBe('40 ft, fly 40 ft');
    });
});

describe('stampa dei compagni: eidolon', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('elementale del fuoco (DCP9): il +1 fuoco che la regola aggiunge sempre è nel danno; PF condivisi con l\'evocatore', () => {
        const summoner = loadFixture('DCP9-evocatore-elementale-fuoco-L5.json');
        const eidolon = getPrintCompanions(summoner, 'it')[0];
        const stats = calculateEidolonStats((summoner.pets ?? []).filter(isEidolonPet)[0], summoner)!;
        expect(eidolon).toMatchObject({ kind: 'eidolon', name: 'Brace' });
        expect(eidolon.subtitle).toMatch(/^Eidolon · /);
        expect(strike(eidolon, 'Pugno').damage).toBe('1d8+4 contundente + 1 fuoco');
        expect(strike(eidolon, 'Tentacolo')).toMatchObject({ attack: '+13/+9/+5', damage: '1d6+4 contundente + 1 fuoco' });
        expect(stat(eidolon, 'hp')).toBe(String(summoner.hitPoints.max));
        expect(stat(eidolon, 'ac')).toBe(String(stats.armorClass));
        expect(line(eidolon, 'sharedHp')).toBe('Condivide un unico gruppo di PF con il Convocatore');
        expect(line(eidolon, 'senses')).toBe('Scurovisione');
        expect(line(eidolon, 'resistances')).toBe('fuoco 2');
        expect(strike(getPrintCompanions(summoner, 'en')[0], 'Fist').damage).toBe('1d8+4 bludgeoning + 1 fire');
    });

    it('bestia con Nimble Form (DCP7): gli attacchi agili hanno -3 / -6; la carica è una nota del Colpo', () => {
        const beast = getPrintCompanions(loadFixture('DCP7-evocatore-bestia-L10.json'), 'it')[0];
        expect(strike(beast, 'Fauci').attack).toBe('+18/+15/+12');
        expect(strike(beast, 'Artiglio').attack).toBe('+18/+13/+8');
        expect(strike(beast, 'Artiglio').notes).toEqual(['Carica della Bestia (+1 al tiro per colpire)']);
    });

    it('le abilità stampate sono solo quelle in cui l\'eidolon ha un grado (le altre sono la caratteristica)', () => {
        const eidolon = getPrintCompanions(loadFixture('DCP9-evocatore-elementale-fuoco-L5.json'), 'it')[0];
        expect(line(eidolon, 'skills')).toContain('Religione +8');
        expect(line(eidolon, 'skills')).not.toContain('Arcano');
    });
});

describe('stampa dei compagni: danni d\'area, cura e supporto (come sulla carta)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    const summoner = (level: number, conditions: Character['conditions'] = []): Character => ({
        ...createEmptyCharacter(), level, conditions, classId: classes.find(c => c.name === 'Summoner')!.id,
        spellcasting: { tradition: 'primal', spellcastingType: 'spontaneous', proficiency: 'trained', keyAbility: 'cha', knownSpells: [], spellSlots: {} } as never,
        pets: [{ ...createEidolon('Vampa', 'dragon', level), id: 'eido' } as Pet],
    });

    it('Soffio del Drago: dadi, tipo, tiro salvezza, CD (con le condizioni dell\'evocatore) e area, in italiano e in inglese', () => {
        const character = summoner(7, [{ id: 'frightened', value: 2 }]);
        const dc = getMagusSpellstrikeDC(character);
        expect(dc).toBeDefined();
        expect(getPrintCompanions(character, 'it')[0].effects).toEqual([expect.objectContaining({
            name: 'Soffio del Drago', roll: `4d6 fuoco · Tiro salvezza base su Riflessi, CD ${dc}`, detail: 'cono di 9 m; non si può riusare per 1d4 round',
        })]);
        expect(getPrintCompanions(character, 'en')[0].effects[0]).toMatchObject({ name: 'Dragon Breath', roll: `4d6 fire · Basic Reflex save, DC ${dc}` });
    });

    it('la CD scritta accanto alla capacità dell\'eidolon è quella della carta (condizioni comprese)', () => {
        const character = summoner(7, [{ id: 'frightened', value: 2 }]);
        const ability = getPrintCompanions(character, 'it')[0].abilities.find(a => a.stat?.includes('CD'))!;
        expect(ability.stat).toContain(`CD ${getMagusSpellstrikeDC(character)}`);
    });

    it('Soffio Potenziato: accanto al soffio normale si stampano i dadi raddoppiati', () => {
        expect(getPrintCompanions(summoner(17), 'it')[0].effects[0].detail).toContain('Soffio Potenziato (dadi e area raddoppiati): 18d6');
    });

    it('Campo di Radici (tiro salvezza non base): la stampa dice quanto si subisce a ogni esito, come i pulsanti della carta', () => {
        const character: Character = { ...summoner(17), pets: [{ ...createEidolon('Vampa', 'plant', 17), id: 'eido' } as Pet] };
        const roots = getPrintCompanions(character, 'it')[0].effects.find(e => e.name === 'Campo di Radici')!;
        const formula = roots.roll.split(' ')[0];
        expect(roots.detail).toContain(`Fallimento (½), Fallimento critico (${formula})`);
        // il tiro salvezza base dice già tutto da sé
        expect(getPrintCompanions(summoner(7), 'it')[0].effects[0].detail).not.toContain('Fallimento (');
    });

    it('Nobiltà Rinvigorente dell\'unicorno agile: guarigione 2d8 + livello col testo della carta; il giovane non ce l\'ha', () => {
        const unicorn = createAnimalCompanion('Luce', 'unicorn', 8);
        const feats = [{ featId: 'incredible-companion-druid', level: 8, source: 'class', slotType: 'class' }] as unknown as Character['feats'];
        const nimble = { ...unicorn, data: { ...(unicorn.data as object), stage: 'nimble' } } as Pet;
        const [card] = getPrintCompanions({ ...createEmptyCharacter(), level: 8, feats, pets: [nimble] }, 'it');
        expect(card.effects).toEqual([expect.objectContaining({
            name: 'Nobiltà Rinvigorente', roll: 'Guarigione 2d8+8',
            detail: 'Creatura adiacente; poi immune per 10 minuti. Se è Prona può Rialzarsi come azione gratuita.',
        })]);
        expect(getPrintCompanions({ ...createEmptyCharacter(), level: 8, pets: [unicorn] }, 'it')[0].effects).toEqual([]);
    });

    it('cavallo del Ranger con Carica Calpestante: la carica con lo Zoccolo, il danno del Colpo e la CD di Atletica', () => {
        const horse = recalculateCharacter({
            ...createEmptyCharacter(), level: 10, classId: classes.find(c => c.name === 'Ranger')!.id,
            feats: [{ featId: COMPANION_FEAT_IDS.ranger.companion, level: 1, source: 'class', slotType: 'class' }, { featId: 'cavalier-dedication', level: 2, source: 'class', slotType: 'class' }, { featId: 'trampling-charge', level: 10, source: 'class', slotType: 'class' }],
            rangerCompanion: { companionTypeId: 'horse', hitPoints: { current: 1, max: 1 } },
        } as unknown as Character);
        const [card] = getPrintCompanions(horse, 'it');
        expect(card.effects).toHaveLength(1);
        expect(card.effects[0].name).toBe('Carica Calpestante (Zoccolo)');
        expect(card.effects[0].roll).toMatch(/^\d+d\d+\+\d+ contundente · Tiro salvezza base su Riflessi, CD \d+$/);
    });

    it('beneficio di supporto: il testo della carta, intero anche quando le capacità sono accorciate', () => {
        const long: string[] = [];
        for (const template of animalCompanionTemplates) {
            const character: Character = { ...createEmptyCharacter(), level: 8, pets: [createAnimalCompanion('Fido', template.id, 8)] };
            const pet = character.pets![0];
            if (!isAnimalCompanionPet(pet)) continue;
            const support = calculateCompanionStats(pet, character)!.abilities.find(a => a.kind === 'support');
            if (!support) continue;
            const card = getPrintCompanions(character, 'it')[0];
            const block = layoutCompanions([card]).columns.flat()[0];
            const printed = block.abilities.find(a => a.name === (support.nameIt || support.name));
            expect(printed?.text, template.id).toBe(support.descriptionIt || support.description);
            if ((support.descriptionIt || support.description).length > 256) long.push(template.id);
        }
        // Almeno un tipo ha un testo più lungo delle quattro righe delle altre capacità: senza l'esenzione verrebbe tagliato
        expect(long.length).toBeGreaterThan(0);
    });
});

describe('stampa dei compagni: famiglio, costrutto, evocazioni', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('famiglio (D-strega): numeri di calculateFamiliarStats, Velocità e sensi delle abilità, nessun Colpo', () => {
        const witch = loadFixture('D-strega-famiglio-L5.json');
        const stats = calculateFamiliarStats((witch.pets ?? []).filter(isFamiliarPet)[0], witch);
        const familiar = getPrintCompanions(witch, 'it')[0];
        expect(familiar).toMatchObject({ kind: 'familiar', name: 'Mimì', subtitle: 'Famiglio' });
        expect(familiar.stats.map(s => `${s.label} ${s.text}`)).toEqual([
            `PF ${stats.hitPoints.max}`, `CA ${stats.ac}`, `Percezione ${signed(stats.perception)}`,
            `Tempra ${signed(stats.saves.fortitude)}`, `Riflessi ${signed(stats.saves.reflex)}`, `Volontà ${signed(stats.saves.will)}`,
        ]);
        expect(stat(familiar, 'hp')).toBe('25');
        expect(line(familiar, 'speed')).toBe('7,5 m, volo 7,5 m');
        expect(line(familiar, 'senses')).toBe('visione crepuscolare, fiuto (impreciso, 9 m)');
        expect(line(familiar, 'skills')).toBe(`Furtività ${signed(stats.stealth)}, Acrobazia ${signed(stats.acrobatics)}, Altre abilità ${signed(stats.otherSkills)}`);
        expect(familiar.strikes).toEqual([]);
        expect(familiar.abilities.map(a => a.name)).toEqual(['Volante', 'Fiuto']);
        const en = getPrintCompanions(witch, 'en')[0];
        expect(en.subtitle).toBe('Familiar');
        expect(line(en, 'speed')).toBe('25 ft, fly 25 ft');
        expect(en.abilities.map(a => a.name)).toEqual(['Flier', 'Scent']);
    });

    it('famiglio con Resistenza, Elementale e Evitare Danni: resistenze, immunità e tiro salvezza scelti', () => {
        const witch = loadFixture('D-strega-famiglio-L5.json');
        const resisting: Character = {
            ...witch,
            pets: (witch.pets ?? []).map(pet => (isFamiliarPet(pet)
                ? { ...pet, data: { ...pet.data, selectedAbilities: ['fam-resistance', 'fam-elemental', 'fam-damage-avoidance'], abilityChoices: { 'fam-resistance': ['fire', 'cold'], 'fam-elemental': ['fire'], 'fam-damage-avoidance': ['reflex'] } } } as Pet
                : pet)),
        };
        const familiar = getPrintCompanions(resisting, 'it')[0];
        expect(line(familiar, 'resistances')).toBe('fuoco 2, freddo 2');
        expect(line(familiar, 'immunities')).toContain('fuoco');
        expect(line(familiar, 'immunities')).not.toContain('pets.familiar');
        expect(line(familiar, 'damageAvoidance')).toBeTruthy();
        expect(line(familiar, 'damageAvoidance')).not.toBe('reflex');
    });

    it('costrutto: le sue immunità, col nome della lingua del foglio', () => {
        const inventor = loadFixture('DCP12-inventore-lanciatore-L3.json');
        const immunities = (language: 'it' | 'en') => line(getPrintCompanions(inventor, language).find(c => c.kind === 'construct')!, 'immunities');
        expect(immunities('it')).toBe('sanguinamento, effetti di morte, malattia, condannato, risucchiato, affaticato, guarigione, '
            + 'attacchi non letali, paralizzato, veleno, nauseato, privo di sensi, vitalità, vuoto');
        expect(immunities('en')).toBe('bleed, death effects, disease, doomed, drained, fatigued, healing, nonlethal attacks, paralyzed, poison, sickened, unconscious, vitality, void');
    });

    it('costrutto con Lanciatore (DCP12): la gittata è scritta come incremento, in metri', () => {
        const inventor = loadFixture('DCP12-inventore-lanciatore-L3.json');
        const construct = getPrintCompanions(inventor, 'it').find(c => c.kind === 'construct')!;
        expect(strike(construct, 'Lanciatore').traits).toContain('Incremento di gittata 9 m');
    });

    // La stampa non riporta stati temporanei: il Colpo è quello della forma normale e la torretta è una riga a fianco (come il Soffio Potenziato)
    it.each([
        ['it', 'Lanciatore', 'Incremento di gittata 9 m', 'Torretta (1 azione, tratto Maneggiare): Immobilizzato, 1d6+1, Incremento di gittata 18 m', '7,5 m (a torretta: 0 m, Immobilizzato)'],
        ['en', 'Launcher', 'Range Increment 30 ft', 'Turret (1 action, manipulate trait): Immobilized, 1d6+1, Range Increment 60 ft', '25 ft (as a turret: 0 ft, Immobilized)'],
    ] as const)('costrutto con Turret Configuration (%s): Colpo della forma normale e riga della torretta, anche con la spunta accesa', (language, name, range, note, speed) => {
        const inventor = loadFixture('DCP12-inventore-lanciatore-L3.json');
        for (const turretMode of [false, true]) {
            const character = recalculateCharacter({
                ...inventor, level: 7, inventorConstruct: { ...inventor.inventorConstruct, turretMode },
                inventorModifications: [{ name: 'Projectile Launcher', level: 1 }, { name: 'Turret Configuration', level: 7 }],
            });
            const construct = getPrintCompanions(character, language).find(c => c.kind === 'construct')!;
            // la forma a torretta è Immobilizzata: la riga Velocità lo dice accanto ai numeri normali
            expect(line(construct, 'speed')).toBe(speed);
            const launcher = strike(construct, name);
            expect(launcher.damage).toMatch(/^1d4\+1 /);
            expect(launcher.traits).toContain(range);
            expect(launcher.notes).toEqual([note]);
        }
    });

    // Modifiche Breakthrough e Revolutionary sulla carta: numeri normali, stati temporanei in righe a parte, testo di ogni modifica
    it('costrutto con le modifiche Breakthrough e Revolutionary: velocità, resistenza, righe degli stati e testi', () => {
        const inventor = loadFixture('DCP12-inventore-lanciatore-L3.json');
        const character = recalculateCharacter({
            ...inventor, level: 15,
            inventorConstruct: { antimagicActive: true, wallMode: true, runicRune: 'weapon:flaming', runicDamage: true },
            inventorModifications: [{ name: 'Climbing Limbs', level: 7 }, { name: 'Antimagic Construction', level: 7 }, { name: 'Wall Configuration', level: 15 }, { name: 'Resistant Coating', level: 15 }, { name: 'Runic Keystone', level: 15 }],
        });
        const normal = calculateConstructStats({ ...character, inventorConstruct: { runicRune: 'weapon:flaming', runicDamage: true } })!;
        const construct = getPrintCompanions(character, 'it').find(c => c.kind === 'construct')!;
        const text = (id: string) => construct.lines.find(l => l.id === id)?.text;
        expect(construct.stats.find(s => s.id === 'ac')!.text).toBe(String(normal.ac));
        expect(text('speed')).toBe('7,5 m, scalata 3 m (a muro: 0 m)');
        expect(text('antimagic')).toContain(`Contro gli incantesimi: CA ${normal.ac + 2}`);
        expect(text('wall')).toContain(`CA ${normal.ac - 4}`);
        expect(text('rune')).toBe('Infuocata');
        expect(construct.strikes[0].damage).toContain('+ 1d6 fuoco');
        expect(text('resistances')).toBe("Resistenza 5 a tutti i danni (tranne l'adamantio)");
        expect(construct.abilities.map(a => a.name)).toEqual(['Costruzione Antimagica', 'Arti da Scalata', 'Rivestimento Resistente', 'Chiave di Volta Runica', 'Configurazione a Muro']);
        expect(construct.abilities[1].text).toContain('scalata');
    });

    it.each([
        ['it', '7,5 m (a torretta: 0 m, Immobilizzato; a muro: 0 m)'],
        ['en', '25 ft (as a turret: 0 ft, Immobilized; as a wall: 0 ft)'],
    ] as const)('costrutto con torretta e muro (%s): la riga Velocità dice tutte e due le forme, con le spunte spente o accese', (language, speed) => {
        const inventor = loadFixture('DCP12-inventore-lanciatore-L3.json');
        for (const wallMode of [false, true]) {
            const character = recalculateCharacter({
                ...inventor, level: 15, inventorConstruct: { wallMode },
                inventorModifications: [{ name: 'Projectile Launcher', level: 1 }, { name: 'Turret Configuration', level: 7 }, { name: 'Wall Configuration', level: 15 }],
            });
            expect(line(getPrintCompanions(character, language).find(c => c.kind === 'construct')!, 'speed')).toBe(speed);
        }
    });

    it('costrutto con una runa d\'armatura a situazione: la spunta accesa non cambia i numeri, il bonus ha la sua riga', () => {
        const inventor = loadFixture('DCP12-inventore-lanciatore-L3.json');
        const print = (runicRune: string, runicSituational: boolean) => getPrintCompanions(recalculateCharacter({
            ...inventor, level: 15,
            inventorConstruct: { runicRune, runicSituational },
            inventorModifications: [{ name: 'Antimagic Construction', level: 7 }, { name: 'Runic Keystone', level: 15 }],
        }), 'it').find(c => c.kind === 'construct')!;
        const stat = (card: ReturnType<typeof print>, id: string) => Number(card.stats.find(s => s.id === id)!.text);
        const magic = print('armor:antimagic', true);
        expect(magic.stats).toEqual(print('armor:antimagic', false).stats);
        const will = stat(magic, 'will');
        expect(line(magic, 'rune-situation')).toContain('Antimagia: contro gli effetti magici (bonus di status +1 ai tiri salvezza)');
        expect(line(magic, 'rune-situation')).toContain(`Volontà +${will + 1}`);
        // spells are magical effects: against them both bonuses apply
        expect(line(magic, 'antimagic')).toContain(`Volontà +${will + 3}`);
        const slick = print('armor:greaterSlick', true);
        const acrobatics = Number(line(slick, 'skills')!.match(/Acrobazia \+(\d+)/)![1]);
        expect(line(slick, 'rune-situation')).toContain(`Acrobazia +${acrobatics + 2}`);
        expect(line(slick, 'antimagic')).toContain(`Volontà +${will + 2}`);
    });

    it('costrutto dell\'Inventore (DCP1): numeri di calculateConstructStats, Colpi con il nome italiano', () => {
        const inventor = loadFixture('DCP1-inventore-costrutto-L3.json');
        const stats = calculateConstructStats(inventor)!;
        const construct = getPrintCompanions(inventor, 'it').find(c => c.kind === 'construct')!;
        expect(construct.name).toBe('Compagno costrutto');
        expect(construct.subtitle).toBe('prototipo · Medio');
        expect(construct.stats.map(s => `${s.label} ${s.text}`)).toEqual([
            `PF ${stats.hp}`, `CA ${stats.ac}`, `Percezione ${signed(stats.perception)}`,
            `Tempra ${signed(stats.saves.fortitude)}`, `Riflessi ${signed(stats.saves.reflex)}`, `Volontà ${signed(stats.saves.will)}`,
        ]);
        expect(stat(construct, 'hp')).toBe('34');
        expect(line(construct, 'speed')).toBe('7,5 m');
        expect(strike(construct, 'Schianto')).toMatchObject({ attack: '+8/+3/-2', damage: '1d8+3 contundente', traits: [] });
        expect(strike(construct, 'Lama')).toMatchObject({ attack: '+8/+4/+0', damage: '1d6+3 tagliente', traits: ['Agile', 'Accurata'] });
        expect(line(construct, 'skills')).toBe('Acrobazia +8, Atletica +8');
        expect(line(construct, 'senses')).toBe('vista precisa, udito impreciso, tatto vago');
        const en = getPrintCompanions(inventor, 'en').find(c => c.kind === 'construct')!;
        expect(en.name).toBe('Construct companion');
        expect(strike(en, 'Slam').damage).toBe('1d8+3 bludgeoning');
    });

    const summonOf = (hp: { current: number; max: number }): Pet => {
        const monster = {
            ...createGMMonster(), id: 'db:test-wolf', name: 'Test Wolf', level: 1, ac: 15, hp: hp.max, perception: 7, fortitude: 8, reflex: 9, will: 5,
            speeds: '35 ft, swim 20 ft', size: 'medium' as const,
            attacks: [{ name: 'Jaws', bonus: 9, damage: '1d6+2 piercing plus Knockdown', traits: 'agile' }],
            actions: [{ name: 'Pack Attack', cost: 'passive' as const, text: 'Extra damage.' }, { name: 'Pounce', cost: 'one' as const, text: 'Stride and Strike.' }],
        };
        const pet = createSummonedPet(monster, { creatureId: 'test-wolf', sourceKind: 'manual', castRank: 1, now: 1, id: 'sum-1' });
        return { ...pet, data: { ...pet.data, hp } } as Pet;
    };

    it('evocazione con incantesimi annotati: la nota esce in italiano («solo su sé stesso»)', () => {
        const base = loadFixture('G-chierico-L5.json');
        const pet = summonOf({ current: 15, max: 15 });
        const data = pet.data as { statblock: ReturnType<typeof createGMMonster> };
        data.statblock = {
            ...data.statblock,
            spellcasting: [{ tradition: 'arcane', kind: 'innate', dc: 17, groups: [{ rank: 2, kind: 'rank', spells: [{ name: 'Invisibility', note: 'Self Only' }] }] }],
        };
        const summon = getPrintCompanions({ ...base, pets: [pet] }, 'it').find(c => c.kind === 'summon')!;
        const spells = summon.lines.find(l => l.id === 'spells-0')!;
        expect(spells.text).toContain('(solo su sé stesso)');
    });

    it('evocazione attiva: numeri dello statblock salvato, PF dell\'evocazione, Colpi e capacità con il costo', () => {
        const base = loadFixture('G-chierico-L5.json');
        const caster: Character = { ...base, pets: [summonOf({ current: 12, max: 15 })] };
        const summon = getPrintCompanions(caster, 'en')[0];
        expect(summon).toMatchObject({ kind: 'summon', name: 'Test Wolf' });
        expect(summon.subtitle).toBe('Level 1 · Rank 1');
        expect(summon.stats.map(s => `${s.label} ${s.text}`)).toEqual(['HP 15', 'AC 15', 'Perception +7', 'Fortitude +8', 'Reflex +9', 'Will +5']);
        expect(line(summon, 'speed')).toBe('35 ft, swim 20 ft');
        expect(strike(summon, 'Jaws')).toMatchObject({ attack: '+9/+5/+1', damage: '1d6+2 piercing plus Knockdown', traits: ['Agile'] });
        expect(summon.abilities.map(a => [a.name, a.cost])).toEqual([['Pack Attack', ''], ['Pounce', '1']]);
        const it_ = getPrintCompanions(caster, 'it')[0];
        expect(it_.subtitle).toBe('Livello 1 · Grado 1');
        expect(line(it_, 'speed')).toBe('10,5 m, nuoto 6 m');
        expect(strike(it_, 'Fauci').damage).toMatch(/^1d6\+2 perforante/);
        expect(strike(it_, 'Fauci').traits).toEqual(['Agile']);
    });

    it('un\'evocazione bandita (0 PF) non si stampa', () => {
        const base = loadFixture('G-chierico-L5.json');
        expect(getPrintCompanions({ ...base, pets: [summonOf({ current: 0, max: 15 })] }, 'it')).toEqual([]);
    });
});

describe('stampa dei compagni: effetti e condizioni sui servitori', () => {
    it('CA e tiri salvezza stampati contano la condizione sul compagno, come la carta della scheda', () => {
        const druid = loadFixture('DCP6-druido-squalo-rinoceronte-L8.json');
        const before = getPrintCompanions(druid, 'it')[0];
        const frightened = getConditions().find(c => c.name === 'Frightened')!;
        const after = getPrintCompanions({ ...druid, minionStates: { [before.key]: { conditions: [{ id: frightened.id, value: 2 }] } } }, 'it')[0];
        expect(Number(stat(after, 'ac'))).toBe(Number(stat(before, 'ac')) - 2);
        expect(Number(stat(after, 'fortitude'))).toBe(Number(stat(before, 'fortitude')) - 2);
        // The paper says what the numbers count
        expect(line(after, 'effects')).toBe('Spaventato 2');
        expect(line(before, 'effects')).toBeUndefined();
    });

    it('le resistenze date da un effetto stanno nella riga delle resistenze, e la carta nomina l\'effetto', () => {
        const druid = loadFixture('DCP6-druido-squalo-rinoceronte-L8.json');
        const before = getPrintCompanions(druid, 'it')[0];
        const resist = { id: 'r', effectId: 'con2Hzt47JjpuUej', rank: 4, choices: { resistEnergyType: 'fire' } };
        const after = getPrintCompanions({ ...druid, minionStates: { [before.key]: { effects: [resist] } } }, 'it')[0];
        expect(line(after, 'resistances')).toBe('fuoco 10');
        expect(line(after, 'effects')).toBe('Resistere all\'Energia');
        expect(line(before, 'resistances')).toBeUndefined();
    });

    it.each([
        ['famiglio', 'D-strega-famiglio-L5.json', 'familiar'],
        ['costrutto', 'DCP1-inventore-costrutto-L3.json', 'construct'],
    ])('anche sul %s', (_name, fixture, kind) => {
        const pc = loadFixture(fixture);
        const card = (c: Character) => getPrintCompanions(c, 'it').find(p => p.kind === kind)!;
        const resist = { id: 'r', effectId: 'con2Hzt47JjpuUej', rank: 4, choices: { resistEnergyType: 'cold' } };
        const after = card({ ...pc, minionStates: { [card(pc).key]: { effects: [resist] } } });
        expect(line(after, 'resistances')).toContain('freddo 10');
    });
});

describe('stampa dei compagni: pagina e capienza', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('senza compagni la pagina non esiste', () => {
        const cleric = loadFixture('G-chierico-L5.json');
        expect(getPrintCompanions(cleric, 'it')).toEqual([]);
        expect(buildPrintPage5(cleric, 'it')).toBeNull();
    });

    it('DCP6: le tre carte entrano tutte, divise in due colonne che non superano l\'altezza della colonna', () => {
        const page = buildPrintPage5(loadFixture('DCP6-druido-squalo-rinoceronte-L8.json'), 'it')!;
        expect(page.hidden).toBe(0);
        expect(page.columns.flat().map(b => b.companion.name)).toEqual(['Squalo', 'Corno', 'Rollo']);
        expect(page.columns[0].length).toBeGreaterThan(0);
        expect(page.columns[1].length).toBeGreaterThan(0);
        for (const column of page.columns) {
            expect(column.reduce((sum, block) => sum + block.heightMm, 0)).toBeLessThanOrEqual(COMPANION_COL_MM);
        }
    });

    it('troppe carte: prima il testo delle capacità si accorcia fino a sparire, poi le carte in più diventano «+N altri»', () => {
        const druid = loadFixture('DCP6-druido-squalo-rinoceronte-L8.json');
        const three = getPrintCompanions(druid, 'it');
        const many = Array.from({ length: 6 }, (_, i) => three.map(c => ({ ...c, key: `${c.key}-${i}` }))).flat();
        const few = layoutCompanions(three);
        expect(few.textLines).toBeGreaterThan(0);
        const laid = layoutCompanions(many);
        expect(laid.textLines).toBe(0);
        expect(laid.hidden).toBeGreaterThan(0);
        expect(laid.columns.flat().length + laid.hidden).toBe(many.length);
        for (const column of laid.columns) {
            expect(column.reduce((sum, block) => sum + block.heightMm, 0)).toBeLessThanOrEqual(COMPANION_COL_MM);
            // il beneficio di supporto resta intero anche qui
            for (const block of column) expect(block.abilities.every(a => (a.full ? a.lines > 0 : a.lines === 0 && a.text === ''))).toBe(true);
        }
        // l'altezza di una carta cresce con le righe di testo delle capacità
        expect(companionBlockMm(three[1], 4)).toBeGreaterThan(companionBlockMm(three[1], 0));
    });
});
