import { describe, it, expect } from 'vitest';
import { getSpellVariant, hasActionVariants } from './spellVariants';
import { getSpells } from '../data/pf2e-loader';
import { getRowSpellVariant, spellVariantKey } from './spellVariantKey';

describe('azioni della variante: riga di classe e riga innata separate', () => {
    it('chiavi diverse per lo stesso incantesimo', () => {
        expect(spellVariantKey('abc')).toBe('abc');
        expect(spellVariantKey('abc', 'slot')).toBe('abc');
        expect(spellVariantKey('abc', 'other')).not.toBe(spellVariantKey('abc', 'slot'));
    });

    it('scegliere 2 azioni sulla riga di classe di Guarigione non cambia la lettura della riga innata', () => {
        const heal = getSpells().find(s => s.name === 'Heal')!;
        expect(hasActionVariants(heal)).toBe(true);
        // stato del pannello dopo aver cambiato le azioni sulla riga di classe
        const variantActions: Record<string, number> = { [spellVariantKey(heal.id, 'slot')]: 2 };
        const classActions = variantActions[spellVariantKey(heal.id, 'slot')] || 1;
        const innateActions = variantActions[spellVariantKey(heal.id, 'other')] || 1;
        expect(classActions).toBe(2);
        expect(innateActions).toBe(1);
        // la variante calcolata dalla riga innata resta quella a 1 azione
        expect(getSpellVariant(heal, innateActions, 1).damage).toBe(getSpellVariant(heal, 1, 1).damage);
        expect(getSpellVariant(heal, classActions, 1).extraHealing ?? 0).toBeGreaterThan(getSpellVariant(heal, innateActions, 1).extraHealing ?? 0);
    });

    it('riga innata: la scelta delle azioni sulla chiave innata cambia la variante della riga e del tiro (Guarigione 2 azioni = +8 cura)', () => {
        const heal = getSpells().find(s => s.name === 'Heal')!;
        const state: Record<string, number> = {};
        // di default 1 azione, senza cura extra
        expect(getRowSpellVariant(heal, state, 'other', 1)?.extraHealing).toBeUndefined();
        // l'utente sceglie 2 azioni sul selettore della riga innata
        state[spellVariantKey(heal.id, 'other')] = 2;
        expect(getRowSpellVariant(heal, state, 'other', 1)?.extraHealing).toBe(8);
        // la riga di classe, che legge un'altra chiave, resta a 1 azione
        expect(getRowSpellVariant(heal, state, 'slot', 1)?.extraHealing).toBeUndefined();
        // e viceversa: scegliere sulla riga di classe non muove l'innata
        state[spellVariantKey(heal.id, 'slot')] = 3;
        expect(getRowSpellVariant(heal, state, 'other', 1)?.extraHealing).toBe(8);
    });

    it('due righe dello stesso incantesimo da fonti diverse hanno chiavi diverse: cambiare le azioni su una non muove l\'altra', () => {
        const heal = getSpells().find(s => s.name === 'Heal')!;
        // due copie dello stesso oggetto personalizzato + riga innata senza fonte + riga "Concessi da oggetti"
        const ringA = spellVariantKey(heal.id, 'other', 'grant-A');
        const ringB = spellVariantKey(heal.id, 'other', 'grant-B');
        const itemRow = spellVariantKey(heal.id, 'other', 'item:ring');
        const plainInnate = spellVariantKey(heal.id, 'other');
        expect(new Set([ringA, ringB, itemRow, plainInnate, spellVariantKey(heal.id, 'slot')]).size).toBe(5);
        const state: Record<string, number> = { [ringA]: 2 };
        expect(getRowSpellVariant(heal, state, 'other', 1, 'grant-A')?.extraHealing).toBe(8);
        expect(getRowSpellVariant(heal, state, 'other', 1, 'grant-B')?.extraHealing).toBeUndefined();
        expect(getRowSpellVariant(heal, state, 'other', 1, 'item:ring')?.extraHealing).toBeUndefined();
        expect(getRowSpellVariant(heal, state, 'other', 1)?.extraHealing).toBeUndefined();
        // la riga "Concessi da oggetti" ha il proprio stato: sceglierlo non tocca la riga innata
        state[itemRow] = 3;
        expect(getRowSpellVariant(heal, state, 'other', 1)?.extraHealing).toBeUndefined();
        expect(getRowSpellVariant(heal, state, 'other', 1, 'grant-A')?.extraHealing).toBe(8);
    });

    it('Force Barrage innato: i dardi seguono la scelta della riga innata; incantesimo senza varianti: null', () => {
        const fb = getSpells().find(s => s.name === 'Force Barrage')!;
        const state: Record<string, number> = { [spellVariantKey(fb.id, 'other')]: 3 };
        expect(getRowSpellVariant(fb, state, 'other', 1)?.shards).toBe(3);
        expect(getRowSpellVariant(fb, state, 'slot', 1)?.shards).toBe(1);
        const other = getSpells().find(s => !hasActionVariants(s))!;
        expect(getRowSpellVariant(other, state, 'other', 1)).toBeNull();
    });
});
