// @vitest-environment happy-dom
/**
 * Lotto 4 di sf2-spellshape nel pannello incantesimi: l'area che cambia (Widen, Spiritual Expansion, Growth) sulla riga e nel dettaglio dell'incantesimo lanciato col plasmaggio,
 * i tratti aggiunti nel dettaglio e nel titolo della finestra dei dadi (e il colore dei dadi), il tipo di danno spirituale di Spiritual Secret per una Strega. Le righe degli altri
 * incantesimi non cambiano; la finestra dei dadi vede anche il plasmaggio ancora armato.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getGear, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { armBarSpellshape } from '../../utils/spellshapeBar';
import { createCustomEquippedItem, emptyCustomItemForm } from '../../utils/customItems';
import { getItemGrantedSpellEntries } from '../../utils/itemGrantedSpellList';
import { it as itDict } from '../../i18n/it';
import { SpellsPanel } from './SpellsPanel';
import { damageElementText } from '../common/damageFormulaText';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };
/** I plasmaggi, dopo le due Dedizioni che quelli d'archetipo richiedono (Elementalista e Strega Siniscalco): senza, non hanno effetto */
const SHAPES = ['elementalist-dedication', 'seneschal-witch-dedication', 'widen-spell', 'spiritual-expansion-spell', 'growth-spell', 'dousing-spell', 'conceal-spell', 'spiritual-secret', 'burning-spell', 'reverberating-spell', 'quickened-casting'];

/** Stregone spontaneo di livello 16 con Palla di Fuoco e Fulmine (rango 3) e i plasmaggi dei tratti/aree */
const sorcerer = (over: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: 'pg-effetti-plasmaggi', level: 16, classId: getClassIdByName('Sorcerer')!, feats: SHAPES.map(s => feat(s, 2)),
        spellcasting: {
            ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', tradition: 'arcane',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 3, used: 0 }, 4: { max: 3, used: 0 } },
            knownSpells: [spellId('Fireball'), spellId('Lightning Bolt'), spellId('Fear'), spellId('Agitate'), spellId('Quench')],
        },
        ...over,
    } as Character);
};
/** Strega con Palla di Fuoco in uno slot preparato di rango 3 */
const witch = (): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: 'pg-strega-segreto', level: 16, classId: getClassIdByName('Witch')!, feats: SHAPES.map(s => feat(s, 2)),
        spellcasting: {
            ...base.spellcasting!, spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', tradition: 'occult', knownSpells: [],
            preparedSlots: { 3: [{ spellId: spellId('Fireball') }] },
        },
    } as Character);
};

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}
const mount = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
    for (const rank of [1, 2, 3]) {
        if (container.querySelector(`[id="spell-rank-rows-${rank}"]`)) continue;
        const toggle = Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-rank-toggle')).find(b => new RegExp(`\\b${rank}\\b`).test(b.textContent ?? ''));
        if (toggle) await act(async () => { toggle.click(); });
    }
};
const bar = () => container.querySelector('[data-testid="spellshape-bar"]') as HTMLElement;
const pill = (name: string) => Array.from(bar().querySelectorAll('button.spell-action-btn:not(.spellshape-restore):not(.spellshape-more)')).find(b => (b.textContent ?? '').includes(name)) as HTMLButtonElement;
const rowOf = (name: string) => {
    const it = getSpells().find(s => s.name === name)?.nameIt;
    return Array.from(container.querySelectorAll('.spell-row')).find(r => ((r.textContent ?? '').includes(name) || (!!it && (r.textContent ?? '').includes(it))) && r.querySelector('.spell-cast-btn')) as HTMLElement;
};
const areaOf = (name: string) => (rowOf(name).querySelector('.spell-row-area')?.textContent ?? '').trim();
const castWith = async (shape: string, spell: string) => {
    await act(async () => { pill(shape).click(); });
    await act(async () => { (rowOf(spell).querySelector('.spell-cast-btn') as HTMLButtonElement).click(); });
};
const openWindow = async (spell: string) => { await act(async () => { (rowOf(spell).querySelector('.spell-row-actions.clickable') as HTMLElement).click(); }); return api.pendingSpellData!; };

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('l\'area sulla riga', () => {
    it('Widen Spell lanciato su Palla di Fuoco: la riga di Palla di Fuoco mostra 25 piedi con «↑» e il titolo dice quale plasmaggio e l\'area normale; Fulmine invariato', async () => {
        await mount(sorcerer());
        const before = areaOf('Fireball');
        expect(before).toContain('20-foot burst');
        await castWith('Widen Spell', 'Fireball');
        expect(latest.castSpellshapeSpell).toBe('fireball@class');
        expect(areaOf('Fireball')).toContain('25-foot burst');
        expect(areaOf('Fireball')).toContain('↑');
        const mark = rowOf('Fireball').querySelector('[data-testid="spellshape-area"]') as HTMLElement;
        expect(mark.getAttribute('title')).toContain('Widen Spell');
        expect(mark.getAttribute('title')).toContain('20-foot burst');
        expect(areaOf('Lightning Bolt')).not.toContain('↑');
    });
    it('in italiano l\'area è in metri (25 piedi = 7,5 m)', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(sorcerer());
        await castWith(getFeats().find(x => x.id === 'widen-spell')!.nameIt!, 'Fireball');
        expect(areaOf('Fireball')).toContain('7,5 m');
        expect(areaOf('Fireball')).toContain('↑');
        expect(rowOf('Fireball').querySelector('[data-testid="spellshape-area"]')!.getAttribute('title')).toContain('normalmente');
    });
    it('armato ma non lanciato: la riga non cambia; si cambia solo al lancio; un lancio successivo senza plasmaggio la riporta com\'era', async () => {
        await mount(armBarSpellshape(sorcerer(), 'widen-spell'));
        expect(areaOf('Fireball')).toContain('20-foot burst');
        await act(async () => { (rowOf('Fireball').querySelector('.spell-cast-btn') as HTMLButtonElement).click(); });
        expect(areaOf('Fireball')).toContain('25-foot burst');
        await act(async () => { (rowOf('Lightning Bolt').querySelector('.spell-cast-btn') as HTMLButtonElement).click(); });
        expect(areaOf('Fireball'), 'un Lancia senza plasmaggio toglie il chip e il legame').toContain('20-foot burst');
    });
    it('Growth Spell sullo stesso incantesimo: +5 piedi (esplosione); Spiritual Expansion come Widen', async () => {
        await mount(sorcerer());
        await castWith('Growth Spell', 'Fireball');
        expect(areaOf('Fireball')).toContain('25-foot burst');
        await castWith('Spiritual Expansion Spell', 'Fireball');
        expect(areaOf('Fireball')).toContain('25-foot burst');
    });
    it('Quench (mantenuto, 20 piedi): Widen Spell non lo allarga (ha una durata); Growth Spell sì', async () => {
        await mount(sorcerer());
        expect(areaOf('Quench')).toContain('20-foot burst');
        await castWith('Widen Spell', 'Quench');
        expect(areaOf('Quench')).toContain('20-foot burst');
        expect(areaOf('Quench')).not.toContain('↑');
        await castWith('Growth Spell', 'Quench');
        expect(areaOf('Quench')).toContain('25-foot burst');
    });
    it('il chip è legato a nome + origine: un lancio dalla classe non cambia la riga INNATA dello stesso incantesimo', async () => {
        const base = sorcerer();
        await mount({ ...base, spellcasting: { ...base.spellcasting!, innateSpells: [{ spellId: spellId('Fireball'), uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' }] } } as Character);
        await castWith('Widen Spell', 'Fireball');
        expect(areaOf('Fireball')).toContain('25-foot burst');
        await act(async () => { (Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement).click(); });
        const innateRow = container.querySelector('.spell-row') as HTMLElement;
        expect(innateRow.querySelector('.spell-row-area')!.textContent).toContain('20-foot burst');
        expect(innateRow.querySelector('.spell-row-area')!.textContent).not.toContain('↑');
    });
    it('Dousing Spell (nessuna area): la riga non cambia', async () => {
        await mount(sorcerer());
        await castWith('Dousing Spell', 'Fireball');
        expect(areaOf('Fireball')).toContain('20-foot burst');
        expect(areaOf('Fireball')).not.toContain('↑');
    });
});

describe('il dettaglio dell\'incantesimo lanciato col plasmaggio', () => {
    const openDetail = async (spell: string) => { await act(async () => { (rowOf(spell).querySelector('.spell-row-name.clickable') as HTMLElement).click(); }); };
    it('area cambiata e tratto aggiunto (+water) per Dousing Spell; l\'altro incantesimo nessuno dei due', async () => {
        await mount(sorcerer());
        await castWith('Dousing Spell', 'Fireball');
        await openDetail('Fireball');
        const added = Array.from(container.querySelectorAll('.spell-detail-modal [data-testid="spellshape-added-trait"]')).map(e => e.textContent);
        // C2 (2I, T28): in inglese il tratto è un'etichetta, non lo slug
        expect(added).toEqual(['+Water']);
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-added-trait"]')!.getAttribute('title')).toBe('Dousing Spell');
    });
    it('Widen Spell nel dettaglio: l\'area del riquadro è 25 piedi con «↑»', async () => {
        await mount(sorcerer());
        await castWith('Widen Spell', 'Fireball');
        await openDetail('Fireball');
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-area"]')!.textContent).toContain('25-foot burst');
        act(() => root.unmount());
        root = createRoot(container);
        await mount(sorcerer());
        await openDetail('Lightning Bolt');
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-area"]'), 'senza lancio nessun cambio').toBeNull();
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-added-trait"]')).toBeNull();
    });
    it('in italiano il tratto aggiunto di Conceal Spell è «Inavvertibile»', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(sorcerer());
        await castWith(getFeats().find(x => x.id === 'conceal-spell')!.nameIt!, 'Fireball');
        await openDetail('Fireball');
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-added-trait"]')!.textContent).toBe('+Inavvertibile');
    });
});

describe('la finestra dei dadi', () => {
    it('plasmaggio ARMATO (Dousing Spell): il titolo lo nomina con il tratto aggiunto e i dadi prendono il colore dell\'acqua; Fireball ha già il fuoco ma l\'acqua si aggiunge', async () => {
        await mount(armBarSpellshape(sorcerer(), 'dousing-spell'));
        const data = await openWindow('Lightning Bolt');
        expect(data.spellName).toContain('Dousing Spell, Water');
        expect(JSON.stringify(data.nameParts)).toContain('Dousing Spell');
    });
    it('il colore dei dadi: il PRIMO tratto elementale vince: Fireball resta fuoco e Lightning Bolt elettricità con Dousing Spell; Fear (nessun tratto elementale) prende l\'acqua', async () => {
        await mount(armBarSpellshape(sorcerer(), 'dousing-spell'));
        expect((await openWindow('Fireball')).element).toBe('fire');
        expect((await openWindow('Lightning Bolt')).element).toBe('electricity');
        expect((await openWindow('Fear')).element).toBe('water');
    });
    it('dopo il lancio vale per quell\'incantesimo (titolo e colore) e non per un altro', async () => {
        await mount(sorcerer());
        await castWith('Dousing Spell', 'Fireball');
        expect((await openWindow('Fireball')).spellName).toContain('Dousing Spell, Water');
        expect((await openWindow('Lightning Bolt')).spellName).not.toContain('Dousing Spell');
    });
    it('senza plasmaggio il titolo è quello di sempre', async () => {
        await mount(sorcerer());
        expect((await openWindow('Fireball')).spellName).toBe('Fireball');
    });
});

describe('il numero scritto nel testo (Burning Spell, Reverberating Spell)', () => {
    const openDetail = async (spell: string) => { await act(async () => { (rowOf(spell).querySelector('.spell-row-name.clickable') as HTMLElement).click(); }); };
    it('Burning Spell armato su Agitate (grado 1, un solo bersaglio): il titolo della finestra dice «+1 persistent fire»; su Fireball (ad area) niente numero', async () => {
        await mount(armBarSpellshape(sorcerer(), 'burning-spell'));
        expect((await openWindow('Agitate')).spellName).toContain('Burning Spell, Fire, +1 persistent fire');
        expect((await openWindow('Fireball')).spellName, 'ad area: nessun numero').not.toContain('persistent fire');
    });
    it('Reverberating Spell armato su Fireball (ad area): «+1d8 sonic» nel titolo; dopo il lancio anche il dettaglio lo scrive, e solo per Fireball', async () => {
        await mount(sorcerer());
        await castWith('Reverberating Spell', 'Fireball');
        expect((await openWindow('Fireball')).spellName).toContain('Reverberating Spell, Sonic, +1d8 sonic');
        await openDetail('Fireball');
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-extra-note"]')!.textContent).toContain('+1d8 sonic');
        act(() => root.unmount());
        root = createRoot(container);
        await mount(sorcerer());
        await openDetail('Fireball');
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-extra-note"]'), 'senza lancio nessuna nota').toBeNull();
    });
    it('in italiano il numero è nella lingua dell\'interfaccia', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(sorcerer());
        await castWith(getFeats().find(x => x.id === 'reverberating-spell')!.nameIt!, 'Fireball');
        await openDetail('Fireball');
        expect(container.querySelector('.spell-detail-modal [data-testid="spellshape-extra-note"]')!.textContent).toMatch(/\+1d8 sonor/i);
    });
});

describe('il Lancia da un oggetto apre la finestra col personaggio DOPO il lancio', () => {
    // un anello personalizzato (indossato) che dà Palla di Fuoco a volontà: la riga sta tra gli innati con la chiave dell'oggetto e il suo Lancia apre la finestra dei dadi
    // (the item's spell row is made by the recalculation: spell-granting items step)
    const withItem = (c: Character): Character => recalculateCharacter({
        ...c,
        equipment: [{ ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Anello della Palla', grantedSpells: [{ spellId: spellId('Fireball'), rank: 3, frequency: 'at-will' }] }), worn: true }],
    } as Character);
    const itemCast = async () => {
        await act(async () => { (container.querySelector('.spell-row .spell-cast-btn.innate-spell') as HTMLButtonElement).click(); });
        return api.pendingSpellData!;
    };
    it('due lanci di fila: con Burning Spell armato la finestra del primo lo nomina; il secondo, senza niente armato, NON legge il chip appena tolto', async () => {
        await mount(withItem(armBarSpellshape(sorcerer(), 'burning-spell')));
        await act(async () => { (Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement).click(); });
        const first = await itemCast();
        expect(first.spellName, 'primo lancio: il plasmaggio armato').toContain('Burning Spell');
        expect(latest.castSpellshape).toBe('burning-spell');
        expect(latest.castSpellshapeSpell).toBe('fireball@item');
        const second = await itemCast();
        expect(latest.castSpellshape, 'un Lancia senza plasmaggio toglie il chip').toBeUndefined();
        expect(second.spellName, 'secondo lancio: nessun plasmaggio nel titolo').not.toContain('Burning Spell');
        expect(second.element, 'e i dadi tornano al colore dell\'incantesimo (fuoco di suo: nessun tratto aggiunto)').toBe('fire');
    });
});

describe('il Lancia da una riga di oggetto UFFICIALE (itemSpellRows) apre la finestra col personaggio dopo il lancio', () => {
    it('un oggetto ufficiale che dà un incantesimo con danno: due lanci di fila; il secondo non legge il chip appena tolto', async () => {
        // the first official item whose granted spell deals damage (found in the data: no hard-coded item)
        const damaging = new Set(getSpells().filter(s => s.damage).map(s => s.id));
        // Wands (lotto H8/I3) and scrolls are left out on purpose: they have one use (a wand a day, a scroll consumed), so «the same row again» is a disabled button, by rule (GM Core: wands once a day, scrolls once).
        // The same holds for any once-a-day activation (Curious Teardrop), so the row must be an at-will one
        const item = getGear().find(g => getItemGrantedSpellEntries({ equipment: [{ id: g.id, name: g.name, bulk: 0, invested: true }] } as never).some(e => !e.itemGrantKey && !e.wand && !e.scroll && e.frequency === 'unlimited' && damaging.has(e.spellId)));
        expect(item, 'un oggetto con un incantesimo con danno').toBeTruthy();
        const c = recalculateCharacter({ ...armBarSpellshape(sorcerer(), 'burning-spell'), equipment: [{ id: item!.id, name: item!.name, bulk: 0, invested: true }] } as Character);
        await mount(c);
        await act(async () => { (Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement).click(); });
        const castBtns = () => Array.from(container.querySelectorAll('.item-granted-spells .spell-row .spell-cast-btn.innate-spell')) as HTMLButtonElement[];
        expect(castBtns().length, 'le righe dell\'anello').toBeGreaterThan(0);
        // the first row whose cast opens the dice window (a spell with damage or an attack roll)
        let index = -1;
        for (let i = 0; i < castBtns().length && index < 0; i++) {
            const before = api.pendingSpellData;
            await act(async () => { castBtns()[i].click(); });
            if (api.pendingSpellData && api.pendingSpellData !== before) {
                index = i;
                expect(api.pendingSpellData.spellName, 'primo lancio: il plasmaggio armato').toContain('Burning Spell');
            }
        }
        expect(index, 'almeno una riga dell\'anello apre la finestra').toBeGreaterThanOrEqual(0);
        expect(latest.castSpellshape).toBe('burning-spell');
        expect(latest.castSpellshapeSpell).toMatch(/@item$/);
        // the same row again, nothing armed: the chip goes away and the window must not name it
        const before2 = api.pendingSpellData;
        await act(async () => { castBtns()[index].click(); });
        expect(latest.castSpellshape, 'un Lancia senza plasmaggio toglie il chip').toBeUndefined();
        expect(api.pendingSpellData, 'la finestra si apre di nuovo').not.toBe(before2);
        expect(api.pendingSpellData!.spellName).not.toContain('Burning Spell');
    });
});

describe('Santificato (traduzione di sanctified)', () => {
    it('in italiano il tratto aggiunto da Spiritual Secret è «Santificato» e «Spirito» (nessuna chiave nuova per spirit)', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(armBarSpellshape(witch(), 'spiritual-secret'));
        const data = await openWindow('Fireball');
        expect(data.spellName).toContain('Santificato, Spirito');
        expect((itDict as Record<string, string>)['traits.sanctified']).toBe('Santificato');
        expect((itDict as Record<string, string>)['traits.spirit'], 'spirit non ha una chiave: resta TRAIT_IT per tutti').toBeUndefined();
    });
});

describe('Spiritual Secret: il danno spirituale', () => {
    it('una Strega con Spiritual Secret armato: la finestra tira spirit (tipo e basta) e i tratti sanctified e spirit sono nel titolo; i dadi non hanno più il colore del fuoco', async () => {
        await mount(armBarSpellshape(witch(), 'spiritual-secret'));
        const data = await openWindow('Fireball');
        expect(data.damage).toBe('6d6 spirit');
        expect(data.spellName).toContain('Spiritual Secret, Sanctified, Spirit');
        expect(data.element).toBeUndefined();
    });
    it('dopo il lancio la riga di Palla di Fuoco mostra il danno spirituale (en: spirit; it: spirituale)', async () => {
        await mount(witch());
        await act(async () => { pill('Spiritual Secret').click(); });
        await act(async () => { (rowOf('Fireball').querySelector('.spell-cast-btn') as HTMLButtonElement).click(); });
        // i tipi di danno sono icone (DamageFormula): il testo è quello dell'aria-label
        expect(damageElementText(rowOf('Fireball').querySelector('.spell-row-damage')!)).toContain('spirit');
        expect(damageElementText(rowOf('Fireball').querySelector('.spell-row-damage')!)).not.toContain('fire');
    });
    it('il dettaglio di Palla di Fuoco lanciata col plasmaggio mostra lo stesso danno spirit della riga (riga e dettaglio concordano)', async () => {
        await mount(witch());
        await act(async () => { pill('Spiritual Secret').click(); });
        await act(async () => { (rowOf('Fireball').querySelector('.spell-cast-btn') as HTMLButtonElement).click(); });
        await act(async () => { (rowOf('Fireball').querySelector('.spell-row-name.clickable') as HTMLElement).click(); });
        const dmg = container.querySelector('.spell-detail-modal .damage-text')!.textContent ?? '';
        expect(dmg).toContain('spirit');
        expect(dmg).not.toContain('fire');
    });
    it('un\'altra classe (Stregone): né il danno spirit né i tratti sanctified e spirit (stessa condizione)', async () => {
        await mount(armBarSpellshape(sorcerer(), 'spiritual-secret'));
        const data = await openWindow('Fireball');
        expect(data.damage).toBe('6d6 fire');
        expect(data.spellName).not.toContain('sanctified');
        expect(data.element).toBe('fire');
    });
    it('un altro plasmaggio ARMATO (Quickened Casting) dopo un lancio con Spiritual Secret: la finestra non mostra più Spiritual Secret né il danno spirit', async () => {
        await mount(witch());
        await act(async () => { pill('Spiritual Secret').click(); });
        await act(async () => { (rowOf('Fireball').querySelector('.spell-cast-btn') as HTMLButtonElement).click(); });
        expect((await openWindow('Fireball')).damage, 'senza armato il chip vale').toBe('6d6 spirit');
        await act(async () => { pill('Quickened Casting').click(); });
        const data = await openWindow('Fireball');
        expect(data.damage).toBe('6d6 fire');
        expect(data.spellName).not.toContain('Spiritual Secret');
    });
});
