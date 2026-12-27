/**
 * QA giro L-2 (residuo 4): le descrizioni italiane del loader (Sfoglia: talenti, oggetti, incantesimi, azioni…) non devono avere i danni non persistenti
 * con il tipo ripetuto o nell'ordine sbagliato: «6d6 fuoco danni da fuoco» (Grilletto d'Alicorno), «1d8 contundente danni» (Mani della Marea).
 * La forma è quella di `italianPlainDamage` (parser ricco e loader): «6d6 danni da fuoco», «1d8 danni da contundente».
 * Prima del fix: vedi docs/report/fix-qa-l2-danni.md (conteggi per categoria).
 */
import { describe, expect, it } from 'vitest';
import * as L from '../data/pf2e-loader';

const TIPO = '(?:acido|sanguinamento|contundente|freddo|elettricità|fuoco|forza|mentale|perforante|veleno|tagliente|sonico|sonoro|vitalità|vuoto|spirituale|precisione)';
/** «<dadi> <tipo> danni» e «<dadi> <tipo> danni da <tipo>» */
const RESIDUO = new RegExp(`(?:\\d|d\\d)\\s+${TIPO}\\s+danni(?:\\s+da\\s+${TIPO})?(?!\\p{L})`, 'gu');
type Voce = { name: string; descriptionIt?: string };

describe('danni non persistenti nelle descrizioni italiane del loader', () => {
    it('Grilletto d\'Alicorno e Mani della Marea (i casi del QA)', () => {
        const testi = [...L.getFeats(), ...L.getSpells(), ...L.getGear(), ...L.getWeapons(), ...L.getActions()] as Voce[];
        const tutti = testi.map(x => x.descriptionIt ?? '').join('\n');
        expect(tutti).toContain('6d6 danni da fuoco');
        expect(tutti).toContain('1d8 danni contundenti');
        expect(tutti).not.toMatch(/\d danni da (?:contundente|perforante|tagliente|mentale|spirituale|sonoro)/);
    });
    it('nessuna descrizione di nessuna categoria ha più «<dadi> <tipo> danni» o «<dadi> <tipo> danni da <tipo>»', () => {
        const categorie: Record<string, Voce[]> = {
            talenti: L.getFeats(), incantesimi: L.getSpells(), oggetti: L.getGear(), armi: L.getWeapons(), armature: L.getArmor(), scudi: L.getShields(),
            azioni: L.getActions(), condizioni: L.getConditions(), stirpi: L.getAncestries(), eredita: L.getHeritages(), classi: L.getClasses(), background: L.getBackgrounds(),
        };
        const residui = Object.entries(categorie).flatMap(([k, list]) => list.flatMap(x => (x.descriptionIt ?? '').match(RESIDUO)?.map(m => `${k}:${x.name}:${m}`) ?? []));
        const perCategoria = residui.reduce<Record<string, number>>((a, r) => { const k = r.split(':')[0]; a[k] = (a[k] ?? 0) + 1; return a; }, {});
        console.log(`[L2] residui «<dadi> <tipo> danni»: ${residui.length} ${JSON.stringify(perCategoria)}`);
        expect(residui).toEqual([]);
    });
});
