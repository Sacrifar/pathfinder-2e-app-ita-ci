// Che cosa conta come codice dell'app nella misura della copertura (docs/report/copertura-test.md).
import { matchesGlob } from 'node:path/posix';

export const inclusi = ['src/**'];
export const estensioni = ['.ts', '.tsx', '.js', '.jsx', '.mjs'];
export const esclusi = [
    // Dati di gioco e blob generati
    'src/data/pf2e/**', 'src/data/generated/**',
    // Codice Foundry vecchio, fuori anche da tsconfig.json
    'src/data/module/**', 'src/data/scripts/**', 'src/data/util/**',
    // Prove, audit e banco
    'src/**/*.test.{ts,tsx}', 'src/audit/**', 'src/certificazione/**',
    // Appoggio alle prove: importati solo da prove, audit e strumenti
    'src/testSetup.ts', 'src/gameDataTestSetup.ts', 'src/**/__fixtures__/**', 'src/**/__reference__/**', 'src/**/__snapshots__/**',
    'src/**/*.testhelper.ts', 'src/components/desktop/sheetPanelTestUtils.ts', 'src/hooks/fakeReactRoot.ts', 'src/i18n/regoleTestoIt.ts',
    // Funzioni pure delle guardie e degli script: nessun file dell'app le importa
    'src/gameDataModuleScan.helpers.ts', 'src/i18n/glossarioLib.ts', 'src/icons/emojiMap.ts', 'src/data/itemSpells/activationText.ts',
    'src/components/common/damageFormulaText.ts', 'src/utils/localizedTextAst.ts', 'src/utils/rollAtomEnglish.known.ts',
    'src/utils/creatureSentences.ts', 'src/utils/creatureTextGuards.ts', 'src/utils/creatureTextLots.ts', 'src/utils/creatureTextLotsExtract.ts',
    'src/utils/creatureTextSources.ts', 'src/utils/creatureDescriptionsExtract.ts', 'src/utils/bestiaryTextsExtract.ts',
    'src/utils/summonTextsExtract.ts',
    'src/**/*.d.ts',
];

/** I file che la misura deve contare, decisi dal solo percorso */
export const daContare = f => estensioni.some(e => f.endsWith(e)) && inclusi.some(g => matchesGlob(f, g)) && !esclusi.some(g => matchesGlob(f, g));

const cartelle = ['utils', 'components', 'data', 'hooks', 'services'];
export function area(file) {
    const [, cartella, ...resto] = file.split('/');
    return resto.length && cartelle.includes(cartella) ? cartella : 'resto';
}
