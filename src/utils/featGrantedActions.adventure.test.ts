/**
 * Lotto H4 · L15: le azioni dell'avventura che un talento concede con una GrantItem (Iron Lung → Exhale Poison, Protective Spirit Mask → Protector's Interdiction) sono nel
 * pannello Azioni con il loro testo: nella description del talento c'è solo il nome. Description (Iron Lung): «Additionally, you gain the Exhale Poison ability»; (Protective
 * Spirit Mask): «You also gain the Protector's Interdiction reaction».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getActions, getBackgrounds, getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { getActionNamesGrantedByRules, getGrantedActionRows } from './featGrantedActions';
import { getRequiredDedications } from './dedicationRequirements';

const owned = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    expect(f, name).toBeDefined();
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' } as CharacterFeat;
};
const sheet = (feats: CharacterFeat[], level: number): Pick<Character, 'feats' | 'variantRules'> => ({ ...createEmptyCharacter(), level, feats } as Character);
const rows = (feats: CharacterFeat[], level: number) => getGrantedActionRows(sheet(feats, level));

describe('azioni dell\'avventura concesse da un talento', () => {
    it('Iron Lung (14°): Exhale Poison, 2 azioni, con il suo testo (frequenza, requisito, cono di 4,5 m)', () => {
        expect(rows([owned('Iron Lung', 14)], 14)).toEqual([]);
        const row = rows([owned('Golem Grafter Dedication', 8), owned('Iron Lung', 14)], 14).find(r => r.action.name === 'Exhale Poison');
        expect(row, 'riga Exhale Poison').toBeDefined();
        expect(row!.level).toBe(14);
        expect(String(row!.action.cost)).toBe('2');
        expect(row!.action.description).toMatch(/inhaled poison/i);
    });

    it('Protective Spirit Mask (20°): Protector\'s Interdiction, reazione, con il suo testo', () => {
        expect(rows([owned('Protective Spirit Mask', 20)], 20)).toEqual([]);
        const row = rows([owned('Wizard Dedication', 2), owned('Protective Spirit Mask', 20)], 20).find(r => r.action.name === "Protector's Interdiction");
        expect(row, 'riga Protector\'s Interdiction').toBeDefined();
        expect(row!.action.cost).toBe('reaction');
        expect(row!.action.description).toMatch(/adjacent ally is hit/i);
    });

    it('nomi italiani approvati dall\'utente (2026-11-24): Esalare Veleno, Interdizione del Protettore, Tiro Accidentale, Tossina della Coda', async () => {
        await loadContentTranslations();
        expect(getContentNameIt('action', 'Exhale Poison')).toBe('Esalare Veleno');
        expect(getContentNameIt('action', "Protector's Interdiction")).toBe('Interdizione del Protettore');
        expect(getContentNameIt('action', 'Accidental Shot')).toBe('Tiro Accidentale');
        expect(getContentNameIt('action', 'Tail Toxin')).toBe('Tossina della Coda');
    });

    it('senza il talento le azioni non ci sono', () => {
        expect(rows([], 20).some(r => r.action.name === 'Exhale Poison' || r.action.name === "Protector's Interdiction")).toBe(false);
    });

    it('le azioni concesse dai talenti di archetipo seguono la Dedizione in entrambi gli ordini', () => {
        const catalog = getFeats();
        const granting = catalog.filter(f => f.traits.includes('archetype') && !f.traits.includes('dedication')
            && getActionNamesGrantedByRules(f.rules).length);
        expect(granting.length).toBeGreaterThanOrEqual(48);
        for (const f of granting) {
            const required = getRequiredDedications(f);
            const d = catalog.find(x => required.includes(x.name));
            expect(d, f.name).toBeDefined();
            const ded = owned(d!.name, d!.level);
            for (const featId of [f.id, f.rawId!]) {
                const pick: CharacterFeat = { featId, level: f.level, source: 'class', slotType: 'class' };
                expect(rows([pick], 20), f.name).toEqual([]);
                for (const plan of [[ded, pick], [pick, ded]]) {
                    const names = rows(plan, 20).filter(r => r.level === f.level).map(r => r.action.name.toLowerCase());
                    for (const action of getActionNamesGrantedByRules(f.rules)) expect(names, f.name).toContain(action.toLowerCase());
                }
            }
        }
    });

    it('guardia: anche ogni azione d\'avventura concessa da un background è nei dati caricati (elenco del generatore, lotto 1K)', () => {
        const loaded = new Set(getActions().map(a => a.name));
        const granted = getBackgrounds()
            .filter(b => JSON.stringify(b.rules ?? []).includes('adventure-specific-actions'))
            .flatMap(b => getActionNamesGrantedByRules(b.rules));
        expect(granted.length).toBeGreaterThanOrEqual(6);
        expect(granted.filter(name => !loaded.has(name))).toEqual([]);
    });

    it('guardia: ogni GrantItem di un talento verso il pacchetto delle azioni d\'avventura trova la sua azione nei dati caricati (elenco del generatore)', () => {
        const missing: string[] = [];
        for (const feat of getFeats()) {
            for (const name of getActionNamesGrantedByRules(feat.rules)) {
                const prerequisites = feat.id === 'iron-lung' ? [owned('Golem Grafter Dedication', 8)]
                    : feat.id === 'protective-spirit-mask' ? [owned('Wizard Dedication', 2)] : [];
                const row = rows([...prerequisites, { featId: feat.rawId || feat.id, level: feat.level, source: 'class', slotType: 'class' }], 20)
                    .find(r => r.action.name.toLowerCase() === name.toLowerCase());
                if (!row && JSON.stringify(feat.rules).includes('adventure-specific-actions')) missing.push(`${feat.name} → ${name}`);
            }
        }
        expect(missing).toEqual([]);
    });
});
