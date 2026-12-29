/**
 * Fixture QA di bacchette e pergamene (docs/report/fix-bacchette-pergamene.md): la lista di chi lancia (GM Core «Wands» e «Scrolls»: l'incantesimo deve essere nella propria lista),
 * Trick Magic Item (Player Core) e il bastone con le cariche messe da un altro preparatore.
 * Force Barrage è arcano e occulto; Phantom Pain è solo occulto: per un Mago arcano il primo è nella lista, il secondo no.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaSpellId } from './qaFixtureBuilder';
import { getItemGrantedSpellEntries } from '../itemGrantedSpellList';
import { getStaffViews } from '../staves';
import { getSpellListTradition } from '../itemSpellAccess';
import { hasTrickMagicItem } from '../trickMagicItem';

const WAND = 'Magic Wand (1st-Rank Spell)';
const SCROLL = 'Scroll of 1st-rank Spell';
const STAFF = 'Staff of Fire (Greater)';

const statusOf = (c: Parameters<typeof getItemGrantedSpellEntries>[0], spell: string, castItemKey?: string) =>
    getItemGrantedSpellEntries(c).find(e => e.spellId === qaSpellId(spell) && (castItemKey === undefined || e.castItemKey === castItemKey))?.access?.status;

export const QA_SPECS_H: QaSpec[] = [
    {
        file: 'BP1-mago-bacchette-lista-L5', no: 231, name: 'Mago Bacchette QA L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Bacchette (fix-bacchette-pergamene): Mago arcano L5 con due Magic Wand di 1° grado: Force Barrage (nella sua lista: «Lancia» attivo) e Phantom Pain (solo occulta: «Lancia» spento col motivo «non è nella tua lista di incantesimi», nessun «Sovraccarica»)',
        items: [
            { name: WAND, kind: 'gear', heldSpell: 'Force Barrage' },
            { name: WAND, kind: 'gear', heldSpell: 'Phantom Pain' },
        ],
        check: c => {
            expect(getSpellListTradition(c)).toBe('arcane');
            expect(c.equipment.map(i => i.wand?.spellId)).toEqual([qaSpellId('Force Barrage'), qaSpellId('Phantom Pain')]);
            expect(statusOf(c, 'Force Barrage')).toBe('ok');
            expect(statusOf(c, 'Phantom Pain')).toBe('not-on-list');
            expect(hasTrickMagicItem(c)).toBe(false);
        },
    },
    {
        file: 'BP2-mago-pergamene-L5', no: 232, name: 'Mago Pergamene QA L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['int', 'dex', 'con', 'wis'],
        note: 'Pergamene (fix-bacchette-pergamene): Mago arcano L5 con 2 pergamene uguali di Force Barrage (1° grado; ogni lancio ne consuma una: 2 → 1 → nessuna) e una pergamena di Phantom Pain (solo occulta: «Lancia e consuma» spento col motivo, la pergamena non si consuma)',
        items: [
            { name: SCROLL, kind: 'gear', heldSpell: 'Force Barrage', quantity: 2 },
            { name: SCROLL, kind: 'gear', heldSpell: 'Phantom Pain' },
        ],
        check: c => {
            const entries = getItemGrantedSpellEntries(c);
            expect(entries.map(e => [e.spellId, e.maxCasts, e.access?.status])).toEqual([[qaSpellId('Force Barrage'), 2, 'ok'], [qaSpellId('Phantom Pain'), 1, 'not-on-list']]);
        },
    },
    {
        file: 'BP3-ladro-ingannare-oggetti-L5', no: 233, name: 'Ladro Oggetti QA L5', cls: 'Rogue', level: 5, classKey: 'dex', boosts: ['dex', 'int', 'con', 'wis'],
        feats: [{ feat: 'Trick Magic Item', slot: 'skill', level: 2 }],
        skillIncreases: { 2: 'arcana' },
        note: 'Trick Magic Item su bacchetta, pergamena e bastone (fix-bacchette-pergamene): Ladro L5 (non incantatore, Int 18 (+4) la più alta, addestrato in Arcana) con Ingannare un Oggetto Magico, una Magic Wand di Force Barrage (livello 3, CD 18), una pergamena di Breathe Fire (livello 1, CD 15) e lo Staff of Fire (Greater) (livello 8, CD 24) con 3 cariche messe da un altro preparatore',
        items: [
            { name: WAND, kind: 'gear', heldSpell: 'Force Barrage' },
            { name: SCROLL, kind: 'gear', heldSpell: 'Breathe Fire' },
            { name: STAFF, kind: 'weapon', hands: 1 },
        ],
        patch: c => ({ equipment: c.equipment.map(i => i.name === STAFF ? { ...i, staff: { external: { max: 3 }, spent: 0 } } : i) }),
        check: c => {
            expect(hasTrickMagicItem(c)).toBe(true);
            expect(getSpellListTradition(c)).toBeUndefined();
            const wand = getItemGrantedSpellEntries(c).find(e => e.wand)!;
            expect(wand.access).toMatchObject({ status: 'trick-needed', trick: { skillName: 'Arcana', dc: 18, ready: false } });
            const scroll = getItemGrantedSpellEntries(c).find(e => e.scroll)!;
            expect(scroll.access).toMatchObject({ status: 'trick-needed', trick: { skillName: 'Arcana', dc: 15 } });
            const [staff] = getStaffViews(c);
            expect(staff.external).toBe(3);
            expect(staff.rows.find(r => r.spell.name === 'Fireball')).toMatchObject({ status: 'trick-needed', trick: { skillName: 'Arcana', dc: 24 } });
        },
    },
    {
        file: 'BP4-guerriero-senza-talento-L5', no: 234, name: 'Guerriero Oggetti QA L5', cls: 'Fighter', level: 5, classKey: 'str', boosts: ['str', 'dex', 'con', 'wis'],
        note: 'Senza Trick Magic Item (fix-bacchette-pergamene): Guerriero L5 (nessuna lista di incantesimi, nessun talento) con una Magic Wand di Force Barrage, una pergamena di Breathe Fire e lo Staff of Fire (Greater) con 3 cariche messe da un altro: bacchetta e pergamena dicono «non hai una lista di incantesimi» (tasti spenti), ogni riga del bastone dice «preparato da un altro: senza Ingannare un Oggetto Magico … non puoi usarlo»',
        items: [
            { name: WAND, kind: 'gear', heldSpell: 'Force Barrage' },
            { name: SCROLL, kind: 'gear', heldSpell: 'Breathe Fire' },
            { name: STAFF, kind: 'weapon', hands: 1 },
        ],
        patch: c => ({ equipment: c.equipment.map(i => i.name === STAFF ? { ...i, staff: { external: { max: 3 }, spent: 0 } } : i) }),
        check: c => {
            expect(hasTrickMagicItem(c)).toBe(false);
            expect(getSpellListTradition(c)).toBeUndefined();
            expect(getItemGrantedSpellEntries(c).map(e => [e.wand ? 'wand' : 'scroll', e.access?.status, e.access?.canCast])).toEqual([['wand', 'no-list', false], ['scroll', 'no-list', false]]);
            const [staff] = getStaffViews(c);
            expect(staff.external).toBe(3);
            expect(staff.rows.every(r => r.status === 'external-no-trick' && !r.canCast)).toBe(true);
        },
    },
];
