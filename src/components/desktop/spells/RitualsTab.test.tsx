import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { en } from '../../../i18n/en';
import { it as itDict } from '../../../i18n/it';
import { loadContentTranslations } from '../../../data/i18n';
import { getSpells } from '../../../data/pf2e-loader';

let dictionary: Record<string, string> = itDict;
vi.mock('../../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => dictionary[key] ?? key, language: dictionary === en ? 'en' : 'it' }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => (dictionary === en ? entity.name : entity.nameIt ?? entity.name),
}));

import { RitualsTab } from './RitualsTab';
import { RitualFacts } from './RitualFacts';

beforeAll(async () => { await loadContentTranslations(); });

/** renderToStaticMarkup scrive l'apostrofo come entità */
const esc = (text: string) => text.replace(/'/g, '&#x27;');

// QA ondata 2, FL-2: «1 ora — — —»: la riga del rito non diceva né le prove né il costo
const withChecks = () => getSpells().find(s => s.isRitual && s.ritualInfo?.primaryCheck && s.ritualInfo.secondaryCasters > 0 && s.ritualInfo.cost)!;

describe('RitualsTab (Incantesimi → Rituali)', () => {
    it('la riga di un rito scrive prova primaria, secondaria e costo, senza segnaposto «—»', () => {
        dictionary = en;
        const spell = withChecks();
        const html = renderToStaticMarkup(<RitualsTab rituals={[spell]} onAddRitual={() => undefined} onRemoveRitual={() => undefined} />);
        expect(html).toContain(spell.ritualInfo!.primaryCheck);
        expect(html).toContain(`${spell.ritualInfo!.secondaryCheck} ×${spell.ritualInfo!.secondaryCasters}`);
        expect(html).toContain(esc(spell.ritualInfo!.cost));
        expect(html).toContain('Primary');
        expect(html).not.toContain('>—<');
        expect(html).not.toContain('spell-row-damage');
        expect(html).not.toContain('spell-row-area');
    });

    it('in italiano le etichette sono italiane e le prove tradotte', () => {
        dictionary = itDict;
        const spell = { ...withChecks(), ritualInfo: { primaryCheck: 'Occultism (trained)', secondaryCasters: 2, secondaryCheck: 'Arcana', cost: '' } };
        const html = renderToStaticMarkup(<RitualsTab rituals={[spell]} onAddRitual={() => undefined} onRemoveRitual={() => undefined} />);
        expect(html).toContain('Occultismo (addestrato)');
        expect(html).toContain('Arcano ×2');
        expect(html).toContain('Primario');
        expect(html).not.toContain('class="ritual-fact" data-fact="cost"');
    });

    it('c\'è un pulsante per togliere il rito (sul telefono non c\'è altro pannello dei riti)', () => {
        dictionary = itDict;
        const html = renderToStaticMarkup(<RitualsTab rituals={[withChecks()]} onAddRitual={() => undefined} onRemoveRitual={() => undefined} />);
        expect(html).toContain(`aria-label="${itDict['actions.removeRitual']}"`);
    });

    it('i dati del rito stanno come ULTIMO figlio della riga (a tutta larghezza), non dentro la cella del nome', () => {
        dictionary = en;
        const html = renderToStaticMarkup(<RitualsTab rituals={[withChecks()]} onAddRitual={() => undefined} onRemoveRitual={() => undefined} />);
        const row = html.slice(html.indexOf('class="spell-row"'));
        expect(row.indexOf('class="ritual-facts"')).toBeGreaterThan(row.indexOf('spell-row-name'));
        expect(html.slice(html.indexOf('spell-row-name'), html.indexOf('</span>', html.indexOf('spell-row-name')))).not.toContain('ritual-facts');
    });
});

describe('RitualFacts (dettaglio del browser)', () => {
    it('stesse tre voci del rito in riquadri a tutta larghezza; nessun riquadro per un incantesimo normale', () => {
        dictionary = en;
        const spell = withChecks();
        const html = renderToStaticMarkup(<RitualFacts spell={spell} />);
        expect(html.match(/detail-stat-box full-width/g)).toHaveLength(3);
        expect(html).toContain(esc(spell.ritualInfo!.cost));
        expect(renderToStaticMarkup(<RitualFacts spell={getSpells().find(s => !s.isRitual)!} />)).toBe('');
    });
});
