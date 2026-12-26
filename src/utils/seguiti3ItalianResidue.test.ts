import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { it as itDict } from '../i18n/it';
import { en } from '../i18n/en';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../data/classSpecializationDescriptionsIt';
import { WEAPON_CRIT_SPEC } from '../data/weaponCriticalSpecialization';
import { EXEMPLAR_IKONS } from './exemplarIkons';
import { EXEMPLAR_EPITHETS } from './exemplarEpithets';

const itD = itDict as Record<string, string>;
const enD = en as Record<string, string>;
const tIt = (k: string) => itD[k] ?? k;

/** Text of a stored Italian value without the Foundry links (`@UUID[Compendium...Item.Enthrall]`, whose target is the English id). */
const visible = (s: string) => s.replace(/@UUID\[[^\]]*\]/g, '');

describe('testi italiani residui (Seguiti 3, C)', () => {
    it('Counterclockwork Focus: il select delle scelte giornaliere dice "Oricalco" e "Adamantio"', () => {
        expect(resolveAtomEntityName('choice', 'orichalcum', 'it', tIt)).toBe('Oricalco');
        expect(resolveAtomEntityName('choice', 'adamantine', 'it', tIt)).toBe('Adamantio');
        expect(itD['situational.pickOption.orichalcum']).toBe('Oricalco');
        expect(enD['situational.pickOption.orichalcum']).toBe('Orichalcum');
        expect(enD['situational.pickOption.adamantine']).toBe('Adamantine');
    });

    it('la descrizione degli eidolon dice "primeva" come il resto del modale Evocatore', () => {
        const summoner = Object.entries(FOUNDRY_SPEC_DESCRIPTIONS_IT).filter(([k]) => k.startsWith('Summoner/'));
        expect(summoner.length).toBeGreaterThan(10);
        for (const [k, v] of summoner) expect(v, k).not.toMatch(/Tradizione: primordiale/);
        expect(FOUNDRY_SPEC_DESCRIPTIONS_IT['Summoner/Beast Eidolon']).toContain('Tradizione: primeva');
    });

    it('il modale Evocatore dice "un\'unica riserva", non "un unica"', () => {
        expect(readFileSync('src/components/desktop/SummonerModal.tsx', 'utf8')).not.toContain('un unica');
    });

    // Lotto 3b (2026-12-23): il nome della wiki vince su «primordiale», che resta solo dove l'inglese dice primordial o primeval
    it('la tradizione primal si dice "primeva" ovunque: "primordial*" solo nella prosa e nei nomi che traducono primordial o primeval', async () => {
        const { readdirSync } = await import('node:fs');
        const files = [
            ...['actions', 'backgrounds', 'equipment-combat'].map(n => `src/data/i18n/${n}.it.json`),
            ...readdirSync('src/data/classFeatureDescriptionsIt').filter(f => f.endsWith('.ts')).map(f => `src/data/classFeatureDescriptionsIt/${f}`),
            'src/data/classFeatureNamesIt.ts', 'src/data/classSpecializationDescriptionsIt.ts', 'src/i18n/it.ts', 'src/components/desktop/SorcererModal.tsx',
        ];
        for (const f of files) expect(readFileSync(f, 'utf8').replace(/Elementale Primordiale/g, ''), f).not.toMatch(/primordial[ei]/i);
        // Lotto 5 (2026-12-23): «Ruggito Primordiale» (Gorget of the Primal Roar) è il nome della wiki, l'unico in cui primal = primordiale
        const prose = /[Vv]ischio [Pp]rimordiale|Ululato Primordiale|Ruggito Primordiale|Fiamma Primordiale|tempi primordiali|forza primordiale|dualità primordiale|impulso primordiale|stirpe, primordiale|guardiani selvaggi primordiali|[Pp]ersico primordiale|forze primordiali|forte primordiale/g;
        for (const n of ['equipment', 'feats', 'spells']) expect(readFileSync(`src/data/i18n/${n}.it.json`, 'utf8').replace(prose, ''), n).not.toMatch(/primordial[ei]/i);
        expect(itD['druid.aegis.title']).toBe('Egida Primeva');
    });

    // glossarioVietati legge solo i JSON e it.ts: le stesse parole sono rimaste nei testi scritti nel codice (revisione del lotto 3b)
    it('le parole di prima del lotto 3b non restano nei testi italiani scritti nel codice; «splash» non è mai «ad area»', async () => {
        const { readdirSync } = await import('node:fs');
        const { terms } = JSON.parse(readFileSync('src/i18n/glossario-vietati.json', 'utf8')) as { terms: { id: string; pattern: string }[] };
        const rimaste = new RegExp(terms.find(r => r.id === 'tratti-parole-rimaste')!.pattern, 'iu');
        const files = [
            ...readdirSync('src/data/classFeatureDescriptionsIt').filter(f => f.endsWith('.ts')).map(f => `src/data/classFeatureDescriptionsIt/${f}`),
            'src/data/ancestryDescriptionsIt.ts', 'src/data/classSpecializationDescriptionsIt.ts', 'src/data/translations.ts', 'src/data/classFeatureNamesIt.ts',
        ];
        for (const f of files) expect(rimaste.exec(readFileSync(f, 'utf8'))?.[0], f).toBeUndefined();
        const coppie = [
            ...Object.values(WEAPON_CRIT_SPEC),
            ...EXEMPLAR_IKONS.map(i => ({ en: i.immanence, it: i.immanenceIt })),
            ...EXEMPLAR_EPITHETS.map(e => ({ en: e.description, it: e.descriptionIt })),
        ].filter(c => /splash/.test(c.en));
        expect(coppie.length).toBeGreaterThanOrEqual(4);
        for (const c of coppie) {
            expect(c.it).toContain('da spargimento');
            expect(c.it).not.toMatch(/dann[oi][^.]* ad area/);
        }
    });

    it('la tradizione primal non si dice «primale/primali» (testi IT, dati scritti a mano)', async () => {
        const { readdirSync } = await import('node:fs');
        const files = [
            ...readdirSync('src/data/i18n', { recursive: true }).map(String).filter(f => f.endsWith('.json')).map(f => `src/data/i18n/${f}`),
            ...readdirSync('src/data/classFeatureDescriptionsIt').filter(f => f.endsWith('.ts')).map(f => `src/data/classFeatureDescriptionsIt/${f}`),
            'src/data/ancestryDescriptionsIt.ts', 'src/data/classSpecializationDescriptionsIt.ts', 'src/data/translations.ts',
            'src/data/eidolonTemplates.ts', 'src/utils/druidGaps.ts', 'src/i18n/it.ts',
        ];
        for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\bprimal[ei]\b/i);
    });

    // Creature: dove l'inglese dice «primal», «primordial*» è ammesso solo per quante volte lo stesso testo dice «primordial» o «primeval».
    // I nomi delle creature non cambiano (utente 2026-12-23): Bandersnatch Primordiale, Mantide Primordiale.
    it('nei testi IT delle creature "primordial*" non traduce mai "primal"', async () => {
        const { readdirSync } = await import('node:fs');
        const bad: string[] = [];
        const check = (where: string, itText: string, enText: string) => {
            if (!/primal/i.test(enText) || /^creature-names|^creatures-summon\.json\//.test(where)) return;
            const found = itText.match(/primordial/gi)?.length ?? 0;
            if (found > (enText.match(/primordial|primeval/gi)?.length ?? 0)) bad.push(where);
        };
        const walk = (o: unknown, where: string, key: string) => {
            if (typeof o === 'string') return check(where, o, key);
            if (!o || typeof o !== 'object') return;
            const entry = o as { it?: unknown; en?: unknown };
            if (typeof entry.it === 'string' && typeof entry.en === 'string') return check(where, entry.it, entry.en);
            for (const [k, v] of Object.entries(o)) walk(v, `${where}/${k}`, k);
        };
        const files = readdirSync('src/data/i18n', { recursive: true }).map(String).filter(f => f.startsWith('creature') && f.endsWith('.json'));
        expect(files.length).toBeGreaterThan(100);
        for (const f of files) walk(JSON.parse(readFileSync(`src/data/i18n/${f}`, 'utf8')), f, '');
        expect(bad).toEqual([]);
    });

    it('le quattro scuole della Perfezione hanno un solo nome, coerente con gli incantesimi', () => {
        const feats = readFileSync('src/data/i18n/feats.it.json', 'utf8').replace('Casa del Ferro che Non si Piega', '');
        for (const old of ['Fiamma Inesaus', 'Fiamma Che Non Batte', 'Fiamma Senza Battito', 'Onde Infrangibili', 'Vento Che Si Dispiega', 'Vento che si Dispiega', 'Ferro Che Non Si Piega', 'Ferro che non si Piega', 'Ferro Inflessibile', 'Ferro Incontorto'])
            expect(feats, old).not.toContain(old);
        const spells = JSON.parse(readFileSync('src/data/i18n/spells.it.json', 'utf8')) as { names: Record<string, string> };
        expect(spells.names['Unblinking Flame Aura']).toContain('Fiamma Vigile');
        expect(spells.names['Unbreaking Wave Vapor']).toContain('Onda Indomita');
        expect(spells.names['Unfolding Wind Buffet']).toContain('Vento Dispiegato');
        expect(spells.names['Untwisting Iron Roots']).toContain('Ferro Dipanato');
        const perfectionLines = feats.split('\n').filter(l => l.includes('Unblinking Flame') && l.includes('Scuola della Perfezione'));
        expect(perfectionLines.length).toBeGreaterThanOrEqual(3);
        for (const l of perfectionLines) for (const ok of ['per Fiamma Vigile', 'per Onde Indomite', 'per Vento Dispiegato', 'per Ferro Dipanato']) expect(l, ok).toContain(ok);
    });

    it('negli incantesimi del Necromante (testo inglese "thrall") non resta "servitore": si dice schiavo', () => {
        const spells = JSON.parse(readFileSync('src/data/i18n/spells.it.json', 'utf8')) as { descriptions: Record<string, string> };
        const ids = ['1JaRoJvlf8EPvnnD', 'NWDTNTpfPEc821pu', 'fgmxDC2PH2TEYGKG', 'lbQCmM0e89Y4ou7F', 'cg1l2AxBenLU6JFE', 'NjSzfuDu5i4rUR3a', 'qy5NVKy2A3LwNleW',
            '77Zvk75oywQ7MBVV', 'yXZMG66ROw3TjRRo', 'jtACJQc6n9ZaG9kA', 'ziujByCygD3MO2CK', '2isMyTRtpZy0Xinj', 'ecXhGEAX3PYd6FqK', 'yZpWaJzm7kUjKvlQ',
            'L13n9NKvfGLApse1', 'Q6cvsLytYffpeN3g', 'jtvMJEkiads8a4zj', '34d5j4TJFMwz4b8f'];
        let checked = 0;
        for (const id of ids) {
            const text = spells.descriptions[id];
            if (text === undefined) continue;
            checked++;
            // «il tratto servitore» è minion (lotto 3b)
            expect(text.replace(/tratto servitore/g, ''), id).not.toMatch(/servitor[ie]/i);
        }
        expect(checked).toBeGreaterThan(14);
        expect(spells.descriptions['2isMyTRtpZy0Xinj']).toContain('{Carica dello Schiavo}');
    });

    it('nessun "thrall" nelle stringhe italiane visibili (si dice schiavo/schiavi)', () => {
        for (const [k, v] of Object.entries(itD)) expect(visible(v), k).not.toMatch(/\bthralls?\b/i);
        for (const name of ['actions', 'equipment', 'equipment-combat', 'feats', 'spells']) {
            const json = JSON.parse(readFileSync(`src/data/i18n/${name}.it.json`, 'utf8')) as Record<string, unknown>;
            const walk = (o: unknown, path: string) => {
                if (typeof o === 'string') expect(visible(o), `${name}:${path}`).not.toMatch(/\bthralls?\b/i);
                else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, `${path}/${k}`);
            };
            walk(json, '');
        }
        expect(visible(readFileSync('src/data/classFeatureDescriptionsIt/necromancer.ts', 'utf8'))).not.toMatch(/\bthralls?\b/i);
    });
});
