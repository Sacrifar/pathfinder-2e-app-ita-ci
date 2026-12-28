/**
 * Fuori lista QA ondata 3 giro 2 (gruppo H): bastone «preparato da un altro», prova di Trick Magic Item riuscita, poi il campo
 * «Cariche (preparato da un altro)» torna a 0. Prima: «Fine turno» restava e le righe erano spente senza motivo scritto.
 * Ora: il successo decade (l'oggetto non è più in uso) e ogni riga dice «nessuna carica».
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { migrateCharacter, type Character } from '../types';
import { getStaffViews, recordStaffTrick, setStaffExternalCharges, staffRowReasonKey } from './staves';
import { itemKey } from './equipmentInstance';

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));

describe('bastone preparato da un altro, cariche riportate a 0 dopo un successo', () => {
    const base = fixture('BP3-ladro-ingannare-oggetti-L5');
    const staff = base.equipment.find(i => i.id === 'KcjaeMgrsBGgwUWL')!;
    const key = itemKey(staff);

    it('dopo il successo «Fine turno» c\'è; a 0 cariche sparisce e ogni riga ha il motivo', () => {
        const first = getStaffViews(base).find(v => v.castItemKey === key)!;
        const afterTrick = recordStaffTrick(base, key, first.rows[0].spellId, 'success');
        expect(getStaffViews(afterTrick).find(v => v.castItemKey === key)!.trickActive).toBe(true);

        const zero = setStaffExternalCharges(afterTrick, key, 0);
        const view = getStaffViews(zero).find(v => v.castItemKey === key)!;
        expect(view.left).toBe(0);
        expect(view.trickActive).toBe(false);
        for (const row of view.rows) {
            expect(row.canCast).toBe(false);
            expect(staffRowReasonKey(view, row)).toBe('staff.status.zero-charges');
        }
    });

    it('con le cariche di un altro e il successo le righe non hanno motivo (si lanciano)', () => {
        const first = getStaffViews(base).find(v => v.castItemKey === key)!;
        const ok = recordStaffTrick(base, key, first.rows[0].spellId, 'success');
        const view = getStaffViews(ok).find(v => v.castItemKey === key)!;
        const castable = view.rows.filter(r => r.canCast);
        expect(castable.length).toBeGreaterThan(0);
        for (const row of castable) expect(staffRowReasonKey(view, row)).toBeUndefined();
    });
});
