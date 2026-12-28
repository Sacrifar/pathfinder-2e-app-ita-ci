/** Prova fissa dello scanner featSlugUnknown: sorgenti finti, il letterale che non esiste nel loader diventa un caso (= audit rosso). */
import { describe, it, expect } from 'vitest';
import { buildSuggester, normalizeFeatId, scanUnknownFeatSlugs } from './featSlugUnknownLib';

// Talenti finti: «double-slice» (slug) / «AbC123» (_id), «hierophant's-power» (slug con apostrofo) / «Chu6» (_id)
const KNOWN = new Set(['double-slice', 'AbC123', 'hierophant\'s-power', 'Chu6', 'sudden-charge']);
const isKnown = (lit: string) => KNOWN.has(lit);
const suggest = buildSuggester(['double-slice', 'hierophant\'s-power', 'sudden-charge']);
const scan = (src: string) => scanUnknownFeatSlugs('fake.ts', src, isKnown, suggest);

describe('featSlugUnknown: i letterali che non esistono nel loader vengono segnalati', () => {
    it('confronto featId con uno slug inesistente = un caso', () => {
        const f = scan(`export function hasX(c: Character): boolean {\n    return c.feats.some(f => f.featId === 'double-slyce');\n}`);
        expect(f).toHaveLength(1);
        expect(f[0]).toMatchObject({ key: 'fake.ts::hasX::double-slyce', via: ['featId-compare'], kind: 'none', lines: [2] });
        expect(f[0].suggestion).toBeUndefined();
    });
    it('anche con letterale a sinistra e con !==', () => {
        expect(scan(`export function a(c) { return 'nope-feat' === c.feat?.featId; }`)).toHaveLength(1);
        expect(scan(`export function a(c) { return c.feats.some(f => f.featId !== 'nope-feat'); }`)).toHaveLength(1);
    });
    it('slug senza apostrofo di un talento il cui slug vero ce l\'ha: suggerito (Hierophant\'s Power)', () => {
        const f = scan(`export function hasHierophantsPower(c) {\n    return hasFeat(c, 'hierophants-power');\n}`);
        expect(f).toHaveLength(1);
        expect(f[0]).toMatchObject({ literal: 'hierophants-power', via: ['helper-arg'], kind: 'apostrophe', suggestion: 'hierophant\'s-power' });
    });
    it('hasClassFeatureOf (privilegi di una classe, prende il nome della classe) non e\' un helper dei talenti; hasFeat si', () => {
        expect(scan(`export function a(c) { return hasClassFeatureOf(c, 'Rogue'); }`)).toEqual([]);
        expect(scan(`export function a(c) { return hasFeat(c, 'Rogue'); }`)).toHaveLength(1);
    });
    it('differenza solo di maiuscole/punteggiatura = normalized', () => {
        expect(scan(`export function a(c) { return hasFeat(c, 'Sudden_Charge'); }`)[0]).toMatchObject({ kind: 'normalized', suggestion: 'sudden-charge' });
    });
    it('argomenti degli helper: hasFeat, characterHasFeatId, featIdMatches, getFeatById, hasEffectiveFeat con due id', () => {
        const src = [
            'export function a(c) {',
            "    return hasFeat(c, 'x-one') && characterHasFeatId(c, 'x-two') && featIdMatches(f.featId, 'x-three') && !!getFeatById('x-four');",
            '}',
            'function hasEffectiveFeat(c, slug, id) { return false; }',
            "export function b(c) { return hasEffectiveFeat(c, 'x-five', 'x-six') && hasCommanderFeat(c, 'x-seven'); }",
        ].join('\n');
        expect(scan(src).map(x => x.literal).sort()).toEqual(['x-five', 'x-four', 'x-one', 'x-seven', 'x-six', 'x-three', 'x-two']);
    });
    it('array inline e Set con includes / has su featId', () => {
        expect(scan(`export function a(c) { return ['double-slice', 'ghost'].includes(f.featId); }`).map(x => x.literal)).toEqual(['ghost']);
        expect(scan(`export function a(c) { return new Set(['ghost']).has(f.featId); }`).map(x => x.literal)).toEqual(['ghost']);
    });
    it('const lista usata con .includes/.has su featId, o passata per nome a un helper', () => {
        const byInclude = scan(`const IDS = ['double-slice', 'ghost'];\nexport function a(c) { return c.feats.some(f => IDS.includes(f.featId)); }`);
        expect(byInclude.map(x => [x.key, x.via])).toEqual([['fake.ts::IDS::ghost', ['id-list']]]);
        const byHelper = scan(`const HIERO = ['hierophants-power', 'Chu6'];\nexport const has = (c) => hasActive(c, HIERO);`);
        expect(byHelper.map(x => [x.literal, x.kind])).toEqual([['hierophants-power', 'apostrophe']]);
    });
    it('alias locale di un helper di base (const has = characterHasEffectiveFeatId)', () => {
        const src = `const has = characterHasEffectiveFeatId;\nexport function hasX(c) {\n    return has(c, 'ghost-one') && has(c, 'double-slice');\n}`;
        expect(scan(src).map(x => [x.literal, x.via])).toEqual([['ghost-one', ['helper-arg']]]);
    });
    it('funzione o freccia locale che inoltra lo slug a un helper di base', () => {
        const fn = `function holds(c, slug) {\n    return characterHasFeatId(c, slug);\n}\nexport const a = (c) => holds(c, 'ghost-two');`;
        expect(scan(fn).map(x => x.literal)).toEqual(['ghost-two']);
        const arrow = `const holds = (c, slug: string) => featIdMatches(c.feats[0].featId, slug);\nexport const a = (c) => holds(c, 'ghost-three');`;
        expect(scan(arrow).map(x => x.literal)).toEqual(['ghost-three']);
    });
    it('una funzione locale che NON inoltra (la chiamata all\'helper ha un letterale) non diventa un helper', () => {
        const src = `function hasDoubleSlice(c) {\n    return characterHasFeatId(c, 'double-slice');\n}\nexport const a = (c, mode) => hasDoubleSlice(c) && other(c, 'not-a-feat');`;
        expect(scan(src)).toEqual([]);
    });
    it('helper locale che inoltra solo alcuni parametri: l\'etichetta in un\'altra posizione non e\' un id (grantSourceKey(kind, id))', () => {
        const src = `function grantKey(kind: string, id: string): string {\n    return kind === 'feat' ? getFeatById(id)?.id ?? id : id;\n}\nexport const a = (id) => grantKey('feat', id) + grantKey('item', 'ghost-five');`;
        expect(scan(src).map(x => x.literal)).toEqual(['ghost-five']);
    });
    it('un letterale confrontato con una variabile dentro gli argomenti e\' una condizione, non un id', () => {
        const src = `function findF(c, id) { return featIdMatches(c.feats[0].featId, id); }\nexport const a = (c, which) => findF(c, which === 'greater' ? 'double-slice' : 'ghost-six');`;
        expect(scan(src).map(x => x.literal)).toEqual(['ghost-six']);
    });
    it('alias di un valore che non e\' un helper di talento non conta', () => {
        expect(scan(`const f = someOtherFn;\nexport const a = (c) => f(c, 'ghost-four');`)).toEqual([]);
    });
    it('proprieta slugs: [...] di una tabella di talenti', () => {
        const f = scan(`export const CONFLUX = [\n    { rawId: 'AbC123', slugs: ['double-slice', 'ghost-seven'], spell: 'X' },\n];`);
        expect(f.map(x => [x.literal, x.via])).toEqual([['ghost-seven', ['featId-property']]]);
    });
    it('proprieta featId di un registro', () => {
        const f = scan(`export const SOURCES = [\n    { featId: 'ghost-feat', featName: 'Ghost' },\n    { featId: 'double-slice', featName: 'Double Slice' },\n];`);
        expect(f.map(x => [x.literal, x.via])).toEqual([['ghost-feat', ['featId-property']]]);
    });
    it('lo stesso letterale piu volte nello stesso ambito = un caso con piu righe e piu vie', () => {
        const f = scan(`export function a(c) {\n    const x = hasFeat(c, 'ghost');\n    return x || c.feats.some(f => f.featId === 'ghost');\n}`);
        expect(f).toHaveLength(1);
        expect(f[0].lines).toEqual([2, 3]);
        expect(f[0].via).toEqual(['featId-compare', 'helper-arg']);
    });
});

describe('featSlugUnknown: i letterali a posto non sono segnalati', () => {
    it('slug e _id esistenti', () => {
        expect(scan(`export function a(c) { return c.feats.some(f => f.featId === 'double-slice' || f.featId === 'AbC123'); }`)).toEqual([]);
        expect(scan(`export function a(c) { return hasFeat(c, 'hierophant\\'s-power') || characterHasFeatId(c, 'Chu6'); }`)).toEqual([]);
    });
    it('liste di soli id esistenti, anche passate a un helper', () => {
        expect(scan(`const IDS = ['double-slice', 'Chu6'];\nexport const h = (c) => hasActive(c, IDS);`)).toEqual([]);
    });
    it('commenti, variabili, confronti non featId, liste non usate come id di talento, valori non plausibili come id', () => {
        expect(scan(`export function a(c) {\n    // f.featId === 'ghost'\n    /* hasFeat(c, 'ghost') */\n    return true;\n}`)).toEqual([]);
        expect(scan(`export function a(featId: string) { return featId === 'ghost'; }`)).toEqual([]);
        expect(scan(`export function a(c) { return c.classId === 'ghost'; }`)).toEqual([]);
        expect(scan(`const LABELS = ['ghost'];\nexport function a(c) { return LABELS.includes(c.name); }`)).toEqual([]);
        expect(scan(`export function a(c) { return hasFeatSlotFree(c, 'not an id (spaces)'); }`)).toEqual([]);
    });
});

describe('featSlugUnknown: componenti (.tsx)', () => {
    const scanTsx = (src: string) => scanUnknownFeatSlugs('Fake.tsx', src, isKnown, suggest);
    it('prop JSX dei talenti: featSlugs={[…]}, featSlug="…", featSlug={\'…\'}, featId=…', () => {
        const f = scanTsx([
            'export function Modal() {',
            '    return (<div>',
            "        <PlanChoiceSummary character={c} featSlugs={['double-slice', 'nope-one']} />",
            '        <Row featSlug="nope-two" />',
            "        <Row featSlug={'nope-three'} />",
            '        <Row featId="nope-four" />',
            '    </div>);',
            '}',
        ].join('\n'));
        expect(f.map(x => [x.literal, x.via[0]])).toEqual([['nope-four', 'jsx-prop'], ['nope-one', 'jsx-prop'], ['nope-three', 'jsx-prop'], ['nope-two', 'jsx-prop']]);
        expect(f[0].key).toBe('Fake.tsx::Modal::nope-four');
    });
    it('un letterale noto nelle prop JSX non e\' un caso', () => {
        expect(scanTsx(`export function M() { return <PlanChoiceSummary character={c} featSlugs={['double-slice']} featId="AbC123" />; }`)).toEqual([]);
    });
    it('NON sono contesti da talento: ids={[…]} (prefissi di slot), chiavi i18n, className, id e data-testid del DOM, nomi di icone, definizione della prop', () => {
        const src = [
            "export function PlanChoiceSummary({ character, ids = [], featSlugs = [] }: { ids?: string[]; featSlugs?: string[] }) {",
            "    const label = t('feat.fireLung.title');",
            '    return (<div className="feat-item has-feat nope-class" id="nope-id" data-testid="druid-nope-feat">',
            "        <Icon name=\"nope-icon\" />",
            "        <PlanChoiceSummary character={character} ids={['nope-prefix-']} />",
            "        <span aria-label={t('nope.key')}>{label}</span>",
            '    </div>);',
            '}',
        ].join('\n');
        expect(scanTsx(src)).toEqual([]);
    });
    describe('un _id nelle prop featSlug(s) non trova mai il talento (PlanChoiceSummary confronta lo slug)', () => {
        const slugOf = (lit: string) => (lit === 'AbC123' ? 'double-slice' : lit === 'Chu6' ? 'hierophant\'s-power' : KNOWN.has(lit) ? lit : undefined);
        const scanSlug = (src: string) => scanUnknownFeatSlugs('Fake.tsx', src, isKnown, suggest, slugOf);
        it('featSlugs={[…]} / featSlug="…" con un _id esistente = caso raw-id con lo slug vero suggerito', () => {
            const f = scanSlug(`export function M() { return <><PlanChoiceSummary featSlugs={['double-slice', 'AbC123']} /><Row featSlug="Chu6" /></>; }`);
            expect(f.map(x => [x.literal, x.kind, x.suggestion, x.via[0]])).toEqual([['AbC123', 'raw-id', 'double-slice', 'jsx-prop'], ['Chu6', 'raw-id', 'hierophant\'s-power', 'jsx-prop']]);
        });
        it('le prop featId(s) accettano entrambe le forme; senza slugOf nessun raw-id; uno slug resta uno slug', () => {
            expect(scanSlug(`export function M() { return <Row featId="AbC123" featIds={['Chu6', 'double-slice']} />; }`)).toEqual([]);
            expect(scanTsx(`export function M() { return <Row featSlug="AbC123" />; }`)).toEqual([]);
            expect(scanSlug(`export function M() { return <Row featSlugs={['double-slice', "hierophant's-power"]} />; }`)).toEqual([]);
        });
        it('costante locale passata per nome: featSlugs={SLUGS} legge anche i letterali della lista', () => {
            const f = scanSlug(`const SLUGS = ['double-slice', 'AbC123', 'nope-slug'];\nexport function M() { return <PlanChoiceSummary featSlugs={SLUGS} />; }`);
            expect(f.map(x => [x.literal, x.kind])).toEqual([['AbC123', 'raw-id'], ['nope-slug', 'none']]);
            expect(scanSlug(`const SLUGS = ['AbC123'];\nexport function M() { return <PlanChoiceSummary ids={SLUGS} />; }`)).toEqual([]);
        });
    });
    it('assegnazioni e valori di default che si chiamano come le prop non sono prop JSX (niente spazi attorno a `=` negli attributi)', () => {
        const src = [
            "export function M({ featSlugs = ['nope-default'], featId = 'nope-default-two' }) {",
            "    const featSlug = 'nope-const';",
            "    let featIds = ['nope-let'];",
            '    return <p>{featSlug}{featId}{featSlugs.length}{featIds.length}</p>;',
            '}',
        ].join('\n');
        expect(scanTsx(src)).toEqual([]);
    });
    it('un apostrofo nel testo JSX non nasconde il resto del file: il confronto vero dopo il testo e\' segnalato, il commento no', () => {
        // numero DISPARI di apostrofi nel testo (L', c', e', Don't = 4 + 1): senza la correzione di stripComments la stringa resterebbe aperta
        const src = [
            'export function M({ c }) {',
            "    return (<p>L'utente non c'e'. Don't worry, c'e</p>);",
            '}',
            "// f.featId === 'nope-comment'",
            'export function N(c) {',
            "    return c.feats.some(f => f.featId === 'nope-real');",
            '}',
        ].join('\n');
        expect(scanTsx(src).map(x => x.literal)).toEqual(['nope-real']);
    });
});

describe('featSlugUnknown: suggeritore', () => {
    it('normalizeFeatId e priorita dell\'apostrofo', () => {
        expect(normalizeFeatId('Hierophant\'s-Power')).toBe('hierophantspower');
        const s = buildSuggester(['hierophant\'s-power', 'hierophants-power-2']);
        expect(s('hierophants-power')).toEqual({ slug: 'hierophant\'s-power', kind: 'apostrophe' });
        expect(s('Hierophants_Power')).toEqual({ slug: 'hierophant\'s-power', kind: 'normalized' });
        expect(s('nothing')).toBeUndefined();
    });
});
