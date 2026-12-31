import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { DRAIN_RESOURCE_ID, spendDrainBondedItem } from '../../utils/wizardBond';
import { ResourcesPanel } from './ResourcesPanel';
import { WizardModal } from './WizardModal';

beforeAll(async () => { await loadContentTranslations(); });
afterEach(() => { vi.unstubAllGlobals(); });

function render(c: Character, lang: 'it' | 'en', modal = false) {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined });
    const props = { character: c, onCharacterUpdate: () => undefined };
    return renderToStaticMarkup(<LanguageProvider>{modal ? <WizardModal {...props} isOpen onClose={() => undefined} />
        : <ResourcesPanel {...props} />}</LanguageProvider>);
}

const sheet = (name: string, ids: string[] = []) => recalculateCharacter({
    ...createEmptyCharacter(), level: ids.length ? 20 : 1, classId: getClassIdByName(name)!,
    classSpecializationId: name === 'Sorcerer' ? 'bloodline_aberrant' : undefined,
    feats: ids.map((featId, i) => ({ featId: i % 2 ? getFeatById(featId)!.rawId! : featId, level: 20, source: 'class' as const })),
} as Character);

it('B2013 la tesi cambia nome e descrizione del legame anche sul vecchio contatore esaurito', () => {
    const spent = spendDrainBondedItem(sheet('Wizard'), false)!;
    const c = prepareStoredCharacter({ ...spent, wizardArcaneThesis: 'improved-familiar-attunement' });
    expect(c.customResources.filter(r => r.id === DRAIN_RESOURCE_ID)).toMatchObject([{ max: 1, current: 0 }]);
    expect(c.customResources.find(r => r.id === DRAIN_RESOURCE_ID)?.description).toMatch(/familiar/i);
    const up = recalculateCharacter({ ...c, level: 20 });
    const down = recalculateCharacter({ ...up, level: 1 });
    for (const pg of [up, down]) {
        expect(pg.customResources.filter(r => r.id === DRAIN_RESOURCE_ID)).toMatchObject([{ name: 'Drain Familiar', max: 1, current: 0 }]);
    }
    const back = recalculateCharacter({ ...down, wizardArcaneThesis: 'staff-nexus' });
    expect(back.customResources.filter(r => r.id === DRAIN_RESOURCE_ID)).toMatchObject([{ max: 1, current: 0 }]);
    for (const modal of [false, true]) {
        for (const lang of ['en', 'it'] as const) {
            const familiar = lang === 'it' ? 'Scaricare Famiglio' : 'Drain Familiar';
            const item = lang === 'it' ? 'Scaricare Oggetto Legato' : 'Drain Bonded Item';
            const html = render(c, lang, modal);
            expect(html).toContain(familiar);
            expect(html).not.toContain(item);
            expect(render(back, lang, modal)).toContain(item);
        }
    }
});

it('B2013 Conservazione del Legame ricorda il famiglio anche dopo aver speso l’uso', () => {
    const c = recalculateCharacter({ ...sheet('Wizard', ['bond-conservation']), wizardArcaneThesis: 'improved-familiar-attunement' });
    const spent = spendDrainBondedItem(c, false)!;
    expect(spent.wizardBondConservation).toBe(true);
    for (const lang of ['en', 'it'] as const) {
        const html = render(spent, lang, true);
        expect(html).toContain('bond-conservation-notice');
        expect(html).not.toContain(lang === 'it' ? 'Scaricare Oggetto Legato' : 'Drain Bonded Item');
    }
});

for (const [name, ids] of [
    ['Wizard', ['linked-focus', 'scroll-adept', 'infinite-possibilities']],
    ['Sorcerer', ['greater-physical-evolution', 'greater-vital-evolution', 'bloodline-conduit', 'occult-evolution']],
] as const) {
    it('B2019 titoli delle risorse in entrambe le lingue per ' + name, () => {
        const c = sheet(name, [...ids]);
        const it = render(c, 'it');
        const en = render(c, 'en');
        const phrase = name === 'Wizard' ? 'Durante i preparativi giornalieri' : 'Una volta al giorno usa uno slot';
        const english = name === 'Wizard' ? 'During daily preparations' : 'Once per day, use a spell slot';
        expect(it).toContain('title="' + phrase);
        expect(it).not.toContain(english);
        expect(en).toContain('title="' + english);
        expect(en).not.toContain(phrase);
        for (const slug of ids) {
            const feat = getFeatById(slug)!;
            expect.soft(it).toContain('>' + feat.nameIt + '<');
            expect.soft(it).not.toContain(feat.name);
            expect(en).toContain('>' + feat.name + '<');
        }
    });
}
