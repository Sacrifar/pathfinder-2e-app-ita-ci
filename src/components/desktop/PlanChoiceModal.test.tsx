import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';
import { backgrounds } from '../../data';
import { CARAVAN_SIGNS } from '../../data/backgroundSigns';
import { ZODIAC_SIGNS } from '../../data/innateSpellSources';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { choiceTestId } from '../../utils/choiceTestId';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { PlanChoiceModal } from './PlanChoiceModal';
import { LevelSidebar } from './LevelSidebar';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { getKineticistPlanChoices } from '../../utils/kineticistPlanChoices';
import { buildLevelSections } from './levelSections';
import { getClassIdByName } from '../../data/classMetadata';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getKineticistGateElementDescriptionIt } from '../../data/classSpecializationDescriptionsIt';
import { convertFeetInItalianText } from '../../utils/formatDistance';

// Real provider, language read from a stubbed localStorage when it mounts: the suite runs with isolate:false, so a vi.mock
// of useLanguage does not reach modules already cached by an earlier test file in the same worker.
const context = { language: 'en' as 'en' | 'it' };
beforeEach(() => { context.language = 'en'; vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined }); });
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const choice = (patch: Partial<PlanChoice> = {}): PlanChoice => ({
    id: 'test-slot', parentId: 'class', level: 1, label: 'Special', prompt: 'Choice', value: '',
    options: [
        { value: 'dual', label: 'Dual Gate', description: '<p>Full dual rules.</p>' },
        { value: 'single', label: 'Single Gate', description: '<p>Full single rules.</p><p>All exceptions.</p>' },
    ],
    select: vi.fn(character => character), ...patch,
});
const render = (slot: PlanChoice) => {
    const update = vi.fn();
    const close = vi.fn();
    const markup = renderToStaticMarkup(
        <LanguageProvider><PlanChoiceModal choice={slot} character={createEmptyCharacter()} onCharacterUpdate={update} onClose={close} /></LanguageProvider>);
    expect(slot.select).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    return markup;
};

describe('shared plan slot picker', () => {
    const dropdown = (slot: PlanChoice) => renderToStaticMarkup(
        <LanguageProvider><LevelSidebar currentLevel={slot.level} onPickPlanChoice={vi.fn()}
            sections={[{ level: slot.level, choices: [{ id: slot.id, type: 'classFeat', label: slot.label,
                value: slot.value, required: true, onClick: vi.fn(), inlineChoice: slot }] }]} /></LanguageProvider>);
    const values = (html: string) => [...html.matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
    const labelsFor = (language: 'it' | 'en'): PlanChoiceLabels => ({
        language, t: key => (language === 'it' ? italian : en)[key] || key,
        getName: e => language === 'it' && e.nameIt || e.name,
    });
    const backgroundSlots = (name: string) => getFeaturePlanChoices({
        ...createEmptyCharacter(), backgroundId: backgrounds.find(b => b.name === name)!.id,
    }, labelsFor(context.language));
    const checkSequence = (slot: PlanChoice, expected: string[]) => {
        const saved = { ...slot, value: expected[1], select: vi.fn(slot.select) };
        expect.soft(values(dropdown(saved)), slot.id).toEqual(expected);
        const buttons = [...render(saved).matchAll(/data-testid="option-([^"]+)"/g)].map(m => m[1]);
        expect.soft(buttons, slot.id).toEqual(expected.map(choiceTestId));
    };

    it.each(['it', 'en'] as const)('la Magia Bellica mostra curriculum e focalizzati nella Dedizione e in entrambe le classi (%s)', language => {
        context.language = language;
        const labels = labelsFor(language);
        const rogue = { ...createEmptyCharacter(), level: 2, classId: getClassIdByName('Rogue')! };
        const wizard = getClassIdByName('Wizard')!;
        const choices = [
            getFeatPlanChoices({ ...rogue, feats: [{ featId: 'wizard-dedication', level: 2, source: 'class' }] }, labels)
                .find(c => c.id === 'feat-0-school')!,
            getFeaturePlanChoices({ ...rogue, classId: wizard }, labels).find(c => c.id === 'wizard-school')!,
            getFeaturePlanChoices({ ...rogue, secondaryClassId: wizard, variantRules: { ...rogue.variantRules, dualClass: true } }, labels)
                .find(c => c.id === 'secondaryClassSpecialization')!,
        ];
        for (const slot of choices) {
            const option = slot.options.find(o => o.label === (language === 'it' ? 'Scuola della Magia Bellica' : 'School of Battle Magic'))!;
            const html = render({ ...slot, value: option.value, select: vi.fn(slot.select) });
            for (const name of language === 'it' ? ['Proiettile Telecinetico', 'Dardo di Forza', 'Assorbimento di Energia']
                : ['Telekinetic Projectile', 'Force Bolt', 'Energy Absorption']) expect(html, slot.id).toContain(name);
        }
    });

    it.each(['it', 'en'] as const)('propone prima la Sapienza del background e poi le altre in ordine alfabetico (%s)', language => {
        context.language = language;
        const suggestions = {
            'Academic Scion': 'Academia', 'Convocation Scout': 'Politics', Ghostwriter: 'Scribing', 'Night Watch': 'Legal',
            'Party Scholar': 'Alcohol', 'Respected Mentor': 'Academia', 'School Medic': 'Academia', 'Star Athlete': 'Games',
            'Waste Walker': 'Mana Wastes', 'Working Student': 'Labor',
        };
        for (const [name, lore] of Object.entries(suggestions)) {
            const slot = backgroundSlots(name).find(s => s.id === 'background-lore')!;
            const suggested = slot.options.find(o => o.value === lore + ' Lore')!.label;
            const saved = { ...slot, value: 'Warfare Lore', select: vi.fn(slot.select) };
            const list = values(render(saved)).map(s => s.replace(/&#x27;/g, "'").replace(/&amp;/g, '&'));
            expect.soft(list[0], name).toBe(suggested);
            expect(list.filter(s => s === suggested)).toHaveLength(1);
            const others = slot.options.map(o => o.label).filter(label => label !== suggested);
            expect(list.filter(label => label !== suggested)).toEqual(others.sort(new Intl.Collator(language).compare));
        }
    });

    it.each(['it', 'en'] as const)('segue gli attributi per i tre semi Harrow e le tabelle per segni e costellazioni (%s)', language => {
        context.language = language;
        const suits = ['hammers', 'keys', 'shields', 'books', 'stars', 'crowns'];
        checkSequence(backgroundSlots('Harrow-Chosen').find(s => s.id === 'background-suit')!, suits);
        const led = backgroundSlots('Harrow-Led');
        for (const flag of ['alignedSuit', 'misalignedSuit']) checkSequence(led.find(s => s.id === 'background-' + flag)!, suits);
        checkSequence(backgroundSlots('Zodiac Bound').find(s => s.id === 'background-zodiac')!, Object.keys(ZODIAC_SIGNS));
        checkSequence(backgroundSlots('Sign Bound').find(s => s.id === 'background-sign')!, Object.keys(CARAVAN_SIGNS));
    });

    it.each(['it', 'en'] as const)('segue la descrizione del portale e della soglia del Cineta (%s)', language => {
        context.language = language;
        const slots = getKineticistPlanChoices({ ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')! }, labelsFor(language));
        checkSequence(slots.find(s => s.id === 'kinetic-gate-mode')!, ['single', 'dual']);
        checkSequence(slots.find(s => s.id === 'kinetic-threshold-5')!, ['expand_the_portal', 'fork_the_path']);
    });

    it('rispetta la sequenza dichiarata e sposta solo la rinuncia', () => {
        context.language = 'it';
        const slot = choice({ preserveOptionOrder: true, options: [
            { value: 'none', label: 'Nessuna' }, { value: 'a', label: 'Zeta' },
            { value: 'b', label: 'Alfa' }, { value: 'c', label: 'Beta' },
        ] });
        expect(values(dropdown(slot))).toEqual(['a', 'b', 'c', 'none']);
        expect(values(render(slot))).toEqual(['a', 'b', 'c', 'none']);
        expect(slot.options[0].value).toBe('none');
    });

    it.each(['it', 'en'] as const)('mantiene lo stesso ordine di regola nella tendina e nella finestra (%s)', language => {
        context.language = language;
        const dict = language === 'it' ? italian : en;
        const slots = getFeatPlanChoices({
            ...createEmptyCharacter(), level: 6, classId: getClassIdByName('Fighter')!,
            feats: [
                { featId: 'canny-acumen', level: 3, source: 'general' },
                { featId: 'mind-smith-dedication', level: 4, source: 'class' },
                { featId: 'red-mantis-assassin-dedication', level: 6, source: 'class' },
            ],
        }, { language, t: key => dict[key] || key, getName: e => language === 'it' ? e.nameIt || e.name : e.name });
        for (const expected of [
            ['system.saves.fortitude.rank', 'system.saves.reflex.rank', 'system.saves.will.rank', 'system.perception.rank'],
            ['d4', 'd6', 'd8', 'd10'],
            ['unholy', 'none'],
        ]) {
            const slot = slots.find(s => s.options.some(o => o.value === expected[0]))!;
            const saved = { ...slot, value: expected[1], select: vi.fn(slot.select) };
            expect(values(dropdown(saved))).toEqual(expected);
            const names = [...render(saved).matchAll(/class="item-name">([^<]+)/g)].map(m => m[1]);
            expect.soft(names, slot.id).toEqual(expected.map(value => slot.options.find(o => o.value === value)!.label));
        }
    });

    it.each(['it', 'en'] as const)('ordina i nomi anche nella tendina, con la rinuncia in fondo (%s)', language => {
        context.language = language;
        const options = [{ value: 'none', label: language === 'it' ? 'Nessuna' : 'None' },
            { value: 'a', label: 'Zeta' }, { value: 'z', label: 'Alfa' }];
        const slot = choice({ options });
        expect.soft(values(dropdown(slot))).toEqual(['z', 'a', 'none']);
        expect.soft(values(render(slot))).toEqual(['z', 'a', 'none']);
        expect(options[0].value).toBe('none');
    });

    it('rispetta la progressione delle taglie e dei gradi anche negli elenchi descrittivi', () => {
        for (const labels of [['Small', 'Medium', 'Large'], ['Trained', 'Expert', 'Master', 'Legendary']]) {
            const options = labels.map(label => ({ label, value: label.toLowerCase(), description: 'Rules' }));
            const html = render(choice({ options }));
            expect.soft([...html.matchAll(/class="item-name">([^<]+)/g)].map(m => m[1])).toEqual(labels);
        }
    });

    it('ordina elenco, menu e suggerimenti per nome mostrato, senza cambiare la scelta salvata', () => {
        context.language = 'it';
        const options = [{ value: 'a', label: 'Zaffiro' }, { value: 'z', label: 'Ambra' }];
        for (const props of [{ description: 'Pietre' }, {}, { text: true }]) {
            const html = render(choice({ ...props, value: 'a', options }));
            const list = html.split('<section')[0].split('<datalist').pop()!;
            expect(list.indexOf('Ambra')).toBeGreaterThan(-1);
            expect(list.indexOf('Ambra')).toBeLessThan(list.indexOf('Zaffiro'));
            expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="option-a"|value="a" selected=""|value="Zaffiro"/);
        }
        expect(options[0].value).toBe('a');
    });
    it.each(['it', 'en'] as const)('shows the key attribute first for a second-class Psychic in %s', language => {
        context.language = language;
        const dict = language === 'it' ? italian : en;
        const character = createEmptyCharacter();
        const sections = buildLevelSections({
            character: { ...character, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Psychic'),
                variantRules: { ...character.variantRules, dualClass: true }, psychicSubconsciousMind: 'wandering-reverie' },
            language, t: key => dict[key] || key, getName: e => language === 'it' ? e.nameIt || e.name : e.name,
            choiceSummary: () => '', ancestryName: '', className: 'Fighter', secondaryClassName: 'Psychic',
            backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined,
            selectedClass: undefined, onOpenSelection: vi.fn(), openChoiceModal: vi.fn(),
        });
        const row = sections.flatMap(s => s.choices).find(c => c.id === 'second-psychic-subconscious')!;
        expect(row.value).toBe(language === 'it' ? 'CAR · Fantasticheria Vagante' : 'CHA · Wandering Reverie');
        const slot = row.inlineChoice!;
        const markup = render({ ...slot, select: vi.fn(slot.select) });
        expect(markup).toContain(language === 'it' ? '>CAR · Accettazione Emotiva</option>' : '>CHA · Emotional Acceptance</option>');
        expect(markup).toContain(language === 'it' ? '>INT · Disciplina Precisa</option>' : '>INT · Precise Discipline</option>');
        expect(markup).toContain(dict['choice.keyAttribute']);
    });
    it('can clear a filled optional feat grant without removing the parent', () => {
        context.language = 'it';
        expect(render(choice({ optional: true, grantsFeat: true, value: 'single' }))).toContain('>Svuota</button>');
        expect(render(choice({ grantsFeat: true, value: 'single' }))).not.toContain('>Svuota</button>');
    });
    it.each(['en', 'it'] as const)('renders full Foundry gate element rules in %s', language => {
        context.language = language;
        const slots = getKineticistPlanChoices({ ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, kineticistGateMode: 'single' }, {
            language, t: key => (language === 'en' ? en : italian)[key] || key, getName: entity => entity.name,
        });
        const slot = slots.find(s => s.id === 'kinetic-gate-element-0')!;
        const air = slot.options.find(o => o.label === (language === 'en' ? 'Air' : italian['traits.air']))!;
        // Italian shows the full Italian junction table (QA-M2 bug 1), never the English Foundry text; distances in metres (10 ft -> 3 m)
        expect(air.description).toBe(language === 'en' ? getClassFeatureByName('Air Gate')!.description : convertFeetInItalianText(getKineticistGateElementDescriptionIt('air')));
        if (language === 'it') expect(air.description).toContain('3 m');
        const markup = render({ ...slot, value: air.value, select: vi.fn(slot.select) });
        expect(markup).toContain('plan-choice-detail');
        expect(markup).toContain(language === 'en' ? 'Critical Blast' : 'Colpo critico');
        expect(markup).toContain(language === 'en' ? 'half your fly Speed' : 'metà della tua Velocità di volo');
        if (language === 'it') expect(markup).not.toContain('Critical Blast');
        expect(markup).not.toContain('@UUID[');
    });
    it('lists descriptive options with an initially disabled Accept button', () => {
        const markup = render(choice());
        expect(markup).toContain('selection-modal plan-choice-modal plan-choice-modal-descriptive');
        expect(markup).toContain('role="dialog"');
        expect(markup).toContain('plan-choice-list');
        expect(markup).toContain('<span class="item-name">Dual Gate</span>');
        expect(markup).toContain('<span class="item-name">Single Gate</span>');
        expect(markup).toContain(en['choice.selectToPreview']);
        expect(markup).toContain('disabled="">Accept</button>');
        expect(markup).not.toContain('<select');
    });

    it('previews the complete saved option without showing another option’s description', () => {
        const markup = render(choice({ value: 'single' }));
        expect(markup).toContain('aria-pressed="true"');
        expect(markup).toContain('<h3>Single Gate</h3>');
        expect(markup).toContain('Full single rules.');
        expect(markup).toContain('All exceptions.');
        expect(markup).not.toContain('Full dual rules.');
        expect(markup).not.toContain('disabled=""');
    });

    it('also lists choices with shared rules and no per-option description', () => {
        const markup = render(choice({ value: 'air', description: 'Shared full rules.', options: [{ value: 'air', label: 'Air' }] }));
        expect(markup).toContain('plan-choice-detail');
        expect(markup).toContain('Shared full rules.');
        expect(markup).not.toContain('<select');
    });

    it('keeps a plain dropdown for options without any description', () => {
        const markup = render(choice({ options: [{ value: 'str', label: 'Strength' }] }));
        expect(markup).toContain('<select');
        expect(markup).toContain('>Confirm</button>');
        expect(markup).not.toContain('plan-choice-detail');
    });

    it('preserves free text slots even when their parent has a description', () => {
        const markup = render(choice({ text: true, value: 'Warfare', description: 'Lore rules.' }));
        expect(markup).toContain('value="Warfare"');
        expect(markup).not.toContain('plan-choice-list');
        expect(markup).not.toContain('<select');
    });

    it('offers the suggestions of a free text slot in a datalist (labels in the current language), keeping the text box free', () => {
        context.language = 'it';
        const markup = render(choice({ text: true, value: 'Forest Lore', options: [{ value: 'Forest Lore', label: 'Sapienza (Foreste)' }, { value: 'Cavern Lore', label: 'Sapienza (Caverne)' }] }));
        expect(markup).toContain('<datalist');
        expect(markup).toContain('<option value="Sapienza (Caverne)"></option>');
        expect(markup).toContain('value="Sapienza (Foreste)"'); // saved value shown by its label
        expect(markup).not.toContain('<select');
        expect(markup).not.toContain('disabled=""');
    });

    it('does not accept a saved value missing from the available options', () => {
        expect(render(choice({ value: 'missing' }))).toContain('disabled="">Accept</button>');
    });

    it('keeps long option lists searchable and handles empty options', () => {
        const options = Array.from({ length: 21 }, (_, index) => ({ value: String(index), label: `Option ${index}`, description: 'Rules.' }));
        expect(render(choice({ options }))).toContain('type="search"');
        const empty = render(choice({ options: [], description: 'Rules.' }));
        expect(empty).toContain(en['choice.noOptions']);
        expect(empty).toContain('disabled="">Accept</button>');
    });

    it('localizes the preview prompt and action in Italian', () => {
        context.language = 'it';
        const markup = render(choice());
        expect(markup).toContain('>Accetta</button>');
        expect(markup).toContain(italian['choice.selectToPreview']);
        expect(markup).toContain(italian['actions.cancel']);
    });
});
