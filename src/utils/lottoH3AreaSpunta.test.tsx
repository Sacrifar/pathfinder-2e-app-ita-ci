/**
 * Lotto H3 · L10: aree degli incantesimi con spunta (talento o oggetto).
 *  - Overwhelming Harm (Necromante, 4°): Harm a 3 azioni, emanazione di 18 m (60 piedi) invece di 9 m (30 piedi).
 *  - Folding Drums (oggetto, 5°): con l'attivazione, i trucchetti di composizione in emanazione guadagnano 9 m (30 piedi).
 * Si prova ciò che mostra la riga dell'incantesimo (`renderShapedArea`), in italiano e in metri, con la spunta accesa e spenta.
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getGear, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { renderShapedArea } from '../components/desktop/spellshapeAreaCell';
import { it as itDict } from '../i18n/it';

const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const featEntry = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    expect(f, name).toBeDefined();
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' } as CharacterFeat;
};
const text = (character: Character, name: string, actions?: number, language = 'it') =>
    renderToStaticMarkup(<span>{renderShapedArea(character, spell(name), language, t, 'class', actions)}</span>).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const necromancer = (on: boolean, level = 8): Character => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Necromancer')!, level, feats: [featEntry('Overwhelming Harm', 4)] } as Character);
    return on ? recalculateCharacter(setSituationToggle(c, 'overwhelming-harm', true)) : c;
};
const bard = (equipped: boolean, on: boolean, level = 6): Character => {
    const drums = getGear().find(g => g.name === 'Folding Drums')!;
    const equipment = equipped ? [{ id: drums.id, instanceId: 'tamburi', name: drums.name, quantity: 1, worn: true } as unknown as EquippedItem] : [];
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level, equipment } as Character);
    return on ? recalculateCharacter(setSituationToggle(c, 'folding-drums-emanation', true)) : c;
};

describe('lotto H3 · L10: Overwhelming Harm (Harm a 3 azioni, 18 m)', () => {
    it('3 azioni, spunta accesa: emanazione di 18 m; spenta: 9 m (l\'emanazione di Harm a 3 azioni)', () => {
        expect(text(necromancer(true), 'Harm', 3)).toMatch(/18 m/);
        expect(text(necromancer(false), 'Harm', 3)).toMatch(/9 m/);
        expect(text(necromancer(false), 'Harm', 3)).not.toMatch(/18 m/);
    });
    it('1 o 2 azioni: nessuna area; Heal a 3 azioni non cambia (9 m); un altro incantesimo (Fireball) non cambia', () => {
        expect(text(necromancer(true), 'Harm', 1)).toBe('—');
        expect(text(necromancer(true), 'Harm', 2)).toBe('—');
        expect(text(necromancer(true), 'Heal', 3)).toMatch(/9 m/);
        expect(text(necromancer(true), 'Fireball', 3)).toBe(text(necromancer(false), 'Fireball', 3));
    });
    it('in inglese: 60-foot emanation; senza il talento la spunta non esiste e l\'area resta 30 piedi', () => {
        expect(text(necromancer(true), 'Harm', 3, 'en')).toMatch(/60-foot emanation/);
        const noFeat = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Necromancer')!, level: 8 } as Character);
        expect(text(recalculateCharacter(setSituationToggle(noFeat, 'overwhelming-harm', true)), 'Harm', 3)).toMatch(/9 m/);
    });
    it('la spunta è nel pannello situazionale: una riga, solo col talento', () => {
        const toggles = (c: Character) => collectSituationalEffects(c).groups.map(g => g.toggle);
        expect(toggles(necromancer(false))).toContain('overwhelming-harm');
        const noFeat = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Necromancer')!, level: 8 } as Character);
        expect(toggles(noFeat)).not.toContain('overwhelming-harm');
    });
    it('sotto il livello del talento (preso al 4°, personaggio di 3°) l\'area non cambia', () => {
        expect(text(necromancer(true, 3), 'Harm', 3)).toMatch(/9 m/);
    });
});

describe('lotto H3 · L10: Folding Drums (+9 m ai trucchetti di composizione in emanazione)', () => {
    it('Courageous Anthem (emanazione di 18 m): con i tamburi attivati 27 m, con la spunta spenta 18 m', () => {
        expect(text(bard(true, true), 'Courageous Anthem')).toMatch(/27 m/);
        expect(text(bard(true, false), 'Courageous Anthem')).toMatch(/18 m/);
        expect(text(bard(true, true), 'Courageous Anthem', undefined, 'en')).toMatch(/90-foot emanation/);
    });
    it('senza l\'oggetto indossato la spunta non c\'è e l\'area resta 18 m', () => {
        expect(text(bard(false, true), 'Courageous Anthem')).toMatch(/18 m/);
        expect(collectSituationalEffects(bard(false, false)).groups.map(g => g.toggle)).not.toContain('folding-drums-emanation');
        expect(collectSituationalEffects(bard(true, false)).groups.map(g => g.toggle)).toContain('folding-drums-emanation');
    });
    it('un incantesimo che non è un trucchetto di composizione (Fireball) o non ha un\'emanazione non cambia', () => {
        expect(text(bard(true, true), 'Fireball')).toBe(text(bard(true, false), 'Fireball'));
    });
});
