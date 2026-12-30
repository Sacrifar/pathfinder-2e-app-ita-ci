import { expect, it } from 'vitest';
import { browseLabel, getDataset } from '../components/browse/browseData';
import { getActions } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { createEmptyCharacter } from '../types';
import { getCharacterActions } from './characterActions';
import { localizeTrait, strikeTraitText } from './traitLabel';
import { recalculateCharacter } from './characterRecalculator';
import { getClassIdByName } from '../data/classMetadata';

it('mostra Versatile forza anche sul Colpo', () => {
    expect(localizeTrait('versatile-force', 'it')).toBe('Versatile forza');
    expect(localizeTrait('versatile-force', 'en')).toBe('Versatile Force');
});

it('Sfoglia formatta i tratti composti e i parametri', () => {
    expect(browseLabel('entrench-ranged', 'equipment', k => en[k] ?? k, 'en')).toBe('Entrench-Ranged');
    expect(browseLabel('deadly-d10', 'equipment', k => italian[k] ?? k, 'it')).toBe('Micidiale d10');
});

it.each([
    ['thrown-30', 'Lancio 9 m', 'Thrown 30 ft'],
    ['volley-50', 'Parabola 15 m', 'Volley 50 ft'],
    ['scatter-5', 'Dispersione 1,5 m', 'Scatter 5 ft'],
    ['shield-throw-20', 'Scudo da lancio 6 m', 'Shield-Throw 20 ft'],
    ['shield-throw-30', 'Scudo da lancio 9 m', 'Shield-Throw 30 ft'],
    ['integrated-1d6-s', 'Integrato 1d6 T', 'Integrated 1d6 S'],
    ['integrated-1d6-s-versatile-p', 'Integrato 1d6 T (versatile P)', 'Integrated 1d6 S (versatile P)'],
])('Sfoglia e scheda mostrano distanza e tipi di danno del tratto %s', (slug, itLabel, enLabel) => {
    for (const [language, dictionary, expected] of [['it', italian, itLabel], ['en', en, enLabel]] as const) {
        const t = (k: string) => dictionary[k] ?? k;
        expect.soft(browseLabel(slug, 'equipment', t, language)).toBe(expected);
        expect.soft(strikeTraitText(slug, language, t)).toBe(expected);
    }
});

it('Sfoglia distingue tutte le attività di abilità dalle azioni singole', () => {
    const rows = getDataset('actions').items;
    const activities = getActions().filter(a => a.passive && a.filePath.includes('/actions/skill/'));
    expect(activities).toHaveLength(24);
    for (const a of activities) {
        const row = rows.find(r => r.id === a.id)!;
        expect(row.f.cost, a.name).not.toBe('1');
        expect(row.tags, a.name).not.toContain('1 action');
        const key = row.tags[0];
        expect(key, a.name).toMatch(/^activity\./);
        expect(italian[key], a.name).toBeTruthy();
        expect(en[key], a.name).toBeTruthy();
    }
    const label = (name: string) => browseLabel(rows.find(a => a.name === name)!.tags[0], 'actions', k => italian[k] ?? k, 'it');
    expect(label('Treat Wounds')).toContain('10 min');
    expect(label('Lie')).toContain('1 round');
    expect(label('Craft')).toContain('Pausa');
    for (const name of ['Track', 'Cover Tracks']) expect(label(name)).toContain('1 azione in incontro');
    const costs = getDataset('actions').filters.find(f => f.key === 'cost')!.options;
    expect(costs).toEqual(expect.arrayContaining(['traits.exploration', 'traits.downtime', 'actions.rest', 'activity.lie']));
    expect(costs).not.toContain('activity.squeeze');
});

it('la scheda esclude Riparare dal filtro di un’azione e conserva Avanzare', () => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1 });
    const rows = getCharacterActions(c, 'it');
    expect(rows.some(a => a.name === 'Repair')).toBe(true);
    expect(rows.find(a => a.name === 'Repair')?.passive).toBe(true);
    expect(rows.find(a => a.name === 'Stride')?.passive).toBeFalsy();
});
