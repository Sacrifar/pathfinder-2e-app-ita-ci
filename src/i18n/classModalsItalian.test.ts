import { describe, it, expect } from 'vitest';
import { it as itDict } from './it';
import { en } from './en';

describe('inglese residuo nei modali di classe', () => {
    const dict = itDict as Record<string, string>;
    const necro = Object.entries(dict).filter(([k]) => k.startsWith('necromancer.'));

    it('le chiavi IT del Necromante non contengono i nomi inglesi dei talenti', () => {
        const banned = ['Grave Focus', 'Infuse Void', 'Skeletal Extension', 'Overburdening Spell', 'Overwhelming Harm:', 'Reclaim Power', 'Void Siphon', 'Become as Spirit', 'Thrall', 'Riprendere Potere', ' Harm '];
        for (const [k, v] of necro) for (const b of banned) expect(v, k).not.toContain(b);
    });

    it('le chiavi IT di Necromante ed Evocatore non hanno apostrofi al posto degli accenti né "pool"/"thrall"', () => {
        const scoped = Object.entries(dict).filter(([k]) => k.startsWith('necromancer.') || k.startsWith('summoner.') || k.startsWith('situational.situation.self:effect:'));
        for (const [k, v] of scoped) {
            expect(v, k).not.toMatch(/[aeiou]'(?![a-zA-Z])/i);
            expect(v, k).not.toMatch(/\bpool\b|thrall|\bharm\b|incl\. harm/i);
        }
        expect(dict['necromancer.dirgeSpells']).not.toContain('harm');
        expect(dict['necromancer.masteryAlt']).not.toContain('danni {type}');
    });

    it('il codice del Necromante/Evocatore non ha testi italiani con thrall o apostrofi-accento', async () => {
        const { readFileSync } = await import('node:fs');
        const files = ['src/utils/graveSpellEffects.ts', 'src/utils/necromancerThralls.ts', 'src/components/desktop/SummonerModal.tsx'];
        for (const f of files) {
            const src = readFileSync(f, 'utf8');
            const itStrings = [...src.matchAll(/\bit: ([`'])((?:\\.|(?!\1).)*)\1/g)].map(m => m[2].replace(/\$\{[^}]*\}/g, ''));
            for (const s of itStrings) {
                expect(s, f).not.toMatch(/thrall/i);
                expect(s, f).not.toMatch(/[a-z]\\?'[ .,)]\s*$|[aeiou]\\'(?= |\.|,)/);
            }
        }
        const summoner = readFileSync('src/components/desktop/SummonerModal.tsx', 'utf8');
        expect(summoner).not.toContain('Il pool focus');
        expect(summoner).not.toContain('unico pool di PF');
    });

    it('il senso See Invisibility ha etichetta italiana per il pannello situazionale', () => {
        expect(dict['situational.senseType.see-invisibility']).toBe("Vedere l'Invisibile");
        expect((en as Record<string, string>)['situational.senseType.see-invisibility']).toBe('See Invisibility');
    });
});
