// @vitest-environment happy-dom
/**
 * Barra «Plasmaggio» generica: il Lancia consuma il plasmaggio armato in OGNI punto di lancio del pannello incantesimi, una riga per punto
 * (tabella): slot dal repertorio, trucchetto, punto focus, slot preparato dalla riga, secondo incantesimo dello slot (Split Slot), lancio combinato
 * (Spell Combination), slot ristretto (Fonte divina), incantesimo innato (con usi, senza usi: rifiutato, trucchetto: illimitato). Ogni caso: arma,
 * lancia, il plasmaggio non è più armato e c'è il chip; senza armare nessun chip; un lancio rifiutato non consuma.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { armBarSpellshape } from '../../utils/spellshapeBar';
import { armWizardSpellshape } from '../../utils/wizardSpellshape';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };
const SHAPE = 'widen-spell';

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}
const mount = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
};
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

const rowOf = (name: string) => Array.from(container.querySelectorAll('.spell-row')).find(r => (r.textContent ?? '').includes(name) && r.querySelector('.spell-cast-btn')) as HTMLElement | undefined;
const castOf = (name: string) => rowOf(name)!.querySelector('.spell-cast-btn') as HTMLButtonElement;
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
/** Con molti ranghi solo il più alto è aperto di partenza: apre il rango se serve */
const openRank = async (rank: number) => {
    if (container.querySelector(`[id="spell-rank-rows-${rank}"]`)) return;
    const toggle = Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-rank-toggle')).find(b => (b.textContent ?? '').trim() === `Spell Rank ${rank}`);
    if (toggle) await click(toggle);
};

const caster = (cls: string, level: number, spellcasting: Record<string, unknown>, extra: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: `pg-casts-${cls}`, level, classId: getClassIdByName(cls)!, feats: [feat(SHAPE, 1)],
        spellcasting: { ...base.spellcasting!, proficiency: 'trained', ...spellcasting }, ...extra,
    } as Character);
};
/** Dopo il ricalcolo (che rifa slot e pool dalla classe) si imposta lo stato di gioco */
const withSpellcasting = (c: Character, patch: Record<string, unknown>): Character => ({ ...c, spellcasting: { ...c.spellcasting!, ...patch } }) as Character;

interface Site { label: string; build: () => Character; cast: () => Promise<void> }
/** Le righe degli incantesimi innati stanno nella scheda «Innate Spells»: la barra è sopra tutte le schede, quindi il chip si vede lì */
const openInnateTab = async () => { await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => (b.textContent ?? '').includes('Innate'))!); };
const SITES: Site[] = [
    {
        label: 'slot dal repertorio (Stregone, Fireball)',
        build: () => withSpellcasting(caster('Sorcerer', 10, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [spellId('Fireball')] }), {}),
        cast: () => click(castOf('Fireball')),
    },
    {
        label: 'trucchetto (Stregone, Ray of Frost)',
        build: () => caster('Sorcerer', 10, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [spellId('Ray of Frost')] }),
        cast: () => click(castOf('Ray of Frost')),
    },
    {
        label: 'slot preparato dalla riga (Mago, Fireball preparato)',
        build: () => withSpellcasting(caster('Wizard', 10, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [spellId('Fireball')] }), { preparedSlots: { 3: [{ spellId: spellId('Fireball') }] } }),
        cast: () => click(castOf('Fireball')),
    },
    {
        label: 'secondo incantesimo dello slot (Split Slot, «Cast this one»)',
        build: () => withSpellcasting(
            caster('Wizard', 12, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [spellId('Fireball'), spellId('Ray of Frost')] }, { feats: [feat(SHAPE, 1), feat('split-slot', 6)] }),
            { preparedSlots: { 3: [{ spellId: spellId('Fireball'), altSpellId: spellId('Fireball') }] } },
        ),
        cast: async () => { await openRank(3); await click(Array.from(container.querySelectorAll('button')).find(b => (b.textContent ?? '').includes('Cast this one'))!); },
    },
    {
        label: 'lancio combinato (Spell Combination, «Cast both»)',
        build: () => withSpellcasting(
            caster('Wizard', 14, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [spellId('Fireball')] }, { feats: [feat(SHAPE, 1), feat('spell-combination', 12)] }),
            { preparedSlots: { 3: [{ spellId: spellId('Fireball'), altSpellId: spellId('Fireball'), combined: true }] } },
        ),
        cast: async () => { await openRank(3); await click(container.querySelector('[data-testid="cast-combined"]')!); },
    },
    {
        label: 'punto focus (incantesimo di focalizzazione, scheda «Focus Spells»)',
        build: () => withSpellcasting(caster('Wizard', 10, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [] }), {
            focusSpells: [spellId('Hand of the Apprentice')], focusPool: { current: 1, max: 1 },
        }),
        cast: async () => {
            await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => (b.textContent ?? '').includes('Focus'))!);
            await click(castOf('Hand of the Apprentice'));
        },
    },
    {
        label: 'slot ristretto (Fonte divina del Chierico)',
        build: () => withSpellcasting(
            caster('Cleric', 5, { spellcastingType: 'prepared', keyAbility: 'wis', tradition: 'divine' }),
            { restrictedSlots: [{ source: 'divine-font', rank: 3, max: 3, used: 1, allowed: ['heal'] }] },
        ),
        cast: () => click(container.querySelector('.restricted-slot-group .slot-icon.available')!),
    },
    {
        label: 'slot ristretto, «Cast» dalla riga della Fonte divina',
        build: () => withSpellcasting(
            caster('Cleric', 5, { spellcastingType: 'prepared', keyAbility: 'wis', tradition: 'divine' }),
            { restrictedSlots: [{ source: 'divine-font', rank: 3, max: 3, used: 1, allowed: ['heal'] }] },
        ),
        cast: () => click(container.querySelector('.restricted-slot-group .spell-cast-btn')!),
    },
    {
        label: 'incantesimo innato con usi (rango 1)',
        build: () => withSpellcasting(caster('Sorcerer', 5, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }), {
            innateSpells: [{ spellId: spellId('Fear'), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'occult', keyAbility: 'cha' }],
        }),
        cast: async () => { await openInnateTab(); await click(container.querySelector('.spell-cast-btn.innate-spell')!); },
    },
    {
        label: 'incantesimo innato illimitato (trucchetto: non spende usi, è comunque un lancio)',
        build: () => withSpellcasting(caster('Sorcerer', 5, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }), {
            innateSpells: [{ spellId: spellId('Ray of Frost'), uses: 1, maxUses: 999, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' }],
        }),
        cast: async () => { await openInnateTab(); await click(container.querySelector('.spell-cast-btn.innate-spell')!); },
    },
];

/** La risorsa che quel punto di lancio deve spendere davvero (insieme al plasmaggio): slot usato, usi, punti focus, slot preparato speso */
const SPENT: Record<string, (c: Character) => boolean> = {
    'slot dal repertorio (Stregone, Fireball)': c => c.spellcasting!.spellSlots[3].used === 1,
    'trucchetto (Stregone, Ray of Frost)': c => Object.values(c.spellcasting!.spellSlots).every(s => s.used === 0), // un trucchetto non spende slot
    'slot preparato dalla riga (Mago, Fireball preparato)': c => c.spellcasting!.preparedSlots![3][0].expended === true && c.spellcasting!.spellSlots[3].used === 1,
    'secondo incantesimo dello slot (Split Slot, «Cast this one»)': c => c.spellcasting!.preparedSlots![3][0].expended === true && c.spellcasting!.spellSlots[3].used === 1,
    'lancio combinato (Spell Combination, «Cast both»)': c => c.spellcasting!.preparedSlots![3][0].expended === true && c.spellcasting!.spellSlots[3].used === 1,
    'punto focus (incantesimo di focalizzazione, scheda «Focus Spells»)': c => c.spellcasting!.focusPool!.current === 0,
    'slot ristretto (Fonte divina del Chierico)': c => c.spellcasting!.restrictedSlots![0].used === 2,
    'slot ristretto, «Cast» dalla riga della Fonte divina': c => c.spellcasting!.restrictedSlots![0].used === 2 && c.spellcasting!.spellSlots[3].used === 0,
    'incantesimo innato con usi (rango 1)': c => c.spellcasting!.innateSpells![0].uses === 0,
    'incantesimo innato illimitato (trucchetto: non spende usi, è comunque un lancio)': c => c.spellcasting!.innateSpells![0].uses === 1,
};

const NO_SPEND = new Set(['trucchetto (Stregone, Ray of Frost)', 'incantesimo innato illimitato (trucchetto: non spende usi, è comunque un lancio)']);

describe('ogni punto di lancio ha la sua verifica della risorsa', () => {
    it('la tabella delle risorse copre tutti i punti', () => {
        expect(SITES.map(s => s.label).sort()).toEqual(Object.keys(SPENT).sort());
    });
});

describe.each(SITES.map(s => [s.label, s] as const))('punto di lancio: %s', (_label, site) => {
    it('armato: il Lancia consuma il plasmaggio, lascia il chip e spende la risorsa giusta', async () => {
        const c = armBarSpellshape(site.build(), SHAPE);
        expect(c.armedSpellshape, 'il plasmaggio si arma sul personaggio di prova').toBe(SHAPE);
        // i due punti che non spendono nulla (trucchetto, innato illimitato) hanno la verifica «nulla speso» vera prima e dopo
        if (!NO_SPEND.has(site.label)) expect(SPENT[site.label](c), 'prima del lancio la risorsa non è spesa').toBe(false);
        await mount(c);
        await site.cast();
        expect(latest.armedSpellshape).toBeUndefined();
        expect(latest.castSpellshape).toBe(SHAPE);
        expect(SPENT[site.label](latest), 'la risorsa giusta è stata spesa').toBe(true);
        expect(container.querySelector('[data-testid="spellshape-chip"]')).toBeTruthy();
    });
    it('non armato: il Lancia non crea nessun chip e spende la risorsa giusta', async () => {
        await mount(site.build());
        await site.cast();
        expect(latest.castSpellshape).toBeUndefined();
        expect(SPENT[site.label](latest)).toBe(true);
        expect(container.querySelector('[data-testid="spellshape-chip"]')).toBeNull();
    });
    it('stesso montaggio: arma con un clic sul pulsante della barra e poi lancia (la riga vede il personaggio aggiornato)', async () => {
        await mount(site.build());
        const pill = Array.from(container.querySelectorAll('[data-testid="spellshape-bar"] button')).find(b => (b.textContent ?? '').includes('Widen Spell'))!;
        await click(pill);
        expect(latest.armedSpellshape).toBe(SHAPE);
        await site.cast();
        expect(latest.armedSpellshape).toBeUndefined();
        expect(latest.castSpellshape).toBe(SHAPE);
        expect(SPENT[site.label](latest)).toBe(true);
    });
    it('un lancio successivo senza plasmaggio armato toglie il chip del lancio precedente', async () => {
        // il personaggio ha già il chip di un lancio precedente e niente di armato: questo lancio lo rende falso, quindi lo toglie
        await mount({ ...site.build(), castSpellshape: SHAPE });
        expect(container.querySelector('[data-testid="spellshape-chip"]')).toBeTruthy();
        await site.cast();
        expect(latest.castSpellshape).toBeUndefined();
        expect(latest.armedSpellshape).toBeUndefined();
        expect(container.querySelector('[data-testid="spellshape-chip"]')).toBeNull();
    });
});

describe('altri punti: pallino dello slot d\'archetipo, Split Slot con il plasmaggio del Mago', () => {
    const bardWithArchetype = (): Character => {
        const base = createEmptyCharacter();
        const entry = {
            archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared',
            keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], cantrips: 0,
        };
        // la voce d'archetipo si aggiunge DOPO il ricalcolo (che la rifà dai talenti)
        const bard = recalculateCharacter({
            ...base, id: 'pg-archetipo', level: 4, classId: getClassIdByName('Bard')!, feats: [feat(SHAPE, 1)],
            spellcasting: { ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: { 1: { max: 3, used: 0 } } },
        } as unknown as Character);
        return { ...bard, spellcasting: { ...bard.spellcasting!, archetypeEntry: entry } } as unknown as Character;
    };
    it('il pallino di uno slot d\'archetipo è il suo Lancia: spendere consuma il plasmaggio, ripristinare no', async () => {
        await mount(armBarSpellshape(bardWithArchetype(), SHAPE));
        const section = container.querySelector('.archetype-spellcasting-section')!;
        await click(section.querySelector('.slot-icon.available')!);
        expect(latest.spellcasting!.archetypeEntry!.spellSlots[1].used).toBe(1);
        expect(latest.armedSpellshape).toBeUndefined();
        expect(latest.castSpellshape).toBe(SHAPE);
        // armato di nuovo: ripristinare lo slot usato non consuma
        await click(container.querySelector('[data-testid="spellshape-bar"] button')!);
        expect(latest.armedSpellshape).toBe(SHAPE);
        const used = container.querySelector('.archetype-spellcasting-section .slot-icon:not(.available)')!;
        await click(used);
        expect(latest.spellcasting!.archetypeEntry!.spellSlots[1].used).toBe(0);
        expect(latest.armedSpellshape).toBe(SHAPE);
    });
    it('Split Slot con Energy Ablation del Mago armato: «Cast this one» fa l\'effetto sull\'incantesimo del secondo posto (resistenza al freddo, non al fuoco)', async () => {
        // il primo incantesimo è di fuoco (Fireball), il secondo di freddo (Ray of Frost): la resistenza al freddo prova che il plasmaggio va al SECONDO
        const c = withSpellcasting(
            caster('Wizard', 12, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [spellId('Fireball')] }, { feats: [feat('energy-ablation', 4), feat('split-slot', 6)] }),
            { preparedSlots: { 3: [{ spellId: spellId('Fireball'), altSpellId: spellId('Ray of Frost') }] } },
        );
        await mount(armWizardSpellshape(c, 'energy-ablation'));
        await openRank(3);
        await click(Array.from(container.querySelectorAll('button')).find(b => (b.textContent ?? '').includes('Cast this one'))!);
        expect(latest.wizardArmedSpellshape).toBeUndefined();
        const resistances = (latest.resistances ?? []).filter(r => r.id.startsWith('wizard:spellshape:'));
        expect(resistances.map(r => ({ type: r.type, value: r.value }))).toEqual([{ type: 'cold', value: 3 }]);
    });
});

describe('lanci rifiutati: nessun consumo', () => {
    it('innato senza usi', async () => {
        const c = withSpellcasting(caster('Sorcerer', 5, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] }), {
            innateSpells: [{ spellId: spellId('Fear'), uses: 0, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'occult', keyAbility: 'cha' }],
        });
        await mount(armBarSpellshape(c, SHAPE));
        await openInnateTab();
        const btn = container.querySelector('.spell-cast-btn.innate-spell') as HTMLButtonElement;
        expect(btn.disabled).toBe(true);
        await click(btn);
        expect(latest.armedSpellshape).toBe(SHAPE);
        expect(latest.castSpellshape).toBeUndefined();
    });
    it('slot ristretto finiti: il clic su un\'icona già usata ripristina lo slot e non arma né consuma nulla', async () => {
        const c = withSpellcasting(caster('Cleric', 5, { spellcastingType: 'prepared', keyAbility: 'wis', tradition: 'divine' }), {
            restrictedSlots: [{ source: 'divine-font', rank: 3, max: 3, used: 3, allowed: ['heal'] }],
        });
        await mount(armBarSpellshape(c, SHAPE));
        expect(container.querySelector('.restricted-slot-group .slot-icon.available')).toBeNull();
        await click(container.querySelector('.restricted-slot-group .slot-icon')!);
        expect(latest.spellcasting!.restrictedSlots![0].used).toBe(2); // ripristinato
        expect(latest.armedSpellshape).toBe(SHAPE); // il ripristino non consuma
        expect(latest.castSpellshape).toBeUndefined();
    });
});
