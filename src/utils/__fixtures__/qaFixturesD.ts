/**
 * Fixture QA, sessione D «stirpi e famiglie» (PG-21, PG-22 e le famiglie FA e LV della lista QA, docs/report/sf2-qa-fixture.md).
 *  - FA: talenti d'archetipo a mano nello slot 'archetype' con Archetipo Gratuito SPENTO (inattivi come salvati, attivi se si accende la variante).
 *  - LV: talenti presi a un livello SOPRA quello della scheda (inattivi come salvati, attivi risalendo al livello del talento).
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import type { Character } from '../../types/character';
import { getShields } from '../../data/pf2e-loader';
import { getMagusStudyData } from '../magusSpellcasting';
import { getClassFeatureSupplementRules } from '../classFeatureChoices';
import { getHandsFreeCounts } from '../handsFree';
import { hasVersatileFont, getHealDiceSize } from '../clericDivineFont';
import { equipShieldFromInventory } from '../defenseEquip';
import { itemKey } from '../equipmentInstance';
import { getActiveFeats } from '../featSlotUsage';
import { getDeities, getDeityById } from '../../data/deities';
import { getFeatById } from '../../data/pf2e-loader';

type C = Parameters<NonNullable<QaSpec['check']>>[0];
const levelOf = (c: C, featId: string) => c.feats.find(f => f.featId === featId)?.level;

export const QA_SPECS_D: QaSpec[] = [
    // ---------------------------------------------------------------- PG-21 classi minori
    {
        file: 'Q21a-comandante-L5', no: 30, name: 'Comandante QA L5', cls: 'Commander', level: 5, classKey: 'int', boosts: ['int', 'cha', 'con', 'wis'],
        note: 'PG-21: Comandante L5 (tattiche IT, talenti per livello) con Shield Block preso a mano a livello 3',
        feats: [{ feat: 'Shield Block', slot: 'general', level: 3 }],
        effective: ['Shield Block'],
        check: c => { expect(c.level).toBe(5); expect(levelOf(c, 'shield-block')).toBe(3); },
    },
    {
        file: 'Q21b-taumaturgo-L17', no: 31, name: 'Taumaturgo QA L17', cls: 'Thaumaturge', level: 17, classKey: 'cha', boosts: ['cha', 'str', 'con', 'wis'],
        note: 'PG-21: Taumaturgo L17 con Talisman/Scroll Esoterica, Scudo con Shield Block; Intense Implement pianificato a L18 (inattivo a L17)',
        feats: [{ feat: 'Talisman Esoterica' }, { feat: 'Scroll Esoterica' }, { feat: 'Shield Block', slot: 'general' }, { feat: 'Intense Implement', level: 18 }],
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }],
        effective: ['Talisman Esoterica', 'Scroll Esoterica', 'Shield Block'],
        inactive: ['Intense Implement'],
        check: c => { expect(c.level).toBe(17); expect(levelOf(c, 'intense-implement')).toBe(18); },
    },
    {
        file: 'Q21c-oracolo-potere-dotato-L6', no: 32, name: 'Oracolo QA L6', cls: 'Oracle', level: 6, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'],
        note: 'PG-21: Oracolo L6 con Gifted Power (senza Advanced Revelation: tab Mistero con Avanzato/Maggiore bloccate)',
        feats: [{ feat: 'Gifted Power' }],
        effective: ['Gifted Power'],
        check: c => { expect(c.level).toBe(6); expect(c.feats.map(f => f.featId)).not.toContain('advanced-revelation'); },
    },
    {
        file: 'Q21d-psichico-L14', no: 33, name: 'Psichico QA L14', cls: 'Psychic', level: 14, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'PG-21: Psichico L14 con Signature Spell Expansion (>=10) e Deep Roots (>=14)',
        patch: { psychicSubconsciousMind: 'gathered-lore' },
        // F-10: il talento dello Psichico si chiama «Signature Spell Expansion (Psychic)» (slug `signature-spell-expansion-psychic`, `_id` C6BIHPqYiWM0wlvv); «Signature Spell Expansion» e' quello dello Stregone
        feats: [{ feat: 'Signature Spell Expansion (Psychic)' }, { feat: 'Deep Roots' }],
        effective: ['Signature Spell Expansion (Psychic)', 'Deep Roots'],
        check: c => { expect(c.level).toBe(14); },
    },
    // ---------------------------------------------------------------- PG-22 stirpi
    {
        file: 'Q22a-ratfolk-desert-rat-L5', no: 34, name: 'Ratfolk QA L5', cls: 'Fighter', level: 5, ancestry: 'Ratfolk', heritage: 'Desert Rat',
        note: 'PG-22: Ratfolk Desert Rat: Velocita\' 30 a mani libere, 25 con spada + scudo (non buckler) o arma a due mani',
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Greatsword', kind: 'weapon' }, { name: 'Steel Shield', kind: 'shield' }, { name: 'Buckler', kind: 'shield' }],
        check: c => { expect(c.ancestryId).toBeTruthy(); expect(c.heritageId).toBeTruthy(); expect(c.level).toBe(5); },
    },
    {
        // 22-11 (Magus Laughing Shadow): come Q22a ma Magus con lo Studio ibrido Laughing Shadow; la spada e' impugnata a una mano, scudo e spadone nello zaino
        file: 'Q22p-magus-laughing-shadow-L5', no: 218, name: 'Magus Laughing Shadow QA L5', cls: 'Magus', level: 5, classKey: 'str', boosts: ['str', 'dex', 'con', 'int'], ancestry: 'Ratfolk', heritage: 'Desert Rat', specialization: 'Laughing Shadow',
        note: '22-11: Magus Ratfolk Desert Rat con Laughing Shadow (Cascata Arcana 3/5/7 a bersaglio impreparato con una mano libera): spada d\'arme a una mano; Scudo d\'acciaio e Spadone nello zaino per provare spada + scudo e due mani',
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }, { name: 'Greatsword', kind: 'weapon' }, { name: 'Steel Shield', kind: 'shield' }],
        check: c => {
            expect(getMagusStudyData(c)?.slug, 'Studio ibrido').toBe('laughing-shadow');
            // la funzione che offre il bonus (classFeatureChoices.ts, regole della Cascata Arcana): c'e' la regola di Laughing Shadow, condizionata a «bersaglio impreparato» e a una mano libera
            const rule = getClassFeatureSupplementRules('arcane-cascade', c).find(r => r.slug === 'laughing-shadow-cascade-extra-damage');
            expect(rule, 'regola Laughing Shadow nella Cascata Arcana').toBeDefined();
            expect(Number(rule?.value), 'differenza 3/5/7 rispetto al danno base').toBeGreaterThan(0);
            expect(JSON.stringify(rule?.predicate)).toContain('target:condition:off-guard');
            expect(JSON.stringify(rule?.predicate)).toContain('hands-free:but-really');
            // la funzione che decide l'offerta (handsFree.ts: `hands-free:but-really`): spada sola = 1 mano libera; spada + scudo e spadone a due mani = 0
            const free = (x: Character) => getHandsFreeCounts(x).really;
            expect(free(c), 'spada sola').toBe(1);
            const shield = getShields().find(s => s.name === 'Steel Shield')!;
            const withShield = equipShieldFromInventory(c, shield, itemKey(c.equipment.find(i => i.name === 'Steel Shield')!));
            expect(free(withShield), 'spada + scudo').toBe(0);
            const twoHanded = { ...c, equipment: c.equipment.map(i => (i.name === 'Greatsword' ? { ...i, wielded: { hands: 2 as const } } : { ...i, wielded: undefined })) } as Character;
            expect(free(twoHanded), 'spadone a due mani').toBe(0);
            expect(free({ ...c, equipment: c.equipment.map(i => ({ ...i, wielded: undefined })) } as Character), 'mani vuote').toBe(2);
        },
    },
    {
        file: 'Q22b-goblin-razortooth-twitchy-L5', no: 35, name: 'Goblin QA L5', cls: 'Fighter', level: 5, ancestry: 'Goblin', heritage: 'Razortooth Goblin',
        note: 'PG-22: Goblin Razortooth con Fang Sharpener e Twitchy (Nervoso)',
        feats: [{ feat: 'Fang Sharpener', slot: 'ancestry' }, { feat: 'Twitchy', slot: 'ancestry' }],
        effective: ['Fang Sharpener', 'Twitchy'],
        check: c => { expect(c.level).toBe(5); },
    },
    {
        file: 'Q22c-ghoul-enzimi-L10', no: 36, name: 'Ghoul QA L10', cls: 'Fighter', level: 10, freeArchetype: true,
        note: 'PG-22: Dedizione del Ghoul + Feverish Enzymes (L6) + Glutton for Flesh (L10)',
        feats: [{ feat: 'Ghoul Dedication' }, { feat: 'Feverish Enzymes' }, { feat: 'Glutton for Flesh' }, { feat: 'Grave Strength' }], // F-08: Grave Strength = toggle «Ghoul sazio»
        effective: ['Ghoul Dedication', 'Feverish Enzymes', 'Glutton for Flesh', 'Grave Strength'],
        check: c => { expect(c.level).toBe(10); },
    },
    {
        file: 'Q22d-nano-protective-sheath-L5', no: 37, name: 'Nano QA L5', cls: 'Fighter', level: 5, ancestry: 'Dwarf', freeArchetype: true,
        note: 'PG-22: Nano con Clan\'s Edge e Protective Sheath; Scout Dedication per l\'iniziativa con Esplorare',
        feats: [{ feat: "Clan's Edge", slot: 'ancestry' }, { feat: 'Protective Sheath', slot: 'ancestry' }, { feat: 'Scout Dedication' }],
        // F-09: la spunta Guaina Protettiva compare solo con Parata attiva: arma con tratto Parata (Spada da Lato) impugnata
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }],
        effective: ["Clan's Edge", 'Protective Sheath', 'Scout Dedication'],
        check: c => { expect(c.level).toBe(5); expect(c.equipment.find(i => i.name === 'Rapier')?.wielded).toEqual({ hands: 1 }); },
    },
    {
        file: 'Q22e-elfo-antico-L1', no: 38, name: 'Elfo Antico QA L1', cls: 'Fighter', level: 1, ancestry: 'Elf', heritage: 'Ancient Elf',
        note: 'PG-22: Elfo Antico L1 (Int/Car 14): scegliere la Dedizione multiclasse di livello 2 dal picker del lignaggio',
        check: c => { expect(c.level).toBe(1); expect(c.heritageId).toBeTruthy(); },
    },
    {
        file: 'Q22f-umano-versatile-L1', no: 39, name: 'Umano Versatile QA L1', cls: 'Fighter', level: 1, ancestry: 'Human', heritage: 'Versatile Human',
        note: 'PG-22: Umano Versatile L1: il picker offre solo talenti generali di livello 1',
        check: c => { expect(c.level).toBe(1); expect(c.heritageId).toBeTruthy(); },
    },
    {
        file: 'Q22g-dragonet-soffio-L5', no: 51, name: 'Draghetto QA L5', cls: 'Fighter', level: 5, ancestry: 'Dragonet', heritage: 'Homing Drake',
        note: 'PG-22: Draghetto con eredita\' Drake Messaggero (Soffio del Draghetto); Inspira, Espira! da aggiungere a L5 se presente',
        // F-06: Soffio del Draghetto (L1) e Inspira, Espira! (L5; slug `inhale,-exhale!`, non `inhale-exhale`) negli slot di stirpe
        feats: [{ feat: 'Dragonet Breath', slot: 'ancestry', level: 1 }, { feat: 'Inhale, Exhale!', slot: 'ancestry', level: 5 }],
        effective: ['Dragonet Breath', 'Inhale, Exhale!'],
        check: c => { expect(c.level).toBe(5); expect(c.heritageId).toBeTruthy(); expect(c.feats.map(f => f.featId)).toContain('inhale,-exhale!'); },
    },
    {
        file: 'Q22h-minotauro-L9', no: 52, name: 'Minotauro QA L9', cls: 'Fighter', level: 9, ancestry: 'Minotaur', heritage: 'Roaming Minotaur',
        note: 'PG-22: Minotauro (Colpo Corna) con Carica Cornuta (Goring Charge, stirpe 9)',
        feats: [{ feat: 'Goring Charge', slot: 'ancestry', level: 9 }], // F-07
        effective: ['Goring Charge'],
        check: c => { expect(c.level).toBe(9); expect(c.feats.map(f => f.featId)).toContain('goring-charge'); },
    },
    {
        file: 'Q22i-tengu-L5', no: 53, name: 'Tengu QA L5', cls: 'Fighter', level: 5, ancestry: 'Tengu', heritage: 'Taloned Tengu',
        note: 'PG-22: Tengu (Colpo Becco)',
        check: c => { expect(c.level).toBe(5); },
    },
    {
        file: 'Q22j-lucertoloide-L5', no: 54, name: 'Lucertoloide QA L5', cls: 'Fighter', level: 5, ancestry: 'Lizardfolk', heritage: 'Cliffscale Lizardfolk',
        note: 'PG-22: Lucertoloide (Colpo Artiglio)',
        check: c => { expect(c.level).toBe(5); },
    },
    {
        file: 'Q22k-coboldo-strongjaw-L5', no: 55, name: 'Coboldo Strongjaw QA L5', cls: 'Fighter', level: 5, ancestry: 'Kobold', heritage: 'Strongjaw Kobold',
        note: 'PG-22: Coboldo Strongjaw (Colpo di fauci; nomi IT dei privilegi di stirpe); la variante senza Strongjaw e\' Q22l',
        check: c => { expect(c.level).toBe(5); },
    },
    {
        file: 'Q22l-coboldo-senza-strongjaw-L5', no: 56, name: 'Coboldo QA L5', cls: 'Fighter', level: 5, ancestry: 'Kobold', heritage: 'Caveclimber Kobold',
        note: 'PG-22: Coboldo senza Strongjaw: nessun Colpo di fauci',
        check: c => { expect(c.level).toBe(5); },
    },
    {
        file: 'Q22m-nagaji-incappucciato-L5', no: 57, name: 'Nagaji QA L5', cls: 'Fighter', level: 5, ancestry: 'Nagaji', heritage: 'Hooded Nagaji',
        note: 'PG-22: Nagaji Incappucciato (Sputo Velenoso a distanza, non Aculei)',
        check: c => { expect(c.level).toBe(5); },
    },
    {
        file: 'Q22n-hobgoblin-alchimia-L3', no: 58, name: 'Hobgoblin QA L3', cls: 'Fighter', level: 3, ancestry: 'Hobgoblin',
        note: 'PG-22: Hobgoblin con Alchemical Scholar (stirpe) + Munitions Crafter (classe): Svuota sull\'uno e poi sull\'altro',
        feats: [{ feat: 'Alchemical Scholar', slot: 'ancestry' }, { feat: 'Munitions Crafter' }],
        effective: ['Alchemical Scholar', 'Munitions Crafter'],
        check: c => { expect(c.level).toBe(3); },
    },
    {
        file: 'Q22o-werecreature-ghost-L12', no: 59, name: 'Mannaro QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        note: 'PG-22: Werecreature Dedication + Beastkin Resilience + Feral Senses; Ghost Dedication (modali Werecreature e Fantasma)',
        feats: [{ feat: 'Werecreature Dedication' }, { feat: 'Beastkin Resilience' }, { feat: 'Feral Senses' }, { feat: 'Ghost Dedication' }],
        effective: ['Werecreature Dedication', 'Beastkin Resilience', 'Feral Senses', 'Ghost Dedication'],
        check: c => { expect(c.level).toBe(12); },
    },
    // ---------------------------------------------------------------- FA: archetipo gratuito spento
    {
        file: 'QFA-01-guerriero-archetipi-spenti-L10', no: 40, name: 'Guerriero FA spento L10', cls: 'Fighter', level: 10, freeArchetype: false,
        note: 'FA-01/03/06/07/08/09: Disarming Stance, Agile Grace e Wizard Dedication nello slot archetipo con Archetipo Gratuito spento',
        feats: [
            { feat: 'Disarming Stance', slot: 'archetype', level: 6 }, { feat: 'Agile Grace', slot: 'archetype', level: 10 }, { feat: 'Wizard Dedication', slot: 'archetype', level: 2 },
            { feat: 'Rogue Dedication', level: 2 },
        ],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }],
        effective: ['Rogue Dedication'],
        inactive: ['Disarming Stance', 'Agile Grace', 'Wizard Dedication'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-02-cinetista-impulsi-spenti-L14', no: 41, name: 'Cinetista FA spento L14', cls: 'Kineticist', level: 14, base: 'taren-L8.json', freeArchetype: false,
        note: 'FA-13: Safe Elements e un IMPULSO (Whisper on the Wind) nello slot archetipo con Archetipo Gratuito spento: il modale Cineticista conta «Impulsi (N)» senza l\'impulso e (N+1) con FA acceso (Pacifying Infusion assente)',
        // la base ha gia' Safe Elements in uno slot di classe e TUTTI gli slot d'archetipo pari fino al 14° occupati: per spostare Safe Elements (14°) e mettere l'impulso (8°)
        // si tolgono Basic Trickery (14°, e Mobility che concede) ed Endemic Herbs (8°); Advanced Trickery (18°) e' sopra il livello della scheda e resta inattivo
        removeFeats: ['safe-elements', 'basic-trickery', 'mobility', 'endemic-herbs'],
        feats: [{ feat: 'Safe Elements', slot: 'archetype', level: 14 }, { feat: 'Whisper on the Wind', slot: 'archetype', level: 8 }],
        inactive: ['Safe Elements', 'Whisper on the Wind'],
        check: c => {
            expect(c.variantRules.freeArchetype).toBe(false);
            // stesso conteggio del modale (KineticistModal.tsx): talenti ATTIVI col tratto impulse
            const impulseCount = (x: typeof c) => getActiveFeats(x).filter(f => f.level <= x.level).map(f => getFeatById(f.featId)).filter(d => d?.traits.includes('impulse')).length;
            const on = { ...c, variantRules: { ...c.variantRules, freeArchetype: true } } as typeof c;
            expect(impulseCount(on), 'con FA acceso l\'impulso in slot archetipo si conta').toBe(impulseCount(c) + 1);
        },
    },
    {
        file: 'QFA-03-inventore-spenti-L12', no: 42, name: 'Inventore FA spento L12', cls: 'Inventor', level: 12, freeArchetype: false, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'FA-14/15: Megaton Strike, Boost Modulation (Inventore) nello slot archetipo con Archetipo Gratuito spento',
        feats: [{ feat: 'Megaton Strike', slot: 'archetype', level: 4 }, { feat: 'Boost Modulation', slot: 'archetype', level: 12 }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
        inactive: ['Megaton Strike', 'Boost Modulation'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-04-barbaro-alchimista-spenti-L8', no: 43, name: 'Barbaro FA spento L8', cls: 'Barbarian', level: 8, freeArchetype: false,
        note: 'FA-21/22: Raging Thrower (Barbaro) e Far Lobber (Alchimista) nello slot archetipo con Archetipo Gratuito spento',
        feats: [{ feat: 'Raging Thrower', slot: 'archetype', level: 2 }, { feat: 'Far Lobber', slot: 'archetype', level: 4 }],
        items: [{ name: 'Javelin', kind: 'weapon', hands: 1 }],
        inactive: ['Raging Thrower', 'Far Lobber'],
        check: c => { expect(c.variantRules.freeArchetype).toBe(false); },
    },
    {
        file: 'QFA-05-chierico-spenti-L12', no: 44, name: 'Chierico FA spento L12', cls: 'Cleric', level: 12, freeArchetype: false, classKey: 'wis', specialization: 'doctrine_cloistered',
        note: 'FA-17: Healing Hands, Deadly Simplicity, Versatile Font, Domain Focus nello slot archetipo con Archetipo Gratuito spento (Guarisci resta d8; il pannello del font non considera Versatile Font)',
        feats: [{ feat: 'Healing Hands', slot: 'archetype', level: 2 }, { feat: 'Domain Focus', slot: 'archetype', level: 12 }, { feat: 'Deadly Simplicity', slot: 'archetype', level: 4 }, { feat: 'Versatile Font', slot: 'archetype', level: 6 }],
        inactive: ['Healing Hands', 'Domain Focus', 'Deadly Simplicity', 'Versatile Font'],
        // Versatile Font richiede una divinita' che permette entrambi i font: Abadar (font `both`)
        patch: () => ({ deityId: getDeities().find(d => d.name === 'Abadar')?.id }),
        check: c => {
            expect(getDeityById(c.deityId ?? '')?.font, 'divinita\' con entrambi i font (prerequisito di Versatile Font)').toBe('both');
            expect(c.variantRules.freeArchetype).toBe(false);
            // le funzioni che leggono i pannelli del font (clericDivineFont.ts): con FA spento non li considerano (Guarisci resta d8), con FA acceso si (d10)
            const on = { ...c, variantRules: { ...c.variantRules, freeArchetype: true } } as Character;
            expect(hasVersatileFont(c)).toBe(false);
            expect(hasVersatileFont(on)).toBe(true);
            expect(getHealDiceSize(c)).toBe('d8');
            expect(getHealDiceSize(on)).toBe('d10');
        },
    },
    // ---------------------------------------------------------------- LV: talento sopra il livello
    {
        file: 'QLV-01-guardiano-L4', no: 45, name: 'Guardiano LV L4', cls: 'Guardian', level: 4, freeArchetype: false,
        note: 'LV-02: Shield Warfare preso a L6 su un Guardiano L4: il danno dello Scudo non sale finche\' non si e\' a L6',
        feats: [{ feat: 'Shield Warfare', level: 6 }],
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }],
        inactive: ['Shield Warfare'],
        check: c => { expect(c.level).toBe(4); expect(levelOf(c, 'shield-warfare')).toBe(6); },
    },
    {
        file: 'QLV-02-alchimista-L4', no: 46, name: 'Alchimista LV L4', cls: 'Alchemist', level: 4, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'LV-02: Pernicious Poison preso a L6 su un Alchimista L4: la voce non compare nel pannello veleni',
        feats: [{ feat: 'Pernicious Poison', level: 6 }],
        inactive: ['Pernicious Poison'],
        check: c => { expect(levelOf(c, 'pernicious-poison')).toBe(6); },
    },
    {
        file: 'QLV-03-chierico-L4', no: 47, name: 'Chierico LV L4', cls: 'Cleric', level: 4, classKey: 'wis', specialization: 'doctrine_cloistered',
        note: 'LV-02: Healing Hands preso a L6 su un Chierico L4: dadi d8 (non d10)',
        feats: [{ feat: 'Healing Hands', level: 6 }],
        inactive: ['Healing Hands'],
        check: c => { expect(levelOf(c, 'healing-hands')).toBe(6); },
    },
    {
        file: 'QLV-04-bardo-L4', no: 48, name: 'Bardo LV L4', cls: 'Bard', level: 4, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'muse_enigma',
        note: 'LV-03: Esoteric Polymath, Versatile Signature, Lingering Composition presi a L6 su un Bardo L4',
        feats: [{ feat: 'Esoteric Polymath', level: 6 }, { feat: 'Versatile Signature', level: 8 }, { feat: 'Lingering Composition', level: 10 }],
        inactive: ['Esoteric Polymath', 'Versatile Signature', 'Lingering Composition'],
        check: c => { expect(c.level).toBe(4); },
    },
    {
        file: 'QLV-05-ladro-L9', no: 49, name: 'Ladro LV L9', cls: 'Rogue', level: 9, classKey: 'dex', boosts: ['dex', 'str', 'con', 'int'],
        note: 'LV-04: Precise Debilitations e Dread Striker presi a L10 su un Ladro L9',
        feats: [{ feat: 'Precise Debilitations', level: 10 }, { feat: 'Dread Striker', level: 12 }],
        inactive: ['Precise Debilitations', 'Dread Striker'],
        check: c => { expect(c.level).toBe(9); },
    },
    {
        file: 'QLV-06-pistolero-L8', no: 50, name: 'Livelli LV L8', cls: 'Gunslinger', level: 8, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'],
        note: 'LV-06: Deadeye preso a L12 su un Pistolero L8; Agile Grace a L10 (archetipo non rilevante) non qui',
        feats: [{ feat: 'Deadeye', level: 12 }],
        // F-05: due pistole a pietra focaia impugnate (il secondo esemplare serve alla prova a L12), cosi' Deadeye ha un'arma da modificare
        items: [{ name: 'Flintlock Pistol', kind: 'weapon', hands: 1 }, { name: 'Flintlock Pistol', kind: 'weapon', hands: 1 }],
        inactive: ['Deadeye'],
        check: c => { expect(levelOf(c, 'deadeye')).toBe(12); expect(c.equipment.filter(i => i.name === 'Flintlock Pistol' && i.wielded)).toHaveLength(2); },
    },
    {
        file: 'QLV-17-spadaccino-fuori-livello-L5', no: 130, name: 'Spadaccino LV L5', cls: 'Swashbuckler', level: 5, classKey: 'dex', boosts: ['dex', 'cha', 'con', 'wis'],
        note: 'LV-06 (variante Spadaccino): Spada da Lato impugnata; Flamboyant Cruelty (L8) e Deadly Grace (L16) presi sopra il livello della scheda: inattivi finche\' non si sale',
        feats: [{ feat: 'Flamboyant Cruelty', level: 8 }, { feat: 'Deadly Grace', level: 16 }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }],
        inactive: ['Flamboyant Cruelty', 'Deadly Grace'],
        check: c => { expect(c.level).toBe(5); expect(levelOf(c, 'flamboyant-cruelty')).toBe(8); },
    },
    // ---------------------------------------------------------------- LV-01 (N-02): modale di classe con tab Talenti, un talento di classe a L4 e uno a L6 (inattivo a L5)
    {
        file: 'QLV-13-pistolero-L5', no: 131, name: 'Pistolero LV L5', cls: 'Gunslinger', level: 5, classKey: 'dex', boosts: ['dex', 'str', 'con', 'wis'],
        note: 'LV-01: Pistolero L5 con Alchemical Shot (L4, attivo) e Scatter Blast (L6, inattivo): tab Talenti del modale',
        feats: [{ feat: 'Alchemical Shot', level: 4 }, { feat: 'Scatter Blast', level: 6 }],
        items: [{ name: 'Flintlock Pistol', kind: 'weapon', hands: 1 }],
        effective: ['Alchemical Shot'], inactive: ['Scatter Blast'],
        check: c => { expect(levelOf(c, 'scatter-blast')).toBe(6); },
    },
    {
        file: 'QLV-14-inventore-L5', no: 132, name: 'Inventore LV L5', cls: 'Inventor', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'LV-01: Inventore L5 con Megaton Strike (L4, attivo) e Megavolt (L6, inattivo): tab Talenti del modale',
        feats: [{ feat: 'Megaton Strike', level: 4 }, { feat: 'Megavolt', level: 6 }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
        effective: ['Megaton Strike'], inactive: ['Megavolt'],
        check: c => { expect(levelOf(c, 'megavolt')).toBe(6); },
    },
    {
        file: 'QLV-15-evocatore-L5', no: 133, name: 'Evocatore LV L5', cls: 'Summoner', level: 5, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'],
        note: 'LV-01: Evocatore L5 con Tandem Movement (L4, attivo) e Eidolon\'s Wrath (L6, inattivo): tab Talenti del modale',
        feats: [{ feat: 'Tandem Movement', level: 4 }, { feat: "Eidolon's Wrath", level: 6 }],
        effective: ['Tandem Movement'], inactive: ["Eidolon's Wrath"],
        check: c => { expect(levelOf(c, "eidolon's-wrath")).toBe(6); /* lo slug conserva l'apostrofo */ },
    },
    {
        file: 'QLV-16-spadaccino-L5', no: 134, name: 'Spadaccino LV2 L5', cls: 'Swashbuckler', level: 5, classKey: 'dex', boosts: ['dex', 'cha', 'con', 'wis'],
        note: 'LV-01: Spadaccino L5 con Twirling Throw (L4, attivo) e Precise Finisher (L6, inattivo): tab Talenti del modale',
        feats: [{ feat: 'Twirling Throw', level: 4 }, { feat: 'Precise Finisher', level: 6 }],
        items: [{ name: 'Rapier', kind: 'weapon', hands: 1 }],
        effective: ['Twirling Throw'], inactive: ['Precise Finisher'],
        check: c => { expect(levelOf(c, 'precise-finisher')).toBe(6); },
    },
];
