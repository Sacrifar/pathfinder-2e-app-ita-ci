/**
 * Fixture QA degli effetti sugli scudi: Blasonare l'Energia (Chierico e alleato), Blocco del Rinforziatore Scintillante e dello Scudo Difesa Magica,
 * scudi magici lanciati su di sé (docs/report/fix-scudi-effetti.md).
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getSuggestedEffects } from '../effectSuggestions';
import { getShieldBlockNotes } from '../emblazonShield';
import { getAllyOffers } from '../allyOffers';
import { buildMyAllyOffersView } from '../../components/desktop/MyAllyOffersSection';
import type { Character } from '../../types';

const suggested = (c: Parameters<typeof getSuggestedEffects>[0]) => getSuggestedEffects(c).map(s => s.def.name);
const raised = (c: Character): Character => ({ ...c, shieldState: { ...c.shieldState!, raised: true } });
/** Le offerte di scudo che il modulo «Offri agli alleati» propone */
const offerable = (c: Character) => buildMyAllyOffersView(c).offerable.map(o => o.entry.key).filter(k => /blanket|arrows|recovery|spirit|security/.test(k)).sort();

export const QA_SPECS_SCUDI: QaSpec[] = [
    {
        file: 'SC1-chierico-blasonare-L12', no: 920, name: 'Chierico Blasonare QA L12', cls: 'Cleric', level: 12,
        note: 'Chierico con i tre Blasonare, Scudo d\'Acciaio imbracciato, Spada Lunga, trucchetto Scudo',
        feats: [
            { feat: 'Shield Block', slot: 'general', level: 3 },
            { feat: 'Emblazon Armament', slot: 'class', level: 2 },
            { feat: 'Emblazon Energy', slot: 'class', level: 8 },
            { feat: 'Emblazon Antimagic', slot: 'class', level: 12 },
        ],
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }, { name: 'Longsword', kind: 'weapon', hands: 1 }],
        spells: { known: ['Shield'], prepared: { 0: ['Shield'] } },
        effective: ['Emblazon Energy', 'Emblazon Antimagic'],
        check: c => {
            expect(suggested(c)).toEqual(expect.arrayContaining(['Emblazon Energy', 'Emblazon Antimagic', 'Shield']));
            expect(getShieldBlockNotes(c)).toEqual([]);
        },
    },
    {
        file: 'SC2-guerriero-alleato-scudo-L5', no: 921, name: 'Guerriero alleato con scudo QA L5', cls: 'Fighter', level: 5,
        note: 'Nessun talento del Chierico: riceve lo scudo blasonato. In inventario anche lo Scudo Difesa Magica',
        items: [
            { name: 'Steel Shield', kind: 'shield', equip: true },
            { name: 'Spellguard Shield', kind: 'shield' },
            { name: 'Longsword', kind: 'weapon', hands: 1 },
        ],
        check: c => {
            expect(suggested(c)).not.toContain('Emblazon Energy');
            expect(getShieldBlockNotes(c)).toEqual([]);
        },
    },
    {
        file: 'SC3-magus-scintillante-L7', no: 922, name: 'Magus Rinforziatore Scintillante QA L7', cls: 'Magus', level: 7, specialization: 'study_sparkling_targe',
        note: 'Rinforziatore Scintillante, Scudo d\'Acciaio (Durezza 5), trucchetto Scudo e Scudo di Fuoco',
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }, { name: 'Longsword', kind: 'weapon', hands: 1 }],
        spells: { known: ['Shield', 'Fire Shield'], prepared: { 0: ['Shield'], 4: ['Fire Shield'] } },
        check: c => {
            expect(suggested(c)).toEqual(expect.arrayContaining(['Shield', 'Fire Shield']));
            expect(getShieldBlockNotes({ ...c, activeToggles: ['self:effect:arcane-cascade'] })).toEqual([{ key: 'defense.blockTarge', value: 7 }]);
        },
    },
    {
        file: 'SC4-guardiano-difesa-tappeto-L14', no: 923, name: 'Guardiano Difesa a Tappeto QA L14', cls: 'Guardian', level: 14,
        note: 'Offre Difesa a Tappeto e Scudo dalle Frecce (a scudo alzato); Scudo d\'Acciaio imbracciato',
        feats: [{ feat: 'Shield from Arrows', slot: 'class', level: 8 }, { feat: 'Blanket Defense', slot: 'class', level: 14 }],
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }, { name: 'Longsword', kind: 'weapon', hands: 1 }],
        effective: ['Shield from Arrows', 'Blanket Defense'],
        check: c => {
            expect(offerable(c)).toEqual([]);
            expect(offerable(raised(c))).toEqual(['ability:guardian:blanket-defense', 'ability:guardian:shield-from-arrows']);
        },
    },
    {
        file: 'SC5-comandante-recupero-schermato-L4', no: 924, name: 'Comandante Recupero Schermato QA L4', cls: 'Commander', level: 4,
        note: 'Offre Recupero Schermato con lo scudo anche solo imbracciato',
        feats: [{ feat: 'Shielded Recovery', slot: 'class', level: 4 }],
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }, { name: 'Longsword', kind: 'weapon', hands: 1 }],
        effective: ['Shielded Recovery'],
        check: c => expect(offerable(c)).toEqual(['ability:commander:shielded-recovery']),
    },
    {
        file: 'SC6-campione-sicurezza-L8', no: 925, name: 'Campione Sicurezza QA L8', cls: 'Champion', level: 8,
        note: 'Devozione scelta: Scudi dello Spirito; Sicurezza e Sicurezza Superiore',
        patch: { championDevotionChoice: 'shields' },
        feats: [{ feat: 'Security', slot: 'class', level: 4 }, { feat: 'Greater Security', slot: 'class', level: 8 }],
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }, { name: 'Longsword', kind: 'weapon', hands: 1 }],
        effective: ['Security', 'Greater Security'],
        check: c => {
            expect(offerable(c)).toEqual(expect.arrayContaining(['ability:champion:security']));
            expect(offerable(c)).not.toContain('spell:shields-of-the-spirit');
            expect(offerable(raised(c))).toEqual(expect.arrayContaining(['spell:shields-of-the-spirit', 'ability:champion:security', 'ability:champion:greater-security']));
        },
    },
    {
        file: 'SC7-taumaturgo-scudo-paragone-L17', no: 926, name: 'Taumaturgo Scudo Paragone QA L17', cls: 'Thaumaturge', level: 17,
        note: 'Strumento Scudo con beneficio paragone: l\'offerta parte da sola a scudo alzato',
        items: [{ name: 'Steel Shield', kind: 'shield', equip: true }],
        patch: { thaumaturgeImplements: { implements: ['shield', 'amulet', 'mirror'], adeptImplements: ['shield', 'amulet'], paragonImplement: 'shield' } },
        check: c => {
            expect(getAllyOffers(c)).toEqual([]);
            expect(getAllyOffers(raised(c))).toContainEqual({ key: 'aura:thaumaturge:shield-paragon', kind: 'aura', rank: 2 });
        },
    },
];
