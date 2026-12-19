import { describe, expect, it } from 'vitest';
// `it` è il test: il dizionario italiano entra come `italian`
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getAncestries, getFeats, getGear } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle, isToggleOn } from './situationalToggles';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { situationalRowName } from '../components/desktop/situationalRowName';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';

/* Supramarine Chair e Land-delver's Chair (Howl of the Wild): «You increase your Speed to 20 feet or your swim Speed, whichever is lower».
 * I dati mettono `force` sulla loro Velocità di terra, che ora la sostituisce (forme del Mutaforma): qui invece è un aumento.
 * La formula legge il Nuoto di QUESTO ricalcolo, e la spunta «in-the-chair» è accesa di partenza come nei dati (`value: true`). */

const CHAIRS = ['Supramarine Chair', "Land-delver's Chair"];
const ancestryId = (name: string) => getAncestries().find(a => a.name === name)!.id;
const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level: f.level, source: 'class' as const };
};
/** La scheda com'è salvata, senza ricalcolo: la sedia indossata e nessuna spunta toccata */
const unsaved = (chairName: string, ancestry: string, extra: Partial<Character> = {}, worn = true): Character => {
    const chair = getGear().find(g => g.name === chairName)!;
    expect(chair, chairName).toBeDefined();
    return {
        ...createEmptyCharacter(), level: 5, ancestryId: ancestryId(ancestry),
        equipment: [{ id: chair.id, instanceId: 'chair', name: chair.name, bulk: 1, invested: false, worn }],
        ...extra,
    } as unknown as Character;
};
const seated = (...args: Parameters<typeof unsaved>) => recalculateCharacter(unsaved(...args));

describe.each(CHAIRS)('%s', chair => {
    it('Umano (25): la sedia non abbassa la Velocità, né con un Nuoto 20 salvato né senza Nuoto', () => {
        expect(seated(chair, 'Human', { speed: { land: 25, swim: 20 } }).speed.land).toBe(25);
        expect(seated(chair, 'Human').speed.land).toBe(25);
    });

    it('scheda mai ricalcolata, Merfolk (terra 5, nuoto 25): al primo ricalcolo sale a 20, e il secondo dà lo stesso', () => {
        const once = seated(chair, 'Merfolk');
        expect([once.speed.land, once.speed.swim]).toEqual([20, 25]);
        expect(recalculateCharacter(once).speed).toEqual(once.speed);
    });

    it('un Nuoto salvato vecchio (10) non conta: vale quello di questo ricalcolo', () => {
        expect(seated(chair, 'Merfolk', { speed: { land: 5, swim: 10 } }).speed.land).toBe(20);
    });

    it('i bonus e le penalità di terra si applicano una volta sola, sopra la Velocità della sedia', () => {
        expect(seated(chair, 'Merfolk', { feats: [feat('Fleet')] }).speed.land).toBe(25);
        const slowed = seated(chair, 'Merfolk', { conditions: [{ id: 'encumbered' }] } as Partial<Character>);
        expect([slowed.speed.land, slowed.speed.swim]).toEqual([10, 15]);
    });

    it('spunta spenta: resta spenta al ricalcolo; riaccesa, il segno di «spento» sparisce', () => {
        const on = seated(chair, 'Merfolk');
        expect(isToggleOn(on, 'in-the-chair')).toBe(true);
        const off = recalculateCharacter(setSituationToggle(on, 'in-the-chair', false));
        expect([off.speed.land, off.activeToggles]).toEqual([5, ['off:in-the-chair']]);
        expect(recalculateCharacter(off).speed.land).toBe(5);
        const again = recalculateCharacter(setSituationToggle(off, 'in-the-chair', true));
        expect(again.speed.land).toBe(20);
        expect(again.activeToggles).not.toContain('off:in-the-chair');
    });

    // nono QA E1: la riga si intitolava «Chair» in inglese (l'etichetta Foundry, condivisa dalle due sedie)
    it('la riga del pannello situazionale si chiama «Sedia» in italiano e «Chair» in inglese', () => {
        const atoms = groupsForPanel(collectSituationalEffects(seated(chair, 'Merfolk')).groups).map(g => g.toggle);
        expect(atoms).toContain('in-the-chair');
        const name = (language: 'it' | 'en') => situationalRowName('in-the-chair', language, key => (language === 'it' ? italian : english)[key as keyof typeof english] || key);
        expect([name('it'), name('en')]).toEqual(['Sedia', 'Chair']);
    });

    it('sedia non indossata: niente spunta e niente aumento', () => {
        const stowed = seated(chair, 'Merfolk', {}, false);
        expect([isToggleOn(stowed, 'in-the-chair'), stowed.speed.land]).toEqual([false, 5]);
    });

    // in forma animale lo squalo mannaro «lose[s its] land Speed»: la Velocità della forma sostituisce, e la sedia (un aumento) non la ridà
    it('forma animale dello squalo mannaro: resta 0', () => {
        const shark = seated(chair, 'Merfolk', {
            level: 12, feats: [feat('Werecreature Dedication')], activeToggles: ['change-shape:animal'],
            werecreatureArchetype: { selectedType: 'wereshark', currentForm: 'humanoid' },
        } as unknown as Partial<Character>);
        expect([shark.speed.land, shark.speed.swim]).toEqual([0, 35]);
    });
});
