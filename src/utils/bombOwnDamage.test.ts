import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { persistentStrikeButtons } from './persistentStrikeRolls';

/**
 * Fix QA R3: il persistente e lo schizzo PROPRI di una bomba alchemica sono tiri a parte sul suo Colpo (Player Core 2, «Splash Trait», righe 17190-17192): il persistente raddoppia
 * sul critico come il danno (normale / ×2 / ×3), lo schizzo non si moltiplica mai e non entra nel totale. Artokus's Fire (Lost Omens Legends): «1d4 persistent fire damage in
 * addition … a moderate alchemist's fire deals 1d4+2 persistent fire damage»: un tiro solo, accanto a quello base.
 */
const weapon = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name}`);
    return w;
};
const build = (cls: string, level: number, feats: CharacterFeat[] = []): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats } as unknown as Character);
const mods = (c: Character, name: string) => getWeaponOptionalModifiers(c, weapon(name), undefined, undefined, 'b-1');
const artokus = (): CharacterFeat => { const f = getFeats().find(x => x.name === "Artokus's Fire")!; return { featId: f.rawId || f.id, level: 6, source: 'class', slotType: 'class' } as CharacterFeat; };

describe('persistente e schizzo propri della bomba', () => {
    it('Fuoco dell\'Alchimista (Inferiore): 1 persistente fuoco e 1 schizzo fuoco, a parte', () => {
        const m = mods(build('Fighter', 1), "Alchemist's Fire (Lesser)");
        const persistent = m.find(x => x.id.endsWith('bomb:persistent'))!;
        const splash = m.find(x => x.id.endsWith('bomb:splash'))!;
        expect(persistent.persistentRoll).toMatchObject({ base: '1', damageType: 'fire', multiplies: true });
        expect(persistent.bonus).toBe(0);
        expect(splash.persistentRoll).toMatchObject({ base: '1', damageType: 'fire', splash: true, multiplies: false });
        expect(splash.bonus).toBe(0);
    });
    // QA ondata 3, FL-4: «- Alchemist's Fire (Lesser): persistente» in una scheda in italiano. La fonte è solo il nome della bomba,
    // come in inglese: «Danno persistente» / «Danni da schizzo» lo dice già il pulsante
    it('in italiano le righe del persistente e dello schizzo portano il nome italiano della bomba, per ogni bomba del catalogo', () => {
        const bombs = getWeapons().filter(w => String(w.group ?? '').toLowerCase() === 'bomb');
        expect(bombs.length).toBeGreaterThan(100);
        const c = build('Fighter', 1);
        let checked = 0;
        for (const bomb of bombs) {
            const own = getWeaponOptionalModifiers(c, bomb, undefined, undefined, 'b-1').filter(x => /\|bomb:(persistent|splash)$/.test(x.id));
            for (const m of own) {
                checked += 1;
                expect(bomb.nameIt, bomb.name).toBeTruthy();
                expect(m.sourceIt, m.id + bomb.name).toBe(bomb.nameIt);
                expect(m.sourceIt).not.toContain(bomb.name);
                // l'inglese resta com'era
                expect(m.source).toBe(bomb.name);
            }
        }
        expect(checked).toBeGreaterThan(100);
        const lesser = persistentStrikeButtons(mods(c, "Alchemist's Fire (Lesser)"));
        expect([...new Set(lesser.map(b => b.sourceIt))]).toEqual(["Fuoco dell'Alchimista (Inferiore)"]);
    });
    it('Artokus\'s Fire: la fonte non ripete importo e tipo, e in entrambe le lingue dice che comprende quello della bomba', () => {
        const button = persistentStrikeButtons(mods(build('Alchemist', 6, [artokus()]), "Alchemist's Fire (Lesser)")).find(b => b.id.includes('artokuss-fire'))!;
        expect(button.source).toBe("Artokus's Fire (with the bomb's own)");
        expect(button.sourceIt).toBe('Fuoco di Artokus (con quello della bomba)');
    });
    it('Acid Flask (Inferiore): 1d6 persistente acido; Moderato: 2d6; senza persistente (Frost Vial) solo lo schizzo', () => {
        expect(mods(build('Fighter', 1), 'Acid Flask (Lesser)').find(x => x.id.endsWith('bomb:persistent'))!.persistentRoll).toMatchObject({ base: '1d6', damageType: 'acid' });
        expect(mods(build('Fighter', 3), 'Acid Flask (Moderate)').find(x => x.id.endsWith('bomb:persistent'))!.persistentRoll).toMatchObject({ base: '2d6' });
        const frost = mods(build('Fighter', 1), 'Frost Vial (Lesser)');
        expect(frost.some(x => x.id.endsWith('bomb:persistent'))).toBe(false);
        expect(frost.find(x => x.id.endsWith('bomb:splash'))!.persistentRoll).toMatchObject({ base: '1', damageType: 'cold', splash: true });
    });
    it('bombe senza spargimento (Glue Bomb) e armi che non sono bombe: nessuna voce', () => {
        expect(mods(build('Fighter', 1), 'Glue Bomb (Lesser)').some(x => x.id.endsWith('bomb:splash'))).toBe(false);
        expect(mods(build('Fighter', 1), 'Dagger').some(x => /^bomb:/.test(x.id.replace(/^[^:]*:/, '')))).toBe(false);
    });
    it('i pulsanti: il persistente ha normale / ×2 / ×3, lo schizzo uno solo, mai moltiplicato', () => {
        const buttons = persistentStrikeButtons(mods(build('Fighter', 1), "Alchemist's Fire (Lesser)"));
        expect(buttons.filter(b => !b.splash).length).toBeGreaterThanOrEqual(3);
        expect(buttons.filter(b => b.splash)).toHaveLength(1);
    });
    it('Artokus\'s Fire: un tiro a parte con il persistente della bomba più 1d4 («1d4+1», Moderato «1d4+2»), accanto al base', () => {
        const c = build('Alchemist', 6, [artokus()]);
        const lesser = mods(c, "Alchemist's Fire (Lesser)");
        expect(lesser.find(x => x.id.endsWith('bomb:persistent'))!.persistentRoll).toMatchObject({ base: '1' });
        expect(lesser.find(x => x.id.endsWith('alchemist:artokuss-fire'))!.persistentRoll).toMatchObject({ base: '1d4+1' });
        expect(mods(c, "Alchemist's Fire (Moderate)").find(x => x.id.endsWith('alchemist:artokuss-fire'))!.persistentRoll).toMatchObject({ base: '1d4+2' });
        // un'altra bomba con il talento: niente 1d4
        expect(mods(c, 'Acid Flask (Lesser)').some(x => x.id.endsWith('alchemist:artokuss-fire'))).toBe(false);
    });
    it('lo schizzo dell\'Alchimista segue le sue regole (Bomber: almeno il modificatore di Intelligenza), chi non lo è tira quello dell\'oggetto', () => {
        const alch = build('Alchemist', 1);
        const plain = mods(alch, "Alchemist's Fire (Lesser)").find(x => x.id.endsWith('bomb:splash'))!;
        expect(plain.persistentRoll!.base).toMatch(/^\d+$/);
        expect(Number(plain.persistentRoll!.base)).toBeGreaterThanOrEqual(1);
        expect(mods(build('Fighter', 1), "Alchemist's Fire (Moderate)").find(x => x.id.endsWith('bomb:splash'))!.persistentRoll!.base).toBe('2');
    });
});
