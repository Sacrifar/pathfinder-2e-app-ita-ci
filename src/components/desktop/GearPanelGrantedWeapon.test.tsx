/**
 * K16 P3: un'arma concessa (Clan Pistol, Nano), impugnata e poi resa inattiva (stirpe cambiata in Umano) non deve sparire.
 * Resta in `character.equipment` e deve vedersi sia nel pannello Armi (carta grigia, nessun attacco) sia nell'inventario
 * (riga grigia «Inattivo», eliminabile), senza contare per statistiche, attacchi o stampa.
 */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';

type Mod = {
    dwarf: () => Character;
    toHuman: (c: Character) => Character;
    toDwarf: (c: Character) => Character;
    GearPanel: React.FC<{ character: Character; onAddGear: () => void; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    strikes: (c: Character, includeInactive: boolean) => ReturnType<typeof import('../../utils/strikeData').getEquippedStrikeItems>;
    line: (c: Character, item: ReturnType<typeof import('../../utils/strikeData').getEquippedStrikeItems>[number]) => ReturnType<typeof import('../../utils/strikeData').getStrikeLine>;
    printRows: (c: Character) => { name: string }[];
};
let m: Mod;
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};

// Nessun vi.resetModules(): con isolate:false azzerare il registro ricarica un'altra copia di tutto il dataset nel worker (M5, memoria).
// La lingua si legge dal localStorage finto al render del LanguageProvider, non serve un grafo di moduli nuovo.
beforeAll(async () => {
    const types = await import('../../types');
    const data = await import('../../data');
    const loader = await import('../../data/pf2e-loader');
    const i18n = await import('../../data/i18n');
    const recalc = await import('../../utils/characterRecalculator');
    const lang = await import('../../hooks/useLanguage');
    const gear = await import('./GearPanel');
    const strike = await import('../../utils/strikeData');
    const print = await import('../../utils/printStrikes');
    await i18n.loadContentTranslations();
    const fighter = data.classes.find(c => c.name === 'Fighter')!;
    const ancestryId = (name: string) => data.ancestries.find(a => a.name === name)!.id;
    m = {
        dwarf: () => {
            const base = recalc.recalculateCharacter({
                ...types.createEmptyCharacter(), classId: fighter.id, level: 3, ancestryId: ancestryId('Dwarf'),
                feats: [{ featId: loader.getFeats().find(f => f.name === 'Clan Pistol')!.id, level: 1, source: 'ancestry', slotType: 'ancestry' }],
            } as Character);
            // Impugna la pistola concessa (una mano), come dal dettaglio dell'inventario
            return recalc.recalculateCharacter({ ...base, equipment: base.equipment.map(e => (e.name === 'Clan Pistol' ? { ...e, wielded: { hands: 1 as const } } : e)) });
        },
        toHuman: c => recalc.recalculateCharacter({ ...c, ancestryId: ancestryId('Human') }),
        toDwarf: c => recalc.recalculateCharacter({ ...c, ancestryId: ancestryId('Dwarf') }),
        GearPanel: gear.GearPanel as Mod['GearPanel'],
        LanguageProvider: lang.LanguageProvider,
        strikes: (c, includeInactive) => strike.getEquippedStrikeItems(c, loader.getWeapons(), { includeInactive }),
        line: (c, item) => strike.getStrikeLine(c, item, { language: 'it', t: k => k }),
        printRows: c => print.getStrikeRows(c, { language: 'it' }),
    };
}, 90_000);
afterEach(() => vi.unstubAllGlobals());

const names = (items: { name: string }[]) => items.map(i => i.name);
const panel = (c: Character) => <m.GearPanel character={c} onAddGear={() => undefined} onCharacterUpdate={() => undefined} />;

describe('arma concessa impugnata e poi inattiva (Nano → Umano)', () => {
    it('da Nano: la pistola è attiva, impugnata, ha un tiro d\'attacco e non compare nell\'inventario (sta in Armi)', () => {
        const c = m.dwarf();
        const entry = c.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(entry.wielded).toBeTruthy();
        expect(entry.grantedInactive).toBeFalsy();
        const pistol = m.strikes(c, true).find(i => i.name === 'Clan Pistol')!;
        expect(pistol).toBeTruthy();
        const line = m.line(c, pistol);
        expect(line.inactive).toBe(false);
        expect(line.attackWithMAP).toMatch(/^[+-]\d+\//);
        expect(panel(c)).toBeTruthy();
        expect(render(panel(c))).not.toContain('Pistola del Clan');
    });

    it('da Umano: la voce resta nei dati, inattiva e impugnata', () => {
        const human = m.toHuman(m.dwarf());
        const entry = human.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(entry).toMatchObject({ grantedInactive: true, wielded: { hands: 1 } });
    });

    it('(1) la lista del pannello Armi contiene la pistola marcata inattiva, dopo i colpi attivi', () => {
        const human = m.toHuman(m.dwarf());
        const list = m.strikes(human, true);
        const pistol = list.find(i => i.name === 'Clan Pistol');
        expect(pistol).toBeTruthy();
        expect((pistol as { grantedInactive?: boolean }).grantedInactive).toBe(true);
        expect(list[list.length - 1]).toBe(pistol);
    });

    it('(2) nessun tiro d\'attacco calcolato per l\'arma inattiva (e la lista attiva, usata dal resto, non la contiene)', () => {
        const human = m.toHuman(m.dwarf());
        const pistol = m.strikes(human, true).find(i => i.name === 'Clan Pistol')!;
        const line = m.line(human, pistol);
        expect(line.inactive).toBe(true);
        expect(line.baseAttackBonus).toBe(0);
        expect(line.attackWithMAP).toBe('—');
        // senza `includeInactive` (stampa e ogni altro lettore) la pistola non c'è: nessun Strike, nessuna riga stampata
        expect(names(m.strikes(human, false))).not.toContain('Clan Pistol');
        expect(names(m.printRows(human))).not.toContain('Clan Pistol');
        // gli Strike attivi sono gli stessi con e senza la voce inattiva
        expect(names(m.strikes(human, true)).filter(n => n !== 'Clan Pistol')).toEqual(names(m.strikes(human, false)));
    });

    it('(3) l\'inventario elenca la pistola inattiva: riga grigia «Inattivo», non trascinabile', () => {
        const html = render(panel(m.toHuman(m.dwarf())));
        expect(html).toContain('Pistola del Clan');
        expect(html).toContain('granted-inactive');
        expect(html).toContain('>Inattivo<');
    });

    it('tornando Nano tutto come prima: attiva, di nuovo in Armi con attacco e non più nell\'inventario', () => {
        const human = m.toHuman(m.dwarf());
        expect(human.equipment.find(e => e.name === 'Clan Pistol')!.grantedInactive).toBe(true);
        const back = m.toDwarf(human);
        const entry = back.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(entry.grantedInactive).toBeFalsy();
        expect(entry.wielded).toMatchObject({ hands: 1 });
        expect(back.equipment.filter(e => e.name === 'Clan Pistol')).toHaveLength(1);
        const pistol = m.strikes(back, true).find(i => i.name === 'Clan Pistol')!;
        expect(m.line(back, pistol).inactive).toBe(false);
        expect(render(panel(back))).not.toContain('Pistola del Clan');
    });
});
