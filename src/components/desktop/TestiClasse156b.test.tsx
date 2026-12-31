import { afterEach, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getElementalFuryModifier } from '../../utils/sorcererPotency';
import { getBloodMagicSelfModifiers } from '../../utils/sorcererBloodMagic';
import { getRagingResistanceEntries } from '../../utils/barbarianRagingResistance';
import { buildPrintPage1, makePrintTranslator } from '../../utils/printSheet';
import { localizeDefenseType } from '../../utils/defenseTypeLabel';
import { OptionalModifierTicks } from '../common/OptionalModifierTicks';
import { RageToggle } from './RageToggle';
import { startRaging } from '../../utils/barbarianRage';
import { getSpells } from '../../data/pf2e-loader';
import { BattleFormTab } from './BattleFormTab';

import { DiceRollerProvider } from '../../hooks/useDiceRoller';

afterEach(() => { vi.unstubAllGlobals(); });
const language = (lang: string) => vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined });
const barbarian = (instinct: string) => startRaging({
    ...createEmptyCharacter(), classId: getClassIdByName('Barbarian'), level: 10, classSpecializationId: 'instinct_' + instinct,
} as Character);

it('B2016 Avatar apre il catalogo con la Forma di Cinghiale, taglia tra i tratti', () => {
    const avatar = getSpells().find(s => s.name === 'Avatar')!;
    const c = { ...createEmptyCharacter(), level: 19, spellcasting: { knownSpells: [avatar.id] } } as unknown as Character;
    const render = () => renderToStaticMarkup(
        <LanguageProvider><DiceRollerProvider>
            <BattleFormTab character={c} onCharacterUpdate={() => undefined} />
        </DiceRollerProvider></LanguageProvider>,
    );
    language('en');
    expect(render()).toContain('>Large<');
    language('it');
    expect(render()).toContain('>Grande<');
    expect(render()).not.toContain('>Large<');
});


it('B2018 resistenza fisica alle armi, scheda e stampa', () => {
    const c = barbarian('fury');
    c.resistances = getRagingResistanceEntries(c).resistances;
    const exc = c.resistances[0].exceptions![0];
    const label = 'Danni non causati da armi';
    expect(localizeDefenseType(exc, makePrintTranslator('it'), 'it')).toBe(label);
    expect(buildPrintPage1(c, 'it').defenses.resistances[0]).toContain(label);
    expect(buildPrintPage1(c, 'en').defenses.resistances[0]).toMatch(/non-weapon damage/i);
});

it('B2018 Furia Elementale sul tiro dello Stregone', () => {
    const c = { ...createEmptyCharacter(), level: 5, classId: getClassIdByName('Sorcerer'),
        classSpecializationId: 'bloodline_elemental', sorcererExemplar: 'fire' } as Character;
    const mod = getElementalFuryModifier(c, 3)!;
    const render = () => renderToStaticMarkup(<LanguageProvider><OptionalModifierTicks mods={[mod]} /></LanguageProvider>);
    language('en');
    expect(render()).toContain('Elemental Fury');
    language('it');
    expect(render()).toContain('Furia Elementale');
    expect(mod.nameIt).toMatch(/Furia Elementale \(fuoco\)/i);
    expect(getBloodMagicSelfModifiers(c)[0].nameIt).toContain('Furia Elementale');
});

it('B2018 Evoluzione Elementale sul comando del Barbaro', () => {
    language('it');
    const c = barbarian('elemental');
    c.feats = [{ featId: 'elemental-evolution', level: 2, source: 'class' }];
    const html = renderToStaticMarkup(<LanguageProvider><RageToggle character={c} onCharacterUpdate={() => undefined} /></LanguageProvider>);
    expect(html).toContain('Evoluzione Elementale');
});
