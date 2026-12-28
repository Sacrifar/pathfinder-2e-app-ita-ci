/**
 * Fixture QA dei bastoni (docs/report/fix-bastoni.md): un Mago (incantatore preparato) e uno Stregone (spontaneo) con lo Staff of Fire (Greater).
 * GM Core, «Staves»: cariche = rango del più alto slot (3 al livello 5), Palla di Fuoco (3°) costa 3 cariche, Respirare Fuoco 1 e 2, il trucchetto Combustione nessuna.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaSpellId } from './qaFixtureBuilder';
import { getStaffCaster, getStaffViews, prepareStaff } from '../staves';
import { hasTrickMagicItem } from '../trickMagicItem';

const wizardBook = (names: Array<[string, number]>) => ({
    wizardSpellbook: { spells: names.map(([n, rank]) => ({ spellId: qaSpellId(n), rank, source: 'learned' as const })) },
});

const STAFF = 'Staff of Fire (Greater)';

export const QA_SPECS_G: QaSpec[] = [
    {
        file: 'Q21-mago-bastone-del-fuoco-L5', no: 227, name: 'Mago Bastone QA L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Bastoni (fix-bastoni): Mago L5 (arcano, preparato, slot fino al 3°) con lo Staff of Fire (Greater) in una mano e Fireball preparato nel 3° slot: tab Incantesimi → Innati → gruppo «Bastoni» (Prepara, cariche, Lancia); la preparazione può spendere lo slot 3° per +3 cariche',
        spells: { prepared: { 3: ['Fireball'] } },
        patch: () => wizardBook([['Fireball', 3]]),
        items: [{ name: STAFF, kind: 'weapon', hands: 1 }],
        check: c => {
            expect(getStaffCaster(c)).toMatchObject({ tradition: 'arcane', type: 'prepared', maxRank: 3 });
            const [staff] = getStaffViews(c);
            expect(staff.prepared, 'non ancora preparato').toBe(false);
            expect(staff.bonusRanks, 'lo slot 3° con Fireball preparato offre cariche extra').toEqual([3]);
            expect(staff.rows.map(r => `${r.rank}:${r.spell.name}`).sort()).toEqual(['0:Ignition', '1:Breathe Fire', '2:Breathe Fire', '2:Floating Flame', '3:Fireball', '3:Floating Flame']);
        },
    },
    {
        file: 'Q22-stregone-bastone-del-fuoco-L5', no: 228, name: 'Stregone Bastone QA L5', cls: 'Sorcerer', level: 5, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], specialization: 'Imperial',
        note: 'Bastoni (fix-bastoni): Stregone L5 (Imperiale: tradizione arcana, spontaneo, slot fino al 3°) con lo Staff of Fire (Greater): oltre al costo pieno ogni riga ha «1 + slot» (1 carica e 1 slot del grado)',
        items: [{ name: STAFF, kind: 'weapon', hands: 1 }],
        check: c => {
            expect(getStaffCaster(c)).toMatchObject({ tradition: 'arcane', type: 'spontaneous', maxRank: 3 });
            const [staff] = getStaffViews(c);
            expect(staff.rows.find(r => r.spell.name === 'Fireball')?.slotOption, 'Fireball 3°: carica + slot di 3° grado').toEqual({ slotRank: 3, canCast: false });
        },
    },
    {
        file: 'Q23-mago-ingannare-oggetto-magico-L5', no: 229, name: 'Mago Inganno QA L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Bastoni + Trick Magic Item (fix-bastoni): Mago L5 (Int +4) con Ingannare un Oggetto Magico, addestrato in Occultismo e il Mentalist’s Staff (livello 4, CD 19): Phantom Pain (1°, solo occulto) non è nella sua lista arcana: dopo «Prepara» compare la prova «Occultismo +11 contro CD 19»',
        feats: [{ feat: 'Trick Magic Item', slot: 'skill', level: 2 }],
        skillIncreases: { 3: 'occultism' },
        items: [{ name: "Mentalist's Staff", kind: 'weapon', hands: 1 }],
        check: c => {
            expect(hasTrickMagicItem(c)).toBe(true);
            const rows = getStaffViews(c)[0].rows;
            expect(rows.find(r => r.spell.name === 'Phantom Pain')?.status, 'non preparato: nessuna prova').toBe('not-on-list');
            const prepared = getStaffViews(prepareStaff(c, getStaffViews(c)[0].castItemKey))[0].rows.find(r => r.spell.name === 'Phantom Pain')!;
            expect(prepared.status).toBe('trick-needed');
            expect(prepared.trick).toMatchObject({ skillName: 'Occultism', dc: 19, modifier: 11 });
        },
    },
    {
        file: 'Q24-ladro-ingannare-oggetto-magico-L5', no: 230, name: 'Ladro Inganno QA L5', cls: 'Rogue', level: 5, classKey: 'dex', boosts: ['dex', 'int', 'con', 'wis'],
        note: 'Bastoni + Trick Magic Item (fix-bastoni): Ladro L5 (non incantatore) con Ingannare un Oggetto Magico, addestrato in Arcana, e il Mentalist’s Staff: senza slot non può preparare il bastone (GM Core, «Preparing a Staff»): il gruppo «Bastoni» lo dice e nessuna riga si lancia',
        feats: [{ feat: 'Trick Magic Item', slot: 'skill', level: 2 }],
        skillIncreases: { 2: 'arcana' },
        items: [{ name: "Mentalist's Staff", kind: 'weapon', hands: 1 }],
        check: c => {
            expect(hasTrickMagicItem(c)).toBe(true);
            const [staff] = getStaffViews(c);
            expect(staff.prepareBlocked).toBe('no-caster');
            expect(staff.rows.every(r => r.status === 'no-caster' && !r.canCast)).toBe(true);
        },
    },
];
