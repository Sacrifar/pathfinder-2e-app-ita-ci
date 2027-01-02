// @vitest-environment happy-dom
// Le finestre di classe hanno gli stessi comandi della cavalcatura apocalittica della carta della scheda Compagni
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { migrateCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { resetCustomPetsCache, upsertCustomPet } from '../../utils/customPets';
import { getPrintCompanions } from '../../utils/printCompanions';
import { ClassCompanionPanel } from './ClassCompanionPanel';
import { DruidModal } from './DruidModal';
import { PetsPanel } from './PetsPanel';
import { RangerModal } from './RangerModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8')));

let cleanups: (() => void)[] = [];
afterEach(() => { cleanups.forEach(fn => fn()); cleanups = []; localStorage.clear(); });

let current: Character;
type View = (character: Character, update: (c: Character) => void) => React.ReactNode;
function Host({ initial, view }: { initial: Character; view: View }) {
    const [character, setCharacter] = useState(initial);
    current = character;
    return <>{view(character, setCharacter)}</>;
}

function mount(initial: Character, view: View, language: 'it' | 'en' = 'it'): HTMLDivElement {
    localStorage.setItem('pf2e-language', language);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<LanguageProvider><DiceRollerProvider><Host initial={initial} view={view} /></DiceRollerProvider></LanguageProvider>));
    cleanups.push(() => { act(() => root.unmount()); host.remove(); });
    return host;
}

const WINDOWS = [
    { file: 'AR5-ranger-rovina-immortale-L20', field: 'rangerCompanion' as const, tab: '.ranger-tab', view: ((c, update) => <RangerModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={update} initialTab="companion" />) as View },
    { file: 'AR6-druido-rovina-immortale-L20', field: 'druidCompanion' as const, tab: '.druid-tab', view: ((c, update) => <DruidModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={update} />) as View },
];

/** La finestra del Druido si apre sulla panoramica: si passa alla linguetta del compagno come fa il giocatore */
function openCompanionTab(host: HTMLElement, tab: string) {
    if (host.querySelector('.companion-tab')) return;
    const button = [...host.querySelectorAll<HTMLButtonElement>(tab)].find(b => /compagn/i.test(b.textContent ?? ''));
    act(() => { button!.click(); });
}

const choose = (select: HTMLSelectElement, value: string) => act(() => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
});
const damage = (host: HTMLElement) => host.querySelector('.companion-attacks')!.textContent;

describe('distanze dei Colpi del compagno di classe', () => {
    afterEach(resetCustomPetsCache);
    const panel: View = (c, update) => <ClassCompanionPanel character={c} onCharacterUpdate={update} source="druid" />;

    it('Lancio di Roccia del Virgulto Arboreo ha già la gittata con unità', () => {
        const c = fixture('DCP11-druido-alberello-agile-L8');
        expect(damage(mount(c, panel))).toContain('Incremento di gittata 9 m');
        expect(damage(mount(c, panel, 'en'))).toContain('Range Increment 30 ft');
    });

    it('Pacchetto personalizzato: portata e lancio con unità in finestra, carta e stampa', () => {
        const base = fixture('DCP11-druido-alberello-agile-L8');
        const id = 'custom:albero';
        upsertCustomPet('animalCompanions', {
            id, name: 'Albero', description: '', traits: ['plant'], hp: 8, size: 'small', canBeLarger: true,
            attributes: { str: 3, dex: 1, con: 2, int: -4, wis: 1, cha: 0 },
            attacks: [
                { name: 'Ramo', die: 'd8', damageType: 'bludgeoning', traits: ['reach-15', 'Ramo vivo'] },
                { name: 'Seme', die: 'd6', damageType: 'bludgeoning', traits: ['thrown-20'] },
            ],
            skill: 'athletics', senses: '', speed: { land: 25 },
        });
        const c = { ...base, druidCompanion: { ...base.druidCompanion!, companionTypeId: id } };
        for (const [language, reach, thrown] of [['it', 'Portata 4,5 m', 'Lancio 6 m'], ['en', 'Reach 15 ft', 'Thrown 20 ft']] as const) {
            const windowText = damage(mount(c, panel, language));
            const card = mount(c, (pg, update) => <PetsPanel character={pg} onCharacterUpdate={update} />, language);
            const printed = getPrintCompanions(c, language)[0].strikes.flatMap(s => s.traits);
            for (const label of [reach, thrown, 'Ramo vivo']) {
                expect.soft(windowText).toContain(label);
                expect.soft(card.textContent).toContain(label);
                expect.soft(printed).toContain(label);
            }
        }
    });
});

describe('finestre di classe: comandi della cavalcatura apocalittica', () => {
    for (const { file, field, tab, view } of WINDOWS) {
        it(`${file}: «Energie daimoniche» alza il dado nella finestra e sulla carta`, () => {
            const host = mount(fixture(file), view);
            openCompanionTab(host, tab);
            const select = host.querySelector<HTMLSelectElement>('.pet-apocalypse-attack select')!;
            expect(select, 'menu nella finestra').toBeTruthy();
            expect(damage(host)).toContain('2d6+7');
            choose(select, 'Hoof');
            expect(damage(host)).toContain('2d8+7');
            expect(current[field]!.apocalypseAttack).toBe('Hoof');
            expect(current.pets ?? []).toEqual([]);
            const card = mount(current, (c, update) => <PetsPanel character={c} onCharacterUpdate={update} />);
            expect(card.querySelector('.pet-card')!.textContent).toContain('2d8+7');
        });

        it(`${file}: l'interruttore del buio di Terrore Notturno alza il volo`, () => {
            const host = mount(fixture(file), view);
            openCompanionTab(host, tab);
            const switches = () => [...host.querySelectorAll<HTMLInputElement>('.pet-night-terror input')];
            expect(switches()).toHaveLength(1);
            expect(host.textContent).toContain('12 m, volo 12 m');
            act(() => { switches()[0].click(); });
            expect(host.textContent).toContain('12 m, volo 15 m');
            expect(current[field]!.inDarkness).toBe(true);
        });
    }

    it('Rovina Immortale: i tratti della cavalcatura nella finestra e sulla carta', () => {
        const traits = 'Dàimon, Nefando, Sacrilego';
        const window = mount(fixture('AR5-ranger-rovina-immortale-L20'), WINDOWS[0].view);
        expect(window.querySelector('.companion-stats')!.textContent).toContain(`Tratti${traits}`);
        const card = mount(fixture('AR5-ranger-rovina-immortale-L20'), (c, update) => <PetsPanel character={c} onCharacterUpdate={update} />);
        expect(card.querySelector('.pet-card')!.textContent).toContain(`Tratti: ${traits}`);
    });

    it('destriero auspicale e unicorno: la riga «Tratti» in italiano', () => {
        const base = fixture('AR4-campione-destriero-auspicale-L18');
        for (const [auspiceTrait, label] of [['celestial', 'Celestiale, Sacro'], ['monitor', 'Osservatore']] as const) {
            const chosen = { ...base, championCompanion: { ...base.championCompanion!, auspiceTrait } };
            const window = mount(chosen, (c, update) => <ClassCompanionPanel character={c} onCharacterUpdate={update} source="champion" />);
            expect(window.querySelector('.companion-stats')!.textContent).toContain(`Tratti${label}`);
            const card = mount(chosen, (c, update) => <PetsPanel character={c} onCharacterUpdate={update} />);
            expect(card.querySelector('.pet-card')!.textContent).toContain(`Tratti: ${label}`);
        }
        const unicorn = mount(fixture('A-guerriero-unicorn-rider-L2'), (c, update) => <PetsPanel character={c} onCharacterUpdate={update} />);
        expect(unicorn.querySelector('.pet-card')!.textContent).toContain('Tratti: Bestia, Fatato, Sacro');
    });

    it('destriero auspicale: la debolezza nella finestra e sulla carta, in italiano e in inglese', () => {
        const base = fixture('AR4-campione-destriero-auspicale-L18');
        const rows = [
            { auspiceTrait: 'celestial', it: ['Debolezza', 'Sacrilego 5'], en: ['Weakness', 'Unholy 5'] },
            { auspiceTrait: 'fiend', it: ['Debolezza', 'Sacro 5'], en: ['Weakness', 'Holy 5'] },
        ] as const;
        for (const row of rows) {
            const chosen = { ...base, championCompanion: { ...base.championCompanion!, auspiceTrait: row.auspiceTrait } };
            for (const language of ['it', 'en'] as const) {
                const [label, value] = row[language];
                const window = mount(chosen, (c, update) => <ClassCompanionPanel character={c} onCharacterUpdate={update} source="champion" />, language);
                expect(window.querySelector('.companion-stats')!.textContent).toContain(`${label}${value}`);
                const card = mount(chosen, (c, update) => <PetsPanel character={c} onCharacterUpdate={update} />, language);
                expect(card.querySelector('.pet-card')!.textContent).toContain(`${label} ${value}`);
            }
        }
        const monitor = { ...base, championCompanion: { ...base.championCompanion!, auspiceTrait: 'monitor' as const } };
        const card = mount(monitor, (c, update) => <PetsPanel character={c} onCharacterUpdate={update} />);
        expect(card.querySelector('.pet-card')!.textContent).not.toContain('Debolezza ');
    });

    it('Rovina Immortale: il promemoria della cavalcatura nella finestra e sulla carta', () => {
        const window = mount(fixture('AR5-ranger-rovina-immortale-L20'), WINDOWS[0].view);
        const badge = [...window.querySelectorAll<HTMLElement>('.ability-badge')].find(b => b.textContent === 'Rovina Immortale')!;
        expect(badge.title).toContain('entro 9 m, non può essere uccisa');
        const card = mount(fixture('AR5-ranger-rovina-immortale-L20'), (c, update) => <PetsPanel character={c} onCharacterUpdate={update} />);
        expect(card.querySelector('.pet-card')!.textContent).toContain('si stabilizza subito');
    });

    it('Rubare la Morte: attivazione, secondo uso, cura a inizio turno e fine, nella finestra e sulla carta', () => {
        const base = fixture('AR5-ranger-rovina-immortale-L20');
        const hurt = { ...base, rangerCompanion: { ...base.rangerCompanion!, hitPoints: { current: 10, max: 208 } } };
        for (const [view, root] of [[WINDOWS[0].view, '.companion-tab'], [((c, update) => <PetsPanel character={c} onCharacterUpdate={update} />) as View, '.pet-card']] as const) {
            const host = mount(hurt, view);
            const control = () => host.querySelector<HTMLElement>(`${root} [data-testid="steal-death"]`)!;
            const press = (label: string) => act(() => { [...control().querySelectorAll('button')].find(b => b.textContent!.includes(label))!.click(); });
            expect(control().querySelectorAll('button')).toHaveLength(1);
            expect(control().textContent).toContain('entro 9 m');
            press('Usa Rubare la Morte (guarigione rapida 5)');
            expect(control().textContent).toContain('guarigione rapida 5 per te e la cavalcatura per 1 minuto, finché siete entro 3 m');
            press('Inizio del turno: +5 PF alla cavalcatura');
            expect(current.rangerCompanion!.hitPoints.current).toBe(15);
            press('Usata di nuovo (+1)');
            expect(control().textContent).toContain('guarigione rapida 6');
            press('Inizio del turno: +6 PF alla cavalcatura');
            expect(current.rangerCompanion!.hitPoints.current).toBe(21);
            press('Il minuto è finito');
            expect(control().querySelectorAll('button')).toHaveLength(1);
        }
    });

    it('in inglese: tratti e testi di Rubare la Morte', () => {
        const host = mount(fixture('AR5-ranger-rovina-immortale-L20'), WINDOWS[0].view, 'en');
        expect(host.querySelector('.companion-stats')!.textContent).toContain('TraitsDaemon, Fiend, Unholy');
        const control = () => host.querySelector<HTMLElement>('[data-testid="steal-death"]')!;
        const labels = () => [...control().querySelectorAll('button')].map(b => b.textContent);
        expect(control().querySelector('span')!.textContent).toBe('Steal Death (reaction): when a creature within 30 ft gains or increases doomed or dying, reduce it by 1. Then you and your mount have fast healing for 1 minute.');
        expect(labels()).toEqual(['Use Steal Death (fast healing 5)']);
        act(() => { control().querySelector('button')!.click(); });
        expect(control().querySelector('span')!.textContent).toBe('Steal Death: fast healing 5 for you and your mount for 1 minute, while you are within 10 ft of each other.');
        expect(labels()).toEqual(['Start of turn: +5 HP to the mount', 'Used again (+1)', 'The minute is over']);
    });

    it('AR4 (Campione, vola già): anche Manovrare in Volo', () => {
        const host = mount(fixture('AR4-campione-destriero-auspicale-L18'), (c, update) => <ClassCompanionPanel character={c} onCharacterUpdate={update} source="champion" />);
        const switches = () => [...host.querySelectorAll<HTMLInputElement>('.pet-night-terror input')];
        expect(switches()).toHaveLength(2);
        act(() => { switches()[1].click(); });
        expect(current.championCompanion!.maneuveringInFlight).toBe(true);
        expect(host.textContent).toMatch(/per Manovrare in Volo/);
    });

    it('con Soul Vessel Mount il bottone dell\'anima c\'è anche nella finestra', () => {
        const base = fixture('AR5-ranger-rovina-immortale-L20');
        const withSoul = recalculateCharacter({ ...base, feats: [...base.feats, { featId: 'soul-vessel-mount', level: 20, source: 'bonus', slotType: 'general' } as Character['feats'][number]] });
        const host = mount(withSoul, (c, update) => <ClassCompanionPanel character={c} onCharacterUpdate={update} source="ranger" />);
        const button = host.querySelector<HTMLButtonElement>('[data-testid="soul-vessel"] button')!;
        expect(button.textContent).toBe('Consuma l’anima (+40 PF)');
        expect(host.textContent).toContain('12 m, volo 12 m');
        act(() => { button.click(); });
        expect(current.rangerCompanion!.soulConsumed).toBe(true);
        expect(host.textContent).toContain('18 m, volo 18 m');
    });
});
