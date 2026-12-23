/**
 * FL-9 (QA ondata 2): il suggerimento del Berretto del Trovatore in italiano nominava gli incantesimi in inglese («Hypnotize», «Prismatic Spray»).
 * Le note italiane degli oggetti con incantesimi fissi usano i nomi italiani di spells.it.json.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { getContentNameIt } from './translations';
import { getSpellById } from './pf2e-loader';
import { FIXED_SPELL_GRANTING_ITEMS } from './spellGrantingItemsFixed';

beforeAll(async () => { await loadContentTranslations(); });

describe('note italiane degli oggetti con incantesimi fissi', () => {
    it('Berretto del Trovatore: «Ipnotizzare» e «Spruzzo Prismatico», non i nomi inglesi', () => {
        const cap = FIXED_SPELL_GRANTING_ITEMS['h7OCAvvnUnCIM9Aj'];
        expect(cap.choices[0].descriptionIt).toBe('Attivazione: Ipnotizzare (CD 37) una volta ogni ora, Spruzzo Prismatico (CD 35) una volta al giorno (finché investito)');
    });

    it('nessuna descrizione italiana contiene il nome inglese di un incantesimo dell\'oggetto che ha un nome italiano diverso', () => {
        const wrong: string[] = [];
        for (const item of Object.values(FIXED_SPELL_GRANTING_ITEMS)) {
            const choice = item.choices[0];
            for (const id of [choice.spellId, ...(choice.extraSpellIds ?? [])]) {
                const english = getSpellById(id)?.name;
                const italian = english ? getContentNameIt('spell', english) : undefined;
                if (english && italian && italian !== english && choice.descriptionIt?.includes(english)) wrong.push(`${item.name}: «${english}» → «${italian}»`);
            }
        }
        expect(wrong).toEqual([]);
    });
});
