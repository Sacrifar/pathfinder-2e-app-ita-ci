// @vitest-environment happy-dom
/**
 * Arrivo Ostentato / Arrivo Esplosivo (sf2-qa1-h): il tipo di danno dell'esplosione è una scelta del momento, un select sulla barra Plasmaggio mentre il plasmaggio è armato
 * (data-testid spellshape-arrival-damage, Evocatore) o sulla barra del Mago (wizard-arrival-damage); e Manifestare l'Eidolon (spunta «Eidolon manifested» del pannello Animali)
 * consuma Arrivo Ostentato armato. Scritto senza poterlo eseguire nel worktree del lotto H (manca happy-dom): da eseguire dove c'è.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { createCustomEquippedItem, emptyCustomItemForm } from '../../utils/customItems';
import { createEidolon } from '../../data/pets';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { armBarSpellshape, setArrivalDamageType, consumeArmedOnManifest, applySpellshapesOnCast } from '../../utils/spellshapeBar';
import { armWizardSpellshape, applyWizardSpellshapeOnCast } from '../../utils/wizardSpellshape';
import { PetsPanel } from './PetsPanel';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;

const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };

const summoner = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-arrivo-ostentato', level: 6, classId: getClassIdByName('Summoner')!,
    feats: [feat('ostentatious-arrival', 6)],
    pets: [createEidolon('Angelo', 'angel', 6)],
} as Character);

const wizard = (): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: 'pg-arrivo-esplosivo', level: 6, classId: getClassIdByName('Wizard')!,
        feats: [feat('explosive-arrival', 6)],
        spellcasting: { ...base.spellcasting!, spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', tradition: 'arcane' },
    } as Character);
};

function Harness({ initial, panel }: { initial: Character; panel: 'spells' | 'pets' }) {
    const [c, setC] = useState(initial);
    latest = c;
    const update = (n: Character) => { latest = n; setC(n); };
    return panel === 'spells' ? <SpellsPanel character={c} onCharacterUpdate={update} /> : <PetsPanel character={c} onCharacterUpdate={update} />;
}
let mounts = 0;
// a new `key` each time: the Harness keeps its state, so a second mount in the same test would otherwise ignore the new character
const mount = async (c: Character, panel: 'spells' | 'pets') => {
    mounts += 1;
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness key={mounts} initial={c} panel={panel} /></DiceRollerProvider></LanguageProvider>); });
};
const select = (testId: string) => container.querySelector(`[data-testid="${testId}"] select`) as HTMLSelectElement | null;
const change = async (el: HTMLSelectElement, value: string) => {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(el, value);
        el.dispatchEvent(new Event('change', { bubbles: true }));
    });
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

describe('Arrivo Ostentato: select del tipo di danno sulla barra Plasmaggio', () => {
    it('non c\'è con il plasmaggio disarmato; armato compare con fuoco predefinito; la scelta resta sulla scheda', async () => {
        await mount(summoner(), 'spells');
        expect(select('spellshape-arrival-damage')).toBeNull();
        await mount(armBarSpellshape(summoner(), 'ostentatious-arrival'), 'spells');
        const el = select('spellshape-arrival-damage')!;
        expect(el).toBeTruthy();
        expect(el.value).toBe('fire');
        expect(Array.from(el.options).map(o => o.value)).toEqual(['fire', 'acid', 'cold', 'electricity', 'sonic', 'bludgeoning']);
        await change(el, 'cold');
        expect(latest.armedSpellshapeDamage).toBe('cold');
        expect(select('spellshape-arrival-damage')!.value).toBe('cold');
    });
});

describe('Arrivo Esplosivo: select del tipo di danno sulla barra del Mago', () => {
    it('compare solo con il plasmaggio armato, con le opzioni della descrizione', async () => {
        await mount(wizard(), 'spells');
        expect(select('wizard-arrival-damage')).toBeNull();
        await mount(armWizardSpellshape(wizard(), 'explosive-arrival'), 'spells');
        const el = select('wizard-arrival-damage')!;
        expect(el).toBeTruthy();
        expect(Array.from(el.options).map(o => o.value)).toEqual(['fire', 'acid', 'cold', 'electricity', 'sonic', 'spirit']);
        await change(el, 'spirit');
        expect(latest.armedSpellshapeDamage).toBe('spirit');
    });
});

describe('Arrivo Ostentato: promemoria e chip col tipo scelto (sf2-qa1 P2)', () => {
    it('la spunta della manifestazione di PetsPanel lascia il promemoria sul personaggio; si vede nella scheda Incantesimi (barra Plasmaggio, una sola), non in quella dei Famigli', async () => {
        const armed = setArrivalDamageType(armBarSpellshape(summoner(), 'ostentatious-arrival'), 'acid');
        await mount(armed, 'pets');
        const box = Array.from(container.querySelectorAll('label')).find(l => (l.textContent ?? '').includes('Eidolon manifested'))?.querySelector('input') as HTMLInputElement;
        await act(async () => { box.click(); });
        expect(latest.arrivalReminder?.en).toContain('3d4 acid damage');
        // next to the checkbox the same reminder shows (one object, two places); the Spells tab bar is not rendered in the pets panel
        expect(container.querySelector('[data-testid="eidolon-arrival-reminder"]')?.textContent).toContain('3d4 acid damage');
        expect(container.querySelector('[data-testid="spellshape-arrival-reminder"]')).toBeNull();
        // un-ticking «manifested» takes it back
        const manifested = latest;
        const again = Array.from(container.querySelectorAll('label')).find(l => (l.textContent ?? '').includes('Eidolon manifested'))?.querySelector('input') as HTMLInputElement;
        await act(async () => { again.click(); });
        expect(latest.arrivalReminder).toBeUndefined();
        expect(container.querySelector('[data-testid="eidolon-arrival-reminder"]')).toBeNull();
        latest = manifested;
        await mount(latest, 'spells');
        const reminder = container.querySelector('[data-testid="spellshape-arrival-reminder"]');
        expect(reminder?.textContent).toContain('3d4 acid damage');
        expect(container.querySelector('[data-testid="spellshape-chip"]')?.textContent).toContain('(acid)');
        expect(container.querySelectorAll('[data-testid="spellshape-bar"]').length).toBe(1);
        expect(container.querySelector('[data-testid="wizard-spellshape-bar"]'), 'nessuna seconda barra (quella del Mago)').toBeNull();
        // the ✕ of the chip takes both away
        await act(async () => { (container.querySelector('[data-testid="spellshape-chip"] button') as HTMLButtonElement).click(); });
        expect(container.querySelector('[data-testid="spellshape-arrival-reminder"]')).toBeNull();
        expect(latest.arrivalReminder).toBeUndefined();
    });
    it('il Lancia di una riga d\'oggetto personalizzato (Summon Animal a rango 3) passa il rango di concessione: 3d4, non il rango base (sf2-qa1 P2, riga 723)', async () => {
        const spellId = getSpells().find(s => s.name === 'Summon Animal')!.id;
        const withRing = recalculateCharacter({
            ...setArrivalDamageType(armBarSpellshape(summoner(), 'ostentatious-arrival'), 'acid'),
            equipment: [{ ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Anello', grantedSpells: [{ spellId, rank: 3, frequency: 'at-will' }] }), worn: true }],
        } as Character);
        expect(withRing.armedSpellshape).toBe('ostentatious-arrival');
        await mount(withRing, 'spells');
        await act(async () => { (Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement).click(); });
        await act(async () => { (container.querySelector('.spell-row .spell-cast-btn.innate-spell') as HTMLButtonElement).click(); });
        expect(latest.arrivalReminder?.en).toContain('3d4 acid damage');
    });
    it('un promemoria lasciato da un summon (chip legato a un incantesimo) NON compare nella scheda Famigli: solo quello di Manifestare', async () => {
        const viaSummon = applySpellshapesOnCast(setArrivalDamageType(armBarSpellshape(summoner(), 'ostentatious-arrival'), 'acid'), { name: 'Summon Animal' }, 3);
        expect(viaSummon.arrivalReminder?.en).toContain('3d4 acid damage');
        await mount(viaSummon, 'pets');
        expect(container.querySelector('[data-testid="eidolon-arrival-reminder"]')).toBeNull();
        await mount(viaSummon, 'spells');
        expect(container.querySelector('[data-testid="spellshape-arrival-reminder"]')?.textContent).toContain('3d4 acid damage');
    });
});

describe('fixture Q30 (Mago con Arrivo Ostentato + Arrivo Esplosivo): ciascuna barra ha il suo promemoria (sf2-qa1 P2)', () => {
    it('il promemoria Ostentato sta nella barra Plasmaggio, quello Esplosivo nella barra del Mago: una barra ciascuna, nessun doppione', async () => {
        const fixture = JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', 'Q30-mago-archetipi-incantesimi-L10.json'), 'utf8'));
        const q30 = migrateCharacter(fixture);
        // 1. the wizard casts Summon Animal with Explosive Arrival armed (its own reminder); 2. then Ostentatious Arrival is armed and consumed by Manifest: BOTH reminders live together
        const wizardCast = applyWizardSpellshapeOnCast(armWizardSpellshape(q30, 'explosive-arrival'), { name: 'Summon Animal', traits: ['summon'] }, 3);
        expect(wizardCast.wizardSpellshapeReminder?.kind).toBe('explosive-arrival');
        const afterManifest = consumeArmedOnManifest(setArrivalDamageType(armBarSpellshape(wizardCast, 'ostentatious-arrival'), 'sonic'));
        expect(afterManifest.arrivalReminder?.kind).toBe('ostentatious-arrival');
        expect(afterManifest.wizardSpellshapeReminder?.kind, 'quello del Mago non è stato sovrascritto').toBe('explosive-arrival');
        await mount(afterManifest, 'spells');
        expect(container.querySelectorAll('[data-testid="spellshape-bar"]').length).toBe(1);
        expect(container.querySelectorAll('[data-testid="wizard-spellshape-bar"]').length).toBe(1);
        expect(container.querySelectorAll('[data-testid="spellshape-arrival-reminder"]').length).toBe(1);
        expect(container.querySelector('[data-testid="wizard-spellshape-bar"] [data-testid="wizard-spellshape-reminder"]')?.textContent).toContain('Explosive Arrival');
        expect(container.querySelector('[data-testid="spellshape-arrival-reminder"]')?.textContent).toContain('sonic damage');
    });
});

describe('Manifestare l\'Eidolon consuma Arrivo Ostentato armato', () => {
    it('la spunta «Eidolon manifested» toglie il plasmaggio armato e lascia il chip', async () => {
        await mount(armBarSpellshape(summoner(), 'ostentatious-arrival'), 'pets');
        const box = Array.from(container.querySelectorAll('label')).find(l => (l.textContent ?? '').includes('Eidolon manifested'))?.querySelector('input') as HTMLInputElement | undefined;
        expect(box, 'la spunta della manifestazione').toBeTruthy();
        await act(async () => { box!.click(); });
        expect(latest.armedSpellshape).toBeUndefined();
        expect(latest.castSpellshape).toBe('ostentatious-arrival');
    });
});
