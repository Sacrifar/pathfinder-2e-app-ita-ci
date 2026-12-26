import { describe, it, expect } from 'vitest';
import type { CharacterFeat } from '../types/character';
import { ensureGrantedFeats, type GrantedFeatSpec } from './ensureGrantedFeat';

const GRANT = 'test:source';
const spec = (over: Partial<GrantedFeatSpec> = {}): GrantedFeatSpec => ({ slug: 'shield-block', rawIds: ['jM72TjJ965jocBV8'], level: 4, slotType: 'general', ...over });
const own = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'general', slotType: 'general' });
const granted = (featId: string, level: number, grantedBy = GRANT): CharacterFeat => ({ featId, level, source: 'bonus', slotType: 'general', grantedBy });

describe('ensureGrantedFeats', () => {
    it('aggiunge la concessione mancante (livello e slot della concessione, grantedBy della fonte)', () => {
        const out = ensureGrantedFeats([own('x', 1)], GRANT, [spec()]);
        expect(out).toEqual([own('x', 1), { featId: 'shield-block', level: 4, source: 'bonus', slotType: 'general', grantedBy: GRANT }]);
    });

    it('stesso array se non cambia nulla (concessione gia\' presente al livello giusto)', () => {
        const feats = [own('x', 1), granted('shield-block', 4)];
        expect(ensureGrantedFeats(feats, GRANT, [spec()])).toBe(feats);
        expect(ensureGrantedFeats([], GRANT, [])).toEqual([]);
        const noGrant = [own('x', 1)];
        expect(ensureGrantedFeats(noGrant, GRANT, [])).toBe(noGrant);
    });

    describe('(a) slug o _id', () => {
        it('una copia propria con lo slug a livello <= concessione e\' ridondante: nessuna voce concessa', () => {
            const feats = [own('shield-block', 4)];
            expect(ensureGrantedFeats(feats, GRANT, [spec()])).toBe(feats);
        });
        it('una copia propria con il Foundry _id a livello <= concessione e\' ridondante', () => {
            const feats = [own('jM72TjJ965jocBV8', 2)];
            expect(ensureGrantedFeats(feats, GRANT, [spec()])).toBe(feats);
        });
        it('la voce concessa salvata con l\'_id viene riconosciuta: non si crea un secondo talento', () => {
            const feats = [granted('jM72TjJ965jocBV8', 4)];
            expect(ensureGrantedFeats(feats, GRANT, [spec()])).toBe(feats);
        });
        it('senza rawIds si riconosce solo lo slug', () => {
            const feats = [own('jM72TjJ965jocBV8', 1)];
            const out = ensureGrantedFeats(feats, GRANT, [spec({ rawIds: undefined })]);
            expect(out.filter(f => f.grantedBy === GRANT)).toHaveLength(1);
        });
    });

    describe('(b) copia manuale e livello', () => {
        it('copia manuale a livello UGUALE alla concessione: ridondante (la concessione non si crea)', () => {
            const feats = [own('shield-block', 4)];
            expect(ensureGrantedFeats(feats, GRANT, [spec()]).some(f => f.grantedBy === GRANT)).toBe(false);
        });
        it('copia manuale a livello PIU\' ALTO: non copre la concessione; la copia resta in elenco', () => {
            const feats = [own('shield-block', 11), own('jM72TjJ965jocBV8', 9)];
            const out = ensureGrantedFeats(feats, GRANT, [spec()]);
            expect(out.filter(f => f.grantedBy === GRANT)).toEqual([granted('shield-block', 4)]);
            expect(out.filter(f => !f.grantedBy)).toEqual(feats);
        });
        it('copia manuale senza livello conta come livello 1', () => {
            const feats = [{ featId: 'shield-block', source: 'general' } as unknown as CharacterFeat];
            expect(ensureGrantedFeats(feats, GRANT, [spec()])).toBe(feats);
        });
        it('una concessione gia\' presente diventa ridondante se arriva una copia manuale <= livello: la voce concessa sparisce, la copia resta', () => {
            const feats = [granted('shield-block', 4), own('shield-block', 3)];
            expect(ensureGrantedFeats(feats, GRANT, [spec()])).toEqual([own('shield-block', 3)]);
        });
        it('lo stesso talento gia\' concesso da un\'ALTRA fonte a livello <= concessione conta come copia: niente secondo talento (come prima)', () => {
            const feats = [granted('shield-block', 1, 'other:source')];
            expect(ensureGrantedFeats(feats, GRANT, [spec()])).toBe(feats);
            // ma se l'altra fonte lo concede piu' in alto, questa concessione resta
            const high = [granted('shield-block', 9, 'other:source')];
            expect(ensureGrantedFeats(high, GRANT, [spec()])).toEqual([granted('shield-block', 9, 'other:source'), granted('shield-block', 4)]);
        });
    });

    describe('(c) ricostruzione della stessa fonte, manuali intatte', () => {
        it('fonte spenta (wanted vuoto): spariscono le voci concesse, le manuali e quelle di altre fonti restano', () => {
            const feats = [own('a', 1), granted('shield-block', 4), granted('b', 2, 'other:source'), own('shield-block', 9)];
            expect(ensureGrantedFeats(feats, GRANT, [])).toEqual([own('a', 1), granted('b', 2, 'other:source'), own('shield-block', 9)]);
        });
        it('livello della fonte cambiato: la voce concessa si riallinea sul posto, senza spostarla', () => {
            const feats = [granted('shield-block', 1), own('z', 3)];
            const out = ensureGrantedFeats(feats, GRANT, [spec({ level: 5 })]);
            expect(out).toEqual([granted('shield-block', 5), own('z', 3)]);
        });
        it('talento concesso cambiato: la vecchia voce sparisce e arriva la nuova', () => {
            const feats = [granted('shield-block', 4)];
            const out = ensureGrantedFeats(feats, GRANT, [spec({ slug: 'battle-medicine', rawIds: ['wYerMk6F1RZb0Fwt'] })]);
            expect(out).toEqual([granted('battle-medicine', 4)]);
        });
        it('piu\' concessioni insieme: una ridondante e una mancante, indipendenti', () => {
            const a = spec({ slug: 'powerful-leap', rawIds: ['HJYQlmGTdtyGWr6a'], level: 6, slotType: 'skill' });
            const b = spec({ slug: 'quick-jump', rawIds: ['ZBhvJ9O8MvBFAlhq'], level: 6, slotType: 'skill' });
            const feats = [own('HJYQlmGTdtyGWr6a', 2)];
            const out = ensureGrantedFeats(feats, GRANT, [a, b]);
            expect(out.filter(f => f.grantedBy === GRANT).map(f => [f.featId, f.level, f.slotType])).toEqual([['quick-jump', 6, 'skill']]);
        });
        it('doppione della stessa concessione (due voci concesse con lo stesso talento): ne resta una', () => {
            const feats = [granted('shield-block', 4), granted('jM72TjJ965jocBV8', 4)];
            expect(ensureGrantedFeats(feats, GRANT, [spec()])).toEqual([granted('shield-block', 4)]);
        });
        it('la voce concessa non e\' mai scambiata con una manuale: una manuale a livello alto non viene rimossa ne\' riallineata', () => {
            const manual = own('shield-block', 12);
            const out = ensureGrantedFeats([manual, granted('shield-block', 1)], GRANT, [spec({ level: 4 })]);
            expect(out[0]).toBe(manual);
            expect(out[1]).toEqual(granted('shield-block', 4));
        });
    });

    it('immutabilita\': input e voci non vengono modificati; le voci invariate restano lo stesso oggetto', () => {
        const untouched = own('x', 1);
        const stale = granted('shield-block', 1);
        const feats = Object.freeze([untouched, stale]) as unknown as CharacterFeat[];
        const snapshot = JSON.parse(JSON.stringify(feats));
        const out = ensureGrantedFeats(feats, GRANT, [spec({ level: 7 })]);
        expect(out).not.toBe(feats);
        expect(out[0]).toBe(untouched);
        expect(out[1]).not.toBe(stale);
        expect(JSON.parse(JSON.stringify(feats))).toEqual(snapshot);
        expect(stale.level).toBe(1);
    });
});
