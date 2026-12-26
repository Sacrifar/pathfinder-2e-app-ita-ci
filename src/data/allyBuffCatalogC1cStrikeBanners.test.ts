/**
 * Lotto C1c, seconda parte: stendardi che aggiungono danno su un colpo critico dell'alleato.
 * Stendardo Ardente: +1d4/d6/d8 di fuoco PERSISTENTE (promemoria sul tiro, mai nel totale).
 * Stendardo del Furfante: +1d4/d6/d8 di precisione contro un bersaglio fuori guardia (spunta sul tiro).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes, getWeapons } from '../data';
import { loadContentTranslations } from './i18n';
import { getAllyBuffEntry } from './allyBuffCatalog';
import { getContentNameIt } from './translations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { acceptAllyOffer } from '../utils/allyEffects';
import { getAllyOffers } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';
import { getWeaponOptionalModifiers } from '../utils/weaponOptionalModifiers';
import { describeActiveEffect } from '../utils/effectDescribe';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;
const ITEMS = {
    blazing: ['aura:item:blazing-banner', 'LTepkOAQfuMKj401', 'd4'],
    blazingGreater: ['aura:item:blazing-banner-greater', 'WZjEGBpI5evPkZTj', 'd6'],
    blazingMajor: ['aura:item:blazing-banner-major', '6ULZ5To69HSNrfzE', 'd8'],
    knave: ['aura:item:knaves-standard', 'itn5hOuobNvNaHw1', 'd4'],
    knaveGreater: ['aura:item:knaves-standard-greater', 'EMll5weE2BlIic2a', 'd6'],
    knaveMajor: ['aura:item:knaves-standard-major', '1BOmEKzD9ADuAn55', 'd8'],
} as const;

const item = (id: string, name: string): EquippedItem => ({ id, name, bulk: 1, worn: true });
const giver = (id: string): Character => ({ ...createEmptyCharacter(), classId: fighter.id, level: 20, equipment: [item(id, 'Banner')] }) as Character;
const ally = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 10, ancestryId: human.id } as Character);
const receive = (from: Character, key: string): Character =>
    recalculateCharacter(acceptAllyOffer(ally(), { ...getAllyOffers(from).find(o => o.key === key)!, fromUid: 'u-cmd', fromName: 'Cmd' } as ReceivedOffer));
const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
const strikeMods = (c: Character) => getWeaponOptionalModifiers(c, longsword(), undefined, undefined, 'test:banner');
const fromBanner = (c: Character, name: string) => strikeMods(c).filter(m => m.source === name || m.name === name);

describe('stendardi di danno sul colpo critico (C1c, 2a parte)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('sei voci, nomi italiani dai dati e distanze in metri', () => {
        for (const [key] of Object.values(ITEMS)) {
            const e = getAllyBuffEntry(key)!;
            expect(e, key).toBeDefined();
            expect(getContentNameIt('equipment', e.name), key).toBe(e.nameIt);
            expect(e.rangeIt, key).not.toMatch(/\b(ft|feet|piedi)\b/i);
        }
    });

    it('l\'offerta c\'e\' solo con lo stendardo in uso, uno per grado', () => {
        for (const [key, id] of Object.values(ITEMS)) {
            expect(getAllyOffers(giver(id)).map(o => o.key), key).toContain(key);
            expect(getAllyOffers(giver('nonesiste')).map(o => o.key), key).not.toContain(key);
        }
    });

    it('Stendardo Ardente: promemoria di fuoco persistente solo sul critico, mai nel totale (d4/d6/d8 per grado)', () => {
        for (const [, die, expected] of [['blazing', 'd4', '1d4'], ['blazingGreater', 'd6', '1d6'], ['blazingMajor', 'd8', '1d8']] as const) {
            const [key, id] = ITEMS[die === 'd4' ? 'blazing' : die === 'd6' ? 'blazingGreater' : 'blazingMajor'];
            const got = receive(giver(id), key);
            const mods = fromBanner(got, getAllyBuffEntry(key)!.name).filter(m => m.degreeNote?.includes('persistent'));
            expect(mods, key).toHaveLength(1);
            expect(mods[0].critical, key).toBe(true);
            expect(mods[0].bonus, key).toBe(0);
            expect(mods[0].dice, key).toBeUndefined(); // niente dado aggiunto al tiro
            expect(mods[0].degreeNote, key).toContain(`+${expected} persistent fire damage on a critical hit`);
            expect(mods[0].degreeNoteIt, key).toContain(`+${expected} danni persistenti da fuoco con un colpo critico`);
        }
        // senza l'effetto ricevuto nessun promemoria
        expect(strikeMods(ally()).some(m => m.degreeNote?.includes('persistent fire'))).toBe(false);
    });

    it('Stendardo del Riposo: la scheda non mostra la CD di Percezione, quindi l\'effetto e\' un promemoria con il numero del grado (+1/+2/+3) e non cambia la Percezione', () => {
        const base = ally();
        for (const [slug, id, bonus] of [['banner-of-the-restful', 'xldy59c3WDGYlAYs', 1], ['banner-of-the-restful-greater', 'gIzTEarIzmm037vP', 2], ['banner-of-the-restful-major', 'NpyFguDxjWng8MLU', 3]] as const) {
            const key = `aura:item:${slug}`;
            const entry = getAllyBuffEntry(key)!;
            expect(getContentNameIt('equipment', entry.name), key).toBe(entry.nameIt);
            expect(entry.source.type === 'rules' && entry.source.rules, key).toEqual([]); // nessuna regola inerte
            expect(getAllyOffers(giver(id)).map(o => o.key), key).toContain(key);
            const got = receive(giver(id), key);
            const effect = got.activeEffects?.find(e => e.effectId.includes(slug));
            expect(effect, key).toBeDefined();
            expect(got.perception, key).toEqual(base.perception);
            // la riga di promemoria e' sulla carta dell'effetto, in inglese e in italiano, con il numero del grado
            const lines = (dict: Record<string, string>, lang: string) => describeActiveEffect(got, effect!, k => dict[k] ?? k, lang);
            expect(lines(en, 'en'), key).toEqual([expect.stringContaining(`+${bonus} item bonus to your Perception DC`)]);
            expect(lines(itDict, 'it'), key).toEqual([expect.stringContaining(`+${bonus} bonus di oggetto alla tua CD di Percezione`)]);
        }
    });

    it('Stendardo del Furfante: dado di precisione solo sul critico e solo se il bersaglio e\' fuori guardia (spunta)', () => {
        for (const slot of ['knave', 'knaveGreater', 'knaveMajor'] as const) {
            const [key, id, die] = ITEMS[slot];
            const got = receive(giver(id), key);
            const mods = fromBanner(got, getAllyBuffEntry(key)!.name);
            expect(mods, key).toHaveLength(1);
            expect(mods[0].dice, key).toBe(`1${die}`);
            expect(mods[0].bonusType, key).toBe('precision');
            expect(mods[0].critical, key).toBe(true);
            expect(mods[0].conditions, key).toContain('target:condition:off-guard');
        }
    });
});
