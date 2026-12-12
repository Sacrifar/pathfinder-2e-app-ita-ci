import { renderToStaticMarkup } from 'react-dom/server';
import { Children, isValidElement, type ComponentProps, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { LevelSidebar, type BuildChoice } from './LevelSidebar';
import { getInlineSelectState } from './levelSections';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules (DetailModal) already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const slot = (patch: Partial<PlanChoice> = {}): PlanChoice => ({
    id: 'feat-0-choice', parentId: 'feat-0', level: 3, choiceIndex: 0, label: 'Canny Acumen', prompt: 'Save or Perception', value: 'will',
    options: [{ value: 'fort', label: 'Fortitude' }, { value: 'will', label: 'Will' }, { value: 'perception', label: 'Perception' }],
    select: vi.fn(character => character), ...patch,
});
const row = (inlineChoice?: PlanChoice, patch: Partial<BuildChoice> = {}): BuildChoice => ({
    id: 'feat-0-choice', parentId: 'feat-0', type: 'generalFeat', label: 'Canny Acumen — Save or Perception', value: 'Will',
    required: true, onClick: vi.fn(), ...(inlineChoice ? { inlineChoice } : {}), ...patch,
});
const render = (choice: BuildChoice, props: { host?: boolean; planStale?: boolean; level?: number; currentLevel?: number } = {}) => renderToStaticMarkup(
    <LanguageProvider>
        <LevelSidebar sections={[{ level: props.level ?? 3, choices: [choice] }]} currentLevel={props.currentLevel ?? 3}
            {...(props.host === false ? {} : { onPickPlanChoice: vi.fn() })} planStale={props.planStale} />
    </LanguageProvider>,
);

describe('plan sub-choices as a dropdown in the row', () => {
    it('a simple choice shows a select with its options, the saved value selected', () => {
        const markup = render(row(slot()));
        expect(markup).toContain('<select');
        expect(markup).toContain('choice-inline-select');
        for (const label of ['Fortitude', 'Will', 'Perception']) expect(markup).toContain(`>${label}</option>`);
        expect(markup).toMatch(/<option value="will" selected="">Will<\/option>|<option selected="" value="will">Will<\/option>/);
        // the value line is replaced by the dropdown, no second copy of the value text
        expect(markup).not.toContain('choice-value');
        expect(markup).not.toContain('disabled=""');
    });

    it('an unanswered choice shows the placeholder, the unanswered style and the discreet "choice required" text', () => {
        const markup = render(row(slot({ value: '' }), { value: '', choiceRequired: true }));
        expect(markup).toContain(`>${en['choice.select']}</option>`);
        expect(markup).toContain('choice-inline-select unanswered');
        expect(markup).toContain(en['builder.choiceRequired']);
    });

    it('a saved value missing from the options keeps the row\'s display name, not the raw id', () => {
        const markup = render(row(slot({ value: 'abc123XYZ' }), { value: 'Toughness' }));
        expect(markup).toContain('>Toughness</option>');
        expect(markup).not.toContain('>abc123XYZ</option>');
    });

    it('a choice without inline data (descriptive, text, long list) keeps the text value that opens the modal', () => {
        const markup = render(row(undefined));
        expect(markup).not.toContain('<select');
        expect(markup).toContain('choice-value has-value');
    });

    it('without a host callback (read-only host) the row keeps opening the modal', () => {
        const markup = render(row(slot()), { host: false });
        expect(markup).not.toContain('<select');
        expect(markup).toContain('choice-value has-value');
    });

    it('a dropdown of a future level stays enabled and editable (only the stale plan locks it)', () => {
        const markup = render(row(slot()), { level: 5, currentLevel: 3 });
        expect(markup).toContain('<select');
        expect(markup).not.toContain('disabled=""');
        expect(markup).toContain('level-section-new future-level');
        expect(render(row(slot()), { level: 5, currentLevel: 3, planStale: true })).toContain('disabled=""');
    });

    it('a row of a future level calls its onClick like any other row, and the card is not marked as locked', () => {
        const onClick = vi.fn();
        const choice = row(undefined, { id: 'class-feat-8', parentId: undefined, type: 'classFeat', label: 'Class Feat', value: '', onClick });
        const clicked: Array<() => void> = [];
        function Probe() {
            // LevelSidebar is a React.memo: its render function is in .type (hooks run inside this probe's render)
            const renderSidebar = (LevelSidebar as unknown as { type: (props: ComponentProps<typeof LevelSidebar>) => ReactNode }).type;
            const tree = renderSidebar({ sections: [{ level: 8, choices: [choice] }], currentLevel: 3, planStale: false });
            const visit = (node: ReactNode): void => Children.forEach(node, child => {
                if (!isValidElement<{ className?: string; onClick?: () => void; children?: ReactNode }>(child)) return;
                if (typeof child.props.className === 'string' && child.props.className.includes('choice-card')) {
                    expect(child.props.className).not.toContain('future');
                    if (child.props.onClick) clicked.push(child.props.onClick);
                }
                visit(child.props.children);
            });
            visit(tree);
            return tree;
        }
        renderToStaticMarkup(<LanguageProvider><Probe /></LanguageProvider>);
        expect(clicked).toHaveLength(1);
        clicked[0]();
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('every dropdown is disabled while the plan still shows an older character', () => {
        expect(render(row(slot()), { planStale: true })).toContain('disabled=""');
        expect(render(row(slot()), { planStale: false })).not.toContain('disabled=""');
    });
});

describe('tastiera: ogni riga di livello è raggiungibile con Tab', () => {
    const cardOpen = (markup: string) => markup.match(/<div class="choice-card[^"]*"[^>]*>/)?.[0] ?? '';
    const classFeat = (patch: Partial<BuildChoice> = {}) => row(undefined, { id: 'class-feat-4', parentId: undefined, type: 'classFeat', label: 'Class Feat', value: '', ...patch });

    it('una riga del livello 4 (futuro, non completata) col talento da scegliere ha role=button e tabIndex 0', () => {
        const card = cardOpen(render(classFeat(), { level: 4, currentLevel: 3 }));
        expect(card).toContain('role="button"');
        expect(card).toContain('tabindex="0"');
        expect(card).not.toContain('tabindex="-1"');
    });

    it('lo stesso vale per una riga completata e per un livello già raggiunto', () => {
        expect(cardOpen(render(classFeat({ value: 'Power Attack' }), { level: 4, currentLevel: 3 }))).toContain('tabindex="0"');
        expect(cardOpen(render(classFeat(), { level: 2, currentLevel: 3 }))).toContain('tabindex="0"');
    });

    it('la riga con menu a tendina espone il select (focalizzabile), non un secondo stop sulla carta', () => {
        const markup = render(row(slot()), { level: 4, currentLevel: 3 });
        expect(markup).toContain('<select');
        expect(cardOpen(markup)).not.toContain('tabindex');
    });

    it('una riga di sola lettura senza descrizione non è un controllo e non ruba il Tab', () => {
        const card = cardOpen(render(row(undefined, { readOnly: true, value: '' }), { level: 4, currentLevel: 3 }));
        expect(card).not.toContain('tabindex');
    });
});

describe('S02: badge «N scelte da fare» nella testata del piano', () => {
    const pendingRow = (id: string, patch: Partial<BuildChoice> = {}) => row(undefined, { id, parentId: undefined, type: 'classFeat', label: 'Class Feat', value: '', ...patch });
    const renderSections = (sections: Array<{ level: number; choices: BuildChoice[] }>, currentLevel: number) => renderToStaticMarkup(
        <LanguageProvider><LevelSidebar sections={sections} currentLevel={currentLevel} /></LanguageProvider>,
    );

    it('mostra il contatore con le scelte da fare fino al livello corrente (singolare e plurale)', () => {
        const sections = [{ level: 1, choices: [pendingRow('a'), pendingRow('b', { value: 'Done' })] }, { level: 3, choices: [pendingRow('c')] }, { level: 5, choices: [pendingRow('d')] }];
        const two = renderSections(sections, 3);
        expect(two).toContain('level-pending-badge');
        expect(two).toContain('2 choices to make');
        expect(renderSections(sections, 1)).toContain('1 choice to make');
    });

    it('senza scelte da fare non compare nessun badge', () => {
        const markup = renderSections([{ level: 1, choices: [pendingRow('a', { value: 'Done' })] }, { level: 4, choices: [pendingRow('b')] }], 3);
        expect(markup).not.toContain('level-pending-badge');
        expect(markup).not.toContain('choices to make');
    });

    it('marca le righe da fare con data-pending, non quelle già scelte né quelle di un livello futuro', () => {
        const markup = renderSections([{ level: 1, choices: [pendingRow('a'), pendingRow('b', { value: 'Done' })] }, { level: 6, choices: [pendingRow('c')] }], 3);
        expect(markup.match(/data-pending="true"/g)).toHaveLength(1);
    });
});

describe('getInlineSelectState', () => {
    it('shows the value just picked while the plan is stale, then the plan\'s own value', () => {
        const choice = slot({ value: 'will' });
        expect(getInlineSelectState(choice, { [choice.id]: 'fort' }, true)).toEqual({ value: 'fort', disabled: true });
        expect(getInlineSelectState(choice, { [choice.id]: 'fort' }, false)).toEqual({ value: 'will', disabled: false });
    });

    it('ignores a pick made for another slot; the state does not depend on the level (future levels are editable)', () => {
        const choice = slot({ value: 'will', level: 10 });
        expect(getInlineSelectState(choice, { other: 'fort' }, true).value).toBe('will');
        expect(getInlineSelectState(choice, {}, false)).toEqual({ value: 'will', disabled: false });
    });
});
