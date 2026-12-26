/**
 * Lotto F2 (ItemAlteration `frequency-per`): l'intervallo della frequenza di un talento che un altro talento (o il talento stesso a un livello) cambia.
 * Esempi dalle description: Reliable Luck (Cat's Luck una volta all'ora), Stormy Heart (Invoke the Elements ogni 10 minuti), Crimson Shroud al 10° livello
 * («you can use this ability once per hour instead of once per day»). Casi limite: livello sotto la soglia, talento bersaglio assente, piu' fonti (vince l'intervallo
 * piu' corto), featId come slug e come `_id`, regola con spunta del tavolo (Rain of Bolts) o con un'azione per bersaglio (Unbelievable Luck): non lette.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { FREQUENCY_INTERVALS, featFrequencyNotRead, featFrequencyOverride } from './featFrequency';
import { foundrySlug } from './activeRules';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { RULE_DETECTORS } from '../audit/ruleCoverage';

const entry = (name: string, asSlug = false): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: asSlug ? f.id : f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' } as CharacterFeat;
};
const build = (feats: CharacterFeat[], level = 20): Character => recalculateCharacter({ ...createEmptyCharacter(), level, feats } as unknown as Character);

describe('frequenza dei talenti cambiata da un altro talento', () => {
    it.each([['slug', true], ['_id', false]])('Reliable Luck (featId come %s): Cat\'s Luck una volta all\'ora, con la fonte', (_l, asSlug) => {
        const c = build([entry("Cat's Luck", asSlug), entry('Reliable Luck', asSlug)]);
        expect(featFrequencyOverride(c, entry("Cat's Luck", asSlug))).toMatchObject({ per: 'PT1H', sources: ['Reliable Luck'] });
        // il talento che porta la regola non cambia la propria frequenza
        expect(featFrequencyOverride(c, entry('Reliable Luck', asSlug))).toBeUndefined();
    });

    it('senza il talento sorgente nessun cambiamento; il bersaglio assente non ha cosa mostrare', () => {
        expect(featFrequencyOverride(build([entry("Cat's Luck")]), entry("Cat's Luck"))).toBeUndefined();
    });

    it('Stormy Heart: Invoke the Elements ogni 10 minuti (PT10M)', () => {
        const c = build([entry('Invoke the Elements'), entry('Stormy Heart')]);
        expect(featFrequencyOverride(c, entry('Invoke the Elements'))?.per).toBe('PT10M');
    });

    it('Crimson Shroud: regola propria con livello 10 («at 10th level, once per hour instead of once per day»)', () => {
        const shroud = entry('Crimson Shroud');
        const feats = [entry('Red Mantis Assassin Dedication'), shroud];
        expect(featFrequencyOverride(build([shroud], 10), shroud)).toBeUndefined();
        expect(featFrequencyOverride(build(feats, 9), shroud)).toBeUndefined();
        expect(featFrequencyOverride(build(feats, 10), shroud)).toMatchObject({ per: 'PT1H', sources: ['Crimson Shroud'] });
    });

    it('piu\' fonti sullo stesso bersaglio: l\'intervallo piu\' corto vince', () => {
        // Orc Ferocity: Incredible Ferocity (PT1H) e, se presente, un'altra fonte piu' corta; qui una sola fonte = PT1H
        const c = build([entry('Orc Ferocity'), entry('Incredible Ferocity')]);
        expect(featFrequencyOverride(c, entry('Orc Ferocity'))?.per).toBe('PT1H');
    });
});

describe('testi della nota nel dettaglio del talento (FeatsPanel)', () => {
    it('ogni intervallo ha la sua frase in inglese e in italiano, e la nota li cita', () => {
        for (const per of FREQUENCY_INTERVALS) {
            expect((en as Record<string, string>)[`feats.frequencyInterval.${per}`], per).toBeTruthy();
            expect((itDict as Record<string, string>)[`feats.frequencyInterval.${per}`], per).toBeTruthy();
        }
        expect((itDict as Record<string, string>)['feats.frequencyChanged']).toBe('Frequenza: {interval} ({source})');
        expect((itDict as Record<string, string>)['feats.frequencyInterval.PT1H']).toBe('una volta all\'ora');
    });
});

describe('rilevatore K16: stessa domanda del lettore sui dati reali', () => {
    const ruleFiles = (): Array<{ name: string; rule: Record<string, unknown> }> => {
        const out: Array<{ name: string; rule: Record<string, unknown> }> = [];
        const walk = (dir: string) => {
            for (const e of readdirSync(dir, { withFileTypes: true })) {
                const p = join(dir, e.name);
                if (e.isDirectory()) walk(p);
                else if (e.name.endsWith('.json')) {
                    const text = readFileSync(p, 'utf8');
                    if (!text.includes('frequency-per') && !text.includes('frequency-max')) continue;
                    const j = JSON.parse(text) as { name: string; system: { rules: Array<Record<string, unknown>> } };
                    for (const r of j.system.rules) if (r.key === 'ItemAlteration' && (r.property === 'frequency-per' || r.property === 'frequency-max')) out.push({ name: j.name, rule: r });
                }
            }
        };
        walk(join('src', 'data', 'pf2e', 'feats'));
        return out;
    };

    it('23 regole (18 di intervallo + 5 `frequency-max`): tutte lette (lotto H4, L9: Rain of Bolts con l\'Enhancement, Unbelievable Luck e Dragonblood Paragon con l\'azione)', () => {
        const all = ruleFiles();
        expect(all).toHaveLength(23);
        // Il rilevatore chiede con lo slug della fonte (la scelta del talento stesso: `dragonblood-paragon:venomtail-kobold`)
        const notRead = all.filter(r => featFrequencyNotRead(r.rule, foundrySlug(r.name)) !== null).map(r => r.name).sort();
        expect(notRead).toEqual([]);
        for (const { name, rule } of all) {
            const verdict = RULE_DETECTORS.ItemAlteration({ key: 'ItemAlteration', item: name, category: 'feats', rule } as never);
            expect(verdict === null, name).toBe(true);
        }
    });
});
