import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';

// Same isolation recipe as EffectLibraryUi.test.tsx: own module graph, language from a stubbed localStorage.
type Mod = {
    createEmptyCharacter: () => Character;
    ActiveConditions: React.FC<{ character: Character; onRemoveCondition: () => void; onUpdateConditionValue: () => void; onRemoveBuff: () => void; onUpdateBuffDuration: () => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    conditionId: (name: string) => string;
    classId: (name: string) => string;
    gearRules: (name: string) => { id: string; rules: unknown[] };
    getConditionNameIt: (slug: string) => string | undefined;
    conditionNameTranslations: Record<string, string>;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
// Nessun vi.resetModules(): con isolate:false azzerare il registro ricarica un'altra copia di tutto il dataset nel worker (M4, memoria).
// La lingua si legge dal localStorage finto al render del LanguageProvider, non serve un grafo di moduli nuovo.
beforeAll(async () => {
    const types = await import('../../types');
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const conditions = await import('./ActiveConditions');
    const translations = await import('../../data/translations');
    await i18n.loadContentTranslations();
    const loader = await import('../../data/pf2e-loader');
    const classes = await import('../../data/classMetadata');
    // Registers the conditions granted by items (the app does it from characterRecalculator)
    await import('../../utils/grantedConditions');
    m = {
        classId: (name: string) => classes.getClassIdByName(name)!,
        gearRules: (name: string) => loader.getGear().find(g => g.name === name) as unknown as { id: string; rules: unknown[] },
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        ActiveConditions: conditions.ActiveConditions as Mod['ActiveConditions'],
        LanguageProvider: lang.LanguageProvider,
        conditionId: (name: string) => data.getConditions().find(c => c.name === name)!.id,
        getConditionNameIt: translations.getConditionNameIt,
        conditionNameTranslations: translations.conditionNameTranslations,
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const props = { onRemoveCondition: () => undefined, onUpdateConditionValue: () => undefined, onRemoveBuff: () => undefined, onUpdateBuffDuration: () => undefined };
const unconscious = () => ({ ...m.createEmptyCharacter(), conditions: [{ id: m.conditionId('Unconscious') }] } as Character);

describe('ActiveConditions: effetti da alleati', () => {
    const fromMario = (unconfirmed = false) => ({
        ...m.createEmptyCharacter(),
        activeEffects: [{ id: 'ally:u-mario:composition:courageous-anthem', effectId: 'beReeFroAx24hj83', fromAlly: { uid: 'u-mario', name: 'Mario', key: 'composition:courageous-anthem', ...(unconfirmed ? { unconfirmed: true } : {}) } }],
    } as Character);

    it('FL-A3: un alleato senza nome (pubblicato "") si legge con il nome predefinito', () => {
        const noName = fromMario();
        noName.activeEffects = noName.activeEffects!.map(e => ({ ...e, fromAlly: { ...e.fromAlly!, name: '' } }));
        const html = render(<m.ActiveConditions character={noName} {...props} />);
        expect(html).toContain('from Unknown Adventurer');
    });

    it('mostra "da Mario" in blu (classe effect-ally-from), senza "non confermato" se confermato', () => {
        const html = render(<m.ActiveConditions character={fromMario()} {...props} />);
        expect(html).toContain('effect-ally-from');
        expect(html).toContain('from Mario');
        expect(html).not.toContain('unconfirmed');
    });

    it('effetto non confermato: dicitura "non confermato" in italiano', () => {
        context.language = 'it';
        const html = render(<m.ActiveConditions character={fromMario(true)} {...props} />);
        expect(html).toContain('da Mario');
        expect(html).toContain('non confermato');
    });

    it('effetto normale: nessuna dicitura da alleato', () => {
        const normal = { ...m.createEmptyCharacter(), activeEffects: [{ id: 'x', effectId: 'beReeFroAx24hj83' }] } as Character;
        expect(render(<m.ActiveConditions character={normal} {...props} />)).not.toContain('effect-ally-from');
    });
});

describe('ActiveConditions: condizioni concesse', () => {
    it('Privo di sensi mostra Accecato, Impreparato e Prono come voci derivate "(da Privo di sensi)", in italiano', () => {
        context.language = 'it';
        const html = render(<m.ActiveConditions character={unconscious()} {...props} />);
        expect(html).toContain('Privo di Sensi');
        expect(html).toContain('Prono (da Privo di Sensi)');
        expect(html).toContain('Impreparato (da Privo di Sensi)');
        expect(html).toContain('Accecato (da Privo di Sensi)');
        expect(html).not.toContain('condition.grantedBy');
    });

    it('le voci derivate non hanno il pulsante di rimozione: solo Privo di sensi ha la X', () => {
        const html = render(<m.ActiveConditions character={unconscious()} {...props} />);
        expect(html.match(/granted-condition/g)).toHaveLength(3);
        expect(html.match(/remove-effect-btn/g)).toHaveLength(1);
        expect(html).toContain('Prone (from Unconscious)');
    });

    it('una condizione già presente non compare anche come derivata', () => {
        const character = { ...unconscious(), conditions: [{ id: m.conditionId('Unconscious') }, { id: m.conditionId('Prone') }] } as Character;
        const html = render(<m.ActiveConditions character={character} {...props} />);
        expect(html.match(/granted-condition/g)).toHaveLength(2); // solo Accecato e Impreparato
        expect(html).not.toContain('Prone (from');
    });

    it('nessuna condizione: nessun elemento', () => {
        expect(render(<m.ActiveConditions character={m.createEmptyCharacter()} {...props} />)).not.toContain('active-effect-card');
    });
});

describe('ActiveConditions: condizioni con lo slug al posto del _id', () => {
    it('una condizione salvata con lo slug ha nome e controlli del valore (non "Unknown")', () => {
        const html = render(<m.ActiveConditions character={{ ...m.createEmptyCharacter(), conditions: [{ id: 'clumsy', value: 2 }] } as Character} {...props} />);
        expect(html).not.toContain('Unknown');
        expect(html).toContain('<span class="effect-name">Clumsy</span>');
        expect(html).toContain('condition-value-control');
    });

    it('il Condannato 2 del Guerriero Leggendario (salvato come slug) ha nome, valore e pulsanti', async () => {
        const { applyCursedDamageDoomed } = await import('../../utils/fighterWarriorOfLegend');
        const html = render(<m.ActiveConditions character={applyCursedDamageDoomed(m.createEmptyCharacter())} {...props} />);
        expect(html).toContain('<span class="effect-name">Doomed</span>');
        expect(html).toContain('condition-value-control');
        expect(html).toContain('<span>2</span>');
    });

    it('la maledizione dell\'Oracolo mostra il valore della condizione (Maldestro 2)', () => {
        context.language = 'it';
        const oracle = { ...m.createEmptyCharacter(), classId: m.classId('Oracle'), classSpecializationId: 'ancestors', level: 5, oracleCurse: { curseboundValue: 2, maxCurseboundValue: 4 } } as Character;
        expect(render(<m.ActiveConditions character={oracle} {...props} />)).toContain('<span class="effect-name">Maldestro</span><span class="effect-value negative">2</span>');
    });

    it('un Prono concesso (non salvato) elenca anche l\'Impreparato che porta, come quello messo a mano', () => {
        const source = m.gearRules('Backpack');
        const rule = { key: 'GrantItem', inMemoryOnly: true, uuid: 'Compendium.pf2e.conditionitems.Item.Prone' };
        source.rules.push(rule);
        try {
            const character = { ...m.createEmptyCharacter(), equipment: [{ id: source.id, name: 'Backpack', bulk: 0, worn: true }] } as unknown as Character;
            const html = render(<m.ActiveConditions character={character} {...props} />);
            expect(html).toContain('Prone (from Backpack)');
            expect(html).toContain('Off-Guard (from Prone)');
        } finally {
            source.rules.splice(source.rules.indexOf(rule), 1);
        }
    });
});

describe('ActiveConditions: Ferito (Wounded)', () => {
    const wounded = (value: number) => ({ ...m.createEmptyCharacter(), conditions: [{ id: m.conditionId('Wounded'), value }] } as Character);

    it('Ferito 2 compare con nome italiano, valore, controlli +/- e X di rimozione', () => {
        context.language = 'it';
        const html = render(<m.ActiveConditions character={wounded(2)} {...props} />);
        expect(html).toContain('Ferito');
        expect(html).toContain('condition-value-control');
        expect(html).toContain('<span>2</span>');
        expect(html.match(/remove-effect-btn/g)).toHaveLength(1);
    });

    /** "-" and "+" buttons of the card of the named condition (cards are told apart by their name, not by position in the list). */
    const buttonsOf = (character: Character, conditionName: string) => {
        const card = render(<m.ActiveConditions character={character} {...props} />)
            .split('<div class="active-effect-card').find(c => c.includes(`<span class="effect-name">${conditionName}</span>`));
        const buttons = card?.match(/<button[^>]*>(?:-|\+)<\/button>/g) ?? [];
        return { minus: buttons[0] ?? '', plus: buttons[1] ?? '', count: buttons.length };
    };

    it('Ferito 1: il "-" è disabilitato, il "+" no', () => {
        const buttons = buttonsOf(wounded(1), 'Wounded');
        expect(buttons.count).toBe(2);
        expect(buttons.minus).toContain('disabled');
        expect(buttons.plus).not.toContain('disabled');
    });

    it('Ferito 2: "+" libero; Ferito al massimo (3 = Morente 4 meno 1): "+" disabilitato', () => {
        expect(buttonsOf(wounded(2), 'Wounded').plus).not.toContain('disabled');
        const atMax = buttonsOf(wounded(3), 'Wounded');
        expect(atMax.plus).toContain('disabled');
        expect(atMax.minus).not.toContain('disabled');
    });

    it('Morente al massimo (4): "+" disabilitato; Morente 3: libero', () => {
        const dying = (value: number) => ({ ...m.createEmptyCharacter(), conditions: [{ id: m.conditionId('Dying'), value }] } as Character);
        expect(buttonsOf(dying(3), 'Dying').plus).not.toContain('disabled');
        expect(buttonsOf(dying(4), 'Dying').plus).toContain('disabled');
    });

    it('Condannato 1: Morente al massimo a 3 ("+" disabilitato a 3, libero a 2) e la nota dice "dying 3"', () => {
        const doomedDying = (value: number) => ({ ...m.createEmptyCharacter(), conditions: [{ id: m.conditionId('Dying'), value }, { id: m.conditionId('Doomed'), value: 1 }] } as Character);
        expect(buttonsOf(doomedDying(2), 'Dying').plus).not.toContain('disabled');
        expect(buttonsOf(doomedDying(3), 'Dying').plus).toContain('disabled');
        expect(render(<m.ActiveConditions character={doomedDying(1)} {...props} />)).toContain('you die at dying 3');
    });

    it('Condannato non abbassa il tetto di Ferito: con Condannato 1 il "+" di Ferito è libero a 2 e disabilitato a 3 (come senza Condannato)', () => {
        const doomedWounded = (value: number) => ({ ...m.createEmptyCharacter(), conditions: [{ id: m.conditionId('Wounded'), value }, { id: m.conditionId('Doomed'), value: 1 }] } as Character);
        expect(buttonsOf(doomedWounded(2), 'Wounded').plus).not.toContain('disabled');
        expect(buttonsOf(doomedWounded(3), 'Wounded').plus).toContain('disabled');
    });

    it('con più condizioni a valore ogni scheda ha i suoi bottoni (Morente 3 + Condannato 1 + Ferito 2)', () => {
        const all = { ...m.createEmptyCharacter(), conditions: [
            { id: m.conditionId('Dying'), value: 3 }, { id: m.conditionId('Doomed'), value: 1 }, { id: m.conditionId('Wounded'), value: 2 },
        ] } as Character;
        expect(buttonsOf(all, 'Dying').plus).toContain('disabled'); // 3 = massimo con Condannato 1
        expect(buttonsOf(all, 'Wounded').plus).not.toContain('disabled'); // 2 < 3
        expect(buttonsOf(all, 'Doomed').plus).not.toContain('disabled');
    });
});

describe('ActiveConditions: segnale di morte (Morente al massimo / Condannato al massimo)', () => {
    const withConditions = (...list: [string, number][]) => ({ ...m.createEmptyCharacter(), conditions: list.map(([name, value]) => ({ id: m.conditionId(name), value })) } as Character);

    it('Condannato 4 senza Morente (massimo 4): compare "Dead" (in italiano "Morto")', () => {
        expect(render(<m.ActiveConditions character={withConditions(['Doomed', 4])} {...props} />)).toContain('death-signal');
        expect(render(<m.ActiveConditions character={withConditions(['Doomed', 4])} {...props} />)).toContain('>Dead<');
        context.language = 'it';
        expect(render(<m.ActiveConditions character={withConditions(['Doomed', 4])} {...props} />)).toContain('>Morto<');
    });

    it('Morente 4 (massimo 4): compare il segnale; Condannato 1 + Morente 3 anche', () => {
        expect(render(<m.ActiveConditions character={withConditions(['Dying', 4])} {...props} />)).toContain('death-signal');
        expect(render(<m.ActiveConditions character={withConditions(['Dying', 3], ['Doomed', 1])} {...props} />)).toContain('death-signal');
    });

    it('Morente 3 senza Condannato, Condannato 3 e nessuna condizione: nessun segnale', () => {
        expect(render(<m.ActiveConditions character={withConditions(['Dying', 3])} {...props} />)).not.toContain('death-signal');
        expect(render(<m.ActiveConditions character={withConditions(['Doomed', 3])} {...props} />)).not.toContain('death-signal');
        expect(render(<m.ActiveConditions character={m.createEmptyCharacter()} {...props} />)).not.toContain('death-signal');
    });

    it('il segnale non toglie nulla: la scheda Morente resta con i suoi controlli', () => {
        const html = render(<m.ActiveConditions character={withConditions(['Dying', 4])} {...props} />);
        expect(html).toContain('condition-value-control');
        expect(html.match(/remove-effect-btn/g)).toHaveLength(1);
    });
});

describe('conditionNameTranslations: solo chiavi proprie', () => {
    it('toString / constructor / __proto__ non danno nessuna traduzione', () => {
        for (const key of ['toString', 'constructor', 'hasOwnProperty', '__proto__', 'valueOf']) {
            expect(m.getConditionNameIt(key), key).toBeUndefined();
            expect(m.conditionNameTranslations[key], key).toBeUndefined(); // anche chi legge con l'indice semplice
        }
    });

    it('le chiavi vere restano tradotte', () => {
        expect(m.getConditionNameIt('prone')).toBe('Prono');
        expect(m.getConditionNameIt('unconscious')).toBe('Privo di Sensi');
    });
});
