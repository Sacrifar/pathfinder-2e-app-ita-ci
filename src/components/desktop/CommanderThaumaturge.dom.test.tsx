// @vitest-environment happy-dom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { getWeapons } from '../../data';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { CommanderModal } from './CommanderModal';
import { SkillActionsModal } from './SkillActionsModal';
import { ThaumaturgeModal } from './ThaumaturgeModal';
import { ActionDetailContent } from './DetailModal';
import { getCharacterActions } from '../../utils/characterActions';
import { needsWeaponImplementChoice, setWeaponImplement } from '../../utils/thaumaturgeImplement';

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
});

function open(child: ReactNode, lang = 'it') {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined });
    act(() => root.render(<LanguageProvider><DiceRollerProvider>{child}</DiceRollerProvider></LanguageProvider>));
}
const props = { isOpen: true, onClose: () => undefined, onCharacterUpdate: () => undefined };
function RollHistory() {
    const { rolls } = useDiceRoller();
    return <output>{rolls.map(r => r.label + ' ' + r.modifier).join(', ')}</output>;
}
const pg = (className: string, extra: Partial<Character>) => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName(className)!, ...extra,
});

it('B2093 • due tiri di Sapienza (Guerra) per Inganno non addestrato', () => {
    const c = pg('Commander', { level: 3, feats: [{ featId: 'deceptive-tactics', level: 1, source: 'class' }] });
    open(<><SkillActionsModal {...props} character={c} skillName="Deception" characterProficiency="untrained" /><RollHistory /></>);
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.skill-action-card button'));
    expect(buttons.map(b => b.textContent)).toEqual(['Sapienza (Guerra) +7', 'Sapienza (Guerra) +7']);
    for (const button of buttons) {
        act(() => button.click());
        expect(host.querySelector('output')!.textContent).toContain('Sapienza (Guerra) 7');
    }
});
it('B2096 • riporre lo stendardo nasconde l’aura e mantiene il contatore', () => {
    const c = pg('Commander', { level: 20, commanderTactics: { preparedTactics: [], bannerPosition: 'gone' } });
    open(<CommanderModal {...props} character={c} initialTab="banner" />, 'en');
    const body = host.querySelector('.banner-management')!.textContent!;
    expect(body).not.toContain('Aura Benefits');
    expect(body).toContain('Drilled Reactions');
});
it('B2109 • dettagli delle cure al livello della scheda', () => {
    for (const [cls, featId, level, dice] of [['Commander', 'rallying-banner', 8, '10d6'], ['Kineticist', "ocean's-balm", 1, '10d8'], ['Kineticist', 'torrent-in-the-blood', 6, '10d8']] as const) {
        const c = pg(cls, { level: 20, feats: [{ featId, level, source: 'class' }] });
        const row = getCharacterActions(c, 'en').find(a => a.id === 'feat-' + featId)!;
        open(<ActionDetailContent name={row.name} description={row.description} rawDescription={row.rawDescription}
            characterLevel={c.level} traits={row.traits ?? []} />, 'en');
        expect.soft(host.querySelector('.action-full-description')!.textContent).toContain(dice);
    }
});

it('B2111 • copia tolta, nessuna designazione e avviso anche con una sola altra arma', () => {
    const w = getWeapons().find(x => x.name === 'Dagger')!;
    const c = pg('Thaumaturge', { level: 7, equipment: [{ id: w.id, name: w.name, instanceId: 'B', bulk: w.bulk }],
        thaumaturgeImplements: { implements: ['weapon'], weaponInstanceId: 'A' } });
    open(<ThaumaturgeModal {...props} character={c} />);
    act(() => document.querySelectorAll<HTMLButtonElement>('.thaumaturge-tab')[1].click());
    const select = host.querySelector<HTMLSelectElement>('.implements-tab .implement-tier-choice select')!;
    expect(select.value).toBe('');
    expect(host.textContent).toContain('Scegli quale arma');
});

it('B2117 • nessun avviso senza armi ammesse o dopo la scelta esplicita di nessuna', () => {
    const equipment = ['Greatsword', 'Dagger', 'Longsword'].map((name, i) => {
        const w = getWeapons().find(x => x.name === name)!;
        return { name, id: w.id, bulk: w.bulk, instanceId: String(i) };
    });
    const c = pg('Thaumaturge', { level: 7, equipment, thaumaturgeImplements: { implements: ['weapon'] } });
    expect(needsWeaponImplementChoice(c)).toBe(true);
    for (const sheet of [{ ...c, equipment: [] }, { ...c, equipment: equipment.slice(0, 1) }, setWeaponImplement(c)]) {
        expect.soft(needsWeaponImplementChoice(sheet)).toBe(false);
        open(<ThaumaturgeModal {...props} key={sheet.equipment.length} character={sheet} />);
        act(() => document.querySelectorAll<HTMLButtonElement>('.thaumaturge-tab')[1].click());
        expect.soft(host.textContent).not.toContain('Scegli quale arma');
    }
});

it('B2090 • scelta per copia, senza spadone', () => {
    const equipment = ['Longsword', 'Longsword', 'Greatsword'].map((name, i) => {
        const w = getWeapons().find(x => x.name === name)!;
        return { name, id: w.id, bulk: w.bulk, instanceId: String(i) };
    });
    const c = pg('Thaumaturge', { level: 7, equipment, thaumaturgeImplements: { implements: ['weapon'] } });
    const update = vi.fn();
    open(<ThaumaturgeModal {...props} character={c} onCharacterUpdate={update} />);
    act(() => document.querySelectorAll<HTMLButtonElement>('.thaumaturge-tab')[1].click());
    const select = host.querySelector<HTMLSelectElement>('.implements-tab .implement-tier-choice select')!;
    expect(Array.from(select.options, o => o.value)).toEqual(['', '0', '1']);
    expect.soft(host.textContent).toContain('Scegli quale arma');
    act(() => { select.value = '1'; select.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(update.mock.calls[0][0].thaumaturgeImplements.weaponInstanceId).toBe('1');
});
for (const lang of ['it', 'en']) {
    it('B2096 • aura portata, piantata e sul compagno ' + lang, () => {
        const c = pg('Commander', { level: 20, feats: ['TrE7lZdKLrWzbyoZ', 'plant-banner', "commander's-companion", 'battle-tested-companion']
            .map((featId, i) => ({ featId, level: [20, 1, 2, 6][i], source: 'class' as const })) });
        for (const [bannerPosition, distance] of [['held', 60], ['planted', 80], ['companion', 70]] as const) {
            open(<CommanderModal {...props} character={{ ...c, commanderTactics: { preparedTactics: [], bannerPosition } }} initialTab="banner" />, lang);
            const body = document.querySelector('.banner-management')!.textContent!;
            expect(body).toContain(lang === 'it' ? distance * 0.3 + ' m' : String(distance));
            expect(body).toContain('+2');
            expect(body).toContain('–2');
            expect(body).toContain(lang === 'it' ? 'Riflessi' : 'Reflex');
        }
    });
}
it('B2097 • reazioni di Amuleto, Campana e Arma', () => {
    const c = pg('Thaumaturge', { level: 17, thaumaturgeImplements: { implements: ['amulet', 'bell', 'weapon'] } });
    open(<ThaumaturgeModal {...props} character={c} />, 'en');
    const button = document.querySelectorAll<HTMLButtonElement>('.thaumaturge-tab')[1];
    act(() => button.click());
    expect(document.querySelectorAll('.reaction-name')).toHaveLength(3);
});
