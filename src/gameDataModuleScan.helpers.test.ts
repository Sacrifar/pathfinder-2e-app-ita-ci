import { describe, expect, it } from 'vitest';
import { checkModalInsideGate, dynamicImportSpecifiers } from './gameDataModuleScan.helpers';

describe('dynamicImportSpecifiers (B572)', () => {
    it('conta un import dinamico vero', () => {
        expect(dynamicImportSpecifiers("const m = await import('./a');")).toEqual(['./a']);
    });

    it('conta lazy(() => import(...).then(...))', () => {
        const src = "const M = lazy(() => import('../components/X').then(m => ({ default: m.X })));";
        expect(dynamicImportSpecifiers(src)).toEqual(['../components/X']);
    });

    it('non conta il tipo import(...).Tipo', () => {
        expect(dynamicImportSpecifiers("type T = import('./b').Foo;")).toEqual([]);
        expect(dynamicImportSpecifiers("type X = import('../types/character').Character<string>;")).toEqual([]);
    });

    it('non conta typeof import(...)', () => {
        expect(dynamicImportSpecifiers("let x: typeof import('./c');")).toEqual([]);
        expect(dynamicImportSpecifiers("let x: typeof import('./c').default;")).toEqual([]);
    });

    it('distingue import veri e tipi nello stesso sorgente', () => {
        const src = [
            "type A = import('./tipo').A;",
            "const m = await import('./vero');",
            "let y: typeof import('./tipo2');",
            "const p = import('./vero2').catch(() => null);",
        ].join('\n');
        expect(dynamicImportSpecifiers(src)).toEqual(['./vero', './vero2']);
    });

    it('ignora gli specificatori non relativi', () => {
        expect(dynamicImportSpecifiers("await import('react');")).toEqual([]);
    });
});

describe('checkModalInsideGate (B573)', () => {
    const inside = `
        {showCustomPack && (
            <GameDataGate overlay onClose={() => setShowCustomPack(false)}>
                <Suspense fallback={null}><CustomPackModal onClose={() => setShowCustomPack(false)} /></Suspense>
            </GameDataGate>
        )}`;

    it('ok: il modale e\' dentro il gate con overlay', () => {
        expect(checkModalInsideGate(inside, 'CustomPackModal')).toEqual([]);
    });

    it('errore: il modale e\' fuori dal gate', () => {
        const outside = `
            <GameDataGate overlay onClose={() => x()}>
                <p>altro</p>
            </GameDataGate>
            {showCustomPack && <Suspense fallback={null}><CustomPackModal onClose={() => y()} /></Suspense>}`;
        const errors = checkModalInsideGate(outside, 'CustomPackModal');
        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatch(/fuori da un <GameDataGate overlay>/);
    });

    it('errore: nessun gate nel sorgente', () => {
        const errors = checkModalInsideGate('<Suspense><CustomPackModal /></Suspense>', 'CustomPackModal');
        expect(errors.length).toBeGreaterThan(0);
    });

    it('errore: gate senza overlay', () => {
        const errors = checkModalInsideGate('<GameDataGate><CustomPackModal /></GameDataGate>', 'CustomPackModal');
        expect(errors.length).toBeGreaterThan(0);
    });

    it('errore: gate autochiuso (nessun figlio) accanto al modale', () => {
        const errors = checkModalInsideGate('<GameDataGate overlay /><CustomPackModal />', 'CustomPackModal');
        expect(errors.length).toBeGreaterThan(0);
    });

    it('errore: modale non renderizzato (solo import/lazy)', () => {
        const src = "const CustomPackModal = lazy(() => import('./x'));\n<GameDataGate overlay onClose={() => a()}><p/></GameDataGate>";
        expect(checkModalInsideGate(src, 'CustomPackModal')[0]).toMatch(/non e' renderizzato/);
    });

    it('ok con gate annidati: il modale sta in quello interno con overlay', () => {
        const src = '<GameDataGate overlay onClose={() => a()}><GameDataGate overlay><CustomPackModal /></GameDataGate></GameDataGate>';
        expect(checkModalInsideGate(src, 'CustomPackModal')).toEqual([]);
    });

    it('errore: due usi, uno fuori dal gate', () => {
        const src = `<GameDataGate overlay onClose={() => a()}><CustomPackModal /></GameDataGate>
            <CustomPackModal />`;
        expect(checkModalInsideGate(src, 'CustomPackModal')).toHaveLength(1);
    });
});
