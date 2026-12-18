import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { getFeats } from './pf2e-loader';
import { featTranslations, getItTranslation } from './translations';

/**
 * Castigazione Divina (Divine Castigation, Chierico 1, Player Core): «When you cast a harm or heal spell, you can add your holy or unholy trait to it ...
 * spirit damage». La descrizione scritta a mano in translations.ts diceva «Ottieni l'incantesimo di focalizzazione Lancia Divina»: era il ripiego usato quando il
 * file di traduzioni per `_id` (feats.it.json) non e' ancora caricato (Esplora i talenti, `getItTranslation('feat', nome)`). Traduzione non ufficiale.
 */
const FEAT = 'Divine Castigation';

/** Un testo che parla di questo talento: tratto sacro/empio, Danno/Guarigione, danni spirituali; niente incantesimo di focalizzazione Lancia Divina */
function expectAboutHolyUnholyOnHarmHeal(text: string | undefined, label: string): void {
    expect(text, label).toBeTruthy();
    expect(text, label).toMatch(/sacro/i);
    expect(text, label).toMatch(/empio/i);
    expect(text, label).toMatch(/Danno|Harm|nuocere/i);
    expect(text, label).toMatch(/Guarigione|Heal/i);
    expect(text, label).toMatch(/spirituali/i);
    expect(text, label).not.toMatch(/Lancia Divina/i);
}

describe('Castigazione Divina: nome e descrizione italiani', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('il ripiego scritto a mano (translations.ts) parla del tratto sacro/empio su Danno e Guarigione, non di Lancia Divina', () => {
        expect(featTranslations[FEAT].nameIt).toBe('Castigazione Divina');
        expectAboutHolyUnholyOnHarmHeal(featTranslations[FEAT].descriptionIt, 'featTranslations');
        // percorso senza `_id` (Esplora i talenti prima che il file per id sia caricato)
        const tr = getItTranslation('feat', FEAT);
        expect(tr.nameIt).toBe('Castigazione Divina');
        expectAboutHolyUnholyOnHarmHeal(tr.descriptionIt, 'getItTranslation');
    });

    it('il talento caricato (descrizione per `_id` di feats.it.json) dice la stessa cosa', () => {
        const feat = getFeats().find(f => f.name === FEAT)!;
        expect(feat).toBeDefined();
        expect(feat.nameIt).toBe('Castigazione Divina');
        expectAboutHolyUnholyOnHarmHeal(feat.descriptionIt, 'getFeats');
    });

    it('nessun altro talento scritto a mano porta la frase sbagliata «Ottieni l\'incantesimo di focalizzazione Lancia Divina»', () => {
        const owners = Object.entries(featTranslations).filter(([, v]) => /Ottieni l'incantesimo di focalizzazione Lancia Divina/.test(v.descriptionIt ?? ''));
        expect(owners.map(([name]) => name)).toEqual([]);
    });
});
