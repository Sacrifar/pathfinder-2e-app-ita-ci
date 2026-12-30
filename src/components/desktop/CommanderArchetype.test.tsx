/**
 * Le tattiche sulla scheda con la sola Dedizione del Comandante: finestra «Archetipo Comandante», pannello nella scheda Azioni, sezione accanto
 * alle armi, righe di scelta nel piano. Il Comandante di classe resta com'era.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { addTacticToFolio, getCommanderTactics, getFolioTacticIds, getLearnedTacticIds, getPreparedTacticIds, getTacticsFolioSize } from '../../utils/commanderTactics';
import { togglePreparedTacticOnCharacter } from '../../utils/sheetCharacterActions';
import { getTactics } from '../../data/tactics';
import { needsBannerAura } from '../../utils/tacticBannerAura';
import { collectSituationalEffects } from '../../utils/situationalEffects';
import { setSituationToggle } from '../../utils/situationalToggles';
import { buildLevelSections } from './levelSections';
import { getAvailableClassModals } from './ClassModalHost';
import { CommanderModal } from './CommanderModal';
import { TacticsPanel } from './TacticsPanel';
import { TacticBrowser } from './TacticBrowser';
import { WeaponsPanel } from './WeaponsPanel';

const ui = { language: 'en' as 'en' | 'it' };
beforeEach(() => { ui.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const render = (node: React.ReactElement) => renderToStaticMarkup(<LanguageProvider>{node}</LanguageProvider>);
const text = (node: React.ReactElement) => render(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const noop = () => undefined;

const entry = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' };
};
const basic = () => getCommanderTactics().filter(t => t.tier === 'basic');
const expert = () => getCommanderTactics().filter(t => t.tier === 'expert');

function sheet(className: string, level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}): Character {
    return recalculateCharacter({ ...createEmptyCharacter(), id: 'arch', level, classId: getClassIdByName(className)!, feats, ...extra });
}
const withDedication = (level = 4, feats: CharacterFeat[] = []) => {
    const [a, b] = basic();
    return sheet('Fighter', level, [entry('Commander Dedication', 2), ...feats], { tactics: { known: [a.id, b.id, expert()[0].id], prepared: [a.id] } });
};

describe('accesso dalla scheda', () => {
    it('con la Dedizione c’è la finestra «Archetipo Comandante»; il Comandante di classe ha la sua e basta', () => {
        expect(getAvailableClassModals(withDedication()).map(m => m.key)).toContain('commander-arch');
        const commander = sheet('Commander', 4, [entry('Commander Dedication', 2)]);
        expect(getAvailableClassModals(commander).map(m => m.key)).toEqual(['commander']);
    });

    it('Classe Doppia: col Comandante da seconda classe resta la finestra di classe; senza, c’è quella dell’archetipo con le sue righe', () => {
        const dual = (second: string, feats: CharacterFeat[]) => sheet('Fighter', 4, feats, {
            secondaryClassId: getClassIdByName(second)!,
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
        });
        const second = getAvailableClassModals(dual('Commander', [entry('Commander Dedication', 2)])).map(m => m.key);
        expect(second).toContain('commander');
        expect(second).not.toContain('commander-arch');
        const neither = dual('Ranger', [entry('Commander Dedication', 2)]);
        expect(getAvailableClassModals(neither).map(m => m.key)).toContain('commander-arch');
        expect(text(<TacticsPanel character={neither} />)).toContain('Prepared (0/1)');
    });
});

describe('finestra del Comandante come archetipo', () => {
    const modal = (c: Character, tab?: 'overview' | 'tactics' | 'banner') =>
        <CommanderModal isOpen onClose={noop} character={c} onCharacterUpdate={noop} initialTab={tab} />;

    it('panoramica: titolo dell’archetipo, tattiche preparate, niente testo della classe', () => {
        const html = text(modal(withDedication()));
        expect(html).toContain('Commander Archetype');
        expect(html).toContain(basic()[0].name);
        expect(html).not.toContain('You approach battle');
        expect(html).toContain('Tactics (1/1)');
        ui.language = 'it';
        expect(text(modal(withDedication()))).toContain('Archetipo Comandante');
    });

    it('stendardo: aura di 9 m solo per le tattiche, niente +1 alla paura, niente Reazioni Addestrate', () => {
        const en = text(modal(withDedication(), 'banner'));
        expect(en).toContain('30-foot aura');
        expect(en).not.toContain('+1 status bonus to Will saves and DCs against fear effects (');
        expect(en).not.toContain('Drilled Reactions');
        expect(en).toContain('Squadmates');
        ui.language = 'it';
        expect(text(modal(withDedication(), 'banner'))).toContain('aura di 9 m');
    });

    it('il Comandante di classe tiene il bonus e le Reazioni Addestrate', () => {
        const html = text(modal(sheet('Commander', 4), 'banner'));
        expect(html).toContain('+1 status bonus to Will saves');
        expect(html).toContain('Drilled Reactions');
    });
});

describe('pannelli delle tattiche', () => {
    it('scheda Azioni: solo il folio permesso, preparate sul massimo giusto, raggio dello stendardo', () => {
        const html = text(<TacticsPanel character={withDedication()} onTogglePreparedTactic={noop} />);
        expect(html).toContain(basic()[0].name);
        expect(html).not.toContain(expert()[0].name);
        expect(html).toContain('Prepared (1/1)');
        expect(html).toContain('30-foot aura');
    });

    it('scheda Azioni del Comandante di classe: il massimo non è più fisso a 3, niente nota dell’archetipo', () => {
        const html = text(<TacticsPanel character={sheet('Commander', 7)} />);
        expect(html).toContain('Prepared (0/4)');
        expect(html).not.toContain('30-foot aura');
    });

    it('accanto alle armi: le tattiche giornaliere anche con la sola Dedizione', () => {
        const html = text(<DiceRollerProvider><WeaponsPanel character={withDedication()} onCharacterUpdate={noop} /></DiceRollerProvider>);
        expect(html).toContain('Daily Tactics');
        expect(html).toContain('1 / 1');
        expect(html).not.toContain(expert()[0].name);
    });

    it('la scelta del folio offre solo i gradi aperti', () => {
        const html = text(<TacticBrowser onClose={noop} onSelect={noop} characterLevel={8} allowedTiers={['basic']} />);
        expect(html).toContain(basic()[0].name);
        expect(html).not.toContain(expert()[0].name);
    });
});

describe('stendardo spento', () => {
    const tactic = (name: string) => getTactics().find(t => t.name === name)!;
    const carrying = (name: string) => sheet('Fighter', 4, [entry('Commander Dedication', 2)], { tactics: { known: [tactic(name).id], prepared: [tactic(name).id] } });
    const off = (c: Character) => recalculateCharacter(setSituationToggle(c, 'commanders-banner', false));
    const panels = (c: Character) => [
        text(<TacticsPanel character={c} />),
        text(<DiceRollerProvider><WeaponsPanel character={c} onCharacterUpdate={noop} /></DiceRollerProvider>),
    ];

    it('le tattiche che chiedono l’aura sono tutte meno cinque', () => {
        expect(getTactics().filter(t => !needsBannerAura(t.description)).map(t => t.name).sort())
            .toEqual(['Double Team', 'Mountaineering Training', 'Naval Training', 'Pincer Attack', 'Reload!']);
    });

    it('con la sola Dedizione il pannello situazionale ha la riga dello stendardo, accesa; spegnerla si vede sulle tattiche', () => {
        const on = carrying('Strike Hard!');
        const groups = collectSituationalEffects(on).groups.filter(g => g.toggle === 'commanders-banner');
        expect(groups.map(g => g.on)).toEqual([true]);
        for (const html of panels(on)) expect(html).not.toContain('Banner off');
        for (const html of panels(off(on))) expect(html).toContain('Banner off: this tactic needs your banner');
        ui.language = 'it';
        for (const html of panels(off(on))) expect(html).toContain('Stendardo spento: serve la sua aura');
    });

    // Per la classe l'interruttore mette in pausa il +1 («You can pause or resume this effect»): l'aura per le tattiche resta con lo stendardo in vista
    it('una tattica che non chiede l’aura resta usabile; il Comandante di classe non ha l’avviso', () => {
        for (const html of panels(off(carrying('Reload!')))) expect(html).not.toContain('Banner off');
        const commander = sheet('Commander', 4, [], { tactics: { known: [tactic('Strike Hard!').id], prepared: [] } });
        for (const html of panels(off(commander))) expect(html).not.toContain('Banner off');
    });

    it('la riga dello stendardo non c’è con il folio vuoto o con sole tattiche senza aura', () => {
        const rows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === 'commanders-banner').length;
        expect(rows(sheet('Fighter', 4, [entry('Commander Dedication', 2)]))).toBe(0);
        expect(rows(carrying('Reload!'))).toBe(0);
        expect(rows(carrying('Strike Hard!'))).toBe(1);
    });
});

describe('folio di ogni riga del piano e preparate visibili', () => {
    const [b1, b2, b3, b4, b5] = basic();
    const planned = () => sheet('Fighter', 2, [entry('Commander Dedication', 2), entry('Tactical Excellence', 4), entry('Tactical Excellence', 8)],
        { tactics: { known: [b1.id, b2.id], prepared: [b1.id] } });
    const counts = (c: Character) => buildLevelSections({
        character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name, choiceSummary: () => '',
        ancestryName: '', className: '', secondaryClassName: '', backgroundName: '', heritageName: '',
        onOpenSelection: () => undefined, onOpenFeatBrowser: () => undefined,
    } as unknown as Parameters<typeof buildLevelSections>[0]).flatMap(s => s.choices).filter(r => r.type === 'tactics').map(r => r.value);

    it('una tattica scelta in una riga futura compare lì, senza preparate nascoste né scelte in più', () => {
        expect(counts(planned())).toEqual(['2/2', '2/4', '2/6']);
        let c = addTacticToFolio(planned(), b3.id, 4);
        expect(getFolioTacticIds(c, 4)).toContain(b3.id);
        expect(counts(c)).toEqual(['2/2', '3/4', '3/6']);
        expect(c.tactics!.prepared).toEqual([b1.id]);
        c = addTacticToFolio(c, b4.id, 4);
        const full = addTacticToFolio(c, b5.id, 4);
        expect(full.tactics).toEqual(c.tactics);
        const e = expert()[0].id;
        const later = addTacticToFolio(c, e, 8);
        expect(getFolioTacticIds(later, 8)).toContain(e);
        expect(later.tactics!.prepared).toEqual([b1.id]);
    });

    it('togliere una preparata non fa ricomparire quelle nascoste dal massimo', () => {
        const c = sheet('Fighter', 4, [entry('Commander Dedication', 2), entry('Tactical Excellence', 4)],
            { tactics: { known: [b1.id, b2.id, b3.id, b4.id], prepared: [b1.id, b2.id, b3.id] } });
        const without = togglePreparedTacticOnCharacter(c, b2.id)!;
        expect(getPreparedTacticIds(without)).toEqual([b1.id]);
        expect(getPreparedTacticIds(togglePreparedTacticOnCharacter(without, b4.id)!)).toEqual([b1.id, b4.id]);
    });

    it('Comandante di classe sceso di livello: le preparate oltre il massimo sono nascoste, non cancellate', () => {
        const four = [b1.id, b2.id, b3.id, b4.id];
        const at7 = sheet('Commander', 7, [], { tactics: { known: [...four, b5.id], prepared: four } });
        const at5 = recalculateCharacter({ ...at7, level: 5 });
        expect(getPreparedTacticIds(at5)).toEqual(four.slice(0, 3));
        expect(text(<TacticsPanel character={at5} />)).toContain('Prepared (3/3)');
        expect(at5.tactics!.prepared).toEqual(four);
        expect(getPreparedTacticIds(recalculateCharacter({ ...at5, level: 7 }))).toEqual(four);
        // togliendone una la quarta non ricompare
        expect(getPreparedTacticIds(togglePreparedTacticOnCharacter(at5, b2.id)!)).toEqual([b1.id, b3.id]);
    });

    it('per la Dedizione le esperte sono dall’8°, per la classe dal 7°', () => {
        const dedication = sheet('Fighter', 8, [entry('Commander Dedication', 2), entry('Tactical Excellence', 4), entry('Tactical Excellence', 8)],
            { tactics: { known: [expert()[0].id], prepared: [expert()[0].id] } });
        const commander = sheet('Commander', 7, [], { tactics: { known: [expert()[0].id], prepared: [expert()[0].id] } });
        const views = (c: Character) => [
            text(<TacticsPanel character={c} />),
            text(<DiceRollerProvider><WeaponsPanel character={c} onCharacterUpdate={noop} /></DiceRollerProvider>),
        ];
        for (const html of views(dedication)) expect(html).toContain('Expert (Level 8+)');
        for (const html of views(commander)) expect(html).toContain('Expert (Level 7+)');
        expect(text(<TacticBrowser onClose={noop} onSelect={noop} characterLevel={8} allowedTiers={['basic', 'expert']} maxExpert={2} />)).toContain('Expert (Level 8+)');
    });
});

describe('piano', () => {
    const rows = (c: Character) => buildLevelSections({
        character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name, choiceSummary: () => '',
        ancestryName: '', className: '', secondaryClassName: '', backgroundName: '', heritageName: '',
        onOpenSelection: () => undefined, onOpenFeatBrowser: () => undefined,
    } as unknown as Parameters<typeof buildLevelSections>[0]).flatMap(s => s.choices);
    const tactics = (c: Character) => rows(c).filter(r => r.type === 'tactics').map(r => [r.id, r.value]);

    const groups = () => (['basic', 'expert', 'master', 'legendary'] as const).map(tier =>
        getCommanderTactics().filter(t => t.tier === tier).map(t => t.id));

    it.each([[7, 7], [15, 9], [19, 11]])('solo base dalla riga del %i° fino a %i posti', (row, size) => {
        const [base] = groups();
        let c = sheet('Commander', 1);
        for (const [i, id] of base.slice(0, size).entries()) {
            const level = i < 5 ? 1 : i < 7 ? 7 : i < 9 ? 15 : 19;
            c = addTacticToFolio(c, id, level);
        }
        expect(c.tactics?.known).toEqual(base.slice(0, size));
        expect(addTacticToFolio(c, base[size], row)).toBe(c);
    });

    it('solo base al 20° anche riaprendo la riga del 1°, poi discesa e risalita', () => {
        const [base] = groups();
        let c = sheet('Commander', 20);
        for (const id of base.slice(0, 11)) c = addTacticToFolio(c, id, 1);
        expect(c.tactics?.known).toEqual(base.slice(0, 11));
        for (const level of [20, 1, 7, 15, 19, 20]) {
            const current = { ...c, level };
            expect(addTacticToFolio(current, base[11])).toBe(current);
            expect(getFolioTacticIds(current)).toEqual(base.slice(0, 11));
        }
    });

    it('una leggendaria non libera il posto impegnato dalla terza esperta al 7°', () => {
        const [base, esperte, , leggendarie] = groups();
        let c = sheet('Commander', 1);
        for (const id of esperte.slice(0, 3)) c = addTacticToFolio(c, id, 7);
        expect(tactics(c)[0]).toEqual(['tactics1', '1/5']);
        c = addTacticToFolio(c, leggendarie[0], 19);
        expect.soft(tactics(c)[0]).toEqual(['tactics1', '1/5']);
        for (const id of base.slice(0, 4)) c = addTacticToFolio(c, id, 1);
        expect.soft(tactics(c).map(row => row[1])).toEqual(['5/5', '7/7', '7/9', '8/11']);
        for (const level of [1, 7]) expect(addTacticToFolio(c, base[4], level)).toBe(c);
        for (const level of [15, 19, 20]) {
            const next = addTacticToFolio(c, base[4], level);
            expect(next.tactics?.known).toEqual([...c.tactics!.known, base[4]]);
        }
    });

    it('ogni aggiunta rispetta la soglia attuale e quelle future per ogni combinazione dei quattro gradi', { timeout: 30000 }, () => {
        const tiers = groups();
        const levels = [1, 7, 15, 19];
        const sizes = [5, 7, 9, 11];
        const start = sheet('Commander', 1, [], { tactics: { known: [], prepared: [] } });
        // Il vincolo dipende solo dai quattro conteggi. Da ciascuno stato proviamo tutti i passi
        // successivi e conserviamo un folio reale, costruito solo da addTacticToFolio.
        const plans = new Map([['0,0,0,0', start]]);
        for (const [key, c] of plans) {
            const counts = key.split(',').map(Number);
            const before = [...c.tactics!.known];
            const prepared = [...c.tactics!.prepared];
            const free = sizes.map((max, i) => max - counts.slice(0, i + 1).reduce((a, b) => a + b));
            for (const [i, level] of levels.entries()) {
                const occupied = sizes[i] - Math.min(...free.slice(i));
                expect(getLearnedTacticIds(c, level), `${key} al ${level}°`).toHaveLength(occupied);
            }
            for (const [tier, ids] of tiers.entries()) {
                const id = ids[counts[tier]];
                if (!id) continue;
                const added = counts.map((n, i) => n + Number(i === tier));
                for (let level = 1; level <= 20; level++) {
                    const next = addTacticToFolio({ ...c, level }, id, level);
                    const current = levels.filter(min => min <= level).length - 1;
                    const fits = sizes.every((max, i) => i < current || added.slice(0, i + 1).reduce((a, b) => a + b) <= max);
                    const allowed = fits && level >= levels[tier];
                    const label = `${key} + ${tier} al ${level}°`;
                    expect(next.tactics!.known, label).toEqual(allowed ? [...before, id] : before);
                    expect(next.tactics!.prepared, label).toEqual(expect.arrayContaining(prepared));
                    if (allowed && !plans.has(added.join(','))) plans.set(added.join(','), next);
                }
            }
            expect(c.tactics!.known).toEqual(before);
            expect(c.tactics!.prepared).toEqual(prepared);
        }
        expect(plans.has('4,2,2,3')).toBe(true);
        expect(plans.has('5,2,2,2')).toBe(true);
        expect(plans.has('11,0,0,0')).toBe(true);
    });

    it('capienze dal 1° al 20° e ritorno: scelte future, posti liberi e riaddestramenti', () => {
        const commander = sheet('Commander', 1);
        const tiers = groups();
        const levels = Array.from({ length: 20 }, (_, i) => i + 1);
        // Posti occupati ai quattro gradi, compresi quelli riaddestrati. Il folio resta immutato.
        for (const [counts, occupied] of [
            [[0, 2, 0, 0], [0, 2, 2, 2]],
            [[4, 2, 2, 2], [4, 6, 8, 10]],
            [[5, 2, 2, 2], [5, 7, 9, 11]],
            [[4, 2, 2, 3], [5, 7, 9, 11]],
            [[3, 2, 2, 3], [4, 6, 8, 10]],
            [[4, 3, 0, 0], [5, 7, 7, 7]],
        ]) {
            const known = tiers.flatMap((ids, i) => ids.slice(0, counts[i]));
            const snapshot = { known, prepared: known.slice(-2) };
            const c = { ...commander, tactics: structuredClone(snapshot) };
            for (const level of [...levels, ...levels.slice().reverse()]) {
                const current = { ...c, level };
                const index = [7, 15, 19].filter(n => n <= level).length;
                const size = [5, 7, 9, 11][index];
                expect(getTacticsFolioSize(current)).toBe(size);
                expect(getLearnedTacticIds(current).length, `${counts} al ${level}°`).toBe(occupied[index]);
                expect(getFolioTacticIds(current)).toHaveLength(counts.slice(0, index + 1).reduce((a, b) => a + b));
                // Una base può essere imparata anche nei posti guadagnati dopo il 1°.
                const next = addTacticToFolio(current, tiers[0][5]);
                expect(next.tactics?.known).toHaveLength(known.length + Number(occupied[index] < size));
                expect(next.tactics?.known).toEqual(expect.arrayContaining(known));
                expect(current.tactics).toEqual(snapshot);
            }
        }
    });

    it('anche Espansione Tattica dà posti futuri, poi correnti al livello del talento', () => {
        const [base, esperte] = groups();
        const c = sheet('Commander', 1, [entry('Tactical Expansion', 2)], {
            tactics: { known: [...base.slice(0, 4), ...esperte.slice(0, 4)], prepared: [] },
        });
        expect(tactics(c).slice(0, 3)).toEqual([['tactics1', '4/5'], ['tactics2', '6/7'], ['tactics7', '8/9']]);
        const full = addTacticToFolio(c, base[4]);
        expect(tactics(full).slice(0, 3)).toEqual([['tactics1', '5/5'], ['tactics2', '7/7'], ['tactics7', '9/9']]);
        expect(addTacticToFolio(full, base[5], 2)).toBe(full);
    });

    it('piano dal basso e dall’alto, anche da seconda classe, senza perdere le scelte già fatte', () => {
        const tiers = groups();
        const full = [['tactics1', '5/5'], ['tactics7', '7/7'], ['tactics15', '9/9'], ['tactics19', '11/11']];
        for (const start of [sheet('Commander', 1), sheet('Fighter', 1, [], {
            secondaryClassId: getClassIdByName('Commander')!,
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
        })]) {
            for (const order of [[0, 1, 2, 3], [3, 2, 1, 0]]) {
                let c = start;
                const planned: string[] = [];
                for (const i of order) {
                    for (const id of tiers[i].slice(0, i === 0 ? 5 : 2)) {
                        c = addTacticToFolio(c, id, [1, 7, 15, 19][i]);
                        planned.push(id);
                        expect(c.tactics?.known).toEqual(planned);
                    }
                }
                expect(tactics(c)).toEqual(full);
                expect(tactics({ ...c, level: 20 })).toEqual(full);
            }
        }
    });

    it('folio riaddestrato: piano completo, nessuna dodicesima tattica, preparazione limitata al livello', () => {
        const ids = (tier: string, count: number) => getCommanderTactics().filter(t => t.tier === tier).slice(0, count).map(t => t.id);
        const known = [...ids('basic', 4), ...ids('expert', 2), ...ids('master', 2), ...ids('legendary', 3)];
        const c = sheet('Commander', 19, [], { tactics: { known, prepared: known.slice(-3) } });
        expect.soft(tactics(c)).toEqual([['tactics1', '5/5'], ['tactics7', '7/7'], ['tactics15', '9/9'], ['tactics19', '11/11']]);
        for (const level of [1, 19]) expect.soft(addTacticToFolio(c, basic()[4].id, level).tactics).toEqual(c.tactics);
        const low = { ...c, level: 1 };
        expect(getFolioTacticIds(low)).toEqual(ids('basic', 4));
        expect(low.tactics?.known).toEqual(known);
        expect(getPreparedTacticIds(low)).toEqual([]);
        expect(togglePreparedTacticOnCharacter(low, known[10])).toBeNull();
        const name = getCommanderTactics().find(t => t.id === known[10])!.name;
        expect(text(<DiceRollerProvider><WeaponsPanel character={low} onCharacterUpdate={noop} /></DiceRollerProvider>)).not.toContain(name);
        expect(getPreparedTacticIds({ ...low, level: 19 })).toEqual(known.slice(-3));
    });

    it('con la Dedizione: una riga al suo livello e una all’Eccellenza Tattica, col folio di quel livello', () => {
        const c = withDedication(4, [entry('Tactical Excellence', 4)]);
        expect(tactics(c)).toEqual([['tactics2', '2/2'], ['tactics4', '2/4']]);
        // Eccellenza Tattica ha due ChoiceSet di Foundry (quali tattiche): la scelta è già la riga «Tattiche», nessuna sottoriga sotto il talento
        const childrenOf = (sheetWithFeats: Character, index: number) => rows(sheetWithFeats).filter(r => r.parentId === `feat-${index}`);
        const excellence = c.feats.findIndex(f => f.featId === entry('Tactical Excellence', 4).featId);
        expect(excellence).toBeGreaterThanOrEqual(0);
        expect(childrenOf(c, excellence)).toEqual([]);
        // controprova: un talento con una scelta ha la sua sottoriga, trovata allo stesso modo
        const control = withDedication(4, [entry('Assurance', 4)]);
        expect(childrenOf(control, control.feats.findIndex(f => f.featId === entry('Assurance', 4).featId)).length).toBeGreaterThan(0);
    });

    it('il Comandante di classe con Espansione Tattica non ha le due scelte vuote sotto il talento', () => {
        const c = sheet('Commander', 4, [entry('Tactical Expansion', 2)]);
        const index = c.feats.findIndex(f => f.featId === entry('Tactical Expansion', 2).featId);
        expect(rows(c).filter(r => r.parentId === `feat-${index}`)).toEqual([]);
    });

    it('il Comandante di classe ha le righe di prima', () => {
        expect(tactics(sheet('Commander', 7))).toEqual([['tactics1', '0/5'], ['tactics7', '0/7'], ['tactics15', '0/9'], ['tactics19', '0/11']]);
    });
});
