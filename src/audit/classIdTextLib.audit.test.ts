import { describe, it, expect } from 'vitest';
import { scanClassIdText } from './classIdTextLib';

/** Sorgenti finti: cosa lo scanner riconosce come controllo di classe su testo e cosa no. `REAL` è l'unico id di classe «vero». */
const REAL = 'uJ5aCzlw34GGdWjp';
const isClassId = (lit: string) => lit === REAL;
const scan = (source: string) => scanClassIdText('utils/x.ts', source, isClassId);
const keys = (source: string) => scan(source).map(f => `${f.kind}:${f.literal}:${f.via}`);

describe('classIdText: riconoscimento', () => {
    it('confronto con una parola: caso «text»; con un id di classe reale: «hardcoded-id»', () => {
        expect(keys(`export const f = (c: C) => c.classId === 'sorcerer';`)).toEqual(['text:sorcerer:compare']);
        expect(keys(`export const f = (c: C) => character.classId !== '${REAL}';`)).toEqual([`hardcoded-id:${REAL}:compare`]);
        expect(keys(`export const f = (c: C) => 'witch' == c?.classId;`)).toEqual(['text:witch:compare']);
    });

    it('.toLowerCase().includes / startsWith sul classId (anche in una variabile) e con il ripiego sull\'id: due casi', () => {
        const src = [
            'export function isX(character: C): boolean {',
            '    const classId = character.classId?.toLowerCase();',
            `    return classId?.includes('psychic') || classId === '${REAL}' || false;`,
            '}',
        ].join('\n');
        expect(keys(src).sort()).toEqual([`hardcoded-id:${REAL}:compare`, 'text:psychic:string-method']);
        expect(keys(`export const g = (classId: string) => classId.startsWith('Oracle');`)).toEqual(['text:Oracle:string-method']);
    });

    it('array di letterali con .includes(classId) e proprietà classIds', () => {
        expect(keys(`export const h = (c: C) => ['bard', 'oracle'].includes(c.classId);`).sort()).toEqual(['text:bard:list-includes', 'text:oracle:list-includes']);
        expect(keys(`export const T = { a: { classIds: ['${REAL}', 'zzz'] } };`).sort()).toEqual([`hardcoded-id:${REAL}:classIds-property`, 'text:zzz:classIds-property']);
    });

    it('NON sono casi: getClassIdByName, nomi risolti dai dati, commenti, classId confrontato con una variabile', () => {
        const src = [
            "// character.classId === 'sorcerer'",
            '/* classId.includes("psychic") */',
            "export const a = (c: C) => !!c.classId && c.classId === getClassIdByName('Monk');",
            "export const b = (c: C) => getClassNameById(c.classId) === 'Bard';",
            "export const d = (c: C) => selectedClass?.name === 'Barbarian';",
            'export const e = (c: C, other: string) => c.classId === other;',
            "export const f = (c: C) => c.className === 'Fighter';",
        ].join('\n');
        expect(scan(src)).toEqual([]);
    });

    it('switch (classId) { case … }: i case sono casi (testo o id)', () => {
        const src = [
            'export function f(character: C) {',
            '    switch (character.classId) {',
            "        case 'bard': return 1;",
            `        case '${REAL}': return 2;`,
            '        default: return 0;',
            '    }',
            '}',
        ].join('\n');
        expect(scan(src).map(f => `${f.kind}:${f.literal}`).sort()).toEqual([`hardcoded-id:${REAL}`, 'text:bard']);
        expect(scan(src).find(f => f.literal === 'bard')?.via).toBe('switch-case');
    });

    it('costante con il valore di una classe confrontata col classId; un letterale id ovunque (mappe, argomenti) è un id a mano', () => {
        const src = [
            `const SWASH_CLASS_ID = '${REAL}';`,
            "const WORD = 'rogue';",
            'export const a = (c: C) => c.classId === SWASH_CLASS_ID;',
            'export const b = (c: C) => WORD !== c.classId;',
            `export const MAP: Record<string, string> = { swashbuckler: '${REAL}' };`,
            "export const OTHER = 'not-a-class-id';",
        ].join('\n');
        const found = scan(src);
        // l'id compare nella dichiarazione, nell'uso (via costante) e nella mappa; la parola solo nell'uso
        expect(found.map(f => `${f.kind}:${f.literal}:${f.scope}`).sort()).toEqual([`hardcoded-id:${REAL}:MAP`, `hardcoded-id:${REAL}:SWASH_CLASS_ID`, `hardcoded-id:${REAL}:a`, 'text:rogue:b']);
        expect(found.find(f => f.literal === 'rogue')?.via).toBe('constant');
    });

    it('className: confrontata con un nome che non è il nome ESATTO di una classe (maiuscole dopo toLowerCase, typo) è un caso; col nome esatto no', () => {
        const names = new Set(['Bard', 'Fighter']);
        const scanNames = (s: string) => scanClassIdText('utils/x.ts', s, isClassId, lit => names.has(lit)).map(f => `${f.kind}:${f.literal}`);
        expect(scanNames("export const f = (className: string) => className === 'Bard' || className !== 'Fighter';")).toEqual([]);
        expect(scanNames("export const f = (className: string) => className.toLowerCase() === 'Bard';")).toEqual(['unknown-name:Bard']); // minuscolo vs maiuscolo: mai uguale
        expect(scanNames("export const f = (className: string) => className.toLowerCase() === 'bard';")).toEqual(['unknown-name:bard']); // 'bard' non è il nome esatto «Bard» del loader: lo slug va dichiarato voluto
        expect(scanNames("export const f = (className: string) => className === 'Wizzard';")).toEqual(['unknown-name:Wizzard']);
        expect(scanNames("export const f = (className: string) => 'bard' === className;")).toEqual(['unknown-name:bard']);
    });

    it('chiave file::ambito::letterale, righe e un solo caso per lo stesso letterale nello stesso ambito', () => {
        const src = [
            'export function isY(c: C) {',
            "    if (c.classId === 'rogue') return true;",
            "    return c.classId === 'rogue';",
            '}',
        ].join('\n');
        const [f] = scan(src);
        expect(f.key).toBe('utils/x.ts::isY::rogue');
        expect(f.lines).toEqual([2, 3]);
        expect(scan(src)).toHaveLength(1);
    });
});
