import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { InitiativeEntry } from '../../services/gmSessionLogic';
import { sessionRollPayload } from '../../services/gmSessionLogic';
import { rollDiceText } from '../../utils/gmRollsLog';
import { SessionPanel as RealSessionPanel } from './SessionPanel';

/* QA con login (fg), anomalia 4, revisione: il danno piatto di un altro tipo (Oath of the Slayer: +3 spirituale su 7d6 vitalità) non è nel totale: il
 * registro del GM e dei giocatori mostra DUE valori, il totale della vitalità e il +3 spirituale. Percorso reale: tiro → payload di sessione → riga del registro. */
type Panel = React.FC<Record<string, unknown>>;
const SessionPanel = RealSessionPanel as unknown as Panel;
let root: FakeRoot | null = null;
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { root?.unmount(); root = null; vi.unstubAllGlobals(); });

const goblin = (): InitiativeEntry => ({ id: 'g2', name: 'Goblin 2', total: 12, isMonster: true, dex: 2, order: 1 });
// 7d6 vitalità = 26 (dadi 5,3,4,4,1,4,5), +3 spirituale a parte
const layOnHands = {
    id: 'r1', label: 'Tiro del danno: Imposizione delle Mani (+3 spirit Giuramento dell\'Uccisore)', formula: '7d6 vitality', total: 26, modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 1,
    rolls: [{ count: 7, sides: 6, results: [5, 3, 4, 4, 1, 4, 5], total: 26 }], typedExtras: [{ damageType: 'spirit', value: 3 }], spellData: { spellName: 'Lay on Hands' },
};
const nodeText = (node: FakeNode): string => (node.childNodes.length === 0 ? (node.textContent ?? '') : node.childNodes.map(nodeText).join(' '));
const classes = (r: FakeRoot, node: FakeNode) => String(r.props(node).className ?? '').split(' ');

describe('registro: danno piatto di un altro tipo', () => {
    const published = sessionRollPayload(layOnHands as never, { uid: 'p1', rollerName: 'Anna', characterName: 'Seelah', perception: 0, visibility: 'public' });

    it('il payload di sessione porta il campo e il totale resta la sola somma dei dadi', () => {
        expect(published.typedExtras).toEqual([{ damageType: 'spirit', value: 3 }]);
        expect(published.total).toBe(26);
    });

    it('la riga del testo dice il +3 come termine a parte dopo i dadi', () => {
        expect(rollDiceText(published)).toBe('7d6 vitality [5, 3, 4, 4, 1, 4, 5] + 3 spirit');
    });

    it('un tiro senza danno di altro tipo non cambia', () => {
        expect(rollDiceText({ ...published, typedExtras: undefined })).toBe('7d6 vitality [5, 3, 4, 4, 1, 4, 5]');
    });

    it('la riga del registro mostra «= 26» e, a parte, il +3 con il tipo come icona (title «spirituale»)', () => {
        root = mountFake();
        root.render(
            <LanguageProvider>
                <SessionPanel entries={[goblin()]} currentTurn="g2" gm onTurn={() => undefined} rolls={[published]} secretRollIds={[]}
                    onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />
            </LanguageProvider>,
        );
        const totals = root.find('strong').filter(n => classes(root!, n).includes('gm-roll-total')).map(nodeText);
        expect(totals.map(t => t.replace(/\s+/g, ' '))).toEqual(['= 26']);
        const extra = root.find('span').filter(n => classes(root!, n).includes('roll-typed-extra'));
        expect(extra).toHaveLength(1);
        expect(nodeText(extra[0]).replace(/\s+/g, ' ')).toContain('+ 3');
        const icon = root.find('span').filter(n => classes(root!, n).includes('damage-type-icon'));
        expect(icon.some(n => (n.attributes?.title ?? '') === 'spirituale')).toBe(true);
    });
});

/* Lotto H1: lo stesso per un COLPO. La forza dell'Arcane Cascade (+1, ×2 sul critico) non e' nel totale del tiro di danno dello stocco: il registro dei giocatori e quello del GM mostrano il
 * totale tagliente e, a parte, il «+2 forza». Percorso reale: tiro d'arma → payload di sessione → riga del registro. */
describe('registro: danno piatto di un altro tipo su un Colpo', () => {
    const rapierCrit = {
        id: 'r2', label: 'Tiro del danno: Stocco (Critico)', formula: '1d6+4', total: 10, modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 2, doubled: true,
        rolls: [{ count: 1, sides: 6, results: [3], total: 3 }], typedExtras: [{ damageType: 'force', value: 2 }],
        weaponData: { weaponId: 'rapier', scopeKey: 'k', weaponName: 'Stocco', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false },
    };
    const published = sessionRollPayload(rapierCrit as never, { uid: 'p1', rollerName: 'Anna', characterName: 'Seelah', perception: 0, visibility: 'public' });

    it('il payload porta il valore a parte e il totale resta quello della formula', () => {
        expect(published.typedExtras).toEqual([{ damageType: 'force', value: 2 }]);
        expect(published.total).toBe(10);
    });

    it('il testo del registro scrive il valore a parte dopo il dettaglio del critico: «+ 2 force»', () => {
        expect(rollDiceText(published)).toMatch(/ \+ 2 force$/);
    });

    it('la riga del registro mostra «= 10» e il +2 con il tipo come icona (title «forza»)', () => {
        root = mountFake();
        root.render(
            <LanguageProvider>
                <SessionPanel entries={[goblin()]} currentTurn="g2" gm onTurn={() => undefined} rolls={[published]} secretRollIds={[]}
                    onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />
            </LanguageProvider>,
        );
        const totals = root.find('strong').filter(n => classes(root!, n).includes('gm-roll-total')).map(nodeText);
        expect(totals.map(t => t.replace(/\s+/g, ' '))).toEqual(['= 10']);
        const extra = root.find('span').filter(n => classes(root!, n).includes('roll-typed-extra'));
        expect(extra).toHaveLength(1);
        expect(nodeText(extra[0]).replace(/\s+/g, ' ')).toContain('+ 2');
        const icon = root.find('span').filter(n => classes(root!, n).includes('damage-type-icon'));
        expect(icon.some(n => (n.attributes?.title ?? '') === 'forza')).toBe(true);
    });
});
