// @vitest-environment happy-dom
/**
 * Modifiche di un incantesimo (Spell Trickster) nel pannello incantesimi, lotto 2 di sf2-spellshape. Il selettore «Normale / Modifica» sta accanto al nome
 * dell'incantesimo in TUTTI i punti dove compare (tabella dei 6 punti raggiungibili con una fixture: riga del repertorio, riga del secondo incantesimo dello
 * slot, elenco del repertorio del Mago, voci d'archetipo (trucchetti e ranghi), riga innata); la scelta è del personaggio, per incantesimo, quindi due righe dello
 * stesso incantesimo mostrano la stessa; sotto il nome la descrizione del talento (italiano in italiano), il nome della modifica nel titolo della finestra dei dadi e
 * una sezione nel dettaglio. Usarlo non apre il dettaglio né la finestra dei dadi. Lotto 3a: i NUMERI (dadi di Choking Smoke e Lingering Flames nella riga e nella
 * finestra, al rango del lancio; il tiro per colpire aggiunto da Forceful Push e Animate Net) al posto del vecchio marcatore «dadi diversi».
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { mainSpellRepertoire } from '../../utils/mainSpellRepertoire';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { setSpellModification } from '../../utils/spellModifications';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const spellByName = (name: string) => getSpells().find(s => s.name === name)!;
const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };
/** La Dedizione che tutte le modifiche richiedono: senza, i talenti non hanno effetto */
const TRICKSTER = feat('spell-trickster-dedication', 2);
const FEATS = [TRICKSTER, feat('scattered-fire', 8), feat('lingering-flames', 8)];

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}
const mount = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
};
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
const pick = async (select: HTMLSelectElement, value: string) => {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
};
const selects = () => Array.from(container.querySelectorAll('select.spell-modification-select')) as HTMLSelectElement[];
const openRank = async (rank: number) => {
    if (container.querySelector(`[id="spell-rank-rows-${rank}"]`)) return;
    // il titolo del rango è nella lingua dell'interfaccia: si riconosce dal numero
    const toggle = Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-rank-toggle')).find(b => new RegExp(`\\b${rank}\\b`).test(b.textContent ?? ''));
    if (toggle) await click(toggle);
};

const caster = (cls: string, level: number, spellcasting: Record<string, unknown>, extra: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: `pg-mod-${cls}`, level, classId: getClassIdByName(cls)!, feats: FEATS,
        spellcasting: { ...base.spellcasting!, proficiency: 'trained', ...spellcasting }, ...extra,
    } as Character);
};
const withSpellcasting = (c: Character, patch: Record<string, unknown>): Character => ({ ...c, spellcasting: { ...c.spellcasting!, ...patch } }) as Character;

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

interface Site { label: string; build: () => Character; prepare?: () => Promise<void> }
const FIREBALL = () => spellId('Fireball');
it('Fenice mostra il dono di quarto grado solo nella riga appresa', async () => {
    const c = caster('Sorcerer', 7, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'primal', knownSpells: [] }, {
        classSpecializationId: 'bloodline_phoenix', feats: [],
    });
    await mount(c);
    await openRank(2);
    expect(container.querySelector('#spell-rank-rows-2')?.textContent).not.toContain('Cleanse Affliction');
    await openRank(4);
    expect(container.querySelector('#spell-rank-rows-4')?.textContent).toContain('Cleanse Affliction');
});

it.each(['Sorcerer', 'Oracle', 'Psychic', 'Bard', 'Summoner'])('%s rimuove solo il grado base e riacquista una versione dalla riga rimasta', async cls => {
    const name = cls === 'Sorcerer' ? 'Cleanse Affliction' : 'Dispel Magic';
    const id = spellId(name);
    const base = prepareStoredCharacter({ ...createEmptyCharacter(), level: 7, classId: getClassIdByName(cls)!,
        classSpecializationId: cls === 'Sorcerer' ? 'bloodline_phoenix' : undefined });
    const c = withSpellcasting(base, { knownSpells: [...base.spellcasting!.knownSpells, id],
        grantedSpells: base.spellcasting!.grantedSpells?.filter(g => g !== id), heightenedSpells: [{ spellId: id, heightenedLevel: 3 }] });
    await mount(c);
    const row = (rank: number) => Array.from(container.querySelectorAll('#spell-rank-rows-' + rank + ' .spell-row'))
        .find(r => r.querySelector('.spell-row-name')?.textContent?.includes(name));
    await click(row(2)!.querySelector('.spell-remove-btn')!);
    const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify(latest)));
    const ranks = mainSpellRepertoire(reopened, reopened.spellcasting!.knownSpells, getSpellByStoredId);
    expect.soft(ranks.entries.get(id)?.learned).toEqual(new Set(cls === 'Sorcerer' ? [3, 4] : [3]));
    expect.soft(row(2)).toBeUndefined();
    expect(row(3)).toBeTruthy();
    if (cls !== 'Sorcerer') {
        await pick(row(3)!.querySelector('.heightened-add-select')!, '4');
        expect(row(4)).toBeTruthy();
        expect(row(2)).toBeUndefined();
    }
});

it('Fenice riacquista il solo terzo grado dal dono di quarto', async () => {
    const c = caster('Sorcerer', 7, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'primal', knownSpells: [] }, {
        classSpecializationId: 'bloodline_phoenix', feats: [],
    });
    await mount(c);
    const row = (rank: number) => Array.from(container.querySelectorAll('#spell-rank-rows-' + rank + ' .spell-row'))
        .find(r => r.textContent?.includes('Cleanse Affliction'));
    const select = row(4)!.querySelector<HTMLSelectElement>('.heightened-add-select')!;
    expect(select).toBeTruthy();
    expect(Array.from(select.options, o => o.value)).toEqual(['', '3']);
    await pick(select, '3');
    expect(row(2)).toBeUndefined();
    expect(row(3)).toBeTruthy();
    expect(row(4)).toBeTruthy();
    await click(row(3)!.querySelector('.spell-remove-btn')!);
    expect(row(3)).toBeUndefined();
    expect(row(4)).toBeTruthy();
});

it.each(['it', 'en'])('una firma sospesa si legge e si toglie anche sul dono in %s', async language => {
    localStorage.setItem('pf2e-language', language);
    const heal = spellId('Heal'), fear = spellId('Fear');
    const c = caster('Sorcerer', 2, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'divine',
        knownSpells: [fear], signatureSpells: [heal, fear] }, { classSpecializationId: 'bloodline_angelic', feats: [] });
    expect(c.spellcasting!.grantedSpells).toContain(heal);
    await mount(c);
    const label = language === 'it' ? 'Distintivo sospeso' : 'Inactive signature';
    for (const id of [fear, heal]) {
        const box = container.querySelector<HTMLInputElement>(`[data-testid="signature-${id}"]`);
        expect.soft(box?.checked).toBe(true);
        expect.soft(box?.disabled).toBe(false);
        const row = box?.closest('.spell-row');
        expect.soft(row?.textContent ?? '').toContain(label);
        expect.soft(row?.querySelector('.spell-row-name')?.getAttribute('aria-label') ?? '').toContain(label);
        expect(row?.querySelector('.signature-icon')).toBeFalsy();
        if (box) await click(box);
        expect.soft(latest.spellcasting!.signatureSpells).not.toContain(id);
    }
    expect(container.textContent).not.toContain(label);
});

it('L4.4 il prestito di Evoluzione Arcana è al grado scelto e si modifica dal talento', async () => {
    const c = caster('Sorcerer', 8, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }, {
        classSpecializationId: 'bloodline_imperial',
        feats: [{ ...feat('arcane-evolution', 4), choiceMap: { dailySpell: FIREBALL(), dailyRank: '4' } }],
    });
    await mount(c);
    await openRank(4);
    const row = Array.from(container.querySelectorAll('#spell-rank-rows-4 .spell-row')).find(r => r.textContent?.includes('Fireball'));
    expect(row?.textContent).toContain('Fireball');
    expect(row?.querySelector('.signature-icon, .spell-row-signature, .spell-remove-btn')).toBeNull();
});

const SITES: Site[] = [
    { label: 'riga del repertorio (SpellRow, Stregone)', build: () => caster('Sorcerer', 10, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [FIREBALL()] }) },
    {
        label: 'riga del secondo incantesimo dello slot (Split Slot)',
        build: () => withSpellcasting(
            caster('Wizard', 12, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [] }, { feats: [...FEATS, feat('split-slot', 6)] }),
            { preparedSlots: { 3: [{ spellId: spellId('Shield'), altSpellId: FIREBALL() }] } },
        ),
        prepare: () => openRank(3),
    },
    { label: 'elenco del repertorio del Mago', build: () => caster('Wizard', 10, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [FIREBALL()] }) },
    {
        label: 'voci d\'archetipo, ranghi (renderArchetypeEntry)',
        build: () => {
            const bard = caster('Bard', 10, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'occult', knownSpells: [] });
            const entry = { archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: { 3: { max: 2, used: 0 } }, knownSpells: [FIREBALL()], cantrips: 0 };
            return withSpellcasting(bard, { archetypeEntry: entry });
        },
    },
    {
        label: 'riga innata',
        build: () => withSpellcasting(caster('Sorcerer', 10, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }), {
            innateSpells: [{ spellId: FIREBALL(), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' }],
        }),
        prepare: async () => { await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''))!); },
    },
];
// level 10 Sorcerer: feats of level 8 are active; the Split Slot Wizard is level 12 (rank 3 closed by default)

describe.each(SITES.map(s => [s.label, s] as const))('punto: %s', (_label, site) => {
    const open = async (c: Character) => { await mount(c); await site.prepare?.(); };
    it('il selettore c\'è con un nome accessibile e le modifiche del personaggio; scegliere una salva la scelta per l\'incantesimo', async () => {
        await open(site.build());
        const [sel] = selects();
        expect(sel, 'selettore «Normale / Modifica»').toBeTruthy();
        expect(sel.getAttribute('aria-label')).toBeTruthy();
        expect(Array.from(sel.options).map(o => o.textContent)).toEqual(['Normal', 'Lingering Flames', 'Scattered Fire']);
        await pick(sel, 'scattered-fire');
        expect(latest.spellModification).toEqual({ fireball: 'scattered-fire' });
        expect(selects()[0].value).toBe('scattered-fire');
    });
    it('scelta attiva: la descrizione del talento sotto il nome (italiano in italiano)', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await open(setSpellModification(site.build(), spellByName('Fireball'), 'scattered-fire'));
        const text = container.querySelector('[data-testid="spell-modification-text"]') as HTMLElement;
        expect(text, 'riga di testo della modifica').toBeTruthy();
        const f = getFeats().find(x => x.id === 'scattered-fire')!;
        expect(text.textContent ?? '').toContain(f.nameIt!);
    });
    it('Normale: nessuna riga di testo', async () => {
        await open(site.build());
        expect(container.querySelector('[data-testid="spell-modification-text"]')).toBeNull();
    });
    it('usare il selettore non apre il dettaglio né la finestra dei dadi', async () => {
        await open(site.build());
        await click(selects()[0]);
        await pick(selects()[0], 'lingering-flames');
        expect(container.querySelector('.spell-detail-modal')).toBeNull();
        expect(api.pendingSpellData).toBeNull();
    });
    it('Lingering Flames (dadi cambiati, lotto 3a): nessun marcatore «dadi diversi» sulla riga, i numeri sono applicati', async () => {
        await open(setSpellModification(site.build(), spellByName('Fireball'), 'lingering-flames'));
        expect(container.querySelector('[data-testid="spell-modification-dice-note"]')).toBeNull();
        expect(container.textContent ?? '').not.toMatch(/different dice|dadi diversi/i);
    });
    it('layout: il selettore e il testo sono una riga a tutta larghezza, ULTIMO figlio della riga; mai dentro la cella del nome (nowrap, ellipsis, sottolineatura, barratura)', async () => {
        await open(setSpellModification(site.build(), spellByName('Fireball'), 'scattered-fire'));
        const block = container.querySelector('[data-testid="spell-modification"]') as HTMLElement;
        expect(block).toBeTruthy();
        expect(block.closest('.spell-row-name'), 'fuori dalla cella del nome').toBeNull();
        const row = block.parentElement as HTMLElement;
        expect(row.classList.contains('spell-row') || row.classList.contains('repertoire-item'), 'figlio diretto della riga (o della voce dell\'elenco)').toBe(true);
        expect(row.lastElementChild, 'ultimo figlio').toBe(block);
        expect(block.querySelector('br'), 'niente a capo dentro il nome').toBeNull();
        expect(block.getAttribute('style'), 'nessuno stile in linea').toBeNull();
    });
});

describe('voci d\'archetipo, trucchetti (il secondo blocco di renderArchetypeEntry)', () => {
    it('un trucchetto modificabile (Telekinetic Hand: Forceful Push, Larcenous Hand): selettore, scelta salvata, nessun dettaglio aperto', async () => {
        const bard = caster('Bard', 10, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'occult', knownSpells: [] }, { feats: [TRICKSTER, feat('forceful-push', 4), feat('larcenous-hand', 8)] });
        const entry = { archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [spellId('Telekinetic Hand')], cantrips: 1 };
        await mount(withSpellcasting(bard, { archetypeEntry: entry }));
        const [sel] = selects();
        expect(sel, 'selettore sul trucchetto').toBeTruthy();
        expect(Array.from(sel.options).map(o => o.textContent)).toEqual(['Normal', 'Forceful Push', 'Larcenous Hand']);
        await click(sel);
        await pick(sel, 'larcenous-hand');
        expect(latest.spellModification).toEqual({ 'telekinetic-hand': 'larcenous-hand' });
        expect(container.querySelector('.spell-detail-modal')).toBeNull();
    });
});

describe('più righe dello stesso incantesimo, un solo personaggio', () => {
    it('la scelta fatta in una riga si vede nell\'altra, nello stesso montaggio', async () => {
        const base = caster('Wizard', 10, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [FIREBALL()] });
        const entry = { archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: { 3: { max: 2, used: 0 } }, knownSpells: [FIREBALL()], cantrips: 0 };
        await mount(withSpellcasting(base, { archetypeEntry: entry }));
        expect(selects().length, 'repertoire + voce d\'archetipo').toBeGreaterThanOrEqual(2);
        await pick(selects()[0], 'scattered-fire');
        for (const s of selects()) expect(s.value).toBe('scattered-fire');
        await pick(selects()[1], '');
        for (const s of selects()) expect(s.value).toBe('');
        expect(latest.spellModification).toBeUndefined();
    });
});

describe('senza i talenti: nessun marcatore', () => {
    it('nessun selettore né contenitore vuoto, in nessun punto', async () => {
        for (const site of SITES) {
            act(() => root.unmount());
            root = createRoot(container);
            const c = site.build();
            await mount({ ...c, feats: [] });
            await site.prepare?.();
            expect(container.querySelector('.spell-modification'), `${site.label}: nessun contenitore`).toBeNull();
            expect(selects()).toHaveLength(0);
        }
    });
    it('un talento per un altro incantesimo non mette il selettore su Fireball', async () => {
        await mount({ ...SITES[0].build(), feats: [TRICKSTER, feat('animate-net', 6)] });
        expect(selects()).toHaveLength(0);
    });
});

describe('Toppling Tentacles su Slither', () => {
    it('sostituisce tutto il danno nella riga, nei dadi e nel dettaglio anche al rango 7', async () => {
        const id = spellId('Slither');
        const bard = recalculateCharacter(initializeSpellcastingForClass({
            ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 14, feats: [TRICKSTER, feat('toppling-tentacles', 10)],
        }));
        await mount(withSpellcasting(bard, { knownSpells: [id], heightenedSpells: [{ spellId: id, heightenedLevel: 7 }] }));
        await openRank(5);
        await openRank(7);
        expect(selects()).toHaveLength(2);
        await pick(selects()[0], 'toppling-tentacles');
        for (const rank of [5, 7]) {
            const row = container.querySelector(`[id="spell-rank-rows-${rank}"] .spell-row`)!;
            await click(row.querySelector('.spell-row-actions.clickable')!);
            expect.soft(api.pendingSpellData?.damage, `rango ${rank}`).toBe('3d6 bludgeoning');
            expect(api.pendingSpellData?.requiresAttackRoll).toBe(true);
            expect(api.pendingSpellData?.conditionalPersistent).toBeUndefined();
            expect.soft(row.querySelector('.spell-row-damage')?.getAttribute('title')).toBe('Damage: 3d6 bludgeoning');
        }
        await click(container.querySelector('[id="spell-rank-rows-7"] .spell-row-name.clickable')!);
        expect(container.querySelector('.spell-detail-modal .damage-text')?.textContent).toBe('3d6 bludgeoning');
    });
    // «Replace the spell's standard effects […] Attempt spell attack rolls against the Reflex DCs»: con la modifica il bersaglio non tira
    it.each(['en', 'it'] as const)('il dettaglio non mostra il tiro salvezza con la modifica attiva, e lo rimostra senza (%s)', async lang => {
        localStorage.setItem('pf2e-language', lang);
        const id = spellId('Slither');
        const bard = recalculateCharacter(initializeSpellcastingForClass({
            ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 14, feats: [TRICKSTER, feat('toppling-tentacles', 10)],
        }));
        await mount(withSpellcasting(bard, { knownSpells: [id], heightenedSpells: [] }));
        await openRank(5);
        const saveBox = () => Array.from(container.querySelectorAll('.spell-detail-modal .detail-stat-box')).find(b => b.querySelector('.stat-label')?.textContent === (lang === 'it' ? itDict : enDict)['spell.save']);
        await click(container.querySelector('[id="spell-rank-rows-5"] .spell-row-name.clickable')!);
        expect(container.querySelector('.spell-detail-modal')).not.toBeNull();
        expect(saveBox()?.textContent).toMatch(lang === 'it' ? /Riflessi/ : /Reflex/i);
        await pick(selects()[0], 'toppling-tentacles');
        expect(container.querySelector('.spell-detail-modal .damage-text')?.textContent).toMatch(/^3d6/);
        expect(saveBox()).toBeUndefined();
        const original = () => container.querySelector('.spell-detail-modal .spell-description');
        expect(container.querySelector('.spell-modification-detail')).not.toBeNull();
        expect.soft(original()?.textContent ?? '').not.toMatch(/Reflex|Riflessi|poison|veleno/i);
        await pick(selects()[0], '');
        expect(original()?.textContent).toMatch(/Reflex|Riflessi/i);
        expect(saveBox()?.textContent).toMatch(lang === 'it' ? /Riflessi/ : /Reflex/i);
    });
});

describe('la finestra dei dadi e il dettaglio', () => {
    const open = async (lang: 'en' | 'it', mod: string) => {
        localStorage.setItem('pf2e-language', lang);
        await mount(setSpellModification(SITES[0].build(), spellByName('Fireball'), mod));
        await click(container.querySelector('.spell-row .spell-row-actions.clickable')!);
    };
    it('il titolo porta il nome della modifica, nella lingua dell\'interfaccia', async () => {
        await open('en', 'scattered-fire');
        expect(api.pendingSpellData!.spellName).toContain('Fireball');
        expect(api.pendingSpellData!.spellName).toContain('Scattered Fire');
        act(() => root.unmount());
        root = createRoot(container);
        await open('it', 'scattered-fire');
        const nameIt = getFeats().find(x => x.id === 'scattered-fire')!.nameIt!;
        expect(api.pendingSpellData!.spellName).toContain(nameIt);
        const parts = JSON.stringify(api.pendingSpellData!.nameParts);
        expect(parts).toContain('Scattered Fire');
        expect(parts).toContain(nameIt);
    });
    it('con una modifica che cambia i dadi (lotto 3a) il titolo NON ha più «dadi diversi» e il danno della finestra ha i dadi nuovi (Lingering Flames a rango 3: 5d6 + 2 persistente)', async () => {
        await open('en', 'lingering-flames');
        expect(api.pendingSpellData!.spellName).toContain('Lingering Flames');
        expect(api.pendingSpellData!.spellName).not.toMatch(/different dice/i);
        expect(JSON.stringify(api.pendingSpellData!.nameParts)).not.toMatch(/differentDice|different dice|dadi diversi/i);
        expect(api.pendingSpellData!.damage, 'danno della finestra').toBe('5d6 fire + 2 persistent fire');
        expect((enDict as Record<string, string>)['spells.modification.differentDice'], 'chiave tolta').toBeUndefined();
        expect((itDict as Record<string, string>)['spells.modification.diceNote'], 'chiave tolta').toBeUndefined();
        act(() => root.unmount());
        root = createRoot(container);
        await open('it', 'lingering-flames');
        expect(api.pendingSpellData!.spellName).not.toMatch(/dadi diversi/i);
    });
    it('SF2 B06 + RK-37: la cella del nome (che tiene l\'ellissi) ha il nome intero nel title e lo stesso nome accessibile (pulsante con aria-label; le etichette delle icone sono nell\'aria-label)', async () => {
        localStorage.setItem('pf2e-language', 'en');
        await mount(SITES[0].build());
        const name = container.querySelector('.spell-row .spell-row-name.clickable') as HTMLElement;
        expect(name.textContent).toContain('Fireball');
        expect(name.getAttribute('title')).toMatch(/^Fireball — /);
        expect(name.getAttribute('role')).toBe('button');
        expect(name.getAttribute('aria-label')).toBe(name.getAttribute('title'));
    });
    it('senza modifica il titolo non cambia', async () => {
        localStorage.setItem('pf2e-language', 'en');
        await mount(SITES[0].build());
        await click(container.querySelector('.spell-row .spell-row-actions.clickable')!);
        expect(api.pendingSpellData!.spellName).toBe('Fireball');
    });
    it('il dettaglio dell\'incantesimo ha una sezione con la modifica attiva e la sua descrizione; senza modifica non c\'è', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(setSpellModification(SITES[0].build(), spellByName('Fireball'), 'scattered-fire'));
        await click(container.querySelector('.spell-row .spell-row-name.clickable')!);
        const detail = container.querySelector('.spell-detail-modal [data-testid="spell-modification-detail"]') as HTMLElement;
        expect(detail, 'sezione nel dettaglio').toBeTruthy();
        const f = getFeats().find(x => x.id === 'scattered-fire')!;
        expect(detail.textContent ?? '').toContain(f.nameIt!);
        expect(detail.textContent ?? '').toContain(f.descriptionIt!.slice(0, 40));
        act(() => root.unmount());
        root = createRoot(container);
        await mount(SITES[0].build());
        await click(container.querySelector('.spell-row .spell-row-name.clickable')!);
        expect(container.querySelector('.spell-detail-modal')).toBeTruthy();
        expect(container.querySelector('[data-testid="spell-modification-detail"]')).toBeNull();
    });
});

describe('rango minimo di lancio: Smoldering Explosion 4+, Choking Smoke 6+ (riga innata a rango fisso e finestra dei dadi)', () => {
    const RANKED = [...FEATS, feat('smoldering-explosion', 8), feat('choking-smoke', 12)];
    // riga innata di Fireball al rango dato (heightenedRank): il rango della riga e quello della finestra sono lo stesso
    const innateAt = (rank: number, mod: string): Character => setSpellModification(
        withSpellcasting(caster('Sorcerer', 12, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }, { feats: RANKED }), {
            innateSpells: [{ spellId: FIREBALL(), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha', heightenedRank: rank }],
        }),
        spellByName('Fireball'), mod,
    );
    const openInnate = async (c: Character, lang: 'en' | 'it' = 'en') => {
        localStorage.setItem('pf2e-language', lang);
        await mount(c);
        await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''))!);
    };
    const rollTitle = async () => {
        await click(container.querySelector('.spell-row')!);
        return api.pendingSpellData?.spellName ?? '';
    };
    const note = () => container.querySelector('[data-testid="spell-modification-rank-note"]');

    it('sotto il minimo: vale «Normale» (titolo della finestra senza modifica, avviso sulla riga) ma la scelta resta nel selettore e nel personaggio', async () => {
        const c = innateAt(3, 'smoldering-explosion');
        await openInnate(c);
        expect(note()?.textContent ?? '', 'avviso con il rango minimo').toContain('rank 4');
        expect(note()?.textContent ?? '', 'l\'avviso nomina la scelta salvata').toContain('Smoldering Explosion');
        expect(selects()[0].value, 'sotto il minimo il selettore legge «Normale»').toBe('');
        expect(container.querySelector('[data-testid="spell-modification-text"]'), 'il testo della modifica è nascosto').toBeNull();
        expect(latest.spellModification, 'la scelta resta salvata').toEqual({ fireball: 'smoldering-explosion' });
        expect(await rollTitle()).toBe('Fireball');
    });
    it('al minimo e sopra: la modifica vale (titolo con il nome, nessun avviso)', async () => {
        await openInnate(innateAt(4, 'smoldering-explosion'));
        expect(note()).toBeNull();
        expect(selects()[0].value).toBe('smoldering-explosion');
        expect(container.querySelector('[data-testid="spell-modification-text"]'), 'il testo si vede').toBeTruthy();
        expect(await rollTitle()).toContain('Smoldering Explosion');
    });
    it('slot preparato: Palla di Fuoco in uno slot di rango 3 vale «Normale», in uno di rango 4 la modifica vale (nota, selettore, titolo della finestra)', async () => {
        const wizard = withSpellcasting(
            caster('Wizard', 12, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [] }, { feats: RANKED }),
            { preparedSlots: { 3: [{ spellId: FIREBALL() }], 4: [{ spellId: FIREBALL() }] } },
        );
        localStorage.setItem('pf2e-language', 'en');
        await mount(setSpellModification(wizard, spellByName('Fireball'), 'smoldering-explosion'));
        await openRank(3);
        await openRank(4);
        const rowsOf = (rank: number) => Array.from(container.querySelectorAll(`[id="spell-rank-rows-${rank}"] .spell-row`)) as HTMLElement[];
        const [r3] = rowsOf(3);
        const [r4] = rowsOf(4);
        expect(r3, 'riga dello slot di rango 3').toBeTruthy();
        expect(r4, 'riga dello slot di rango 4').toBeTruthy();
        expect(r3.querySelector('[data-testid="spell-modification-rank-note"]'), 'rango 3: sotto il minimo').toBeTruthy();
        expect((r3.querySelector('select.spell-modification-select') as HTMLSelectElement).value).toBe('');
        expect(r4.querySelector('[data-testid="spell-modification-rank-note"]'), 'rango 4: al minimo').toBeNull();
        expect((r4.querySelector('select.spell-modification-select') as HTMLSelectElement).value).toBe('smoldering-explosion');
        await click(r3.querySelector('.spell-row-actions.clickable')!);
        expect(api.pendingSpellData!.spellName).not.toContain('Smoldering Explosion');
        await click(r4.querySelector('.spell-row-actions.clickable')!);
        expect(api.pendingSpellData!.spellName).toContain('Smoldering Explosion');
    });
    it('il dettaglio di una riga innata innalzata usa il rango della riga: a rango 4 la sezione «Modifica attiva» c\'è, a rango 3 no', async () => {
        await openInnate(innateAt(4, 'smoldering-explosion'));
        await click(container.querySelector('.spell-row .spell-name-text')!);
        expect(container.querySelector('.spell-detail-modal [data-testid="spell-modification-detail"]'), 'rango 4: sezione presente').toBeTruthy();
    });
    it('Drenching Mist (rango minimo 3) su una riga innata di Mist: rango 2 vale «Normale», rango 3 vale', async () => {
        const mistAt = (rank: number): Character => setSpellModification(
            withSpellcasting(caster('Sorcerer', 12, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }, { feats: [TRICKSTER, feat('drenching-mist', 6)] }), {
                innateSpells: [{ spellId: spellId('Mist'), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha', heightenedRank: rank }],
            }),
            spellByName('Mist'), 'drenching-mist',
        );
        await openInnate(mistAt(2));
        expect(note()?.textContent ?? '', 'rango 2').toContain('rank 3');
        expect(selects()[0].value).toBe('');
        expect(await rollTitle()).not.toContain('Drenching Mist');
        act(() => root.unmount());
        root = createRoot(container);
        await openInnate(mistAt(3));
        expect(note(), 'rango 3').toBeNull();
        expect(selects()[0].value).toBe('drenching-mist');
    });
    it('trucchetto d\'archetipo (Sigil con Beacon Mark, rango minimo 4): al livello 6 il rango automatico è 3 e vale «Normale», al livello 7 è 4 e la modifica vale', async () => {
        const at = (level: number): Character => {
            const bard = caster('Bard', level, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'occult', knownSpells: [] }, { feats: [TRICKSTER, feat('beacon-mark', Math.min(8, level))] });
            const entry = { archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [spellId('Sigil')], cantrips: 1 };
            return setSpellModification(withSpellcasting(bard, { archetypeEntry: entry }), spellByName('Sigil'), 'beacon-mark');
        };
        await mount(at(6));
        expect(note()?.textContent ?? '', 'livello 6').toContain('rank 4');
        expect(selects()[0].value).toBe('');
        act(() => root.unmount());
        root = createRoot(container);
        await mount(at(7));
        expect(note(), 'livello 7').toBeNull();
        expect(selects()[0].value).toBe('beacon-mark');
    });
    it('il dettaglio di Palla di Fuoco con Lingering Flames scelta mostra i dadi della modifica (5d6, persistente) accanto alla sezione «Modifica attiva»', async () => {
        localStorage.setItem('pf2e-language', 'en');
        await mount(setSpellModification(SITES[0].build(), spellByName('Fireball'), 'lingering-flames'));
        await click(container.querySelector('.spell-row .spell-row-name.clickable')!);
        const text = container.querySelector('.spell-detail-modal .damage-text')?.textContent ?? '';
        expect(text).toContain('5d6');
        expect(text).toContain('2 persistent fire');
        expect(container.querySelector('.spell-detail-modal [data-testid="spell-modification-detail"]'), 'sezione «Modifica attiva»').toBeTruthy();
    });
    it('il dettaglio dell\'incantesimo segue la riga: sotto il minimo niente sezione «Modifica attiva»', async () => {
        await openInnate(innateAt(3, 'smoldering-explosion'));
        await click(container.querySelector('.spell-row .spell-name-text')!);
        expect(container.querySelector('.spell-detail-modal'), 'il dettaglio si apre').toBeTruthy();
        expect(container.querySelector('[data-testid="spell-modification-detail"]')).toBeNull();
    });
    it('SS-14: «Fumo Soffocante» non è offerto sotto il rango 6 (opzione disabilitata, con il motivo), dal 6 sì', async () => {
        const option = () => Array.from(container.querySelectorAll('.spell-modification-select option')).find(o => /choking|soffocante/i.test(o.textContent ?? '')) as HTMLOptionElement;
        for (const rank of [3, 5]) {
            await openInnate(innateAt(rank, 'choking-smoke'));
            expect(option().disabled, `rango ${rank}`).toBe(true);
            expect(option().textContent).toContain('from rank 6');
            act(() => root.unmount());
            root = createRoot(container);
        }
        await openInnate(innateAt(6, 'choking-smoke'));
        expect(option().disabled).toBe(false);
        expect(option().textContent).not.toContain('rank');
        act(() => root.unmount());
        root = createRoot(container);
        await openInnate(innateAt(5, 'choking-smoke'), 'it');
        expect(option().disabled).toBe(true);
        expect(option().textContent).toContain('dal grado 6');
    });

    it('Choking Smoke: rango 5 vale «Normale» (titolo senza modifica), rango 6 vale (titolo con il nome, nessun «dadi diversi»)', async () => {
        await openInnate(innateAt(5, 'choking-smoke'));
        expect(note()?.textContent ?? '').toContain('rank 6');
        expect(await rollTitle()).toBe('Fireball (Rank 5)');
        act(() => root.unmount());
        root = createRoot(container);
        await openInnate(innateAt(6, 'choking-smoke'));
        expect(note()).toBeNull();
        const title = await rollTitle();
        expect(title).toContain('Choking Smoke');
        expect(title).not.toMatch(/different dice/i);
    });
    it('repertorio SPONTANEO (Stregone) con Palla di Fuoco innalzata a rango 6 e rango 5: Choking Smoke vale solo a 6 (6d6), a 5 danno normale (10d6), nella riga e nella finestra', async () => {
        const sorcerer = withSpellcasting(
            caster('Sorcerer', 14, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [FIREBALL()] }, { feats: RANKED }),
            { heightenedSpells: [{ spellId: FIREBALL(), heightenedLevel: 5 }, { spellId: FIREBALL(), heightenedLevel: 6 }] },
        );
        localStorage.setItem('pf2e-language', 'en');
        await mount(setSpellModification(sorcerer, spellByName('Fireball'), 'choking-smoke'));
        await openRank(3);
        await openRank(5);
        await openRank(6);
        const rowsOf = (rank: number) => Array.from(container.querySelectorAll(`[id="spell-rank-rows-${rank}"] .spell-row`)) as HTMLElement[];
        for (const [rank, expected] of [[5, '10d6 fire'], [6, '6d6 fire']] as const) {
            const [row] = rowsOf(rank);
            expect(row, `riga del rango ${rank}`).toBeTruthy();
            expect(row.querySelector('.spell-row-damage')?.textContent ?? '', `riga a rango ${rank}`).toContain(expected.split(' ')[0]);
            await click(row.querySelector('.spell-row-actions.clickable')!);
            expect(api.pendingSpellData!.damage, `finestra a rango ${rank}`).toBe(expected);
        }
    });
    it('Choking Smoke AL LANCIO da uno slot preparato: rango 5 danno normale (10d6), rango 6 → 6d6, rango 7 → 8d6, nella riga e nella finestra', async () => {
        const wizard = withSpellcasting(
            caster('Wizard', 14, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [] }, { feats: RANKED }),
            { preparedSlots: { 5: [{ spellId: FIREBALL() }], 6: [{ spellId: FIREBALL() }], 7: [{ spellId: FIREBALL() }] } },
        );
        localStorage.setItem('pf2e-language', 'en');
        await mount(setSpellModification(wizard, spellByName('Fireball'), 'choking-smoke'));
        await openRank(5);
        await openRank(6);
        await openRank(7);
        const rowsOf = (rank: number) => Array.from(container.querySelectorAll(`[id="spell-rank-rows-${rank}"] .spell-row`)) as HTMLElement[];
        for (const [rank, row, window] of [[5, rowsOf(5)[0], '10d6 fire'], [6, rowsOf(6)[0], '6d6 fire'], [7, rowsOf(7)[0], '8d6 fire']] as const) {
            expect(row, `riga dello slot di rango ${rank}`).toBeTruthy();
            expect(row.querySelector('.spell-row-damage')?.textContent ?? '', `riga a rango ${rank}`).toContain(window.split(' ')[0]);
            await click(row.querySelector('.spell-row-actions.clickable')!);
            expect(api.pendingSpellData!.damage, `finestra a rango ${rank}`).toBe(window);
        }
    });
    it('in italiano l\'avviso è tradotto', async () => {
        await openInnate(innateAt(3, 'smoldering-explosion'), 'it');
        expect(note()?.textContent ?? '').toContain('Sotto il grado 4');
    });
    it('una modifica senza rango minimo (Scattered Fire, Lingering Flames) non viene filtrata, nemmeno al rango 3', async () => {
        await openInnate(innateAt(3, 'scattered-fire'));
        expect(note()).toBeNull();
        expect(await rollTitle()).toContain('Scattered Fire');
        act(() => root.unmount());
        root = createRoot(container);
        await openInnate(innateAt(3, 'lingering-flames'));
        expect(note()).toBeNull();
        expect(await rollTitle()).toContain('Lingering Flames');
    });
    it('si sceglie anche sotto il minimo (la scelta si salva), e il selettore elenca sempre tutte le modifiche', async () => {
        await openInnate(innateAt(3, 'scattered-fire'));
        expect(Array.from(selects()[0].options).map(o => o.value)).toEqual(['', 'choking-smoke', 'lingering-flames', 'scattered-fire', 'smoldering-explosion']);
        await pick(selects()[0], 'choking-smoke');
        expect(latest.spellModification).toEqual({ fireball: 'choking-smoke' });
        expect(note()?.textContent ?? '').toContain('rank 6');
        expect(note()?.textContent ?? '').toContain('Choking Smoke');
    });
});

describe('tiro per colpire aggiunto da una modifica (lotto 3a): Forceful Push su Telekinetic Hand, Animate Net su Animate Rope', () => {
    const ATTACK_FEATS = [TRICKSTER, feat('forceful-push', 4), feat('agile-hand', 4), feat('larcenous-hand', 8), feat('animate-net', 6)];
    // riga innata dell'incantesimo: la finestra dei dadi si apre con il clic sulla riga (niente slot da spendere)
    const innateOf = (name: string, mod: string | undefined, extra: Partial<Character> = {}): Character => {
        const c = withSpellcasting(caster('Sorcerer', 12, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }, { feats: ATTACK_FEATS, ...extra }), {
            innateSpells: [{ spellId: spellId(name), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' }],
        });
        return mod ? setSpellModification(c, spellByName(name), mod) : c;
    };
    const openWindow = async (c: Character) => {
        localStorage.setItem('pf2e-language', 'en');
        await mount(c);
        await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''))!);
        await click(container.querySelector('.spell-row')!);
        return api.pendingSpellData!;
    };

    it('Forceful Push scelto: la finestra di Telekinetic Hand ha il tiro per colpire (e nessun danno, quindi nessun bottone di danno né di critico)', async () => {
        const data = await openWindow(innateOf('Telekinetic Hand', 'forceful-push'));
        expect(data.requiresAttackRoll).toBe(true);
        expect(data.spellAttack).toBeGreaterThan(0);
        expect(data.damage, 'nessun danno: nessun bottone di danno né di critico').toBeFalsy();
    });
    it('Normale, Agile Hand o Larcenous Hand: niente tiro per colpire su Telekinetic Hand', async () => {
        expect((await openWindow(innateOf('Telekinetic Hand', undefined))).requiresAttackRoll).toBeFalsy();
        for (const mod of ['agile-hand', 'larcenous-hand']) {
            act(() => root.unmount());
            root = createRoot(container);
            expect((await openWindow(innateOf('Telekinetic Hand', mod))).requiresAttackRoll, mod).toBeFalsy();
        }
    });
    it('Animate Net scelto: Animate Rope ha il tiro per colpire; senza la scelta no', async () => {
        expect((await openWindow(innateOf('Animate Rope', 'animate-net'))).requiresAttackRoll).toBe(true);
        act(() => root.unmount());
        root = createRoot(container);
        expect((await openWindow(innateOf('Animate Rope', undefined))).requiresAttackRoll).toBeFalsy();
    });
    it('D4: con Magical Trickster (Ladro) l\'attacco aggiunto conta come tiro per colpire (spunte dell\'attacco), ma i dadi dell\'Attacco Furtivo ci sono solo se c\'è un danno da tirare', async () => {
        const rogue = (name: string, mod: string, feats: ReturnType<typeof feat>[]): Character => setSpellModification(
            withSpellcasting(caster('Rogue', 12, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }, { feats: [TRICKSTER, feat('magical-trickster', 4), ...feats], classSpecializationId: 'racket_scoundrel' }), {
                innateSpells: [{ spellId: spellId(name), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' }],
            }),
            spellByName(name), mod,
        );
        const sneak = (d: { optionalModifiers?: Array<{ id: string }> }) => (d.optionalModifiers ?? []).some(m => m.id === 'rogue:magical-trickster:spell-damage');
        // Black Tentacles: attack trait + damage -> the sneak attack tick is there (existing behaviour)
        const tentacles = await openWindow(rogue('Black Tentacles', 'toppling-tentacles', [feat('toppling-tentacles', 10)]));
        expect(sneak(tentacles)).toBe(true);
        act(() => root.unmount());
        root = createRoot(container);
        // Forceful Push: an added attack with no damage -> no sneak attack dice to tick
        const data = await openWindow(rogue('Telekinetic Hand', 'forceful-push', [feat('forceful-push', 4)]));
        expect(data.requiresAttackRoll).toBe(true);
        expect(sneak(data)).toBe(false);
    });
    it('D4, spunte dell\'attacco: un Bardo con Forceful Push scelto ha nella finestra la spunta spell-attack dell\'Inno di Coraggio (nessuna spell-damage: niente danno) e il «tira due volte» di Ill Omen (degreeStatics); con «Normale» né l\'una né l\'altro', async () => {
        const ill = getEffectByName('Ill Omen')!;
        const bard = (mod: string | undefined): Character => {
            const c = withSpellcasting(
                caster('Bard', 12, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'occult', knownSpells: [] }, {
                    feats: ATTACK_FEATS,
                    activeEffects: [createActiveEffect(ill, 'inst-ill-omen', { rank: defaultEffectRank(ill), choices: { ...defaultEffectChoices(ill), illOmen: 'critical-failure' } })],
                }),
                { innateSpells: [{ spellId: spellId('Telekinetic Hand'), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'occult', keyAbility: 'cha' }] },
            );
            return mod ? setSpellModification(c, spellByName('Telekinetic Hand'), mod) : c;
        };
        const anthem = (d: { optionalModifiers?: Array<{ id: string; selectors: string[] }> }, selector: string) =>
            (d.optionalModifiers ?? []).filter(m => m.id.includes('bard:courageous-anthem:') && m.selectors.includes(selector));
        const withAttack = await openWindow(bard('forceful-push'));
        expect(withAttack.requiresAttackRoll).toBe(true);
        expect(anthem(withAttack, 'spell-attack'), 'spunta spell-attack dell\'Inno').toHaveLength(1);
        expect(anthem(withAttack, 'spell-damage'), 'nessuna spunta spell-damage: nessun danno').toHaveLength(0);
        expect((withAttack.optionalModifiers ?? []).some(m => m.selectors.includes('spell-damage')), 'nessuna spunta di danno in finestra').toBe(false);
        expect((withAttack.degreeStatics ?? []).some(r => r.rollTwice), 'tira due volte (Ill Omen)').toBe(true);
        act(() => root.unmount());
        root = createRoot(container);
        const normal = await openWindow(bard(undefined));
        expect(normal.requiresAttackRoll).toBeFalsy();
        expect(anthem(normal, 'spell-attack'), 'Normale: nessuna spunta dell\'attacco').toHaveLength(0);
        expect(normal.degreeStatics, 'Normale: nessun tira due volte').toBeUndefined();
    });
    it('Black Tentacles (ha già il tratto attack) resta com\'è con Toppling Tentacles scelto', async () => {
        const c = withSpellcasting(caster('Sorcerer', 12, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }, { feats: [TRICKSTER, feat('toppling-tentacles', 10)] }), {
            innateSpells: [{ spellId: spellId('Black Tentacles'), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' }],
        });
        expect((await openWindow(setSpellModification(c, spellByName('Black Tentacles'), 'toppling-tentacles'))).requiresAttackRoll).toBe(true);
        act(() => root.unmount());
        root = createRoot(container);
        expect((await openWindow(c)).requiresAttackRoll).toBe(true);
    });
});
