import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { getConditions } from './pf2e-loader';

const cond = (name: string) => {
    const c = getConditions().find(x => x.name === name);
    if (!c) throw new Error(`Condition not found: ${name}`);
    return c;
};

describe('regole delle condizioni lette dai dati Foundry', () => {
    it('Fascinated: selettore ad array diventa una regola per Percezione e una per le abilità (stato -2)', () => {
        const rules = cond('Fascinated').rules;
        expect(rules).toHaveLength(2);
        expect(rules.map(r => r.selector).sort()).toEqual(['perception', 'skill']);
        for (const r of rules) {
            expect(r.type).toBe('status');
            expect(r.value).toBe(-2);
            expect(r.conditional).toBeUndefined();
        }
    });

    it('Deafened: le regole hanno un predicato, quindi sono situazionali (conditional)', () => {
        const rules = cond('Deafened').rules;
        expect(rules.map(r => r.selector).sort()).toEqual(['perception', 'skill']);
        expect(rules.every(r => r.conditional === true)).toBe(true);
    });

    it('Unconscious: CA, Percezione e Riflessi -4 di stato', () => {
        const rules = cond('Unconscious').rules;
        expect(rules.map(r => r.selector).sort()).toEqual(['ac', 'perception', 'reflex']);
        for (const r of rules) {
            expect(r.type).toBe('status');
            expect(r.value).toBe(-4);
            expect(r.conditional).toBeUndefined();
        }
    });

    it('un selettore sconosciuto non diventa mai "all": Drained tiene solo con-based (hp saltato), Enfeebled solo str-based (str-damage saltato)', () => {
        expect(cond('Drained').rules.map(r => r.selector)).toEqual(['con-based']);
        expect(cond('Enfeebled').rules.map(r => r.selector)).toEqual(['str-based']);
    });

    it('i selettori "all" restano solo dove i dati dicono "all" (Frightened, Sickened)', () => {
        const withAll = getConditions().filter(c => c.rules.some(r => r.selector === 'all')).map(c => c.name).sort();
        expect(withAll).toEqual(['Frightened', 'Sickened']);
    });

    it('Encumbered: all-speeds diventa speed, non "all"', () => {
        expect(cond('Encumbered').rules.map(r => r.selector)).toEqual(['speed']);
    });

    it('Fatigued: ["ac","saving-throw"] diventa due regole', () => {
        expect(cond('Fatigued').rules.map(r => r.selector).sort()).toEqual(['ac', 'saving-throw']);
    });

    it('Stupefied: tre selettori basati sulle caratteristiche', () => {
        expect(cond('Stupefied').rules.map(r => r.selector).sort()).toEqual(['cha-based', 'int-based', 'wis-based']);
    });

    it('Encumbered: la regola di Velocità non ha tipo nei dati, quindi è senza tipo (non di stato)', () => {
        expect(cond('Encumbered').rules.map(r => r.type)).toEqual(['untyped']);
    });

    it('ogni FlatModifier delle condizioni reali: tipo letto dai dati (assente = untyped), selettore noto o saltato apposta', () => {
        const dir = join(process.cwd(), 'src/data/pf2e/conditions');
        // selettori Foundry che non modelliamo (altri punti li gestiscono: Indebolito/Sfinito li leggono a mano)
        const skipped = new Set(['hp', 'str-damage']);
        let checked = 0;
        for (const file of readdirSync(dir).filter(f => f.endsWith('.json') && !f.startsWith('_'))) {
            const raw = JSON.parse(readFileSync(join(dir, file), 'utf8')) as { name: string; system: { rules?: Array<Record<string, unknown>> } };
            const loaded = cond(raw.name);
            for (const rule of (raw.system.rules ?? []).filter(r => r.key === 'FlatModifier' && r.value)) {
                const selectors = (Array.isArray(rule.selector) ? rule.selector : [rule.selector]).map(String);
                const modelled = selectors.filter(s => !skipped.has(s));
                if (modelled.length === 0) continue;
                const expectedType = typeof rule.type === 'string' ? rule.type : 'untyped';
                // una regola caricata per ogni selettore modellato, tutte col tipo letto dai dati
                const ofType = loaded.rules.filter(r => r.type === expectedType);
                expect(ofType.length, `${raw.name} ${JSON.stringify(rule.selector)}`).toBeGreaterThanOrEqual(new Set(modelled).size);
                checked++;
            }
        }
        expect(checked).toBeGreaterThanOrEqual(10);
    });

    it('selettore di tiri salvezza: Fatigued ("saving-throw") resta su tutti i TS, valore -1 di stato', () => {
        const save = cond('Fatigued').rules.find(r => r.selector === 'saving-throw');
        expect(save?.value).toBe(-1);
        expect(save?.type).toBe('status');
    });

    it('condizioni concesse (GrantItem): Unconscious → Blinded, Off-Guard, Prone; Prone → Off-Guard; Grabbed/Restrained → Off-Guard + Immobilized', () => {
        expect([...cond('Unconscious').grants].sort()).toEqual(['blinded', 'off-guard', 'prone']);
        expect(cond('Prone').grants).toEqual(['off-guard']);
        expect([...cond('Grabbed').grants].sort()).toEqual(['immobilized', 'off-guard']);
        expect([...cond('Restrained').grants].sort()).toEqual(['immobilized', 'off-guard']);
        expect(cond('Dying').grants).toEqual(['unconscious']);
        expect(cond('Frightened').grants).toEqual([]);
    });
});
