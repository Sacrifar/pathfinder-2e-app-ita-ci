/**
 * Rival Academies p. 115, peccato dell'Accidia, 6° rango: «collective transposition, teleport». I dati Foundry (e il testo italiano che
 * li segue) non hanno Teleport: la descrizione del privilegio che il giocatore apre deve elencarlo, nelle due lingue.
 */
import { describe, expect, it } from 'vitest';
import { getClassFeatureByName } from './classFeatures';
import { WIZARD_FEATURE_DESCRIPTIONS_IT } from './classFeatureDescriptionsIt/wizard';

const TELEPORT = '@UUID[Compendium.pf2e.spells-srd.Item.Teleport]';

const sixthRank = (html: string, label: string) => html.slice(html.indexOf(`<strong>${label}`), html.indexOf('</li>', html.indexOf(`<strong>${label}`)));

describe('descrizione del privilegio Accidia', () => {
    it('in inglese il 6° rango ha anche Teleport', () => {
        const line = sixthRank(getClassFeatureByName('Sloth')!.description, '6th:');
        expect(line).toContain('Item.Collective Transposition]');
        expect(line).toContain(TELEPORT);
    });

    it('in italiano il 6° rango ha anche Teleport', () => {
        const line = sixthRank(WIZARD_FEATURE_DESCRIPTIONS_IT.Sloth, '6°:');
        expect(line).toContain('Item.Collective Transposition]');
        expect(line).toContain(TELEPORT);
    });
});
