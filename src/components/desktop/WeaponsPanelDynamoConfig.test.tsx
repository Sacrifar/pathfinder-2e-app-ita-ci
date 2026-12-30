import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getFeatById } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WeaponsPanel } from './WeaponsPanel';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

const render = (character: Character, lang: 'it' | 'en', touchControls = false) => {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined, removeItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider><DiceRollerProvider>
            <WeaponsPanel character={character} onCharacterUpdate={() => undefined} touchControls={touchControls} />
        </DiceRollerProvider></LanguageProvider>,
    );
};

/** Guerriero 12° con la Dedizione (manuale), Dinamo Modulare due volte (falce rotante, sfollagente) e, se si vuole, la configurazione attiva */
const dynamoSheet = (picks: string[], active?: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
    feats: [
        { featId: getFeatById('sterling-dynamo-dedication')!.rawId!, level: 2, source: 'class', choices: ['feature:dynamo:manual-power'] },
        ...picks.map((p, i) => ({ featId: getFeatById('modular-dynamo')!.rawId!, level: 4 + 2 * i, source: 'class', choices: [p] })),
    ],
    ...(active ? { activeToggles: [`dynamo-config:${active}`] } : {}),
} as unknown as Character);

afterEach(() => { vi.unstubAllGlobals(); });

describe('WeaponsPanel: selettore della configurazione della dinamo (Modular Dynamo)', () => {
    it('con Dinamo Modulare: un select nella riga del Colpo con «Iniziale» e le configurazioni scelte, nei nomi della lingua', () => {
        const it = render(dynamoSheet(['rotating-sickle', 'extendable-baton']), 'it');
        expect(it).toContain(itDict['weapons.dynamoConfig']);
        expect(it).toContain(`<select aria-label="${itDict['weapons.dynamoConfig']}"`); // nome accessibile del select
        const options = [...it.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].filter(m => ['', 'rotating-sickle', 'extendable-baton'].includes(m[1]));
        expect(options.map(m => [m[1], m[2]])).toEqual([['', itDict['weapons.dynamoConfigInitial']], ['rotating-sickle', 'Falce rotante'], ['extendable-baton', 'Sfollagente estensibile']]);
        const enHtml = render(dynamoSheet(['rotating-sickle']), 'en');
        expect(enHtml).toContain(en['weapons.dynamoConfig']);
        expect(enHtml).toContain('>Rotating sickle<');
    });

    it('la configurazione attiva e\' quella selezionata; la riga del Colpo mostra il danno di quella configurazione', () => {
        const html = render(dynamoSheet(['rotating-sickle'], 'rotating-sickle'), 'it');
        expect(html).toMatch(/<option value="rotating-sickle"[^>]*selected/);
        // la falce rotante da' il tratto Sbilanciare (l'iniziale, leva di potenza manuale, ha Spingere)
        expect(html).toContain('>Sbilanciare<');
        expect(html).not.toContain('>Spingere<');
        const initial = render(dynamoSheet(['rotating-sickle']), 'it');
        expect(initial).toMatch(/<option value=""[^>]*selected/);
        expect(initial).toContain('>Spingere<');
        expect(initial).not.toContain('>Sbilanciare<');
    });

    it('senza Dinamo Modulare, o con la sola configurazione iniziale: nessun select; stesso markup con i controlli touch (scheda mobile)', () => {
        expect(render(dynamoSheet([]), 'it')).not.toContain(itDict['weapons.dynamoConfig']);
        expect(render(dynamoSheet(['power-driver']), 'it')).not.toContain(itDict['weapons.dynamoConfig']);
        expect(render(dynamoSheet(['rotating-sickle']), 'it', true)).toContain(itDict['weapons.dynamoConfig']);
    });
});
