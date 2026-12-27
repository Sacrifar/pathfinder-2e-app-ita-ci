import { beforeAll, describe, expect, it } from 'vitest';
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { loadContentTranslations } from '../data/i18n';
import { loadSummonTexts } from './summonTexts';
import { localizeMonsterForDisplay } from './summonLocalization';
import { tidyStatNote } from './monsterDisplay';
import { monsterHpNoteIt } from './monsterRowsIt';

/**
 * QA n240 FL5: «segment» inglese nelle Soglie della Folla di Leshy (Mais), anteprima di Evoca Piante e Funghi. Sulla base 59593acde
 * la resa italiana (la stessa copia dell'anteprima: localizeMonsterForDisplay, nota dei PF come nello statblock) non lo ha:
 * questo test lo tiene così per le due truppe di leshy.
 */
describe('truppe di leshy: soglie e segmenti in italiano (QA n240 FL5)', () => {
    beforeAll(async () => {
        await loadContentTranslations();
        await loadSummonTexts();
    });

    it('nota dei PF e capacità della truppa senza «segment(s)» inglese', async () => {
        const index = await getCreatureIndex();
        const entries = (Array.isArray(index) ? index : Object.values(index)) as Array<{ id: string; name: string }>;
        const leshy = entries.filter(entry => entry.name === 'Corn Leshy Throng' || entry.name === 'Leshy Mob');
        expect(leshy.map(entry => entry.name).sort()).toEqual(['Corn Leshy Throng', 'Leshy Mob']);
        for (const entry of leshy) {
            const monster = localizeMonsterForDisplay(foundryCreatureToGMMonster((await loadCreature(entry.id)) as never, { id: `db:${entry.id}` }), 'it');
            const hpNote = monsterHpNoteIt(tidyStatNote(monster.hpNote ?? '', monster.hp), monster.actions);
            const troop = monster.actions.filter(action => /^Troop /.test(action.name)).map(action => `${action.nameIt} ${action.textIt}`);
            const shown = [hpNote, ...troop].join('\n');
            expect(shown, entry.name).not.toMatch(/\bsegments?\b|\bThresholds?\b/);
            expect(shown, entry.name).toMatch(/Soglie \d+ \(3 segmenti\), \d+ \(2 segmenti\)/);
        }
    });
});
