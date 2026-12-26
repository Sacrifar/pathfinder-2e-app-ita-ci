import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';
import { damageMarkupText } from '../common/damageFormulaText';
import * as diceRollerModule from '../../hooks/useDiceRoller';

// Nessun DOM: la tab si prova con renderToStaticMarkup; il roller dadi è finto (serve solo il contesto).
// Spia sull'export invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di tutto il dataset nel worker.
let diceSpy: { mockRestore: () => void } | undefined;

const ANIMAL_FORM_SPELL = 'wp09USMB3GIW1qbp';
const ANIMAL_BEAR = 'gQnDKDeBTtjwOWAk';

type Mod = {
    wizard: (active: boolean) => Character;
    /** Mago di livello 11 con la forma data già attiva (nome Foundry della forma, rango, scelte) */
    activeForm: (name: string, rank: number | undefined, choices?: Record<string, string>, level?: number) => Character;
    BattleFormTab: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};

beforeAll(async () => {
    diceSpy = vi.spyOn(diceRollerModule, 'useDiceRoller').mockImplementation((() => ({ rollDice: () => undefined })) as never);
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const state = await import('../../utils/battleFormState');
    const forms = await import('../../data/battleForms');
    const lang = await import('../../hooks/useLanguage');
    const tab = await import('./BattleFormTab');
    await i18n.loadContentTranslations();
    // Mago di livello 3 senza addestramento nei colpi senza armi: il proprio Pugno (+0) non batte le Fauci della forma (+9)
    m = {
        wizard: active => {
            const base = {
                ...types.createEmptyCharacter(), level: 3,
                abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
                hitPoints: { current: 20, max: 20, temporary: 0 },
                spellcasting: { knownSpells: [ANIMAL_FORM_SPELL] },
            } as unknown as Character;
            return active ? state.activateBattleForm(base, { formId: ANIMAL_BEAR, rank: 2 }) : base;
        },
        activeForm: (name, rank, choices, level = 11) => {
            const def = forms.getBattleForms().find(f => f.name === name)!;
            const base = {
                ...types.createEmptyCharacter(), level,
                abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
                hitPoints: { current: 20, max: 20, temporary: 0 },
            } as unknown as Character;
            return state.activateBattleForm(base, { formId: def.id, ...(rank !== undefined ? { rank } : {}), ...(choices ? { choices } : {}) });
        },
        BattleFormTab: tab.BattleFormTab,
        LanguageProvider: lang.LanguageProvider,
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });
afterAll(() => { diceSpy?.mockRestore(); });

describe('BattleFormTab: Mago con Forma di Animale (Orso) rango 2 attiva', () => {
    it('inglese: nome, CA 16 + livello, 5 PF temporanei, Fauci +9 2d8+1 con i pulsanti attacco e danno, Termina forma', () => {
        const html = render(<m.BattleFormTab character={m.wizard(true)} onCharacterUpdate={() => undefined} />);
        expect(html).toContain('Animal Form (Bear)');
        expect(html).toMatch(/data-stat="ac"[^>]*>.*?battle-form-stat-value">19</); // 16 + level 3
        expect(html).toContain('16 + level');
        expect(html).toMatch(/data-stat="temp-hp"[^>]*>.*?battle-form-stat-value">5</);
        expect(html).toMatch(/data-strike="jaws".*?Jaws/);
        expect(html).toContain('Attack +9');
        expect(html).toContain('Damage 2d8+1');
        expect(html).toContain('End form');
        expect(html).not.toContain('Activate form'); // con una forma attiva non c'è il selettore
        expect(html).not.toContain('battleForm.');
    });

    it('italiano: nomi, CA, PF temporanei, Fauci, Velocità in metri, Termina forma', () => {
        context.language = 'it';
        const html = render(<m.BattleFormTab character={m.wizard(true)} onCharacterUpdate={() => undefined} />);
        expect(html).toContain('Forma di Animale (Orso)');
        expect(html).toContain('>CA<');
        expect(html).toContain('PF temporanei');
        expect(html).toContain('Fauci');
        expect(html).toContain('Attacco +9');
        expect(html).toContain('Danni 2d8+1');
        expect(html).toContain('Terrestre 9 m'); // 30 ft = 9 m
        expect(html).toContain('16 + livello');
        expect(html).toContain('Termina forma');
        expect(html).not.toContain('battleForm.');
        expect(html).not.toMatch(/\d ft\b/);
    });

    it('penalità di attacchi multipli: Fauci (non agile) +9 -> +4 / -1; Artiglio (agile) +9 -> +5 / +1', () => {
        const html = render(<m.BattleFormTab character={m.wizard(true)} onCharacterUpdate={() => undefined} />);
        const strikes = html.split('data-strike="').slice(1);
        const jaws = strikes.find(s => s.startsWith('jaws'))!;
        expect(jaws).toContain('Attack +9');
        expect(jaws).toContain('>+4<');
        expect(jaws).toContain('>-1<');
        const claw = strikes.find(s => s.startsWith('claw'))!;
        expect(claw).toContain('Attack +9');
        expect(claw).toContain('>+5<');
        expect(claw).toContain('>+1<');
    });

    it('con Forma Selvaggia del Druido attiva il pulsante «Activate form» è disabilitato', () => {
        const wild = { ...m.wizard(false), druidWildShape: { isActive: true, currentFormId: 'x' } } as unknown as Character;
        const html = render(<m.BattleFormTab character={wild} onCharacterUpdate={() => undefined} />);
        expect(html).toMatch(/<button[^>]*disabled[^>]*>Activate form<\/button>/);
        const free = render(<m.BattleFormTab character={m.wizard(false)} onCharacterUpdate={() => undefined} />);
        expect(free).not.toMatch(/<button[^>]*disabled[^>]*>Activate form<\/button>/);
    });

    it('con Forma Selvaggia attiva l\'avviso di blocco è testo visibile (EN e IT), non solo il title del pulsante', () => {
        const wild = { ...m.wizard(false), druidWildShape: { isActive: true, currentFormId: 'x' } } as unknown as Character;
        const en = render(<m.BattleFormTab character={wild} onCharacterUpdate={() => undefined} />);
        expect(en).toMatch(/data-testid="battle-form-wild-shape-block"[^>]*>A Druid Wild Shape form is on: end it before taking another battle form\.</);
        context.language = 'it';
        const it = render(<m.BattleFormTab character={wild} onCharacterUpdate={() => undefined} />);
        expect(it).toMatch(/data-testid="battle-form-wild-shape-block"[^>]*>È attiva una forma del Druido: terminala prima di assumere un&#x27;altra forma di battaglia\.</);
        // senza Forma Selvaggia l'avviso non c'è
        context.language = 'en';
        const free = render(<m.BattleFormTab character={m.wizard(false)} onCharacterUpdate={() => undefined} />);
        expect(free).not.toContain('battle-form-wild-shape-block');
    });

    it('senza forma attiva: selettore con Attiva forma e anteprima; l\'id sconosciuto avvisa e lascia terminare', () => {
        const html = render(<m.BattleFormTab character={m.wizard(false)} onCharacterUpdate={() => undefined} />);
        expect(html).toContain('Activate form');
        expect(html).toContain('Preview (the form is not active)');
        expect(html).toContain('Animal Form (Ape)'); // prima variante del catalogo, rango 2

        const unknown = { ...m.wizard(false), battleForm: { formId: 'non-esiste', rank: 2, source: 'spell' as const } };
        const warn = render(<m.BattleFormTab character={unknown} onCharacterUpdate={() => undefined} />);
        expect(warn).toContain('This form is not in the catalog');
        expect(warn).toContain('End form');
        expect(warn).not.toContain('Activate form');
    });
});

describe('BattleFormTab: dadi di danno extra e resistenze di scelta (L7)', () => {
    const tab = (character: Character) => render(<m.BattleFormTab character={character} onCharacterUpdate={() => undefined} />);
    // i tipi di danno sono icone (DamageTypeIcon): nel blocco valgono la loro parola (aria-label)
    const strikeBlock = (html: string, slug: string) => damageMarkupText(html).split('data-strike="').slice(1).find(s => s.startsWith(slug))!;

    it('il tipo di danno dei Colpi e degli extra è un\'icona (data-icon) con title e aria-label = parola, non testo nudo', () => {
        const raw = tab(m.activeForm('Animal Form (Snake)', 4));
        const fangs = raw.split('data-strike="').slice(1).find(s => s.startsWith('fangs'))!;
        expect(fangs).toContain('class="damage-type-icon"');
        expect(fangs).toMatch(/class="damage-type-icon" title="Poison"><svg[^>]*aria-label="Poison"[^>]*data-icon="poison"/);
    });

    it('Animal Form (Snake) rango 4: le Zanne mostrano 1d6 veleno e il pulsante danni tira base + dado extra; l\'Orso non ha extra', () => {
        const fangs = strikeBlock(tab(m.activeForm('Animal Form (Snake)', 4)), 'fangs');
        expect(fangs).toMatch(/\+ 1d6 Poison/);
        expect(fangs).toMatch(/Damage [^<]*\+1d6</);
        expect(m.activeForm('Animal Form (Bear)', 2)).toBeDefined();
        expect(strikeBlock(tab(m.activeForm('Animal Form (Bear)', 2)), 'jaws')).not.toContain('data-extra');
    });

    it('veleno persistente (Scorpion): riga separata con pulsante, fuori dal pulsante dei danni; italiano "persistente"', () => {
        const html = tab(m.activeForm('Insect Form (Scorpion)', 3));
        const stinger = strikeBlock(html, 'stinger');
        expect(stinger).toContain('data-extra="persistent"');
        expect(stinger).toContain('1d4 Poison persistent');
        expect(stinger).toContain('×2 on a critical hit');
        expect(stinger).not.toMatch(/Damage [^<]*\+1d4/);
        context.language = 'it';
        expect(strikeBlock(tab(m.activeForm('Insect Form (Scorpion)', 3)), 'stinger')).toContain('1d4 Veleno persistente');
        expect(strikeBlock(tab(m.activeForm('Insect Form (Scorpion)', 3)), 'stinger')).toContain('×2 con un colpo critico');
    });

    it('un attacco senza dadi (ragnatela del ragno) non mostra «0» né il pulsante dei danni; i morsi sì', () => {
        const html = tab(m.activeForm('Insect Form (Spider)', 3));
        const web = strikeBlock(html, 'web');
        expect(web).toContain('Attack');
        expect(web).not.toContain('battle-form-strike-damage');
        expect(web).not.toMatch(/Damage /);
        const fangs = strikeBlock(html, 'fangs');
        expect(fangs).toContain('battle-form-strike-damage');
        expect(fangs).toMatch(/Damage /);
    });

    it('dado che dipende dal bersaglio (Babau): interruttore non spuntato con l\'etichetta del bersaglio, EN e IT', () => {
        const en = strikeBlock(tab(m.activeForm('Demon Form (Babau)', 6)), '');
        expect(en).toMatch(/data-extra="conditional"[^>]*><label title="Add to the damage roll"><input type="checkbox"[^>]*\/>/);
        expect(en).not.toMatch(/data-extra="conditional"[^>]*><label[^>]*><input[^>]*checked/);
        expect(en).toContain('Target: Off-Guard');
        context.language = 'it';
        expect(strikeBlock(tab(m.activeForm('Demon Form (Babau)', 6)), '')).toContain('Bersaglio: Impreparato');
    });

    it('solo critico (Triceratops): riga "On a critical hit" separata', () => {
        expect(strikeBlock(tab(m.activeForm('Dinosaur Form (Triceratops)', 4)), 'horn')).toContain('On a critical hit: +1d6 Bleed');
    });

    it('Dragon Form: due scelte diverse, resistenze diverse; senza tradizione nessuna resistenza di tradizione', () => {
        const res = (choices: Record<string, string>) => tab(m.activeForm('Dragon Form', 6, choices)).match(/data-stat="resistances"[^>]*>.*?battle-form-stat-text">([^<]*)</)?.[1];
        expect(res({ dragonForm: 'cinder', spellTradition: 'primal' })).toBe('Fire 10, Physical 5');
        expect(res({ dragonForm: 'barrage', spellTradition: 'arcane' })).toBe('Force 10, Spells 5');
        expect(res({ dragonForm: 'cinder' })).toBe('Fire 10');
    });
});

describe('BattleFormTab: gittata dei Colpi a distanza (incremento o massimo)', () => {
    const tab = (character: Character) => render(<m.BattleFormTab character={character} onCharacterUpdate={() => undefined} />);
    const strikeBlock = (html: string, slug: string) => html.split('data-strike="').slice(1).find(s => s.startsWith(slug))!;

    it('ragnatela (Insect Form, ragno): incremento 20 ft, massimo 120 ft, selettore con 6 incrementi e le loro penalita\'; il Colpo corpo a corpo non ha gittata', () => {
        const html = tab(m.activeForm('Insect Form (Spider)', 3));
        const web = strikeBlock(html, 'web');
        expect(web).toContain('data-range="increment"');
        expect(web).toContain('Range increment 20 ft (max 120 ft)');
        expect(web).toContain('<select');
        expect((web.match(/<option/g) ?? []).length).toBe(6);
        expect(web).toContain('>1 (≤ 20 ft) · no penalty<');
        expect(web).toContain('>3 (≤ 60 ft) · -4<');
        expect(web).toContain('>6 (≤ 120 ft) · -10<');
        expect(strikeBlock(html, 'fangs')).not.toContain('data-range');
    });

    it('italiano, Element Embodied (fuoco): fire mote 60 ft = 18 m, in metri; attacco al 1° incremento senza penalita\'', () => {
        context.language = 'it';
        const fire = strikeBlock(tab(m.activeForm('Element Embodied (Fire)', undefined, undefined, 19)), 'fire-mote');
        expect(fire).toContain('Incremento di gittata 18 m (max 108 m)');
        expect(fire).toContain('>1 (≤ 18 m) · nessuna penalità<');
        expect(fire).toContain('>2 (≤ 36 m) · -2<');
        expect(fire).not.toMatch(/ft\b/);
    });

    it('Angel Form: kuribu ha l\'arco con incremento 60 ft; il coro ha l\'inno con la sola gittata massima 90 ft (nessun selettore, nessuna penalita\')', () => {
        const bow = strikeBlock(tab(m.activeForm('Angel Form', undefined, { 'angel-form': 'kuribu' }, 19)), 'composite-shortbow');
        expect(bow).toContain('Range increment 60 ft (max 360 ft)');
        expect(bow).toContain('<select');
        const hymn = strikeBlock(tab(m.activeForm('Angel Form', undefined, { 'angel-form': 'choral' }, 19)), 'piercing-hymn');
        expect(hymn).toContain('data-range="max"');
        expect(hymn).toContain('Range 90 ft (no range increments)');
        expect(hymn).not.toContain('<select');
    });
});
