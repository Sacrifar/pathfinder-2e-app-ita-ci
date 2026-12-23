import { describe, it, expect } from 'vitest';
import { localizePrerequisite } from './spellText';
import { getFeats } from '../data/pf2e-loader';
import { FEATS } from '../../scripts/rename-actions-feats-it.mjs';
import { classFeatureNamesIt, getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { PREREQUISITES_FIXED_IT, normalizePrerequisiteKey } from './prerequisiteFixedIt';

/**
 * Lotto T2: i 160 prerequisiti senza resa del lotto T1 (gruppo (c)) con i nomi approvati dall'utente il 2026-11-25 e le frasi decise dal coordinatore.
 * Restano uguali all'inglese solo i nomi propri invariati (Adhyabhau, Ponpoko, Ru-Shi) e «Megavolt» (il nome approvato è identico all'inglese); «magnum opus» è «Capolavoro» (manuali italiani, 2026-12-22).
 */
const loc = (text: string) => localizePrerequisite(text, 'it');

const APPROVED_NAMES: Array<[string, string]> = [
    ['Living Hair', 'Capelli Viventi'], ['blessed armament', 'Armamento Benedetto'], ['blessed shield', 'Scudo Benedetto'], ['Fiendsbane Oath', 'Giuramento Flagello dei Nefandi'],
    ['Predictive Purchase', 'Acquisto Profetico'], ['Startling Appearance', 'Apparizione Sconcertante'], ['Exalt', 'Esaltare'], ['Megavolt', 'Megavolt'],
    ['Stunning fist', 'Pugno Stordente'], ['Wholeness of Body', 'Armonizzare Sé Stessi'], ['Soulsight', 'Vista Animica'], ['Spirit Familiar', 'Famiglio Spirituale'],
    ['Ricochet Stance', 'Posizione da Rimbalzo'], ['Eclectic Sword Training', 'Addestramento Eclettico con la Spada'], ['Efficient Alchemy', 'Alchimia Efficiente'],
    ['Hatchling Flight', 'Volo del Cucciolo'], ['Consults the Spirits', 'Consulta gli Spiriti'], ['Embodiment of Balance or Cleric', "Incarnazione dell'Equilibrio o Chierico"],
    ['hero-god accomplishment', "impresa dell'eroe-dio"], ['mortal weakness', 'debolezza mortale'], ['mortal weakness or personal antithesis', 'debolezza mortale o antitesi personale'],
    ['initial modification', 'modifica iniziale'],
    // correzione dell'utente 2026-11-25 (lotto N2): initial deed = «gesta iniziale», come i deed del Pistolero (non «impresa iniziale»)
    ['initial deed that allows you to Interact to draw a weapon', "gesta iniziale che ti permette di Interagire per estrarre un'arma"], ['liturgist practice, at least one animist stance', "pratica del liturgista, almeno una posizione dell'animista"],
    ['curriculum spells', 'incantesimi del curriculum'], ['ki spells', 'incantesimi ki'], ['one or more Diacritic runes', 'una o più rune Diacritiche'],
    ['Rivethun Practitioner', 'Praticante Rivethun'], ['seneschal witch', 'fattucchiere siniscalco'], ['Hellknight Signifer Dedication', 'Dedizione Signifer dei Cavalieri Infernali'],
    ["Demagogue's Calling or Thespian's Calling", "Vocazione del Demagogo o Vocazione dell'Attore"], ["Handler's Calling", 'Vocazione del Domatore'],
    ['Celebrity Archetype', 'archetipo Celebrità'], ['Celebrity or Dandy', 'Celebrità o Damerino'], ['Ruffian Rogue', 'Canaglia (Picchiatore)'],
    ['Angelkin, Lawbringer, Musetouched, or another lineage feat associated with celestials', 'Angelico, Tesmoforo, Prescelto dalle Muse o un altro talento di retaggio associato ai celestiali'],
    ['Grimspawn, Pitborn, Hellspawn, or another lineage feat associated with fiends', "Progenie Tetra, Figlio della Fossa, Progenie Infernale o un altro talento di retaggio associato ai nefandi"],
    ['of verse unbroken or peerless under heaven', 'di versi ininterrotti o impareggiabile sotto il cielo'], ['whose cry is thunder or dancer in the seasons', 'il cui grido è tuono o danzatore delle stagioni'],
    ['born of the bones of the earth or restless as the tide', 'nato dalle ossa della terra o inquieto come la marea'], ["plunderer of the hive's riches", "saccheggiatore delle ricchezze dell'alveare"],
    ["trespasser in death's realm", 'intruso nel regno della morte'], ['alignment permitted by the chosen deity', 'allineamento permesso dalla divinità scelta'],
    ['animal feature warden spell', 'incantesimo del Custode Aspetto Animalesco'],
];

describe('prerequisiti T2: nomi e frasi approvati', () => {
    it.each(APPROVED_NAMES)('%s', (en, itText) => {
        expect(loc(en)).toBe(itText);
    });
    it('le frasi in seconda persona hanno la maiuscola e il punto (come L3)', () => {
        expect(loc('You have been petrified by an enemy')).toBe('Sei stato Pietrificato da un nemico.');
        expect(loc('You died and were animated as a husk zombie.')).toBe('Sei morto e sei stato animato come zombie guscio.');
        expect(loc('You follow the Laws of Mortality')).toBe('Segui le Leggi della Mortalità.');
        expect(loc('You must have a signature trick')).toBe('Devi avere un trucco distintivo.');
        expect(loc('you own a beast gun and have slain the type of creature associated with your beast gun in a fair hunt')).toBe("Possiedi un'arma da fuoco bestiale e hai ucciso il tipo di creatura associato alla tua arma da fuoco bestiale in una caccia leale.");
        expect(loc('you have a united companion with a specialization')).toBe('Hai un compagno unito con una specializzazione.');
        expect(loc("You've been brought to 0 Hit Points by an enemy that has the fire trait or an enemy's ability that has the fire trait")).toBe("Sei stato portato a 0 Punti Ferita da un nemico con il tratto fuoco o dall'abilità di un nemico con il tratto fuoco.");
    });
    it('ogni voce della tabella fissa resta una frase italiana non vuota e diversa dall\'inglese (salvo i nomi identici)', () => {
        const SAME = new Set(['megavolt']);
        for (const [key, itText] of Object.entries(PREREQUISITES_FIXED_IT)) {
            expect(itText.length, key).toBeGreaterThan(3);
            if (!SAME.has(key)) expect(itText.toLowerCase(), key).not.toBe(key);
            expect(normalizePrerequisiteKey(key), key).toBe(key);
        }
    });
});

describe('prerequisiti T2: il nome del prerequisito coincide con il nome mostrato dall\'app (checklist 15)', () => {
    const featIt = (en: string) => getFeats().filter(f => f.name.startsWith(`${en} (`)).map(f => f.nameIt ?? '');
    it('talenti con il nome qualificato dalla classe: «Nome (Classe)» parte dalla resa del prerequisito', () => {
        for (const [en, prefix] of [
            ['Predictive Purchase', 'Acquisto Profetico'], ['Startling Appearance', 'Apparizione Sconcertante'], ['Soulsight', 'Vista Animica'],
            ['Spirit Familiar', 'Famiglio Spirituale'], ['Ricochet Stance', 'Posizione da Rimbalzo'], ['Efficient Alchemy', 'Alchimia Efficiente'],
        ] as const) {
            expect(loc(en), en).toBe(prefix);
            const names = featIt(en);
            expect(names.length, `${en}: talenti con il nome qualificato`).toBeGreaterThan(0);
            for (const n of names) expect(n.startsWith(prefix), `${en} → ${n}`).toBe(true);
        }
    });
    it('privilegi di classe (Vocazioni, Armamento / Scudo Benedetto, Rapidità Benedetta)', () => {
        for (const [en, itText] of [
            ["Handler's Calling", 'Vocazione del Domatore'], ["Demagogue's Calling", 'Vocazione del Demagogo'], ["Thespian's Calling", "Vocazione dell'Attore"],
            ['Blessed Armament', 'Armamento Benedetto'], ['Blessed Shield', 'Scudo Benedetto'], ['Blessed Swiftness', 'Rapidità Benedetta'],
        ] as const) {
            expect(getClassFeatureNameIt(en), en).toBe(itText);
            expect(loc(en.toLowerCase().startsWith('blessed') ? en.toLowerCase() : en), en).toBe(itText);
        }
    });
    it('Celebrità e Damerino sono i nomi delle Dedizioni già tradotte', () => {
        const dedications = getFeats().filter(f => /^(Celebrity|Dandy) Dedication$/.test(f.name)).map(f => f.nameIt ?? '');
        expect(dedications.join(' ')).toMatch(/Celebrità/);
        expect(dedications.join(' ')).toMatch(/Damerino/);
        expect(loc('Celebrity or Dandy')).toBe('Celebrità o Damerino');
    });
});

describe('Pitborn (manuali italiani, utente 2026-12-22)', () => {
    it('Pitborn = «Figlio della Fossa» nel nome del lignaggio e nei prerequisiti; Hellspawn e Grimspawn come nei manuali', () => {
        const feats = getFeats();
        expect(feats.find(f => f.name === 'Pitborn')?.nameIt).toBe('Figlio della Fossa');
        expect(feats.find(f => f.name === 'Hellspawn')?.nameIt).toBe('Progenie Infernale');
        expect(feats.find(f => f.name === 'Grimspawn')?.nameIt).toBe('Progenie Tetra');
        expect(loc('Grimspawn, Pitborn, or Hellspawn, or another lineage feat associated with fiends or the Maelstrom')).toContain('Figlio della Fossa');
        expect(loc('Grimspawn, Pitborn, or Hellspawn, or another lineage feat associated with fiends or the Maelstrom')).not.toContain('Pozzo');
    });
});

describe('prerequisiti T2: termini già presenti nell\'app (revisione di #273)', () => {
    it('Squarciare e Calpestare come nel glossario (Rend / Trample), non Lacerare / Travolgere', () => {
        expect(loc('you have seen a creature use Rend or have identified a creature that has Rend in combat')).toBe('Hai visto una creatura usare Squarciare o hai identificato in combattimento una creatura con Squarciare.');
        expect(loc('you have seen a creature use Trample or have identified a creature with Trample in combat')).toBe('Hai visto una creatura usare Calpestare o hai identificato in combattimento una creatura con Calpestare.');
    });
    it('nomi che i dati hanno già: Ali di Drago, Soffio di Drago, Lanciabombe, Mutaforme Melmoso, Spasimi di Morte, spinta / sgambetto, Sorgente Dannosa', () => {
        expect(loc('dragon wings sorcerer bloodline spell')).toBe('incantesimo della linea di sangue da stregone Ali di Drago');
        expect(loc('dragon breath sorcerer bloodline spell')).toBe('incantesimo della linea di sangue da stregone Soffio di Drago');
        expect(loc("Bomber's field discovery, Directional Bombs, or Expanded Splash")).toBe('scoperta di campo del Lanciabombe, Bombe Direzionali o Spargimento Esteso');
        expect(loc('at least two other class feats from the Oozemorph archetype')).toBe("almeno altri due talenti di classe dell'archetipo del Mutaforme Melmoso");
        expect(loc('you have encountered a creature who has kept fighting or dealt damage after being reduced to 0 Hit Points (such as via death throes or Ferocity) or have identified a creature with such an ability in combat')).toContain('gli Spasimi di Morte');
        expect(loc('Your eidolon has an unarmed attack with the shove or trip trait')).toBe("Il tuo eidolon ha un attacco senz'armi con il tratto spingere o sbilanciare.");
        expect(loc('cleric with a negative font, oracle of bones, or necromancer wizard')).toBe('chierico con la Sorgente Dannosa, oracolo delle ossa o mago necromante');
    });
});

describe('prerequisiti T2: lista chiusa', () => {
    it('restano uguali all\'inglese solo i nomi propri invariati e Megavolt', () => {
        const left = new Map<string, number>();
        for (const f of getFeats()) for (const p of f.prerequisites ?? []) {
            const t = p.trim();
            if (t && /[a-z]{3}/i.test(t) && loc(t) === t) left.set(t, (left.get(t) ?? 0) + 1);
        }
        expect([...left.keys()].sort()).toEqual(['Adhyabhau', 'Megavolt', 'Ponpoko', 'Ru-Shi']);
    });
});

describe('prerequisiti che sono il nome di un talento o di un privilegio', () => {
    const key = (text: string) => normalizePrerequisiteKey(text);
    const prerequisites = () => [...new Set(getFeats().flatMap(f => f.prerequisites ?? []).map(p => p.trim()).filter(Boolean))];

    it('hanno il nome che mostra l\'app («magnum opus» era rimasto in inglese dopo il cambio dei nomi)', () => {
        const names = new Map<string, Set<string>>();
        const add = (en: string, it?: string) => { if (it) names.set(key(en), (names.get(key(en)) ?? new Set()).add(it.toLowerCase())); };
        for (const f of getFeats()) add(f.name, f.nameIt);
        for (const [en, it] of Object.entries(classFeatureNamesIt)) add(en, it);
        const wrong: string[] = [];
        let checked = 0;
        for (const p of prerequisites()) {
            const expected = names.get(key(p));
            if (!expected) continue;
            checked++;
            // «Vendicatore (Ladro)», «Giustiziere (Cacciatore)»: la classe fra parentesi è un'aggiunta voluta
            const shown = loc(p).toLowerCase();
            if (!expected.has(shown) && !expected.has(shown.replace(/ \([^)]*\)$/, ''))) wrong.push(`${p} → «${loc(p)}», nell'app «${[...expected].join('» / «')}»`);
        }
        expect(checked).toBeGreaterThan(300);
        expect(wrong).toEqual([]);
        expect(loc('magnum opus')).toBe('Capolavoro');
    });

    it('i nomi cambiati con i manuali italiani valgono anche dentro le frasi', () => {
        const wrong: string[] = [];
        for (const p of prerequisites()) {
            for (const [en, [name]] of Object.entries(FEATS)) {
                const i = p.toLowerCase().indexOf(en.toLowerCase());
                if (i < 0 || /[a-z]/i.test(p[i - 1] ?? '') || /[a-z]/i.test(p[i + en.length] ?? '')) continue;
                if (!loc(p).toLowerCase().includes(name.toLowerCase())) wrong.push(`${p} → «${loc(p)}», manca «${name}»`);
            }
        }
        expect(wrong).toEqual([]);
    });
});
