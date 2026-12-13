// @vitest-environment happy-dom
/**
 * Lotto 2I (audit testo, cause T10, T11, T12, T13 e T28): i testi che i dettagli disegnano si leggono nella lingua dell'interfaccia.
 * Le prove guardano quello che il giocatore vede (testo, title, aria-label).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes, getWeapons } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { describeSaveAdjustment, getSaveDegreeAdjustments } from '../../utils/saveDegreeUpgrades';
import { localizeSourceName } from '../../utils/sourceNameLabel';
import { localizeTrait } from '../../utils/traitLabel';
import { getAllWitchPatrons } from '../../utils/witchPatron';
import { ChampionModal } from './ChampionModal';
import { ActionDetailContent } from './DetailModal';
import { EsotericPolymathModal } from './EsotericPolymathModal';
import { FeatsPanel } from './FeatsPanel';
import { ImpulseDetailModal } from './impulses/ImpulseDetailModal';
import { ImpulseProficiencyHeader } from './impulses/ImpulseProficiencyHeader';
import { InventorModal } from './InventorModal';
import { WitchModal } from './WitchModal';

const stato = vi.hoisted(() => ({ language: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', async importOriginal => {
    const vero = await importOriginal<Record<string, unknown>>();
    const t = (k: string) => ((stato.language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k;
    const nome = (x: { name?: string; nameIt?: string }) => (stato.language === 'it' ? x.nameIt || x.name : x.name) ?? '';
    return {
        ...vero,
        useLanguage: () => ({ language: stato.language, t }),
        useLocalizedName: () => nome,
        useLocalizedFeatName: () => nome,
        useLocalizedDescription: () => () => '',
        useLocalizedRawDescription: () => () => '',
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => {
    stato.language = 'it';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const render = async (el: ReactElement) => { await act(async () => { root.render(el); }); };
const testi = (selettore: string) => Array.from(document.body.querySelectorAll(selettore)).map(e => e.textContent!.trim());
const classe = (nome: string) => classes.find(c => c.name === nome)!.id;
const nuovo = (extra: Partial<Character>): Character => recalculateCharacter({ ...createEmptyCharacter(), ...extra } as Character);

describe('T10: categoria dell’arma nella tendina dell’innovazione', () => {
    it('è nella lingua dell’interfaccia', async () => {
        const c = nuovo({ classId: classe('Inventor'), level: 5, classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id });
        await render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />);
        const voci = testi('.inventor-weapon-innovation option').slice(1);
        expect(voci.length).toBeGreaterThan(10);
        expect(voci.filter(v => /\((simple|martial|advanced|unarmed)\)$/i.test(v) && !/\(Marziale\)$/.test(v))).toEqual([]);
        expect(voci.some(v => v.endsWith('(Marziale)'))).toBe(true);
        expect(voci.some(v => v.endsWith('(Semplice)'))).toBe(true);
    });
});

describe('T11: tratti e rarità nei dettagli', () => {
    it('repertorio esoterico: i tratti degli incantesimi da aggiungere sono tradotti', async () => {
        const c = nuovo({ classId: classe('Bard'), level: 10 });
        await render(<EsotericPolymathModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />);
        const aggiungi = Array.from(document.body.querySelectorAll('button')).find(b => b.textContent!.includes(itDict['esotericPolymath.addSpell']))!;
        await act(async () => { aggiungi.click(); });
        const tratti = testi('.trait-badge-mini');
        expect(tratti.length).toBeGreaterThan(5);
        expect(tratti.filter(x => /^[a-z]/.test(x))).toEqual([]);
        expect(tratti).toContain('Concentrazione');
    });

    it('strega: tradizione e rarità del patrono sono tradotte', async () => {
        const patrono = getAllWitchPatrons()[0];
        const c = nuovo({ classId: classe('Witch'), level: 3, classSpecializationId: patrono.id });
        await render(<WitchModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />);
        const inglesi = /^(arcane|divine|occult|primal|common|uncommon|rare|unique)$/i;
        const distintivi = () => testi('.patron-tradition, .patron-rarity, .patron-card-tradition, .card-rarity');
        expect(distintivi().filter(x => inglesi.test(x))).toEqual([]);
        const scheda = Array.from(document.body.querySelectorAll('button.witch-tab')).find(b => b.textContent!.includes(itDict['witch.tabs.patron'] ?? 'Patron'))!;
        await act(async () => { (scheda as HTMLButtonElement).click(); });
        expect(testi('.card-rarity').length).toBeGreaterThan(3);
        expect(distintivi().filter(x => inglesi.test(x))).toEqual([]);
        expect(testi('.card-rarity')).toContain('Comune');
    });

    it('catalogo del pannello dei talenti: rarità e costo del talento sono tradotti', async () => {
        await render(<FeatsPanel character={nuovo({ classId: classe('Fighter'), level: 1 })} onFeatClick={vi.fn()} />);
        const sfoglia = container.querySelector('button.header-btn') as HTMLButtonElement;
        await act(async () => { sfoglia.click(); });
        const cerca = document.body.querySelector('.feats-browser-modal .search-input, .browser-filters .search-input') as HTMLInputElement;
        const raro = getFeats().find(f => f.rarity === 'uncommon' && f.actionType === 'action')!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(cerca, raro.name);
            cerca.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const voce = document.body.querySelector('.feat-list-item') as HTMLElement;
        await act(async () => { voce.click(); });
        expect(testi('.feat-item-rarity')).toContain('Non comune');
        expect(testi('.detail-rarity')).toEqual(['Non comune']);
        expect(voce.querySelector('.feat-item-action')!.getAttribute('title')).toBe(itDict['actions.action']);
    });
});

describe('T12: title dei tiri salvezza', () => {
    it('il privilegio ha il nome italiano; in inglese resta il suo nome', () => {
        const c = nuovo({ classId: classe('Fighter'), level: 9 });
        const t = (k: string) => (itDict as Record<string, string>)[k] ?? k;
        const volonta = describeSaveAdjustment(getSaveDegreeAdjustments(c).will, t, 'it');
        expect(volonta).toEqual([`${itDict['saves.successToCritVsFear']} (Coraggio)`]);
        const tempra = describeSaveAdjustment(getSaveDegreeAdjustments(c).fortitude, t, 'it');
        expect(tempra.join(' ')).toContain('(Temprato dalla Battaglia)');
        expect(describeSaveAdjustment(getSaveDegreeAdjustments(c).fortitude, k => k, 'en').join(' ')).toContain('(Battle Hardened)');
    });

    it('anche le fonti che non sono privilegi di classe hanno un nome italiano', () => {
        const fonti = ['Divine Health', 'Juggernaut Mutagen (Greater)', 'Juggernaut Mutagen (Major)', 'Mental Wards', 'Guardian Mastery', 'Perfected Mind', 'Fortress of Will'];
        expect(fonti.filter(n => localizeSourceName(n, 'it') === n)).toEqual([]);
    });
});

describe('T13: dettaglio degli impulsi', () => {
    const dettaglio = (blast: boolean) => {
        const impulso = getFeats().find(f => f.name === 'Air Shroud') ?? getFeats().find(f => f.traits.includes('impulse'))!;
        const c = nuovo({ classId: classe('Kineticist'), level: 12 });
        return (
            <ImpulseDetailModal
                character={c}
                selectedImpulse={blast ? null : { feat: { featId: impulso.id, level: 4, source: 'class' } as Character['feats'][number], data: impulso, elements: ['air'] }}
                selectedBlast={blast ? { element: 'general', action: { id: 'base-kinesis', name: 'Base Kinesis', nameIt: 'Cinesi di Base', cost: '2', traits: ['concentrate', 'impulse'], description: '' } } as never : null}
                onClose={() => undefined} blastAccess={{} as never} hasConsumePower={false} elementalStanceActive={{}} onToggleStance={() => undefined}
                onCharacterUpdate={() => undefined} attackBonus={10} getDamageFormula={() => ''} onRoll={() => undefined} onRollSecondary={() => undefined}
            />
        );
    };

    it('aria-label con il nome italiano dell’impulso', async () => {
        await render(dettaglio(false));
        const finestra = document.body.querySelector('[role="dialog"]')!;
        expect(finestra.getAttribute('aria-label')).toBe(document.body.querySelector('.modal-title')!.textContent!.trim());
        expect(finestra.getAttribute('aria-label')).not.toBe('Air Shroud');
    });

    it('azione base: aria-label ed elemento tradotti', async () => {
        await render(dettaglio(true));
        expect(document.body.querySelector('[role="dialog"]')!.getAttribute('aria-label')).toBe('Cinesi di Base');
        expect(testi('.modal-element-badge')).toEqual(['Generale']);
    });

    it('la scomposizione del bonus scrive «Comp», non «Prof»', async () => {
        await render(<ImpulseProficiencyHeader character={nuovo({ classId: classe('Kineticist'), level: 5 })} />);
        const testo = document.body.querySelector('.stat-breakdown')!.textContent!;
        expect(testo).toMatch(/Comp \+\d/);
        expect(testo).not.toContain('Prof');
    });
});

describe('T28: in inglese i tratti si leggono come etichette, non come slug', () => {
    it('localizeTrait', () => {
        expect(localizeTrait('concentrate', 'en')).toBe('Concentrate');
        expect(localizeTrait('deadly-d10', 'en')).toBe('Deadly d10');
        expect(localizeTrait('versatile-p', 'en')).toBe('Versatile P');
        expect(localizeTrait('two-hand-d8', 'en')).toBe('Two-Hand d8');
    });

    it.each([['en', ['Archon', 'Angel', 'Azata']], ['it', ['Arconte', 'Angelo', 'Azata']]] as const)('tratto del servitore nella finestra del Campione (%s)', async (language, attesi) => {
        stato.language = language;
        const forma = getFeats().find(f => f.name === 'Celestial Form')!;
        const c = nuovo({ classId: classe('Champion'), level: 18, feats: [{ featId: forma.rawId || forma.id, level: 18, source: 'class' }] as Character['feats'] });
        await render(<ChampionModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />);
        expect(testi('.champion-actor-traits option').slice(1)).toEqual(attesi);
    });

    it.each([['en', ['Daemon', 'Demon', 'Devil']], ['it', ['Daemon', 'Demone', 'Diavolo']]] as const)('tratto del servitore immondo nella finestra del Campione (%s)', async (language, attesi) => {
        stato.language = language;
        const forma = getFeats().find(f => f.name === 'Fiendish Form')!;
        const c = nuovo({ classId: classe('Champion'), level: 18, feats: [{ featId: forma.rawId || forma.id, level: 18, source: 'class' }] as Character['feats'] });
        await render(<ChampionModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />);
        expect(testi('.champion-actor-traits option').slice(1)).toEqual(attesi);
    });

    it('il dettaglio di un’azione in inglese', async () => {
        stato.language = 'en';
        await render(<ActionDetailContent name="x" description="y" traits={['attack', 'press']} />);
        expect(testi('.trait-badge')).toEqual(['Attack', 'Press']);
    });
});
