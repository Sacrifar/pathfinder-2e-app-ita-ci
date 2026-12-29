import { beforeAll, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadContentTranslations } from '../data/i18n';
import { classes, getConditions } from '../data';
import { buildSpellPageLines } from './printSpellPage';
import { getSpellPrintData } from './printSpells';
import { listOptionalRollModifiers } from './situationalEffects';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { addPrey, getActivePreyCount } from './rangerHuntPrey';
import { isToggleOn, setSituationToggle } from './situationalToggles';
import { endEncounterStatesOnRest } from './longRest';
import { applyEncounterEndEffects } from './turnEffects';
import { getPrintCompanions } from './printCompanions';
import { getStrikeRows } from './printStrikes';
import { getPrintActions } from './printActions';
import { getPreparedTactics, getFolioTacticIds, setPreparedTactics } from './commanderTactics';

function fixture(file: string) {
    const raw = JSON.parse(readFileSync(`${__dirname}/../../scripts/qa/fixtures/${file}.json`, 'utf8'));
    return prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw);
}
beforeAll(async () => { await loadContentTranslations(); });

it('Sfoglia distingue tradizione, preparazione e caratteristica della classe', () => {
    const casting = (name: string) => classes.find(c => c.name === name)?.spellcasting;
    expect.soft(casting('Bard')).toEqual({ tradition: 'occult', type: 'spontaneous', ability: 'cha' });
    expect.soft(casting('Cleric')).toEqual({ tradition: 'divine', type: 'prepared', ability: 'wis' });
    expect.soft(casting('Druid')?.tradition).toBe('primal');
    expect.soft(casting('Psychic')?.tradition).toBe('occult');
    for (const name of ['Summoner', 'Witch', 'Sorcerer']) expect.soft(casting(name)?.tradition).toBe('variable');
});

it('la testata di stampa traduce l’archetipo e non ripete la fonte delle apparizioni', () => {
    const entries = (file: string, lang: 'it' | 'en') => buildSpellPageLines(getSpellPrintData(fixture(file)), lang)
        .filter(l => l.kind === 'entry');
    expect.soft(entries('Q19b-investigatore-L9', 'it').find(l => l.entryKind === 'archetype')?.archetype).toBe('Arciere Arcano');
    for (const lang of ['it', 'en'] as const) {
        const app = entries('Q15-animista-forest-heart-L16', lang).find(l => l.entryKind === 'apparition');
        expect(app).toBeDefined();
        expect.soft(app?.archetype).toBeUndefined();
    }
});

it('scudo implemento alzato, un solo bonus contro la magia senza formula irrisolta', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
        const c = fixture('SC7-taumaturgo-scudo-paragone-L17');
        const held = setSituationToggle(c, 'implement-held', true);
        const raised = { ...held, shieldState: { ...held.shieldState!, raised: true } };
        const mods = listOptionalRollModifiers(raised).filter(m => /shield/i.test(m.source ?? m.name) && m.bonus > 0);
        expect.soft(mods.map(m => m.bonus)).toEqual([2]);
        expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('@actor.system.attributes.shield.ac'));
    } finally { warn.mockRestore(); }
});

it('la preda del pannello e quelle nominate restano dopo lo scontro e scadono al riposo', () => {
    const c = fixture('DCP14-ranger-fitta-lupo-L5');
    const atom = 'self:effect:hunt-prey';
    for (const active of [setSituationToggle(c, atom, true), addPrey(c, 'Orco')]) {
        const ended = applyEncounterEndEffects(active);
        expect(isToggleOn(ended, atom)).toBe(true);
        const rested = endEncounterStatesOnRest(ended);
        expect.soft(isToggleOn(rested, atom)).toBe(false);
        expect.soft(getActivePreyCount(rested)).toBe(0);
        expect(getActivePreyCount(active)).toBe(1);
    }
});

it('Fido senza definizione stampa Prono oltre all’avviso', () => {
    const c = fixture('C-ranger-compagno-custom');
    const pet = getPrintCompanions(c, 'it').find(p => p.name === 'Fido')!;
    const id = getConditions().find(cond => cond.name === 'Prone')!.id;
    const updated = { ...c, minionStates: { [pet.key]: { conditions: [{ id }] } } };
    for (const lang of ['it', 'en'] as const) {
        const lines = getPrintCompanions(updated, lang).find(p => p.name === 'Fido')!.lines;
        expect(lines.some(l => l.id === 'missing')).toBe(true);
        expect(lines.find(l => l.id === 'effects')?.text).toBe(lang === 'it' ? 'Prono' : 'Prone');
    }
});

it('la Spira d’Aspide stampa una sola portata effettiva con e senza scintilla', () => {
    const c = fixture('O3S2-esemplare-lama-fluente-L12');
    const ikons = c.exemplarIkons!;
    for (const index of [0, 1]) {
        const character = { ...c, exemplarIkons: { ...ikons, activeIkon: ikons.selectedIkons[index] } };
        for (const language of ['it', 'en'] as const) {
            const row = getStrikeRows(character, { language }).find(r => r.key === 'qa-0')!;
            expect.soft(row.traits.filter(t => /^(Reach|Portata)/.test(t))).toEqual([
                language === 'it' ? (index ? 'Portata 3 m' : 'Portata 4,5 m') : (index ? 'Reach 10 ft' : 'Reach 15 ft'),
            ]);
        }
    }
});

it('Cry Havoc! preparata a 19 resta salvata ma non utilizzabile sotto il 19', () => {
    const c = fixture('css1/CSS1-comandante-cry-havoc-L19');
    for (const level of [19, 1, 5, 18, 19]) {
        const current = { ...c, level };
        expect.soft(getPreparedTactics(current).map(t => t.name)).toEqual(level === 19 ? ['Cry Havoc!'] : []);
        expect.soft(getFolioTacticIds(current)).toHaveLength(level === 19 ? 1 : 0);
        expect(current.tactics!.known).toHaveLength(1);
        expect.soft(getPrintActions(current, 'en').some(a => a.name === 'Cry Havoc!')).toBe(level === 19);
        expect(current.tactics!.prepared).toHaveLength(1);
    }
    const saved = setPreparedTactics({ ...c, level: 5 }, []);
    expect(getPreparedTactics({ ...saved, level: 19 }).map(t => t.name)).toEqual(['Cry Havoc!']);
});
