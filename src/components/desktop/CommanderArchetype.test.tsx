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
import { addTacticToFolio, getCommanderTactics, getFolioTacticIds, getPreparedTacticIds } from '../../utils/commanderTactics';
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
