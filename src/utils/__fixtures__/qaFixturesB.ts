/**
 * Fixture QA, sessione B «incantatori» (PG-10…PG-14 e PG-23 della lista QA, docs/report/sf2-qa-fixture.md).
 * Numeri di `check`: calcolati a mano dalle regole o presi dai report (gradi degli incantesimi: sf2-gradi-ael; Magia del Sangue: sf2-magia-sangue).
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaFeatIs, qaSpellId } from './qaFixtureBuilder';
import { getSpellMasteryChoices } from '../wizardSpellbook';
import { getKnownBloodMagicEffects } from '../sorcererBloodMagicEffects';
import { getSpellBaseProficiency } from '../spellSources';
import { getDeities } from '../../data/deities';
import { getSpellById } from '../../data/pf2e-loader';
import { characterHasAnySpells } from '../spellcastingInitializer';

const learned = (names: Array<[string, number]>) => ({
    wizardSpellbook: { spells: names.map(([n, rank]) => ({ spellId: qaSpellId(n), rank, source: 'learned' as const })) },
});

export const QA_SPECS_B: QaSpec[] = [
    {
        file: 'Q10-mago-maestria-evocazioni-L20', no: 10, name: 'Mago QA L20', cls: 'Wizard', level: 20, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'PG-10: Maestria negli Incantesimi (4 gradi), libro con piu\' gradi, Evoca Animale/Fatato/Non Morto preparati in piu\' slot, Cleric Dedication',
        feats: [
            { feat: 'Spell Mastery', choices: ['spell:Fireball', 'spell:Dimensional Steps', 'spell:Wall of Force', 'spell:Chain Lightning'] },
            { feat: 'Cleric Dedication' },
        ],
        spells: {
            prepared: {
                1: ['Summon Animal', 'Summon Animal', 'Summon Undead'], 2: ['Summon Animal', 'Summon Animal', 'Summon Fey'], 3: ['Summon Animal', 'Fireball'],
                5: ['Summon Animal', 'Summon Animal'],
            },
        },
        patch: () => learned([['Summon Animal', 1], ['Summon Undead', 1], ['Summon Fey', 1], ['Fireball', 3], ['Dimensional Steps', 4], ['Wall of Force', 5], ['Chain Lightning', 6], ['Force Barrage', 1], ['Disintegrate', 6]]),
        effective: ['Spell Mastery', 'Cleric Dedication'],
        check: c => {
            expect(getSpellMasteryChoices(c)).toHaveLength(4); // «Select any four spells … each of a different rank» (Player Core 1, Spell Mastery)
            expect(c.spellcasting?.spellcastingType).toBe('prepared');
            expect(c.level).toBe(20);
            // «Evoca…»: ogni rango deve avere preparati al massimo tanti incantesimi quanti slot (le voci in piu' rompono i ranghi offerti: qa-sf2-3 P5)
            for (const [rank, list] of Object.entries(c.spellcasting?.preparedSlots ?? {})) {
                expect(list.length, `grado ${rank}`).toBeLessThanOrEqual(c.spellcasting?.spellSlots?.[Number(rank)]?.max ?? 0);
            }
        },
    },
    {
        file: 'Q11-stregone-magia-sangue-L20', no: 11, name: 'Stregone QA L20', cls: 'Sorcerer', level: 20, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'Aesir',
        note: 'PG-11: Magia del Sangue: stirpe Aesir + Crossblooded (Undead) + i quattro talenti di effetto in piu\'',
        feats: [
            { feat: 'Propelling Sorcery' }, { feat: 'Crossblooded Evolution', choiceMap: { bloodline: 'undead' } }, { feat: 'Explosion of Power' },
            { feat: 'Terraforming Trickery' }, { feat: 'Reflect Harm' },
        ],
        effective: ['Propelling Sorcery', 'Crossblooded Evolution', 'Explosion of Power', 'Terraforming Trickery', 'Reflect Harm'],
        check: c => {
            // sf2-magia-sangue: stirpe primaria, secondaria (Crossblooded) e i quattro effetti da talento, in quest'ordine
            expect(getKnownBloodMagicEffects(c).map(e => e.key)).toEqual(['bloodline_aesir', 'bloodline_undead', 'propelling-sorcery', 'explosion-of-power', 'terraforming-trickery', 'reflect-harm']);
            expect(c.spellcasting?.spellcastingType).toBe('spontaneous');
        },
    },
    {
        file: 'Q12-bardo-composizioni-L20', no: 12, name: 'Bardo QA L20', cls: 'Bard', level: 20, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'muse_enigma',
        note: 'PG-12: Esoteric Polymath, Versatile Signature, Lingering Composition, Studious Capacity (L16), Deep Lore (L18)',
        feats: [{ feat: 'Lingering Composition' }, { feat: 'Esoteric Polymath' }, { feat: 'Versatile Signature' }, { feat: 'Studious Capacity' }, { feat: 'Deep Lore' }],
        spells: { known: ['Heal', 'Bless', 'Fireball'] },
        effective: ['Lingering Composition', 'Esoteric Polymath', 'Versatile Signature', 'Studious Capacity', 'Deep Lore'],
        check: c => { expect(c.spellcasting?.spellcastingType).toBe('spontaneous'); expect(c.classKeyAbility).toBe('cha'); },
    },
    {
        file: 'Q13-chierico-fonte-divina-L12', no: 13, name: 'Chierico QA L12', cls: 'Cleric', level: 12, classKey: 'wis', specialization: 'doctrine_cloistered',
        note: 'PG-13: Fonte divina, Versatile Font, Healing Hands, Divine Infusion, Cast Down, Domain Focus; Ebb and Flow preso a L14 (inattivo a L12)',
        feats: [
            { feat: 'Healing Hands' }, { feat: 'Versatile Font' }, { feat: 'Divine Infusion' }, { feat: 'Cast Down' }, { feat: 'Domain Focus' },
            { feat: 'Ebb and Flow', level: 14 },
        ],
        spells: { prepared: { 1: ['Heal'], 2: ['Heal'], 3: ['Heal'] } },
        // Domain Initiate della dottrina di clausura con il dominio scelto (guarigione, di Sarenrae): la Riserva e' quella vera
        patch: c => ({
            deityId: getDeities().find(d => d.name === 'Sarenrae')?.id,
            feats: c.feats.some(f => f.grantedBy === 'doctrine:cloistered')
                ? c.feats.map(f => f.grantedBy === 'doctrine:cloistered' ? { ...f, choices: ['healing'] } : f)
                : [...c.feats, { featId: 'domain-initiate', level: 1, source: 'bonus' as const, slotType: 'class' as const, grantedBy: 'doctrine:cloistered', choices: ['healing'] }],
        }),
        effective: ['Healing Hands', 'Versatile Font', 'Divine Infusion', 'Cast Down', 'Domain Focus'],
        inactive: ['Ebb and Flow'],
        check: c => { expect(c.spellcasting?.spellcastingType).toBe('prepared'); expect(c.deityId).toBeTruthy(); },
    },
    {
        file: 'Q14-strega-calderone-L20', no: 14, name: 'Strega QA L20', cls: 'Witch', level: 20, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'], specialization: 'spinner-of-threads',
        note: 'PG-14: Cauldron, Double Double (due copie), Hex Master, Cackle, Basic Lesson',
        feats: [{ feat: 'Cauldron' }, { feat: 'Cackle' }, { feat: 'Basic Lesson' }, { feat: 'Double, Double' }, { feat: 'Double, Double' }, { feat: 'Hex Master' }],
        effective: ['Cauldron', 'Cackle', 'Basic Lesson', 'Double, Double', 'Hex Master'],
        check: c => { expect(c.feats.filter(f => qaFeatIs(f, 'Double, Double'))).toHaveLength(2); expect(c.spellcasting?.spellcastingType).toBe('prepared'); },
    },
    {
        file: 'Q23a-guerriero-gradi-ael-L14', no: 23, name: 'Gradi QA L14', cls: 'Fighter', level: 14, freeArchetype: true,
        note: 'PG-23 (Reclaimant Plea su un Guerriero senza incantesimi divini propri: scelta di prova per avere la tab Incantesimi con gli innati): Campfire Chronicler Dedication + Listener\'s Boon + The Dead Tell Tales (2 talenti prima della Dedizione successiva), poi Knight Reclaimant Dedication (livello 6) + due Reclaimant Plea; Fey Influence (Anteater, stirpe 5) + Fey Ascension (stirpe 9)',
        feats: [
            { feat: 'Campfire Chronicler Dedication', level: 2 }, { feat: "Listener's Boon", level: 4 }, { feat: 'The Dead Tell Tales', slot: 'archetype', level: 4 },
            // le scelte di Supplica sono fatte (spell1 = id Foundry dell'incantesimo, elenco della description: 1a copia Air Walk, 2a Planar Tether), cosi' la tab Incantesimi c'e'
            { feat: 'Knight Reclaimant Dedication', level: 6 }, { feat: 'Reclaimant Plea', level: 12, choiceMap: { spell1: 'b5sGjGlBf58f8jn0' } }, { feat: 'Reclaimant Plea', level: 14, choiceMap: { spell1: 'ksLCg62cLOojw3gN' } },
            { feat: 'Fey Influence', slot: 'ancestry', level: 5, choices: [JSON.stringify({ creature: 'anteater', spell: 'grim-tendrils' })] }, { feat: 'Fey Ascension', slot: 'ancestry', level: 9 },
        ],
        effective: ['Knight Reclaimant Dedication', 'Reclaimant Plea', 'Campfire Chronicler Dedication', "Listener's Boon", 'The Dead Tell Tales', 'Fey Influence', 'Fey Ascension'],
        // sf2-gradi-ael: due Reclaimant Plea al 14° = esperto (la statistica unica e' il massimo tra le fonti)
        check: c => {
            expect(getSpellBaseProficiency(c)).toBe('expert');
            // la funzione che fa comparire la tab Incantesimi (spellcastingInitializer.ts) e gli incantesimi innati delle due Suppliche
            expect(characterHasAnySpells(c), 'la tab Incantesimi c\'e\'').toBe(true);
            const plea = (c.spellcasting?.innateSpells ?? []).map(s => getSpellById(s.spellId)?.name);
            expect(plea).toEqual(expect.arrayContaining(['Air Walk', 'Planar Tether']));
        },
    },
    {
        file: 'Q23b-guerriero-innati-focus-L14', no: 24, name: 'Innati QA L14', cls: 'Fighter', level: 14, freeArchetype: true,
        note: 'PG-23: Dedizioni regolari (2 talenti dell\'archetipo prima della successiva, slot di classe + slot d\'archetipo): Cultivator Dedication (2) + Immortal Lightness + Lotus Above the Wind; Knight Reclaimant Dedication (8, livello 6) + Invoke the Crimson Oath + Hilt Hammer + Crimson Oath Devotion (14); Blessed One Dedication (12) + Blessed Sacrifice; Efreeti Magic (stirpe 9) con il lignaggio versatile Naari',
        feats: [
            { feat: 'Efreeti Magic', slot: 'ancestry', level: 9 },
            { feat: 'Cultivator Dedication', level: 2 }, { feat: 'Immortal Lightness', level: 4 }, { feat: 'Lotus Above the Wind', level: 6 },
            { feat: 'Knight Reclaimant Dedication', level: 8 }, { feat: 'Invoke the Crimson Oath', slot: 'archetype', level: 8 }, { feat: 'Hilt Hammer', slot: 'archetype', level: 10 },
            { feat: 'Blessed One Dedication', level: 12 }, { feat: 'Blessed Sacrifice', slot: 'archetype', level: 12 },
            { feat: 'Crimson Oath Devotion', level: 14 },
        ],
        patch: () => ({ heritageId: 'Svk2CHwvurK1QQhD' }), // Naari (retaggio versatile: Efreeti Magic lo richiede)
        effective: ['Efreeti Magic', 'Cultivator Dedication', 'Immortal Lightness', 'Lotus Above the Wind', 'Knight Reclaimant Dedication', 'Invoke the Crimson Oath', 'Hilt Hammer', 'Blessed One Dedication', 'Blessed Sacrifice', 'Crimson Oath Devotion'],
        check: c => { expect(getSpellBaseProficiency(c)).toBeDefined(); expect(c.feats.map(f => f.featId)).toContain('efreeti-magic'); expect(c.heritageId).toBe('Svk2CHwvurK1QQhD'); },
    },
];
