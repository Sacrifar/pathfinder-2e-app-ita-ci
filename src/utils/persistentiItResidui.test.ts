/**
 * QA giro I-2 (riga 4b): le descrizioni italiane del loader (Sfoglia: talenti, oggetti, incantesimi, azioni…) non devono avere la forma «1d6 persistente, sanguinamento danni»:
 * `cleanDamageReferences` del loader passava da un percorso senza la riscrittura di `italianPersistentDamage` (quella del parser ricco). Prima del fix: 296 occorrenze
 * (talenti 54, incantesimi 74, oggetti 102, armi 46, armature 5, scudi 6, azioni 9).
 */
import { describe, expect, it } from 'vitest';
import * as L from '../data/pf2e-loader';

const RESIDUO = /(?:\d|d\d)\s+persistente, \p{L}+|(?:\d|d\d)\s+\p{L}+, persistente|(?<![\p{L}\d.,])1\s+danni\s+persistenti/gu;
type Voce = { name: string; descriptionIt?: string };

describe('danni persistenti nelle descrizioni italiane del loader', () => {
    it('Squarcio Feroce e Left-Hand Blood (i casi del QA)', () => {
        const feats = L.getFeats();
        const testo = (n: string) => feats.find(f => f.name === n)!.descriptionIt ?? '';
        expect(testo('Vicious Rend')).toContain('1d6 danni persistenti da sanguinamento aggiuntivi');
        expect(testo('Left-Hand Blood')).toContain('1d4 danni persistenti da veleno');
    });
    it('QA I-3: Fuoco dell\'Alchimista dice «1 danno persistente da fuoco» e nessuna quantità ha più la forma «N danni da <tipo> persistenti»', () => {
        const fuoco = [...L.getGear(), ...L.getWeapons()].filter(x => /^Alchemist's Fire/.test(x.name));
        expect(fuoco.length).toBeGreaterThan(0);
        for (const f of fuoco) expect(f.descriptionIt, f.name).toMatch(/\d dann[oi] persistent[ei] da fuoco/);
        expect(fuoco.find(f => f.name === "Alchemist's Fire (Lesser)")?.descriptionIt).toContain('1 danno persistente da fuoco');
        const vecchia = /(?:\d|d\d)\s+(?:danno|danni) da [a-zà-ù]+ persistent[ie]/g;
        const voci: Voce[] = [...L.getFeats(), ...L.getSpells(), ...L.getGear(), ...L.getWeapons(), ...L.getArmor(), ...L.getShields(), ...L.getActions()];
        expect(voci.flatMap(x => (x.descriptionIt ?? '').match(vecchia)?.map(m => `${x.name}:${m}`) ?? [])).toEqual([]);
    });
    it('nessuna descrizione di nessuna categoria ha più «N persistente, <tipo>» o «N <tipo>, persistente»', () => {
        const categorie: Record<string, Voce[]> = {
            talenti: L.getFeats(), incantesimi: L.getSpells(), oggetti: L.getGear(), armi: L.getWeapons(), armature: L.getArmor(), scudi: L.getShields(),
            azioni: L.getActions(), condizioni: L.getConditions(), stirpi: L.getAncestries(), eredita: L.getHeritages(), classi: L.getClasses(), background: L.getBackgrounds(),
        };
        const residui = Object.entries(categorie).flatMap(([k, list]) => list.flatMap(x => (x.descriptionIt ?? '').match(RESIDUO)?.map(m => `${k}:${x.name}:${m}`) ?? []));
        expect(residui).toEqual([]);
    });
});
