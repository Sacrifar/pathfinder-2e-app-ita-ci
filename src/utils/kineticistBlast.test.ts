import { describe, it, expect } from 'vitest';
import { getFeats } from '../data';
import { getBlastSelectableDamageTypes, getBlastDamageTypes, getBlastFeatAccess, hasKineticistBlastFeat, hasSafeElementsFeat, SAFE_ELEMENTS_FEAT_IDS, BLAST_FEAT_IDS } from './kineticistBlast';

describe('getBlastSelectableDamageTypes (Weapon Infusion senza doppioni)', () => {
    it('senza il talento: solo i tipi dell\'elemento', () => {
        expect(getBlastSelectableDamageTypes('earth', false, false)).toEqual(['bludgeoning', 'piercing']);
        expect(getBlastSelectableDamageTypes('fire', false, false)).toEqual(['fire']);
    });
    it('fuoco (nessun fisico): elemento + tre fisici', () => {
        expect(getBlastSelectableDamageTypes('fire', false, true)).toEqual(['fire', 'bludgeoning', 'piercing', 'slashing']);
    });
    it('aria / acqua (un fisico): elemento + i due fisici mancanti', () => {
        expect(getBlastSelectableDamageTypes('air', false, true)).toEqual(['electricity', 'slashing', 'bludgeoning', 'piercing']);
        expect(getBlastSelectableDamageTypes('water', false, true)).toEqual(['bludgeoning', 'cold', 'piercing', 'slashing']);
    });
    it('terra / metallo (due fisici): elemento + il fisico mancante, nessun doppione', () => {
        expect(getBlastSelectableDamageTypes('earth', false, true)).toEqual(['bludgeoning', 'piercing', 'slashing']);
        expect(getBlastSelectableDamageTypes('metal', false, true)).toEqual(['piercing', 'slashing', 'bludgeoning']);
    });
    it('con Versatile Blasts: il tipo extra resta prima dei fisici aggiunti; mai doppioni', () => {
        expect(getBlastSelectableDamageTypes('air', true, true)).toEqual(['electricity', 'slashing', 'cold', 'bludgeoning', 'piercing']);
        for (const el of ['air', 'earth', 'fire', 'metal', 'water', 'wood']) {
            const l = getBlastSelectableDamageTypes(el, true, true);
            expect(new Set(l).size).toBe(l.length);
        }
    });
});

describe('getBlastDamageTypes', () => {
    it('tipi base per elemento', () => {
        expect(getBlastDamageTypes('air', false)).toEqual(['electricity', 'slashing']);
        expect(getBlastDamageTypes('fire', false)).toEqual(['fire']);
        expect(getBlastDamageTypes('Wood', false)).toEqual(['bludgeoning', 'vitality']);
    });
    it('Versatile Blasts aggiunge un tipo per elemento', () => {
        expect(getBlastDamageTypes('air', true)).toContain('cold');
        expect(getBlastDamageTypes('earth', true)).toContain('poison');
        expect(getBlastDamageTypes('metal', true)).toContain('electricity');
        expect(getBlastDamageTypes('water', true)).toContain('acid');
        expect(getBlastDamageTypes('fire', true)).toEqual(['fire', 'cold']);
    });
    it('elemento sconosciuto: nessun tipo', () => {
        expect(getBlastDamageTypes('aether', true)).toEqual([]);
    });
});

describe('opzioni Esplosione Elementale legate ai talenti', () => {
    const mk = (level: number, feats: Array<{ featId: string; level: number }>) => ({ level, feats: feats.map(f => ({ ...f, source: 'class' as const })) });
    const keys = Object.keys(BLAST_FEAT_IDS) as Array<keyof typeof BLAST_FEAT_IDS>;

    it('senza talenti nessuna opzione e' + "' disponibile", () => {
        const a = getBlastFeatAccess(mk(20, []));
        keys.forEach(k => expect(a[k]).toBe(false));
    });
    it('talento sopra il livello del PG: ignorato, ma non cancellato', () => {
        const c = mk(10, [{ featId: BLAST_FEAT_IDS.alloyFlesh.rawId, level: 14 }]);
        expect(hasKineticistBlastFeat(c, 'alloyFlesh')).toBe(false);
        expect(c.feats).toHaveLength(1);
        // risalendo di livello l'opzione torna disponibile senza riselezionare nulla
        expect(hasKineticistBlastFeat({ ...c, level: 14 }, 'alloyFlesh')).toBe(true);
        expect(hasKineticistBlastFeat({ ...c, level: 8 }, 'alloyFlesh')).toBe(false);
    });
    it('talento a livello sufficiente: presente (rawId o slug)', () => {
        expect(hasKineticistBlastFeat(mk(1, [{ featId: 'Gvx8Mdg5mxUtTD5g', level: 1 }]), 'weaponInfusion')).toBe(true);
        expect(hasKineticistBlastFeat(mk(18, [{ featId: 'ignite-the-sun', level: 18 }]), 'igniteTheSun')).toBe(true);
        expect(hasKineticistBlastFeat(mk(18, [{ featId: 'ignite-the-sun', level: 18 }]), 'furnaceForm')).toBe(false);
    });
    it('ogni voce della mappa: rawId e slug coincidono con il talento reale e sono riconosciuti', () => {
        const feats = getFeats();
        keys.forEach(k => {
            const { rawId, slug } = BLAST_FEAT_IDS[k];
            const feat = feats.find(f => f.rawId === rawId);
            expect(feat, `talento ${k} (${rawId}) non trovato`).toBeDefined();
            expect(feat!.id, `slug di ${k}`).toBe(slug);
            expect(hasKineticistBlastFeat(mk(20, [{ featId: rawId, level: 1 }]), k)).toBe(true);
            expect(hasKineticistBlastFeat(mk(20, [{ featId: feat!.id, level: 1 }]), k)).toBe(true);
        });
    });
});

describe('Safe Elements (Pacifying Infusion)', () => {
    const mk = (level: number, feats: Array<{ featId: string; level: number }>) => ({ level, feats: feats.map(f => ({ ...f, source: 'class' as const })) });

    it('PG L5 con safe-elements di livello 14: non conta (il talento resta in feats[])', () => {
        const c = mk(5, [{ featId: 'safe-elements', level: 14 }]);
        expect(hasSafeElementsFeat(c)).toBe(false);
        expect(c.feats).toHaveLength(1);
    });
    it('PG L14: conta; a L13 no', () => {
        expect(hasSafeElementsFeat(mk(14, [{ featId: 'safe-elements', level: 14 }]))).toBe(true);
        expect(hasSafeElementsFeat(mk(13, [{ featId: 'safe-elements', level: 14 }]))).toBe(false);
    });
    it('featId = Foundry _id: riconosciuto, sempre col controllo di livello', () => {
        expect(hasSafeElementsFeat(mk(14, [{ featId: 'ZBPRABDXeLVwxFC7', level: 14 }]))).toBe(true);
        expect(hasSafeElementsFeat(mk(5, [{ featId: 'ZBPRABDXeLVwxFC7', level: 14 }]))).toBe(false);
    });
    it('senza il talento: false', () => {
        expect(hasSafeElementsFeat(mk(20, []))).toBe(false);
        expect(hasSafeElementsFeat(mk(20, [{ featId: 'weapon-infusion', level: 1 }]))).toBe(false);
    });
    it('rawId e slug coincidono con il talento reale', () => {
        const feat = getFeats().find(f => f.rawId === SAFE_ELEMENTS_FEAT_IDS.rawId);
        expect(feat).toBeDefined();
        expect(feat!.id).toBe(SAFE_ELEMENTS_FEAT_IDS.slug);
    });
});
