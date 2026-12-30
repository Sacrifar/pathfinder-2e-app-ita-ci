/**
 * Che cosa danno stirpe, retaggio, background e talenti di stirpe dei PG vari (banco/vari.ts), letto dalle descrizioni e scritto a mano, una
 * voce per fonte. PF, Velocità, taglia e visione della stirpe vengono dal suo JSON grezzo. Una fonte senza voce lancia: un'origine nuova
 * non può passare senza attesi. L'app non entra qui: la scheda la legge strati/origine.ts.
 */
import { ABILITA } from './abilita';
import { grezzo, grezzoPerId } from './datiGrezzi';

type Passo = 'land' | 'climb' | 'swim' | 'fly';
export interface ColpoNaturale { nome: string; danno: string; tratti: string[]; aDistanza?: true; agile?: true }
export interface Innato { nome: string; tradizione: string; alGiorno: number | 'a volontà'; rango?: number }
/**
 * Un bonus che vale solo in un caso: su che cosa, quanto, e gli atomi che lo descrivono. `grado`: cambia l'esito invece del numero;
 * `dadi`: danno persistente sul critico; `formula`: il numero dipende dall'arma del Colpo
 */
export interface Caso { su: string[]; bonus?: number; grado?: string; dadi?: string; formula?: string; se: string[] }
/** Quanto cambiano le misure della scheda e quali casi si aggiungono con una spunta o con delle condizioni */
export interface Spunta { misure?: Record<string, number | string>; casi?: Caso[]; condizioni?: Record<string, number> }

interface Fatti {
    pf?: (livello: number) => number;
    /** Si somma alla Velocità della stirpe (`land`) o dà un movimento nuovo */
    passo?: Partial<Record<Passo, number>>;
    sensi?: string[];
    resistenze?: Record<string, (livello: number) => number>;
    colpi?: ColpoNaturale[];
    innati?: Innato[];
    /** Azioni e talenti che la scheda deve elencare */
    azioni?: string[];
    talenti?: string[];
    oggetti?: string[];
    iniziativa?: number;
    /** Il bonus vale per ogni iniziativa, non solo per quella con Percezione */
    ogniIniziativa?: true;
    recupero?: number;
    casi?: Caso[];
    /** Per nome della spunta del pannello, o un nome qualsiasi se ci sono `condizioni`. `taglia` è la taglia nuova */
    spunte?: Record<string, Spunta>;
    /** Armi del tratto o scelte: `martial` vale come `simple`, `advanced` come `martial` */
    familiare?: { tratto?: string; armi?: string[] };
    /** Armi in cui non si è addestrati: il grado che si ha, o il livello come bonus di competenza se il grado resta 0 */
    nonAddestrate?: { grado: number; bonus?: number };
    /** CD della prova semplice contro il sanguinamento, e con un aiuto adatto */
    sanguinamento?: [number, number];
    /** Il corpo non ha pugni: l'attacco animale li sostituisce */
    senzaPugno?: true;
    /** Il +1 al danno persistente da fuoco e il bonus agli incantesimi di fuoco (Burn It!) */
    fuoco?: true;
    /** Una parte della descrizione che la scheda non può mostrare con un numero, e perché */
    soloTesto?: string;
}
interface Contesto { livello: number; scelte: Record<string, string>; possiede: (slug: string) => boolean; des: boolean; crepuscolare: boolean }

const meta = (l: number) => Math.max(1, Math.floor(l / 2));
const cane = (casi: Caso[]): Fatti => ({ casi });
const SAGGI = ['all-saves'];

/** Animal Attack (Howl of the Wild): la tabella del testo */
const ATTACCHI: Record<string, Omit<ColpoNaturale, 'nome'>> = {
    antler: { danno: '1d6 piercing', tratti: ['Finesse', 'Unarmed'] }, beak: { danno: '1d6 piercing', tratti: ['Finesse', 'Unarmed'] },
    claw: { danno: '1d4 slashing', tratti: ['Agile', 'Finesse', 'Unarmed'], agile: true }, jaws: { danno: '1d6 piercing', tratti: ['Finesse', 'Unarmed'] },
    tail: { danno: '1d6 bludgeoning', tratti: ['Finesse', 'Trip', 'Unarmed'] },
};
const PF_TAGLIA: Record<string, number> = { tiny: 6, small: 6, medium: 8, large: 10 };
const SENSI: Record<string, string> = {
    darkvision: 'Darkvision', 'low-light-vision': 'Low-Light Vision', scent: 'Scent (imprecise) 30 ft',
    tremorsense: 'Tremorsense (imprecise) 30 ft', echolocation: 'Echolocation (precise) 10 ft',
};

/** Goffo 1 di Enlarge, che la forma ibrida di Dire Form dà: tiri e CD basati su Destrezza (PC p. 442) */
const GOFFO: Record<string, number> = { ac: -1, reflex: -1, 'skills/acrobatics': -1, 'skills/stealth': -1, 'skills/thievery': -1 };

/** Una voce per fonte: `ancestry-`, `heritage-`, `background-` o il solo slug del talento. */
export const FATTI: Record<string, (c: Contesto) => Fatti> = {
    'ancestry-leshy': () => ({}), 'ancestry-orc': () => ({}), 'ancestry-goblin': () => ({}), 'ancestry-elf': () => ({}), 'ancestry-gnome': () => ({}),
    // PC p. 43: «You get one clan dagger for free»; chi ha Clan Pistol riceve quella al suo posto
    'ancestry-dwarf': c => ({ oggetti: c.possiede('clan-pistol') ? [] : ['Clan Dagger'] }),
    'ancestry-human': () => ({}),
    'ancestry-tanuki': () => ({ azioni: ['Change Shape'] }),
    // Animal Attack: «a special unarmed attack instead of the fist unarmed attack humanoids typically gain»
    'ancestry-awakened-animal': () => ({ senzaPugno: true, soloTesto: 'parlare con gli animali della propria specie' }),

    'heritage-aiuvarin': () => ({ sensi: [SENSI['low-light-vision']] }),
    'heritage-strong-blooded-dwarf': () => ({ resistenze: { Poison: meta }, soloTesto: 'gli stadi del veleno in meno: la scheda non tiene le afflizioni' }),
    'heritage-battle-ready-orc': () => ({ talenti: ['Intimidating Glare'] }),
    // Le Fauci ci sono solo in forma ibrida: le giudica la spunta di Dire Form
    'heritage-beastkin': () => ({ azioni: ['Change Shape'] }),
    // «When you roll a success on a Fortitude save affected by this bonus»: il grado vale solo per Tempra
    'heritage-irongut-goblin': () => cane([
        { su: SAGGI, bonus: 2, se: ['inflicts:sickened', 'item:trait:ingested', 'item:type:affliction'] },
        { su: ['fortitude'], grado: 'success>to-critical-success', se: ['inflicts:sickened', 'item:trait:ingested', 'item:type:affliction'] },
    ]),
    'heritage-seer-elf': () => ({
        innati: [{ nome: 'Detect Magic', tradizione: 'arcane', alGiorno: 'a volontà' }],
        casi: [{ su: ['skill-*'], bonus: 1, se: ['action:decipher-writing', 'action:identify-magic'] }],
    }),
    'heritage-sensate-gnome': () => ({ sensi: [SENSI.scent], casi: [{ su: ['perception'], bonus: 2, se: ['action:seek', 'target:within:30'] }] }),
    'heritage-swimming-animal': c => {
        const nome = c.scelte.animalAttack, attacco = ATTACCHI[nome];
        if (!attacco) throw new Error('attacco animale senza attesi: ' + nome);
        return { passo: c.scelte.swimmingAnimal === 'aquatic' ? { swim: 30 } : { swim: 20, land: 15 },
            colpi: [{ nome: nome[0].toUpperCase() + nome.slice(1), ...attacco }] };
    },

    'background-animal-whisperer': () => ({ talenti: ['Train Animal'] }),
    'background-acolyte': () => ({ talenti: ['Student of the Canon'] }),
    'background-artisan': () => ({ talenti: ['Specialty Crafting'] }),
    'background-artist': () => ({ talenti: ['Specialty Crafting'] }),
    'background-acrobat': () => ({ talenti: ['Steady Balance'] }),
    'background-martial-disciple': c => ({ talenti: [c.scelte.skill?.toLowerCase() === 'acrobatics' ? 'Cat Fall' : 'Quick Jump'] }),
    'background-curse-marked': () => cane([
        { su: SAGGI, bonus: 2, se: ['item:trait:curse'] },
        { su: ['skill-*'], bonus: 2, se: ['disable-hazard', 'item:trait:curse', 'origin:trait:curse'] },
    ]),
    'background-student-of-archery': c => ({ talenti: ['Terrain Stalker'], familiare: { armi: [c.scelte.weapon] } }),

    // Leshy, Aiuvarin
    seedpod: () => ({ colpi: [{ nome: 'Seedpod', danno: '1d4 bludgeoning', tratti: ['Manipulate', 'Unarmed'], aDistanza: true }] }),
    'grasping-reach': () => ({ azioni: ['Grasping Reach'], soloTesto: 'serve un’arma a due mani: il PG non ne porta' }),
    'thorned-seedpod': () => cane([{ su: ['slug-seedpod-damage'], dadi: '1d4 piercing', se: [] }]),
    'anchoring-roots': () => ({ talenti: ['Steady Balance'], azioni: ['Anchor'] }),
    'solar-rejuvenation': () => ({ soloTesto: 'PF curati dopo 10 minuti al sole' }),
    'steady-balance': () => cane([{ su: ['skill-acrobatics'], grado: 'success>one-degree-better', se: ['action:balance'] }]),
    // Nano
    'rock-runner': () => cane([{ su: ['skill-acrobatics'], grado: 'success>one-degree-better', se: ['action:balance', 'terrain:earth', 'terrain:stone'] }]),
    'sheltering-slab': () => ({ soloTesto: 'a terra accanto a un muro di pietra verticale alto almeno quanto te, il fiancheggiamento non ti rende colto alla sprovvista' }),
    'clan-pistol': () => ({ oggetti: ['Clan Pistol'], casi: [{ su: ['skill-diplomacy'], bonus: 1, se: ['action:gather-information', 'action:make-an-impression', 'dongun-ally'] }] }),
    'mountains-stoutness': c => ({ pf: l => l, recupero: c.possiede('toughness') ? -4 : -1 }),
    'blast-resistance': () => ({ resistenze: { Fire: () => 3, Sonic: () => 3 } }),
    'heroes-call': () => ({ innati: [{ nome: 'Heroism', tradizione: 'occult', alGiorno: 1, rango: 3 }], soloTesto: 'PF temporanei pari al doppio del livello se lanciato a metà PF o meno' }),
    // Orco
    'iron-fists': () => ({ colpi: [{ nome: 'Fist', danno: '1d4 bludgeoning', tratti: ['Agile', 'Finesse', 'Shove', 'Unarmed'], agile: true }] }),
    'orc-ferocity': () => ({ azioni: ['Orc Ferocity'] }),
    'bloody-blows': () => cane([{ su: ['unarmed-damage'], dadi: '1d4 bleed', se: ['not:nonlethal'] }]),
    'scar-thick-skin': () => ({ sanguinamento: [10, 5] }),
    // Il doppio di Ferito + Condannato, al massimo +8
    'lifebloods-call': () => ({ spunte: Object.fromEntries(([[1, 0], [1, 1], [2, 1], [2, 2]] as const).map(([wounded, doomed]) => [`Ferito ${wounded} e Condannato ${doomed}`,
        { condizioni: { wounded, doomed }, casi: [{ su: ['damage'], bonus: 2 * (wounded + doomed), se: ['item:melee'] }] }])) }),
    'athletic-might': () => cane([{ su: ['skill-athletics'], grado: 'success>one-degree-better', se: ['action:climb', 'action:swim'] }]),
    'intimidating-glare': () => ({}),
    // Tanuki, Beastkin
    // «You must have low-light vision before you can gain darkvision with this feat»
    'animal-senses': c => ({ sensi: c.scelte.animalSenses === 'darkvision' && !c.crepuscolare ? [] : [SENSI[c.scelte.animalSenses]] }),
    'animalistic-resistance': () => cane([{ su: SAGGI, bonus: 2, se: ['item:trait:disease', 'item:trait:poison'] }]),
    'animal-magic': () => ({ innati: ['Animal Messenger', 'Calm', 'Speak with Animals'].map(nome => ({ nome, tradizione: 'primal', alGiorno: 1, rango: 2 })) }),
    'dire-form': c => ({ spunte: { 'change-shape:natural-hybrid': {
        // Ingrandire (PC p. 329): +2 di stato sul Colpo già presente, senza un'altra spunta.
        misure: { ...GOFFO, ...c.des ? { classDC: -1 } : {}, taglia: 'Large', 'colpo/Jaws': '1d4 piercing', dannoPugno: 2 },
    } } }),
    'animal-swiftness': c => ({ passo: { land: c.scelte.animalSwiftness === 'land' ? 10 : 5 } }),
    // Goblin
    'goblin-weapon-familiarity': () => ({ familiare: { tratto: 'goblin' } }),
    // Un quarto del livello dell'oggetto alchemico, almeno 1
    'burn-it': () => ({ fuoco: true, casi: [{ su: ['damage'], formula: 'max(floor(@weapon.level/4), 1)', se: ['item:trait:alchemical'] }] }),
    'cave-climber': () => ({ passo: { climb: 10 } }),
    twitchy: () => ({ iniziativa: 1, ogniIniziativa: true, casi: [{ su: ['ac', ...SAGGI], bonus: 1, se: ['origin:type:hazard'] }], spunte: { 'twitchy-initiative': { misure: { iniziativa: 3 } } } }),
    'city-scavenger': c => {
        const bonus = c.possiede('irongut-goblin') ? 2 : 1, su = ['skill-society', 'skill-survival'];
        return cane([{ su, bonus, se: ['action:subsist'] }, { su, bonus, se: ['action:earn-income', 'with-subsist'] }]);
    },
    // Elfo
    'elemental-wrath': () => ({ innati: [{ nome: 'Acid Splash', tradizione: 'primal', alGiorno: 'a volontà' }] }),
    'martial-experience': c => ({ nonAddestrate: c.livello >= 11 ? { grado: 1 } : { grado: 0, bonus: c.livello } }),
    'elven-instincts': () => ({ iniziativa: 2 }),
    'elven-weapon-familiarity': () => ({ familiare: { tratto: 'elf', armi: ['longbow', 'composite-longbow', 'rapier', 'shortbow', 'composite-shortbow'] } }),
    'demonbane-warrior': () => cane([{ su: ['unarmed-damage', 'damage'], formula: '@weapon.system.damage.dice', se: ['target:trait:demon'] }]),
    'ageless-patience': () => ({ spunte: { 'ageless-patience': { misure: Object.fromEntries(['perception', ...Object.keys(ABILITA).map(a => 'skills/' + a)].map(k => [k, 2])) } } }),
    // Gnomo
    'animal-elocutionist': () => cane([{ su: ['skill-diplomacy'], bonus: 1, se: ['action:make-an-impression', 'target:trait:animal'] }]),
    'project-persona': () => ({ azioni: ['Project Persona'] }),
    'life-leap': () => ({ azioni: ['Life Leap'] }),
    'vivacious-conduit': () => ({ soloTesto: 'PF curati dopo 10 minuti di riposo' }),
    'fey-fellowship': () => cane([{ su: ['perception'], bonus: 2, se: ['target:trait:fey'] }, { su: SAGGI, bonus: 2, se: ['origin:trait:fey'] }]),
    // Animale risvegliato
    'learn-by-watching': () => ({ soloTesto: 'l’abilità addestrata è già fra le abilità; Seguire l’esperto è una modalità di esplorazione' }),
    'wild-stride': () => ({ azioni: ['Wild Stride'] }),
    // «Choose one cantrip from the primal spell list. You can cast this spell as a primal innate spell at will»
    'awakened-magic': c => {
        const scelto = grezzoPerId('spells', c.scelte.cantrip ?? '');
        const tratti = scelto?.system.traits as { value?: string[]; traditions?: string[] } | undefined;
        const valido = tratti?.value?.includes('cantrip') && tratti.traditions?.includes('primal');
        return { innati: [{ nome: valido ? scelto!.name : 'un trucchetto primevo', tradizione: 'primal', alGiorno: 'a volontà' }] };
    },
    'natural-senses': c => ({ sensi: [SENSI[c.scelte.naturalSenses]] }),
    'sharpened-senses': () => ({ azioni: ['Sharpened Senses'] }),
    'awakened-stride': () => ({ soloTesto: 'migliora Wild Stride' }),
};

export interface Ingresso {
    stirpe: string; retaggio: string; background: string;
    livello: number;
    /** Scelte di retaggio e background */
    scelte: Record<string, string>;
    /** Talenti di stirpe al livello, con le loro scelte */
    talenti: { slug: string; scelte: Record<string, string> }[];
    /** Tutti i talenti posseduti, per le regole che ne guardano un altro */
    posseduti: string[];
    /** Grado previsto dal copione per Quick Climb e Quick Swim, indipendente dalla Velocità mostrata. */
    atleticaLeggendaria?: boolean;
    /** La caratteristica chiave della classe è Destrezza */
    des: boolean;
}
export interface Attesi {
    livello: number;
    pf: number;
    taglia: string;
    /** `undefined`: nessuna fonte dell'origine lo dà, e un altro talento può darlo */
    passo: Record<Passo, number | undefined>;
    sensi: string[];
    resistenze: Record<string, number>;
    pugno: boolean;
    colpi: ColpoNaturale[];
    innati: Innato[];
    azioni: string[];
    talenti: string[];
    oggetti: string[];
    iniziativa: number;
    /** La parte che vale anche tirando l'iniziativa con un'abilità */
    iniziativaConAbilita: number;
    recupero: number;
    sanguinamento: [number, number];
    casi: Caso[];
    spunte: Record<string, Spunta>;
    familiari: { tratto?: string; armi?: string[] }[];
    nonAddestrate: { grado: number; bonus?: number };
    fuoco: boolean;
    /** I nomi inglesi delle fonti: un bonus che ne porta uno e non è fra i casi è di troppo */
    fonti: string[];
}

const TAGLIE: Record<string, string> = { sm: 'Small', med: 'Medium', lg: 'Large', tiny: 'Tiny', small: 'Small', medium: 'Medium', large: 'Large' };

export function attesiOrigine(o: Ingresso): Attesi {
    const stirpe = grezzo('ancestries', o.stirpe);
    if (!stirpe) throw new Error('stirpe sconosciuta ' + o.stirpe);
    const s = stirpe.system as unknown as { hp: number; speed: number; size: string; vision: string; rules: { choices?: { value?: { size?: string } }[] }[] };
    // Taglia a scelta (Awakened Animal): il banco tiene la proposta della scheda, Media, e i PF dipendono da lei
    const aScelta = s.rules.some(r => r.choices?.some(x => x.value?.size));
    const taglia = aScelta ? 'medium' : s.size;
    const possiede = (x: string) => o.posseduti.includes(x) || o.retaggio === x;
    const fonti: [string, Record<string, string>][] = [['ancestry-' + o.stirpe, o.scelte], ['heritage-' + o.retaggio, o.scelte], ['background-' + o.background, o.scelte],
        ...o.talenti.map(t => [t.slug, t.scelte] as [string, Record<string, string>])];
    let crepuscolare = s.vision !== 'normal';
    const fatti = fonti.map(([k, scelte]) => {
        const f = FATTI[k];
        if (!f) throw new Error('origine senza attesi: ' + k);
        const fatto = f({ livello: o.livello, scelte, possiede, des: o.des, crepuscolare });
        // Una copia precedente di Sensi Animali può soddisfare il requisito di quella successiva.
        if (fatto.sensi?.includes(SENSI['low-light-vision'])) crepuscolare = true;
        return fatto;
    });
    const tutti = <T>(f: (x: Fatti) => T[] | undefined) => fatti.flatMap(x => f(x) ?? []);
    const passo: Attesi['passo'] = { land: s.speed, climb: undefined, swim: undefined, fly: undefined };
    for (const f of fatti) for (const [k, v] of Object.entries(f.passo ?? {}) as [Passo, number][]) passo[k] = k === 'land' ? passo.land! + v : Math.max(passo[k] ?? 0, v);
    // Player Core, Quick Climb e Quick Swim. Solo da leggendario danno una Velocità pari a quella sul terreno.
    if (o.atleticaLeggendaria) for (const k of ['climb', 'swim'] as const) {
        if (possiede('quick-' + k)) passo[k] = Math.max(passo[k] ?? 0, passo.land!);
    }
    const visione = SENSI[s.vision];
    const sensi = [...new Set([...visione ? [visione] : [], ...tutti(f => f.sensi)])];
    const colpi = tutti(f => f.colpi);
    return {
        livello: o.livello,
        pf: (aScelta ? PF_TAGLIA[taglia] : s.hp) + fatti.reduce((n, f) => n + (f.pf?.(o.livello) ?? 0), 0),
        taglia: TAGLIE[taglia], passo,
        // La scurovisione comprende la visione crepuscolare (PC p. 433)
        sensi: sensi.includes(SENSI.darkvision) ? sensi.filter(x => x !== SENSI['low-light-vision']) : sensi,
        resistenze: Object.fromEntries(fatti.flatMap(f => Object.entries(f.resistenze ?? {}).map(([k, v]) => [k, v(o.livello)]))),
        colpi, innati: tutti(f => f.innati),
        azioni: [...new Set(tutti(f => f.azioni))], talenti: [...new Set(tutti(f => f.talenti))], oggetti: tutti(f => f.oggetti),
        // Bonus di circostanza: vale il più alto
        iniziativa: Math.max(0, ...fatti.map(f => f.iniziativa ?? 0)),
        iniziativaConAbilita: Math.max(0, ...fatti.map(f => f.ogniIniziativa && f.iniziativa || 0)),
        recupero: fatti.reduce((n, f) => n + (f.recupero ?? 0), 0),
        sanguinamento: fatti.map(f => f.sanguinamento).find(x => x) ?? [15, 10],
        casi: tutti(f => f.casi),
        spunte: Object.assign({}, ...fatti.map(f => f.spunte ?? {})) as Record<string, Spunta>,
        familiari: tutti(f => f.familiare && [f.familiare]),
        nonAddestrate: fatti.map(f => f.nonAddestrate).find(x => x) ?? { grado: 0, bonus: 0 },
        pugno: !fatti.some(f => f.senzaPugno),
        fuoco: fatti.some(f => f.fuoco),
        fonti: [['heritages', o.retaggio], ['backgrounds', o.background], ...o.talenti.map(t => ['feats', t.slug])]
            .map(([cartella, s]) => grezzo(cartella as 'feats', s)?.name ?? s),
    };
}
