/**
 * Fixture QA, sessione C «classi, forme, gittata» (PG-08, 09, 15…20 della lista QA, docs/report/sf2-qa-fixture.md).
 * Cinetista e Automa derivano dai file di Taren (`base`): classe, ascendenza e scelte del piano restano, si aggiungono i talenti e gli oggetti.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { buildQaFixture, qaFeatIs } from './qaFixtureBuilder';
import { getAC } from '../sheetStats';
import { wearsInnovationArmor } from '../classFeatureChoices';
import { hasActiveHeavyConstruction } from '../inventorArmor';
import { getUnfitModification } from '../inventorModificationSlots';
import { getBodyIkons, getUsableIkonIds, getWeaponIkons, getWornIkons } from '../exemplarIkons';
import { getBattleFormFamilyOptions, hasBattleFormTab } from '../battleFormTab';
import { hasUntamedForm, getAvailableWildShapeForms } from '../druidWildShape';
import { chooseCompanionType, resolveCompanion } from '../animalCompanion';

type C = Parameters<NonNullable<QaSpec['check']>>[0];
const item = (c: C, name: string) => c.equipment.find(i => i.name === name);

const Q08: QaSpec = {
        file: 'Q08-cinetista-body-of-air-L14', no: 8, name: 'Cinetista QA L14', cls: 'Kineticist', level: 14, base: 'taren-L8.json',
        note: 'PG-08 / P4b: Body of Air (L14) con Breastplate +1 equipaggiata, Safe Elements (L4); derivato da Taren L8',
        removeFeats: ['body-of-air'], // la base lo ha preso a livello 17 (giunzione): qui a 14, il minimo del talento, cosi' e' effettivo a L14
        feats: [{ feat: 'Body of Air', slot: 'impulse', level: 14 }], // Safe Elements (L14) e' gia' nella base
        items: [{ name: 'Breastplate', kind: 'armor', equip: true, runes: { potencyRune: 1 } }],
        // F-16: bonus e Des max dell'armatura (`armorClass`) li scrive `equipAndInvestArmor`, la funzione dell'app (la base era quella della Padded Armor)
        effective: ['Body of Air', 'Safe Elements'],
        check: c => {
            expect(c.level).toBe(14);
            expect(c.armorClass.acBonus).toBe(4); // Corazza di piastre... Breastplate: +4, Des max +1
            expect(c.armorClass.dexCap).toBe(1);
            expect(c.equippedArmor).toBe(item(c, 'Breastplate')?.id);
            // la runa di potenza +1 alza di 1 il bonus d'oggetto della CA rispetto alla stessa scheda senza runa (C-06: Body of Air lo sopprime)
            const without = buildQaFixture({ ...Q08, items: [{ name: 'Breastplate', kind: 'armor', equip: true }] });
            expect(getAC(c, {} as never) - getAC(without, {} as never)).toBe(1);
        },
};

export const QA_SPECS_C: QaSpec[] = [
    Q08,
    {
        file: 'Q09-automa-augmentation-L17', no: 9, name: 'Automa QA L17', cls: 'Kineticist', level: 17, base: 'automa-L10.json',
        note: 'PG-09: Automa L17 con Magical Resistance + Lesser Augmentation (sotto-scelta) e Greater Augmentation; Arcane Propulsion e Automaton Lore dalla base',
        // gli slot di stirpe 9 e 17 della base erano occupati da Cloud Gazer e Heroic Presence: si tolgono per mettere i due Augmentation (nessuno slot con due talenti)
        removeFeats: ['cloud-gazer', 'heroic-presence'],
        feats: [
            { feat: 'Magical Resistance', slot: 'ancestry', level: 5 },
            { feat: 'Lesser Augmentation', slot: 'ancestry', level: 9, choices: ['magical-resistance', '', 'increase'] },
            { feat: 'Greater Augmentation', slot: 'ancestry', level: 17, choices: ['arcane-propulsion'] },
        ],
        effective: ['Magical Resistance', 'Lesser Augmentation', 'Greater Augmentation', 'Arcane Propulsion'],
        check: c => { expect(c.level).toBe(17); expect(c.feats.find(f => qaFeatIs(f, 'Lesser Augmentation'))?.choices?.[0]).toBe('magical-resistance'); },
    },
    {
        file: 'Q15-animista-forest-heart-L16', no: 15, name: 'Animista QA L16', cls: 'Animist', level: 16, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'],
        note: 'PG-15: Apparition\'s Enhancement (L4), Forest\'s Heart (L16) con Fasciature dei Colpi Possenti greater striking',
        feats: [{ feat: "Apparition's Enhancement" }, { feat: "Forest's Heart" }],
        items: [{ name: 'Handwraps of Mighty Blows', kind: 'gear', equip: true, runes: { potencyRune: 2, strikingRune: 'greaterStriking' } }],
        // apparizioni legate con la principale scelta: la Riserva e' quella vera (incantesimo del vaso)
        patch: { animistApparitions: { boundApparitions: ['crafter-in-the-vault', 'impostor-in-hidden-places'], primaryApparition: 'crafter-in-the-vault' } },
        effective: ["Apparition's Enhancement", "Forest's Heart"],
        check: c => { expect(c.level).toBe(16); expect(item(c, 'Handwraps of Mighty Blows')?.invested).toBe(true); },
    },
    {
        file: 'Q262-animista-contrasti-L20', no: 651, name: 'Animista Contrasti QA L20', cls: 'Animist', level: 20, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'],
        note: 'QA n262 (contrasti della finestra): Spirit Familiar, Relinquish Control ed Eternal Guide accendono i riquadri della linguetta Pratica che Q15 non disegna',
        feats: [{ feat: 'Spirit Familiar (Animist)' }, { feat: 'Relinquish Control' }, { feat: 'Eternal Guide' }],
        effective: ['Spirit Familiar (Animist)', 'Relinquish Control', 'Eternal Guide'],
        check: c => { expect(c.level).toBe(20); },
    },
    {
        file: 'Q16-druido-forme-ordini-L12', no: 16, name: 'Druido QA L12', cls: 'Druid', level: 12, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'], specialization: 'Untamed Order',
        note: 'PG-16: ordine SELVATICO (Untamed Order: concede Untamed Form, quindi Insect Shape ha effetto), Fire Lung, Shore Step, Insect Shape, Order Explorer (talento), Leshy Familiar; 16-03…05: Animal Form (grado 2) e Insect Form (grado 3) PREPARATI, cosi\' la tab Forma elenca le famiglie «Animal Form» e «Insect Form» anche da incantesimo',
        feats: [{ feat: 'Fire Lung' }, { feat: 'Shore Step' }, { feat: 'Order Explorer' }, { feat: 'Insect Shape' }, { feat: 'Leshy Familiar' }],
        spells: { prepared: { 2: ['Animal Form'], 3: ['Insect Form'] } },
        effective: ['Fire Lung', 'Shore Step', 'Order Explorer', 'Insect Shape', 'Leshy Familiar'],
        check: c => {
            expect(c.spellcasting?.spellcastingType).toBe('prepared'); expect(c.classKeyAbility).toBe('wis');
            // la funzione che alimenta la tab Forma (battleFormTab.ts): le due famiglie ci sono, da incantesimo, e non e' il ripiego «tutte»
            const options = getBattleFormFamilyOptions(c);
            expect(options.fallbackAll, 'una forma vera: la tab non ricade su «tutte le famiglie»').toBe(false);
            expect(options.families.map(f => f.family)).toEqual(expect.arrayContaining(['Animal Form', 'Insect Form']));
            expect(options.families.find(f => f.family === 'Insect Form')?.sources).toContain('spell');
            expect(hasBattleFormTab(c)).toBe(true);
            // l'ordine Selvatico concede Untamed Form: con Insect Shape le forme di Untamed Form sono disponibili (getAvailableWildShapeForms)
            expect(c.classSpecializationId).toBe('order_wild');
            expect(hasUntamedForm(c), 'Untamed Form concesso dall\'ordine Selvatico').toBe(true);
            expect(getAvailableWildShapeForms(c).length, 'forme di Untamed Form disponibili').toBeGreaterThan(0);
        },
    },
    {
        file: 'Q17a-alchimista-bombe-L12', no: 17, name: 'Alchimista QA L12', cls: 'Alchemist', level: 12, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'PG-17: Far Lobber, bombe, Ankylostar non qui (Runesmith)',
        feats: [{ feat: 'Far Lobber' }],
        // F-17: Mutagenista e Spada lunga +1 greater striking
        specialization: 'Mutagenist',
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1, runes: { potencyRune: 1, strikingRune: 'greaterStriking' } }],
        effective: ['Far Lobber'],
        check: c => { expect(c.classKeyAbility).toBe('int'); expect(c.classSpecializationId).toBe('tvdb1jkjl2bRZjSp'); },
    },
    {
        file: 'Q17b-inventore-modifiche-L10', no: 18, name: 'Inventore QA L10', cls: 'Inventor', level: 10, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'PG-17: Megaton Strike, Manifold Modifications (L8), Distracting Explosion (L10); Boost Modulation preso a L12 (inattivo a L10); arma innovazione: Spada lunga',
        feats: [{ feat: 'Megaton Strike' }, { feat: 'Manifold Modifications' }, { feat: 'Distracting Explosion' }, { feat: 'Boost Modulation', level: 12 }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
        patch: c => ({ equipment: c.equipment.map(i => (i.name === 'Longsword' ? { ...i, innovation: 'weapon' as const } : i)) }),
        effective: ['Megaton Strike', 'Manifold Modifications', 'Distracting Explosion'],
        inactive: ['Boost Modulation'],
        check: c => { expect(item(c, 'Longsword')?.innovation).toBe('weapon'); },
    },
    {
        // N-01: Full Automation nei dati e' un talento di LIVELLO 20 (la lista dice 17): la fixture e' a L20, cosi' 17-05b/17-06 sono eseguibili
        file: 'Q17c-inventore-L20', no: 128, name: 'Inventore QA L20', cls: 'Inventor', level: 20, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], specialization: 'Armor Innovation',
        note: 'PG-17 / 17-05b, 17-06: Inventore L20 con Innovazione Armatura (Power Suit equipaggiata, modifica d\'armatura Muscular Exoskeleton); Offensive Boost e\' un privilegio di livello 9 (tipo di danno scelto in inventorWeaponChoices, sulla Spada lunga); Boost Modulation (L12), Full Automation (L20), Manifold Modifications, Megaton Strike, Distracting Explosion',
        feats: [{ feat: 'Megaton Strike' }, { feat: 'Manifold Modifications' }, { feat: 'Distracting Explosion' }, { feat: 'Boost Modulation' }, { feat: 'Full Automation' }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Power Suit', kind: 'armor', equip: true }], // l'armatura d'innovazione e' la Power Suit (una Breastplate non conta: wearsInnovationArmor)
        // Innovazione Armatura: la spada NON e' l'arma d'innovazione (`innovation: 'weapon'` e' solo dell'Innovazione Arma); Offensive Boost (privilegio, non modifica) agisce sull'arma scelta; la modifica iniziale e' d'armatura
        patch: () => ({
            inventorModifications: [{ name: 'Muscular Exoskeleton', level: 1 }],
            inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: 'Longsword', boostModulation: ['cold', 'electricity'] },
        }),
        effective: ['Megaton Strike', 'Manifold Modifications', 'Distracting Explosion', 'Boost Modulation', 'Full Automation'],
        check: c => {
            expect(c.level).toBe(20);
            expect(item(c, 'Longsword')?.innovation).toBeUndefined();
            expect(wearsInnovationArmor(c), 'indossa l\'armatura d\'innovazione (Power Suit)').toEqual({ worn: true, suit: 'power-suit' });
            expect(c.inventorModifications?.some(m => m.name === 'Muscular Exoskeleton')).toBe(true);
            expect(c.inventorModifications?.some(m => m.name === 'Offensive Boost'), 'Offensive Boost non e\' una modifica').toBe(false);
            expect(c.inventorWeaponChoices?.offensiveBoost).toBe('fire');
        },
    },
    {
        // 17-07: Heavy Construction (modifica d'armatura «breakthrough») salvata nello slot di Manifold Modifications, che dà solo una
        // modifica INIZIALE: non valida, resta salvata e non ha effetto né a L8 né a L10
        file: 'Q17d-inventore-heavy-construction-L8', no: 152, name: 'Inventore Heavy QA L8', cls: 'Inventor', level: 8, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], specialization: 'Armor Innovation',
        note: '17-07: Inventore L8 con Innovazione Armatura (Power Suit), Manifold Modifications a L10 e Heavy Construction nel suo slot (modifica non valida lì: nessun effetto; a L10 la finestra lo scrive)',
        feats: [{ feat: 'Manifold Modifications', level: 10 }],
        items: [{ name: 'Power Suit', kind: 'armor', equip: true }],
        // la modifica «di livello 8» sta nello slot di Manifold Modifications: `getActiveWeaponModifications` la conta solo se la voce del talento e' effettiva (inventorWeapon.ts)
        patch: () => ({ inventorModifications: [{ name: 'Heavy Construction', level: 8 }] }),
        inactive: ['Manifold Modifications'],
        check: c => {
            expect(wearsInnovationArmor(c)).toEqual({ worn: true, suit: 'power-suit' });
            expect(hasActiveHeavyConstruction(c), 'a L8 (talento preso a L10, inattivo) Heavy Construction non e\' attiva').toBe(false);
            expect(hasActiveHeavyConstruction({ ...c, level: 10 }), 'a L10 lo slot e\' aperto, ma vuole una modifica iniziale').toBe(false);
            expect(getUnfitModification({ ...c, level: 10 }, 8), 'a L10 e\' segnata non valida').toBe('Heavy Construction');
            expect(c.inventorModifications, 'resta salvata').toEqual([{ name: 'Heavy Construction', level: 8 }]);
        },
    },
    {
        file: 'Q18-ranger-gittata-L8', no: 19, name: 'Ranger QA L8', cls: 'Ranger', level: 8, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'], specialization: 'Precision',
        note: 'PG-18: arco, balestra, pistola, pugnale; Hunter\'s Aim, Far Shot; Double Prey preso a L12 (inattivo a L8); Gunslinger Dedication + Triangulate; Vantaggio del Cacciatore Precisione GIA\' scelto e Animal Companion (Ranger) con un Lupo giovane (18-10, 18-11, 18-14, 18-15, D-10)',
        feats: [{ feat: "Hunter's Aim" }, { feat: 'Far Shot' }, { feat: 'Double Prey', level: 12 }, { feat: 'Gunslinger Dedication', slot: 'archetype', level: 2 }, { feat: 'Triangulate', customSlot: true, slot: 'archetype', level: 4 }, { feat: 'Animal Companion (Ranger)' }],
        // il compagno come lo sceglie l'app (chooseCompanionType: tipo corrente, PF dai dati): un id vecchio verrebbe riscritto dal caricamento e il file non sarebbe assestato
        patch: c => chooseCompanionType(c, 'ranger', 'wolf'),
        freeArchetype: true,
        // F-15: al massimo 2 mani impugnate: qui l'arco corto; Balestra e Pistola+Pugnale sono nelle varianti Q18b e Q18c (in fondo al file)
        // D-10: un incantesimo con TIRO PER COLPIRE (Ray of Frost, trucchetto) da un oggetto personalizzato (come Q10o), perche' il Ranger non ha incantesimi propri
        items: [{ name: 'Shortbow', kind: 'weapon', hands: 2 }, { name: 'Crossbow', kind: 'weapon' }, { name: 'Flintlock Pistol', kind: 'weapon' }, { name: 'Dagger', kind: 'weapon' },
            { name: 'Anello QA Raggio di Gelo', kind: 'custom', grants: [{ spell: 'Ray of Frost', rank: 1, frequency: 'at-will', tradition: 'arcane' }] }],
        effective: ["Hunter's Aim", 'Far Shot', 'Gunslinger Dedication', 'Triangulate', 'Animal Companion (Ranger)'],
        inactive: ['Double Prey'],
        check: c => {
            expect(c.level).toBe(8); expect(item(c, 'Shortbow')?.wielded).toEqual({ hands: 2 });
            // il Vantaggio scelto (la scheda non chiede piu' «scelta richiesta») e il compagno risolto dalla funzione dell'app (scheda Pet)
            expect(c.classSpecializationId).toBe('edge_precision');
            expect(c.rangerCompanion?.companionTypeId).toBe('wolf');
            expect(resolveCompanion(c, 'ranger'), 'il compagno si risolve (tipo noto, talento effettivo)').toBeDefined();
            // D-10: l'incantesimo con tiro per colpire arriva dall'oggetto (innato da oggetto)
            expect((c.spellcasting?.innateSpells ?? []).some(s => s.source === 'Anello QA Raggio di Gelo'), 'Ray of Frost dall\'anello').toBe(true);
        },
    },
    {
        file: 'Q19a-spadaccino-panache-L16', no: 20, name: 'Spadaccino QA L16', cls: 'Swashbuckler', level: 16, classKey: 'dex', boosts: ['dex', 'cha', 'con', 'wis'],
        note: 'PG-19: Derring-Do (10+), Felicitous Riposte (16), Elegant Buckler, Flying Blade, Tumble Behind; rapiera e buckler',
        feats: [{ feat: 'Elegant Buckler' }, { feat: 'Tumble Behind (Swashbuckler)' }, { feat: 'Flying Blade' }, { feat: 'Derring-Do' }, { feat: 'Felicitous Riposte' }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }, { name: 'Buckler', kind: 'shield', equip: true }, { name: 'Dagger', kind: 'weapon' }, { name: 'Dart', kind: 'weapon', quantity: 10 }],
        effective: ['Elegant Buckler', 'Flying Blade', 'Derring-Do', 'Felicitous Riposte'],
        check: c => { expect(c.classKeyAbility).toBe('dex'); expect(c.equippedShield).toBe(item(c, 'Buckler')?.id); },
    },
    {
        file: 'Q19b-investigatore-L9', no: 21, name: 'Investigatore QA L9', cls: 'Investigator', level: 9, base: 'utente-test1-investigator-L5.json',
        note: 'PG-19: Investigatore L9 (Pursue a Lead +2) con Detective\'s Readiness e Strategic Repose; derivato da Test 1',
        removeFeats: ['enchanting-shot', 'person-of-interest'], // gli slot di classe del 4° e dell'8° della base (Test 1) ospitano Person of Interest ed Enchanting Shot: vanno liberati per Detective's Readiness e Strategic Repose (nessuno slot con due talenti)
        feats: [{ feat: "Detective's Readiness" }, { feat: 'Strategic Repose', level: 8 }],
        effective: ["Detective's Readiness", 'Strategic Repose'],
        check: c => { expect(c.level).toBe(9); },
    },
    {
        file: 'Q20-esemplare-ikon-L10', no: 22, name: 'Esemplare QA L10', cls: 'Exemplar', level: 10, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
        note: 'PG-20: Esemplare L10 con Additional Ikon, Through the Needle\'s Eye, Hurl at the Horizon; 4 ikon GIA scelti (scintilla sul 4°: 20-05); a L9 (−1 livello) il 4° e\' bloccato, 4/3 (20-04)',
        // F-11: il nome vero e' «Hurl at the Horizon» (nella lista «Hurl Through the Horizon» non esiste); 4 ikon salvati, la scintilla sul 4°
        feats: [{ feat: "Through the Needle's Eye" }, { feat: 'Additional Ikon', level: 10 }, { feat: 'Hurl at the Horizon' }], // Additional Ikon e' di livello 8: preso a 10 come nelle righe 20-04/05
        patch: () => {
            const ids = [getWeaponIkons()[0].id, getBodyIkons()[0].id, getBodyIkons()[1].id, getWornIkons()[0].id];
            return { exemplarIkons: { selectedIkons: ids, activeIkon: ids[3], dailyChoices: {} } };
        },
        effective: ["Through the Needle's Eye", 'Additional Ikon', 'Hurl at the Horizon'],
        check: c => {
            expect(c.level).toBe(10); expect(c.classKeyAbility).toBe('str');
            expect(c.exemplarIkons?.selectedIkons).toHaveLength(4);
            expect(c.exemplarIkons?.activeIkon).toBe(c.exemplarIkons?.selectedIkons[3]); // 20-05: scintilla sul 4° (valida perche' Additional Ikon e' al livello 10)
            expect(getUsableIkonIds(c)).toHaveLength(4); // a L9 (−1 livello) il 4° diventa non utilizzabile: 4/3 (20-04)
        },
    },
];

// F-15: varianti del Ranger con le altre armi impugnate (al massimo 2 mani per variante)
const Q18 = QA_SPECS_C.find(s => s.file.startsWith('Q18-'))!;
QA_SPECS_C.push(
    {
        ...Q18, file: 'Q18b-ranger-balestra-L8', no: 149, name: 'Ranger Balestra QA L8',
        note: 'PG-18 (variante): come Q18 ma con la Balestra impugnata a due mani (l\'arco corto resta nell\'inventario)',
        items: [{ name: 'Shortbow', kind: 'weapon' }, { name: 'Crossbow', kind: 'weapon', hands: 2 }, { name: 'Flintlock Pistol', kind: 'weapon' }, { name: 'Dagger', kind: 'weapon' }],
        check: c => { expect(item(c, 'Crossbow')?.wielded).toEqual({ hands: 2 }); },
    },
    {
        ...Q18, file: 'Q18c-ranger-pistola-pugnale-L8', no: 150, name: 'Ranger Pistola QA L8',
        note: 'PG-18 (variante): come Q18 ma con la Pistola a pietra focaia e il Pugnale impugnati (1 mano ciascuno)',
        items: [{ name: 'Shortbow', kind: 'weapon' }, { name: 'Crossbow', kind: 'weapon' }, { name: 'Flintlock Pistol', kind: 'weapon', hands: 1 }, { name: 'Dagger', kind: 'weapon', hands: 1 }],
        check: c => { expect(item(c, 'Flintlock Pistol')?.wielded).toEqual({ hands: 1 }); expect(item(c, 'Dagger')?.wielded).toEqual({ hands: 1 }); },
    },
);
