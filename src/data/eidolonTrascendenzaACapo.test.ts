/** QA n264 (fuori lista C e D): «Trascendenza (17°)» restava nella riga del «Fallimento critico», e l'Eidolon Non Morto in inglese aveva «(Ad)and wake up». */
import { describe, expect, it } from 'vitest';
import { getSpecializationsForClass } from './classSpecializations';
import { getClassFeatureByName } from './classFeatures';
import { getClassIdByName } from './classMetadata';

const eidolons = () => getSpecializationsForClass(getClassIdByName('Summoner')!).flatMap(type => type.options).filter(entry => entry.name.endsWith('Eidolon'));
const eidolon = (name: string) => eidolons().find(entry => entry.name === name)!;
const lines = (text: string) => text.split('\n').map(line => line.trim()).filter(Boolean);
/** Gli Eidolon che hanno un titolo di Trascendenza nella stessa riga di un grado di successo che lo precede */
const attaccate = (text: (entry: ReturnType<typeof eidolons>[number]) => string, riga: RegExp) =>
    eidolons().filter(entry => lines(text(entry)).some(line => riga.test(line))).map(entry => entry.name);

describe('Eidolon: la Trascendenza non resta nel paragrafo di un grado di successo', () => {
    it('in italiano, per nessun Eidolon', () => {
        expect(eidolons().length).toBeGreaterThanOrEqual(15);
        expect(attaccate(entry => entry.descriptionIt!, /^(Successo|Fallimento)( critico)?:.*Trascendenza \(17°\)/)).toEqual([]);
    });

    it('in inglese, per nessun Eidolon', () => {
        expect(attaccate(entry => entry.description, /^(Critical )?(Success|Failure):.*Transcendence \(17th\)/)).toEqual([]);
    });

    it.each(['Demon Eidolon', 'Undead Eidolon'])('%s: la Trascendenza ha la sua riga, in italiano e in inglese', name => {
        expect(lines(eidolon(name).descriptionIt!).at(-1)).toMatch(/^Trascendenza \(17°\) — /);
        expect(lines(eidolon(name).description).at(-1)).toMatch(/^Transcendence \(17th\)—/);
    });
});

describe('Eidolon Non Morto in inglese: il refuso «(Ad)» di Foundry', () => {
    it('non c\'è né nella finestra dell\'Evocatore né nel privilegio di classe', () => {
        for (const text of [eidolon('Undead Eidolon').description, getClassFeatureByName('Undead Eidolon')!.description]) {
            expect(text).toContain('three times your level and wake up');
            expect(text).not.toContain('(Ad)');
        }
    });
});
