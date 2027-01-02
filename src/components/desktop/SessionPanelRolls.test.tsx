import type React from 'react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import type { InitiativeEntry } from '../../services/gmSessionLogic';
import { SessionPanel as RealSessionPanel } from './SessionPanel';

/* F6 L16-5b. Il pannello con un albero React vero (DOM finto): la finestra dei tiri («Mostra altri») riparte da 30 quando cambia il
 * filtro, dopo «Pulisci tiri» e alla chiusura della fisarmonica; il pallino dell'iniziativa è un pulsante raggiungibile da tastiera.
 * Moduli veri con il LanguageProvider vero (inglese da localStorage finto): niente vi.mock/vi.resetModules(), che con isolate:false
 * ricaricherebbero un'altra copia di tutto il dataset nel worker (M2, memoria). */
type Panel = React.FC<Record<string, unknown>>;
const SessionPanel = RealSessionPanel as unknown as Panel;
let root: FakeRoot | null = null;
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { root?.unmount(); root = null; vi.unstubAllGlobals(); });

const goblin = (): InitiativeEntry => ({ id: 'g2', name: 'Goblin 2', total: 12, isMonster: true, dex: 2, order: 1 });
const roll = (i: number) => ({
    id: `r${i}`, uid: 'p1', rollerName: 'Anna', characterName: 'Seelah', kind: 'roll', visibility: i % 5 === 0 ? 'gm' : 'public', perception: 0,
    formula: '1d20', label: 'Danno', total: i, rolls: [], modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 1000 + i,
});
const mount = (count: number, extra: Record<string, unknown> = {}) => {
    const r = mountFake();
    root = r;
    r.render(
        <LanguageProvider>
            <SessionPanel entries={[goblin()]} currentTurn="g2" gm onTurn={() => undefined} rolls={Array.from({ length: count }, (_, i) => roll(i))} secretRollIds={[]}
                onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} {...extra} />
        </LanguageProvider>,
    );
    return r;
};
const classes = (r: FakeRoot, node: FakeNode) => String(r.props(node).className ?? '').split(' ');
const byClass = (r: FakeRoot, tag: string, cls: string) => r.find(tag).filter(n => classes(r, n).includes(cls));
const click = (r: FakeRoot, node: FakeNode) => act(() => { (r.props(node).onClick as () => void)(); });
const shownRolls = (r: FakeRoot) => byClass(r, 'div', 'gm-roll-card').length;
const filterPill = (r: FakeRoot, index: number) => byClass(r, 'button', 'gm-filter-pill')[index];

it('B2003: registro senza nome con vecchia email mostra Player', () => {
    const r = mount(1, { rolls: [{ ...roll(1), characterName: '', rollerName: 'old@example.test' }] });
    expect(r.text()).toContain('Player');
    expect(r.text()).not.toContain('@');
});

describe('registro dei tiri: 20 / 1 naturale senza CD (B465)', () => {
    const d20 = (die: number, extra: Record<string, unknown> = {}) => ({ ...roll(1), label: 'Prova', rolls: [{ count: 1, sides: 20, results: [die], total: die }], isCritSuccess: die === 20, isCritFailure: die === 1, ...extra });
    const nodeText = (node: FakeNode): string => (node.childNodes.length === 0 ? (node.textContent ?? '') : node.childNodes.map(nodeText).join(' '));
    const pills = (r: FakeRoot) => ({
        fail: byClass(r, 'span', 'gm-roll-fail-pill').map(nodeText).join('|'),
        crit: byClass(r, 'span', 'gm-roll-crit-pill').map(nodeText).join('|'),
    });
    const mountRolls = (rolls: unknown[]) => {
        root = mountFake();
        root.render(
            <LanguageProvider>
                <SessionPanel entries={[goblin()]} currentTurn="g2" gm onTurn={() => undefined} rolls={rolls} secretRollIds={[]}
                    onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />
            </LanguageProvider>,
        );
        return root;
    };
    it('1 naturale senza grado: pillola neutra «Natural 1», mai «Critical failure»', () => {
        const p = pills(mountRolls([d20(1)]));
        expect(p.fail).toContain('Natural 1');
        expect(p.fail).not.toContain('Critical');
    });
    it('20 naturale senza grado: simmetrico, «Natural 20»', () => {
        const p = pills(mountRolls([d20(20)]));
        expect(p.crit).toContain('Natural 20');
        expect(p.crit).not.toContain('Critical');
    });
    it('19 con Keen Flair / Savage Critical senza grado: neutro «Natural 19»; con il grado resta critico', () => {
        const p = pills(mountRolls([d20(19, { isCritSuccess: true })]));
        expect(p.crit).toContain('Natural 19');
        expect(p.crit).not.toContain('Critical');
        expect(pills(mountRolls([d20(19, { isCritSuccess: true, outcomeDegree: 3 })])).crit).toContain('Critical success');
    });
    it('con il grado contro la CD (outcomeDegree) il registro dice «Critical failure» / «Critical success»', () => {
        expect(pills(mountRolls([d20(1, { outcomeDegree: 0 })])).fail).toContain('Critical failure');
        expect(pills(mountRolls([d20(20, { outcomeDegree: 3 })])).crit).toContain('Critical success');
    });
    it('un tiro che non è un d20 singolo con flag critico (danno critico) resta «Critical success»', () => {
        expect(pills(mountRolls([{ ...roll(1), isCritSuccess: true }])).crit).toContain('Critical success');
    });
});

describe('chat dei tiri del GM: il tipo di danno nell\'etichetta è un\'icona', () => {
    it('«Damage Roll: Longsword (slashing)»: icona con title/aria-label «slashing» (il title del contenitore conserva il testo)', () => {
        root = mountFake();
        root.render(
            <LanguageProvider>
                <SessionPanel entries={[goblin()]} currentTurn="g2" gm onTurn={() => undefined} rolls={[{ ...roll(1), formula: '1d8+3', label: 'Damage Roll: Longsword (slashing)', weaponData: { weaponName: 'Longsword' } }]} secretRollIds={[]}
                    onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />
            </LanguageProvider>,
        );
        const span = byClass(root, 'span', 'gm-roll-what')[0];
        expect(root.props(span).title).toContain('slashing');
        const icons = root.find('span').filter(n => classes(root!, n).includes('damage-type-icon'));
        expect(icons).toHaveLength(1);
        expect(root.props(icons[0]).title).toBe('slashing');
    });
    it('criterio positivo: la Ricarica del mostro («Fire Breath - Ricarica», nessun dato di danno) e un nome libero «Frost Claw» restano testo; con i dati del tiro solo la parte tra parentesi è icona', () => {
        const mountOne = (extra: Record<string, unknown>) => {
            root?.unmount();
            root = mountFake();
            root.render(
                <LanguageProvider>
                    <SessionPanel entries={[goblin()]} currentTurn="g2" gm onTurn={() => undefined} rolls={[{ ...roll(1), ...extra }]} secretRollIds={[]}
                        onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />
                </LanguageProvider>,
            );
            return root.find('span').filter(n => classes(root!, n).includes('damage-type-icon')).length;
        };
        // tiro libero del GM (nessun weaponData/impulseData/spellData/element): niente icone, nemmeno con una parola di tipo nel nome
        expect(mountOne({ formula: '1d4', label: 'fire Breath fire - Ricarica' })).toBe(0);
        expect(mountOne({ formula: '2d6', label: 'frost cold Claw - Damage' })).toBe(0);
        // tiro di danno di un mostro del GM marcato `damage: true` (nessun weaponData): icona dal tipo tra parentesi; senza il campo (Ricarica, vecchi tiri) resta testo
        expect(mountOne({ formula: '1d8+3', label: 'Goblin: Frost Claw - Damage (slashing)', damage: true })).toBe(1);
        expect(mountOne({ formula: '1d8+3', label: 'Goblin: Frost Claw - Recharge (slashing)' })).toBe(0);
        // tiro di un'arma con un nome libero che contiene una parola di tipo: il nome (fuori dalle parentesi) resta testo, il tipo generato è icona
        expect(mountOne({ formula: '1d8+3', label: 'Damage Roll: cold iron Sword (slashing)', weaponData: { weaponName: 'cold iron Sword' } })).toBe(1);
    });
    it('una prova (d20) con una parola di tipo nell\'etichetta («Fortitude save vs poison») resta testo, senza icone', () => {
        root = mountFake();
        root.render(
            <LanguageProvider>
                <SessionPanel entries={[goblin()]} currentTurn="g2" gm onTurn={() => undefined} rolls={[{ ...roll(1), formula: '1d20+5', label: 'Fortitude save vs poison' }]} secretRollIds={[]}
                    onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />
            </LanguageProvider>,
        );
        expect(root.find('span').filter(n => classes(root!, n).includes('damage-type-icon'))).toHaveLength(0);
    });
});

describe('finestra dei tiri: «Mostra altri» riparte da 30', () => {
    it('sale a 90, cambio scheda → 30', () => {
        const r = mount(300);
        expect(shownRolls(r)).toBe(30);
        for (let i = 0; i < 2; i++) click(r, byClass(r, 'button', 'gm-rolls-more')[0]);
        expect(shownRolls(r)).toBe(90);
        click(r, filterPill(r, 1)); // Pubblici
        expect(shownRolls(r)).toBe(30);
        // tornando su «Tutti» non riappare il limite alzato nella scheda precedente
        click(r, byClass(r, 'button', 'gm-rolls-more')[0]);
        click(r, filterPill(r, 0));
        expect(shownRolls(r)).toBe(30);
    });
    it('«Pulisci tiri» (confermato) → 30', () => {
        const r = mount(300, { onClearRolls: () => undefined });
        for (let i = 0; i < 2; i++) click(r, byClass(r, 'button', 'gm-rolls-more')[0]);
        expect(shownRolls(r)).toBe(90);
        click(r, byClass(r, 'button', 'gm-clear-rolls-btn')[0]);
        click(r, byClass(r, 'button', 'btn-danger')[0]);
        expect(shownRolls(r)).toBe(30);
    });
    it('chiudere e riaprire la fisarmonica → 30', () => {
        const r = mount(300);
        for (let i = 0; i < 2; i++) click(r, byClass(r, 'button', 'gm-rolls-more')[0]);
        expect(shownRolls(r)).toBe(90);
        click(r, byClass(r, 'button', 'gm-rolls-toggle')[0]); // chiude
        click(r, byClass(r, 'button', 'gm-rolls-toggle')[0]); // riapre
        expect(shownRolls(r)).toBe(30);
    });
});

describe('pallino dell\'iniziativa', () => {
    it('il GM con la modifica a mano ha un pulsante con title tradotto, senza style inline', () => {
        const r = mount(0, { onUpdateCombatantInitiative: () => undefined });
        const pill = byClass(r, 'button', 'gm-initiative-score-pill')[0];
        expect(pill).toBeDefined();
        expect(r.props(pill).title).toBe(en['gm.initiativeEditHint']);
        expect(r.props(pill).style).toBeUndefined();
        expect(r.props(pill).type).toBe('button');
        // il campo che si apre ha autoFocus: il DOM finto non ha focus()
        Object.defineProperty(Object.prototype, 'focus', { configurable: true, enumerable: false, writable: true, value: () => undefined });
        try {
            click(r, pill);
            expect(r.find('input').some(i => r.props(i).value === '12')).toBe(true);
        } finally {
            delete (Object.prototype as { focus?: unknown }).focus;
        }
    });
    it('senza modifica a mano (giocatore o GM senza la funzione) resta un semplice numero, non un pulsante', () => {
        const r = mount(0);
        expect(byClass(r, 'button', 'gm-initiative-score-pill')).toHaveLength(0);
        expect(byClass(r, 'div', 'gm-initiative-score-pill')).toHaveLength(1);
    });
});
