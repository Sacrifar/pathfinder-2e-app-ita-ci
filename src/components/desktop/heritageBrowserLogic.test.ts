import { describe, expect, it } from 'vitest';
import { ancestries, getHeritagesForAncestry, getVersatileHeritages } from '../../data';
import { groupHeritages, heritageDisplayName } from './heritageBrowserLogic';

// SF2-UX L4 (S23): nella scelta del retaggio le eredità della stirpe e i retaggi versatili stanno in due gruppi; il suffisso fonte «(BB)» non si mostra.
const human = () => ancestries.find(a => a.name === 'Human')!;

describe('groupHeritages', () => {
    it('Umano: gruppo della stirpe (Battle-Trained Human, Warden Human…) e gruppo versatile (Aiuvarin, Dromaar…) separati', () => {
        const g = groupHeritages(getHeritagesForAncestry(human().id), getVersatileHeritages());
        expect(g.ancestry.length).toBeGreaterThan(0);
        expect(g.versatile.length).toBeGreaterThan(0);
        expect(g.ancestry.every(h => getHeritagesForAncestry(human().id).some(a => a.id === h.id))).toBe(true);
        expect(g.versatile.some(h => h.name === 'Aiuvarin')).toBe(true);
        expect(g.ancestry.some(h => h.name === 'Aiuvarin')).toBe(false);
        expect(g.ancestry.some(h => /Battle-Trained Human/.test(h.name))).toBe(true);
    });
    it('nessun retaggio compare in entrambi i gruppi e nessun id è doppio', () => {
        const g = groupHeritages(getHeritagesForAncestry(human().id), getVersatileHeritages());
        const ids = [...g.ancestry, ...g.versatile].map(h => h.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
    it('un id presente in entrambe le liste resta nel gruppo della stirpe', () => {
        const a = { id: 'x', name: 'X' };
        const g = groupHeritages([a], [a, { id: 'y', name: 'Y' }]);
        expect(g.ancestry.map(h => h.id)).toEqual(['x']);
        expect(g.versatile.map(h => h.id)).toEqual(['y']);
    });
    it('stirpe senza eredità proprie: solo il gruppo versatile', () => {
        const g = groupHeritages([], getVersatileHeritages());
        expect(g.ancestry).toEqual([]);
        expect(g.versatile.length).toBeGreaterThan(0);
    });
});

describe('heritageDisplayName', () => {
    it('toglie il suffisso fonte «(BB)»', () => {
        expect(heritageDisplayName('Battle-Trained Human (BB)')).toBe('Battle-Trained Human');
        expect(heritageDisplayName('Warden Human (BB)')).toBe('Warden Human');
    });
    it('lascia intatti i nomi senza suffisso o con parentesi che fanno parte del nome', () => {
        expect(heritageDisplayName('Aiuvarin')).toBe('Aiuvarin');
        expect(heritageDisplayName('Umano Custode')).toBe('Umano Custode');
        expect(heritageDisplayName('Foo (BX)')).toBe('Foo (BX)');
        // parentesi a metà nome, suffisso fonte non in fondo: resta com'è
        expect(heritageDisplayName('Foo (BB) Heritage')).toBe('Foo (BB) Heritage');
        // suffisso in minuscolo non è una sigla fonte
        expect(heritageDisplayName('Foo (bb)')).toBe('Foo (bb)');
    });
});
