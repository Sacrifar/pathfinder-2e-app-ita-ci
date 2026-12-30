/**
 * Fixture QA, sessione E e famiglia ID (docs/report/sf2-qa-fixture.md).
 *  - QU: Guerriero L3 «appena creato» per le righe di UI generale (badge «N scelte da fare», piano livelli, avvisi): nessun talento scelto.
 *  - QID: salvataggio con `featId` = `_id` Foundry (non migrato a slug): la scheda deve mostrare le stesse cose che con lo slug.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaFeat } from './qaFixtureBuilder';
import { getAvailableClassModals } from '../../components/desktop/ClassModalHost';

/** Ogni talento del file e' salvato con il suo `_id` Foundry */
const rawIds = (names: string[]): QaSpec['check'] => c => {
    for (const name of names) expect(c.feats.map(f => f.featId), `${name} come _id`).toContain(qaFeat(name).rawId);
};

export const QA_SPECS_E: QaSpec[] = [
    {
        file: 'QU-guerriero-L3', no: 60, name: 'Guerriero UI QA L3', cls: 'Fighter', level: 3,
        note: 'Righe U: Guerriero L3 senza talenti scelti (badge «N scelte da fare», piano livelli, +/− livello, avvisi)',
        // `bonus` non è un posto di talento: è la copia che dà il background (l'Accolito di ogni fixture), non una scelta del giocatore
        check: c => { expect(c.level).toBe(3); expect(c.feats.filter(f => f.slotType !== undefined && f.source !== 'bonus' && f.grantedBy === undefined)).toHaveLength(0); },
    },
    {
        file: 'QID-01-guerriero-L20', no: 61, name: 'Guerriero _id QA L20', cls: 'Fighter', level: 20,
        feats: [{ feat: 'Tactical Reflexes', idForm: 'raw' }, { feat: 'Weapon Supremacy', idForm: 'raw' }],
        note: 'ID-01: Tactical Reflexes (L10) e Weapon Supremacy (L20) salvati con l\'_id: FighterModal mostra reazione extra e rapido permanente',
        effective: ['Tactical Reflexes', 'Weapon Supremacy'],
        check: rawIds(['Tactical Reflexes', 'Weapon Supremacy']),
    },
    {
        file: 'QID-02-monaco-L6', no: 62, name: 'Monaco _id QA L6', cls: 'Monk', level: 6, classKey: 'dex',
        feats: [{ feat: 'Flurry of Maneuvers', idForm: 'raw' }, { feat: 'Wolf Stance', idForm: 'raw' }],
        note: 'ID-01: posizione e talento di classe del Monaco salvati con l\'_id: MonkModal li riconosce',
        effective: ['Flurry of Maneuvers', 'Wolf Stance'],
        check: rawIds(['Flurry of Maneuvers', 'Wolf Stance']),
    },
    {
        file: 'QID-03-chierico-L12', no: 63, name: 'Chierico _id QA L12', cls: 'Cleric', level: 12, classKey: 'wis', specialization: 'doctrine_cloistered',
        feats: [{ feat: 'Versatile Font', idForm: 'raw' }, { feat: 'Domain Focus', idForm: 'raw' }],
        note: 'ID-01: Versatile Font e Domain Focus salvati con l\'_id: «Font Versatile» senza chiedere heal/harm',
        effective: ['Versatile Font', 'Domain Focus'],
        check: rawIds(['Versatile Font', 'Domain Focus']),
    },
    {
        file: 'QID-04-inventore-L10', no: 64, name: 'Inventore _id QA L10', cls: 'Inventor', level: 10, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        feats: [{ feat: 'Distracting Explosion', idForm: 'raw' }, { feat: 'Megaton Strike', idForm: 'raw' }, { feat: 'Manifold Modifications', idForm: 'raw' }],
        items: [{ name: 'Longsword', kind: 'weapon', hands: 1 }],
        patch: c => ({ equipment: c.equipment.map(i => (i.name === 'Longsword' ? { ...i, innovation: 'weapon' as const } : i)) }),
        note: 'ID-02 / 17-05 / 17-06: talenti dell\'Inventore salvati con l\'_id',
        effective: ['Distracting Explosion', 'Megaton Strike', 'Manifold Modifications'],
        check: rawIds(['Distracting Explosion', 'Megaton Strike', 'Manifold Modifications']),
    },
    {
        file: 'QID-05-taumaturgo-L8', no: 65, name: 'Taumaturgo _id QA L8', cls: 'Thaumaturge', level: 8, classKey: 'cha', boosts: ['cha', 'str', 'con', 'wis'],
        feats: [{ feat: 'Talisman Esoterica', idForm: 'raw' }, { feat: 'Scroll Esoterica', idForm: 'raw' }],
        note: 'ID-02: Talisman Esoterica e Scroll Esoterica salvati con l\'_id: ThaumaturgeModal mostra le stesse pergamene e talismani',
        effective: ['Talisman Esoterica', 'Scroll Esoterica'],
        check: rawIds(['Talisman Esoterica', 'Scroll Esoterica']),
    },
    {
        file: 'QID-06-druido-L8', no: 66, name: 'Druido _id QA L8', cls: 'Druid', level: 8, classKey: 'wis', boosts: ['wis', 'dex', 'con', 'str'],
        feats: [{ feat: 'Insect Shape', idForm: 'raw' }, { feat: 'Fire Lung', idForm: 'raw' }, { feat: 'Order Explorer', idForm: 'raw' }],
        note: 'ID-04 / 16-01 / 16-03: Insect Shape, Fire Lung, Order Explorer salvati con l\'_id',
        effective: ['Insect Shape', 'Fire Lung', 'Order Explorer'],
        check: rawIds(['Insect Shape', 'Fire Lung', 'Order Explorer']),
    },
    {
        // ID-03: le Dedizioni degli archetipi con modale, salvate con l'`_id` (la copia `-slug` e' generata dal registro); Pistolero e Taumaturgo li copre gia' QFA-24
        file: 'QID-09-guerriero-dedizioni-L12', no: 223, name: 'Guerriero Dedizioni _id QA L12', cls: 'Fighter', level: 12, freeArchetype: true,
        feats: [
            { feat: 'Psychic Dedication', slot: 'archetype', level: 2, idForm: 'raw' }, { feat: 'Swashbuckler Dedication', slot: 'archetype', level: 4, idForm: 'raw' },
            { feat: 'Werecreature Dedication', slot: 'archetype', level: 6, idForm: 'raw' }, { feat: 'Beastkin Resilience', slot: 'archetype', level: 8, idForm: 'raw' },
        ],
        note: 'ID-03 (Dedizioni NON regolari: tre Dedizioni di fila senza i due talenti dell\'archetipo fra l\'una e l\'altra, l\'app non lo impone: scelta di prova): Dedizioni Psichico, Spadaccino, Werecreature + Beastkin Resilience nello slot archetipo con Archetipo Gratuito acceso, salvate con l\'_id: i modali dell\'archetipo compaiono nel menu come con lo slug (copia `QID-09-…-slug`)',
        effective: ['Psychic Dedication', 'Swashbuckler Dedication', 'Werecreature Dedication', 'Beastkin Resilience'],
        check: c => {
            rawIds(['Psychic Dedication', 'Swashbuckler Dedication', 'Werecreature Dedication', 'Beastkin Resilience'])!(c);
            // il menu delle modali (ClassModalHost): Guerriero + tre archetipi
            const labels = getAvailableClassModals(c).map(e => e.key);
            expect(labels).toEqual(expect.arrayContaining(['fighter', 'psychic-arch', 'swashbuckler-arch', 'werecreature-arch']));
        },
    },
];
