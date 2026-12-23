// @vitest-environment happy-dom
/**
 * Righe degli incantesimi innati e loro usi, come le vede il giocatore (lotto «limiti degli innati»).
 * - Due talenti che danno lo stesso incantesimo: due righe, ciascuna con la sua fonte e i suoi usi (Player Core p. 298-299:
 *   la frequenza la dà la capacità che concede l'incantesimo).
 * - Un talento che dice «X o Y, scegli a ogni lancio»: le righe di entrambi, con un uso in comune.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { getAllInnateSpellsForCharacter } from '../../data/innateSpellSources';
import { getBackgrounds, getSpellById } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// i nomi italiani degli incantesimi arrivano dalle traduzioni: caricate prima che la lista si metta in cache
await loadContentTranslations();

let container: HTMLDivElement;
let root: Root;
let latest: Character;

beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const withFeats = (level: number, ...feats: Partial<CharacterFeat>[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-innati-fonti', level,
    feats: feats.map(feat => ({ level: 1, source: 'ancestry', slotType: 'ancestry', choices: [], ...feat }) as CharacterFeat),
});

function Harness({ start }: { start: Character }) {
    const [character, setCharacter] = useState(start);
    latest = character;
    return <SpellsPanel character={character} onCharacterUpdate={next => setCharacter(recalculateCharacter(next))} />;
}

const mount = async (character: Character, language: 'en' | 'it' = 'en') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness start={character} /></DiceRollerProvider></LanguageProvider>); });
    const tab = Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement | undefined;
    if (tab) await act(async () => { tab.click(); });
};

const rows = () => Array.from(container.querySelectorAll<HTMLElement>('.spell-row'));
const nameOf = (row: HTMLElement) => row.querySelector('.spell-name-text')?.textContent ?? '';
const usesOf = (row: HTMLElement) => row.querySelector('.spell-row-uses')?.textContent ?? '';
const castButton = (row: HTMLElement) => row.querySelector<HTMLButtonElement>('button.innate-spell')!;
const row = (...parts: string[]) => {
    const found = rows().filter(r => parts.every(p => nameOf(r).includes(p)));
    expect(found.map(nameOf), `riga con ${parts.join(' + ')} fra ${rows().map(nameOf).join(' / ')}`).toHaveLength(1);
    return found[0];
};

describe('due fonti dello stesso incantesimo', () => {
    const both = () => withFeats(17, { featId: 'stone-form', level: 17 }, { featId: 'storm-form', level: 17 });

    it('un innato personalizzato speso dalla riga resta speso sotto la soglia e al ritorno', async () => {
        const c = withFeats(17, { featId: 'stone-form', level: 17 });
        const spellId = c.spellcasting!.innateSpells![0].spellId;
        await mount(recalculateCharacter({ ...c, customBuffs: [{ id: 'test', name: 'Fonte extra', effects: [
            { kind: 'innate-spell', spellId, tradition: 'primal', uses: 2, minLevel: 12 },
        ] }] }));
        await act(async () => { castButton(row('Fonte extra')).click(); });
        expect(usesOf(row('Fonte extra'))).toBe('1/2');
        const down = recalculateCharacter({ ...latest, level: 1 });
        const up = recalculateCharacter({ ...down, level: 17 });
        expect(up.spellcasting!.innateSpells!.map(s => [s.source, s.uses])).toEqual([['Stone Form', 1], ['Fonte extra', 1]]);
    });

    it('Stone Form + Storm Form: due righe di Forma Elementale, ognuna con la sua fonte e il suo uso', async () => {
        await mount(both());
        expect(usesOf(row('Elemental Form (7)', 'Stone Form'))).toBe('1/1');
        expect(usesOf(row('Elemental Form (7)', 'Storm Form'))).toBe('1/1');
        await act(async () => { castButton(row('Storm Form')).click(); });
        expect(usesOf(row('Storm Form'))).toBe('0/1');
        expect(castButton(row('Storm Form')).disabled).toBe(true);
        expect(usesOf(row('Stone Form'))).toBe('1/1');
        // il ricalcolo successivo non riporta l'uso e non lo sposta sull'altra fonte
        const again = recalculateCharacter(latest).spellcasting!.innateSpells!.map(s => [s.sourceKey, s.uses]);
        expect(again).toEqual(latest.spellcasting!.innateSpells!.map(s => [s.sourceKey, s.uses]));
    });

    it('in italiano la fonte ha il nome italiano del talento', async () => {
        await mount(both(), 'it');
        expect(rows().filter(r => nameOf(r).includes('Forma di Pietra'))).toHaveLength(1);
        expect(rows().map(nameOf).join(' ')).not.toContain('Stone Form');
    });

    it('con una fonte sola il nome della fonte non si scrive', async () => {
        await mount(withFeats(17, { featId: 'stone-form', level: 17 }));
        // Dopo il nome c'è solo la condizione di lancio della fonte
        expect(nameOf(row('Elemental Form (7)'))).toBe('Elemental Form (7) · only the earth elemental');
    });

    it('scheda salvata con la riga fusa: l’uso speso resta alla fonte della riga salvata, l’altra è piena', () => {
        const both17 = both();
        const merged = {
            ...both17,
            spellcasting: {
                ...both17.spellcasting!,
                innateSpells: [{ spellId: both17.spellcasting!.innateSpells![0].spellId, uses: 0, maxUses: 1, heightenedRank: 7, source: 'Storm Form', sourceType: 'feat' as const, tradition: 'primal' as const }],
            },
        } as Character;
        expect(recalculateCharacter(merged).spellcasting!.innateSpells!.map(s => [s.source, s.uses])).toEqual([['Stone Form', 1], ['Storm Form', 0]]);
    });

    it('un trucchetto identico da due fonti resta una riga', async () => {
        await mount(withFeats(5, { featId: 'arcane-tattoos', choices: ['shield'] }));
        expect(rows().filter(r => nameOf(r).startsWith('Shield'))).toHaveLength(1);
        expect(latest.spellcasting!.innateSpells).toHaveLength(1);
    });
});

describe('rango scelto al lancio (Skeletal Transformation: 3°, 4° o 5°)', () => {
    const rankSelect = () => container.querySelector<HTMLSelectElement>('select[data-testid="innate-cast-rank"]')!;
    const choose = async (rank: number) => {
        await act(async () => {
            rankSelect().value = String(rank);
            rankSelect().dispatchEvent(new Event('change', { bubbles: true }));
        });
    };

    it('la riga offre i tre ranghi, parte dal 5° e segue la scelta; il lancio spende l’unico uso', async () => {
        await mount(withFeats(13, { featId: 'skeletal-transformation', level: 13 }), 'it');
        expect(Array.from(rankSelect().options).map(o => o.value)).toEqual(['3', '4', '5']);
        expect(rankSelect().value).toBe('5');
        expect(nameOf(rows()[0])).toContain('(5)');
        await choose(3);
        expect(nameOf(rows()[0])).toContain('(3)');
        await act(async () => { castButton(rows()[0]).click(); });
        expect(usesOf(rows()[0])).toBe('0/1');
        // la scelta non è salvata nella scheda: la riga registrata resta quella del talento
        expect(latest.spellcasting!.innateSpells!.map(s => [s.heightenedRank, s.castRanks])).toEqual([[5, [3, 4, 5]]]);
    });

    it('un talento a rango fisso non ha il selettore', async () => {
        await mount(withFeats(17, { featId: 'stone-form', level: 17 }));
        expect(rankSelect()).toBeNull();
    });
});

describe('Celestial Rebirth: Raise Dead costa 1 Punto Mitico', () => {
    // War of Immortals p. 77: i Punti Mitici prendono il posto dei Punti Eroe (al massimo 3): il contatore è quello
    const raise = () => row('Raise Dead');

    it('la riga dice il costo, il lancio spende un punto del contatore, a zero non si lancia', async () => {
        await mount({ ...withFeats(20, { featId: 'celestial-rebirth', level: 20 }), heroPoints: 1 }, 'it');
        expect(nameOf(row('Resuscitare Morti'))).toContain('costa 1 Punto Mitico');
        const button = () => castButton(row('Resuscitare Morti'));
        await act(async () => { button().click(); });
        expect(latest.heroPoints).toBe(0);
        expect(button().disabled).toBe(true);
        expect(button().title).toContain('Punto Mitico');
    });

    it('gli altri incantesimi del talento non toccano il contatore', async () => {
        await mount({ ...withFeats(20, { featId: 'celestial-rebirth', level: 20 }), heroPoints: 3 });
        await act(async () => { castButton(row('Breath of Life')).click(); });
        expect(latest.heroPoints).toBe(3);
        await act(async () => { castButton(raise()).click(); });
        expect(latest.heroPoints).toBe(2);
    });
});

describe('Mortal Herald, Arcane Sense, Hurricane Swing', () => {
    const names = (c: Character) => c.spellcasting!.innateSpells!.map(s => [getSpellById(s.spellId)!.name, s.heightenedRank]);

    it('Mortal Herald: Heal, o Harm con la guarigione dal vuoto (Special)', () => {
        const herald = withFeats(14, { featId: 'mortal-herald-dedication', level: 12 });
        expect(names(herald)).toEqual([['Heal', 7]]);
        const revenant = recalculateCharacter({ ...herald, backgroundId: getBackgrounds().find(b => b.name === 'Revenant')!.id });
        expect(revenant.generalStats?.negativeHealing).toBe(true);
        expect(names(revenant)).toEqual([['Harm', 7]]);
    });

    it('Arcane Sense: 1° rango, 3° da maestro in Arcano, 4° da leggendario', () => {
        const at = (proficiency: string) => getAllInnateSpellsForCharacter({ level: 15, feats: [{ featId: 'arcane-sense', level: 1 }], skills: [{ name: 'Arcana', proficiency }] }).map(s => s.heightenedRank);
        expect(['trained', 'expert', 'master', 'legendary'].map(at)).toEqual([[1], [1], [3], [4]]);
        expect(names(withFeats(5, { featId: 'arcane-sense' }))).toEqual([['Detect Magic', 1]]);
    });

    it('Hurricane Swing: l’innesco è scritto sulla riga e il lancio resta possibile', async () => {
        await mount(withFeats(17, { featId: 'hurricane-swing', level: 17 }), 'it');
        expect(rows().filter(r => nameOf(r).includes('dopo un colpo critico con un’arma tagliente'))).toHaveLength(2);
        expect(castButton(rows()[0]).disabled).toBe(false);
    });
});

describe('«X o Y» a ogni lancio: un uso in comune', () => {
    it.each([
        ['empathic-calm', 5, ['Calm', 'Sanctuary']],
        ["the-moon-weaver's-art", 5, ['Illusory Object', 'Invisible Item']],
        ['ancestral-healer', 9, ['Clear Mind', 'Sound Body']],
        ['light-bending-jewel', 13, ['Invisibility', 'Translocate']],
        ["colugo's-traversal", 5, ['Gentle Landing', 'Jump']],
        ['seat-of-power', 16, ['Cleanse Affliction', 'Sound Body']],
        ['reprisal-of-the-fallen', 18, ['Invoke Spirits', 'Wails of the Damned']],
        ['hurricane-swing', 17, ['Gust of Wind', 'Lightning Bolt']],
        ['apprentice-sea-witch', 1, ['Create Water', 'Hydraulic Push']],
        ['trickster-tengu', 17, ['Aerial Form', 'Cursed Metamorphosis']],
        ['words-of-unraveling', 12, ["Daydreamer's Curse", "Outcast's Curse", "Sage's Curse"]],
        ['entrancing-magic', 5, ['Charm', 'Command', 'Sanctuary']],
        ['overwhelming-magic', 9, ['Calm', 'Laughing Fit', 'Stupefy']],
        ['playful-magic', 9, ['Enthrall', 'Hypnotize', 'Levitate']],
        ['neighborly-graces', 5, ['Speak with Plants', 'Speak with Stones', 'Speak With Water']],
        ['fey-illusions', 5, ['Illusory Disguise', 'Illusory Object']],
    ])('%s: tutte le scelte in elenco, un lancio spende l’uso di tutte', async (featId, level, spells) => {
        await mount(withFeats(level, { featId, level }));
        const grouped = () => rows().filter(r => usesOf(r) !== '∞' && spells.some(s => nameOf(r).startsWith(s)));
        expect(grouped().map(usesOf)).toEqual(spells.map(() => '1/1'));
        await act(async () => { castButton(row(spells[spells.length - 1])).click(); });
        expect(grouped().map(usesOf)).toEqual(spells.map(() => '0/1'));
        expect(grouped().every(r => castButton(r).disabled)).toBe(true);
        expect(recalculateCharacter(latest).spellcasting!.innateSpells!.filter(s => s.usesGroup).map(s => s.uses)).toEqual(spells.map(() => 0));
    });

    it('le righe dicono che l’uso è condiviso', async () => {
        await mount(withFeats(5, { featId: 'empathic-calm', level: 5 }), 'it');
        expect(rows().filter(r => nameOf(r).includes('uso condiviso'))).toHaveLength(2);
    });

    it('la scelta salvata dal vecchio registro non limita più l’elenco e l’uso speso resta speso', () => {
        const calm = withFeats(5, { featId: 'empathic-calm', level: 5 });
        const sanctuary = calm.spellcasting!.innateSpells![1];
        const old = { ...calm, feats: [{ ...calm.feats![0], choiceMap: { spell: sanctuary.spellId } }], spellcasting: { ...calm.spellcasting!, innateSpells: [{ ...sanctuary, usesGroup: undefined, sourceKey: undefined, uses: 0 }] } } as Character;
        expect(recalculateCharacter(old).spellcasting!.innateSpells!.map(s => s.uses)).toEqual([0, 0]);
    });
});

describe('usi che tornano col tempo («una volta all’ora», «ogni 10 minuti»)', () => {
    it('un uso, il periodo sulla riga e il pulsante per ridarlo', async () => {
        await mount(withFeats(9, { featId: 'strident-command', level: 9 }, { featId: 'cloud-walk', level: 9 }), 'it');
        const walk = () => row('Una volta all’ora');
        const tenMinutes = () => row('Una volta ogni 10 minuti');
        expect(rows().map(usesOf)).toEqual(['1/1', '1/1']);
        expect(tenMinutes().querySelector('[data-testid="innate-spell-restore"]')).toBeNull();
        await act(async () => { castButton(tenMinutes()).click(); });
        expect(usesOf(tenMinutes())).toBe('0/1');
        expect(usesOf(walk())).toBe('1/1');
        await act(async () => { tenMinutes().querySelector<HTMLButtonElement>('[data-testid="innate-spell-restore"]')!.click(); });
        expect(usesOf(tenMinutes())).toBe('1/1');
    });

    it('settimanale: gli usi dicono «Due volte alla settimana», senza pulsante per ridarli', async () => {
        await mount(withFeats(17, { featId: 'azaersi\'s-roads', level: 17 }), 'it');
        const [teleport] = rows();
        expect(teleport.querySelector('.spell-row-uses span')!.getAttribute('title')).toBe('Due volte alla settimana');
        await act(async () => { castButton(rows()[0]).click(); });
        await act(async () => { castButton(rows()[0]).click(); });
        expect(usesOf(rows()[0])).toBe('0/2');
        expect(rows()[0].querySelector('[data-testid="innate-spell-restore"]')).toBeNull();
    });

    it('una scheda salvata col vecchio contatore (24 usi l’ora) torna a un uso', () => {
        const walk = withFeats(9, { featId: 'cloud-walk', level: 9 });
        const old = { ...walk, spellcasting: { ...walk.spellcasting!, innateSpells: [{ ...walk.spellcasting!.innateSpells![0], uses: 23, maxUses: 24, period: undefined }] } } as Character;
        expect(recalculateCharacter(old).spellcasting!.innateSpells!.map(s => [s.uses, s.maxUses, s.period])).toEqual([[1, 1, 'hour']]);
    });

    it.each([['strident-command'], ['primal-proportions'], ['azarketi-purification']])('%s è ogni 10 minuti', featId => {
        expect(getAllInnateSpellsForCharacter({ level: 13, feats: [{ featId, level: 9 }] }).map(s => [s.period, s.maxUses])).toEqual([['10min', 1]]);
    });
});
