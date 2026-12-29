/** «Dov'è lo stendardo» (Battlecry!): l'aura chiede lo stendardo visibile e in tuo possesso; le abilità con Sfoggio anche in mano */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getTactics } from '../data/tactics';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, getOptionalRollModifiers } from './situationalEffects';
import { getOfferableAllyBuffs } from '../components/desktop/MyAllyOffersSection';
import { isToggleOn, setSituationToggle } from './situationalToggles';
import { getAllyOffers } from './allyOffers';
import { bannerStop, bannerStopsTactic } from './tacticBannerAura';
import { getBannerPosition, setBannerPosition } from './bannerPosition';

const BANNER = 'commanders-banner';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' };
};
const sheet = (className: string, level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName(className)!, feats, ...extra });
const commander = (feats: CharacterFeat[] = []) => sheet('Commander', 6, feats);
const dedication = () => sheet('Fighter', 6, [feat('Commander Dedication', 2)]);
const tactic = (name: string) => getTactics().find(t => t.name === name)!;
const brandish = () => tactic('Strike Hard!');
const plain = () => tactic('Shields Up!');
const at = (c: Character, position: Parameters<typeof setBannerPosition>[1]) => recalculateCharacter(setBannerPosition(c, position));

describe('posizione dello stendardo', () => {
    it('di partenza è in mano; il vecchio «piantato» vale senza talento solo come in mano', () => {
        expect(getBannerPosition(commander())).toBe('held');
        const planted = (feats: CharacterFeat[]) => commander(feats).commanderTactics;
        const old = { ...planted([]), preparedTactics: [], bannerPlanted: true };
        expect(getBannerPosition({ ...commander([feat('Plant Banner', 1)]), commanderTactics: old })).toBe('planted');
        expect(getBannerPosition({ ...commander(), commanderTactics: old })).toBe('held');
    });

    it.each([['Comandante', () => commander()], ['Dedizione', dedication]] as const)('%s: in mano tutto si usa', (_who, build) => {
        expect(bannerStop(build(), brandish())).toBeNull();
        expect(bannerStop(build(), plain())).toBeNull();
    });

    it.each(['pack', 'planted', 'companion'] as const)('%s: l\'aura resta, cadono solo le abilità con Sfoggio', position => {
        const c = at(commander([feat('Plant Banner', 1), feat("Commander's Companion", 1)]), position);
        expect(isToggleOn(c, BANNER)).toBe(true);
        expect(bannerStop(c, brandish())).toBe('notHeld');
        expect(bannerStop(c, plain())).toBeNull();
    });

    it.each([['Comandante', () => commander()], ['Dedizione', dedication]] as const)('%s con lo stendardo perso: niente aura, nessuna tattica nell\'aura', (_who, build) => {
        const c = at(build(), 'gone');
        expect(isToggleOn(c, BANNER)).toBe(false);
        expect(bannerStop(c, plain())).toBe('gone');
        expect(bannerStop(c, brandish())).toBe('gone');
        expect(bannerStopsTactic(c, plain())).toBe(true);
    });

    it('perso: niente riga nel pannello, niente offerta agli alleati, niente +1; tornato in mano l\'aura riparte da sola', () => {
        const rows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === BANNER);
        const offers = (c: Character) => getAllyOffers(c).filter(o => o.key === 'aura:commander:commanders-banner');
        const start = commander();
        expect(rows(start)).toHaveLength(1);
        expect(offers(start)).toHaveLength(1);
        const gone = at(start, 'gone');
        expect(rows(gone)).toEqual([]);
        expect(offers(gone)).toEqual([]);
        const back = at(gone, 'held');
        expect(rows(back)).toHaveLength(1);
        expect(rows(back)[0].on).toBe(true);
        expect(offers(back)).toHaveLength(1);
    });

    it('il +1 contro la paura: resta allo zaino, cade con lo stendardo perso', () => {
        const fear = (c: Character) => getOptionalRollModifiers(c, 'will').map(m => m.bonus);
        expect(fear(commander())).toEqual([1]);
        expect(fear(at(commander(), 'pack'))).toEqual([1]);
        expect(fear(at(commander(), 'gone'))).toEqual([]);
    });

    it('con la Dedizione e una tattica d\'aura la riga c\'è, e sparisce con lo stendardo perso', () => {
        const start = sheet('Fighter', 6, [feat('Commander Dedication', 2)], { tactics: { known: [plain().id], prepared: [plain().id] } });
        const rows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === BANNER);
        expect(rows(start)).toHaveLength(1);
        expect(rows(at(start, 'gone'))).toEqual([]);
    });

    it('Stendardo della Vittoria: la spunta non si accende fuori dalla mano; già accesa resta, per poterla spegnere', () => {
        const atom = 'self:effect:pennant-of-victory';
        const rows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === atom);
        const start = sheet('Commander', 20, [feat('Pennant of Victory', 20)]);
        expect(rows(start)).toHaveLength(1);
        expect(rows(at(start, 'pack'))).toEqual([]);
        expect(rows(at(start, 'gone'))).toEqual([]);
        const running = recalculateCharacter(setSituationToggle(start, atom, true));
        expect(rows(at(running, 'pack'))).toHaveLength(1);
    });

    it('offerte: Più Grandi Sono (Ostentazione) si offre solo con lo stendardo in mano', () => {
        const id = tactic('The Bigger They Are').id;
        const c = sheet('Commander', 15, [], { tactics: { known: [id], prepared: [id] } });
        const offered = (x: Character) => getOfferableAllyBuffs(x).some(o => o.sourceNames.includes('The Bigger They Are'));
        expect(offered(c)).toBe(true);
        expect(offered(at(c, 'pack'))).toBe(false);
    });

    it('chi l\'aveva sospesa la ritrova sospesa', () => {
        const off = recalculateCharacter(setSituationToggle(commander(), BANNER, false));
        expect(isToggleOn(at(at(off, 'gone'), 'held'), BANNER)).toBe(false);
    });
});
