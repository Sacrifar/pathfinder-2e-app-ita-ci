/**
 * Gli scenari con gli oggetti che i PG del piano non portano: rune messe e tolte, oggetti che lanciano incantesimi, effetti che toccano
 * Velocità, taglia e condizioni. Fonti degli attesi: rune fondamentali GM Core p. 224 e 236; bastoni GM Core r. 16698-16718; bacchette
 * r. 17070-17085; pergamene equipment/scroll-of-1st-rank-spell.json; gli effetti dalle descrizioni del loro incantesimo o oggetto.
 */
import { armaDaiDati } from '../oracolo/oggetti';
import type { Tavolo } from './sequenze';
import type { Effetto, Modello } from './sequenzeAtteso';
import { cambia, guardaSlot, indossa, prendeSpada, riposa, togliArmatura } from './sequenzeGiornata';
import { accendi, attiva, finisce, passo, spegni, type Scenario } from './sequenzeScenari';

// ---------- Rune ----------

const SPADA = 'Bastard Sword';
const COLPO = ['none', 'striking', 'greaterStriking'] as const;
/** Potenziamento: bonus di oggetto all'attacco; colpo: un dado in più per grado. `premi`: la runa di proprietà da mettere o togliere. */
const incide = (potenza: number, colpo: 0 | 1 | 2, rune: string[] = [], premi?: string) => cambia(`spada +${potenza}, colpo ${colpo}${rune.map(r => ', ' + r).join('')}`,
    async t => {
        await t.runeArma(SPADA, potenza, COLPO[colpo], premi);
        if (premi && rune.includes(premi)) await t.attivaRuna(SPADA, premi);
    },
    a => ({ ...a, armi: { ...a.armi, [SPADA]: armaDaiDati('bastard-sword', { potenza, colpo, rune }) } }));
const incideArmatura = (potenza: number, resilienza: number) => cambia(`armatura +${potenza}, resilienza ${resilienza}`,
    t => t.runeArmatura(potenza, resilienza), a => ({ ...a, armatura: { ...a.armatura!, potenza, resilienza } }));

export const RUNE: Scenario[] = [
    {
        famiglia: 'equipaggiamento', nome: 'rune della spada messe, cambiate e tolte con altri bonus di oggetto',
        passi: [
            prendeSpada, incide(1, 1), accendi({ nome: 'Cote', tipo: 'item', valore: 2, su: 'strike-attack' }), incide(2, 1, ['flaming'], 'flaming'),
            spegni('Cote'), incide(2, 2, ['flaming']), incide(2, 0, [], 'flaming'), incide(0, 0),
        ],
    },
    {
        famiglia: 'equipaggiamento', nome: 'rune dell’armatura: potenziamento e resilienza con un talismano',
        passi: [
            indossa('Chain Shirt', 'chain-shirt'), incideArmatura(1, 1), accendi({ nome: 'Talismano', tipo: 'item', valore: 2, su: 'all-saves' }),
            incideArmatura(2, 1), spegni('Talismano'), incideArmatura(0, 0), togliArmatura,
        ],
    },
];

// ---------- Effetti che toccano altro ----------

const guardaVelocitaETaglia = (t: Tavolo, m: Modello) => {
    const velocita = t.velocita(), taglia = t.taglia();
    m.osserva.set('Velocità', { leggi: async () => t.velocita(), atteso: () => velocita + m.velocitaInPiu });
    m.osserva.set('taglia', { leggi: async () => t.taglia(), atteso: () => m.effetti.map(e => e.taglia).filter(Boolean).at(-1) ?? taglia });
};
/** spells/…/protection.json */
const PROTEZIONE: Effetto = { nome: 'Protection', righe: [{ tipo: 'status', valore: 1, su: 'ac' }, { tipo: 'status', valore: 1, su: 'all-saves' }] };
/** spells/…/tailwind.json */
const VENTO: Effetto = { nome: 'Tailwind', righe: [], velocita: 10 };
/** spells/…/enlarge.json, 2° rango: Grande, Goffo 1, +2 di stato ai danni in mischia. Qui si ha in mano solo un'arma da mischia o niente. */
const INGRANDIRE: Effetto = { nome: 'Enlarge', righe: [{ tipo: 'status', valore: 2, su: 'damage' }], porta: { clumsy: 1 }, taglia: 'large' };
/** equipment/quicksilver-mutagen-lesser.json. Che i PF persi non si possano curare finché dura è solo scritto: qui non si cura. */
const mercurio = (livello: number): Effetto => ({
    nome: 'Quicksilver Mutagen (Lesser)', velocita: 5, danno: 2 * livello,
    righe: [
        ...(['skill:acrobatics', 'skill:stealth', 'skill:thievery', 'reflex', 'dex-attack'] as const).map(su => ({ tipo: 'item' as const, valore: 1, su })),
        { tipo: 'untyped', valore: -2, su: 'fortitude' },
    ],
});
const beveMercurio = passo('beve il mutageno del mercurio', async (t, m) => {
    const e = mercurio(m.c.livello);
    await t.effetto(e.nome);
    m.attiva(e);
});

export const MAGIE_ADDOSSO: Scenario[] = [
    {
        famiglia: 'effetti', nome: 'Protezione non si somma a un altro bonus di stato', torna: true,
        passi: [attiva(PROTEZIONE), accendi({ nome: 'Volontà ferrea', tipo: 'status', valore: 2, su: 'will' }), accendi({ nome: 'Inno', tipo: 'status', valore: 1, su: 'ac' }),
            finisce(PROTEZIONE), spegni('Inno'), spegni('Volontà ferrea')],
    },
    {
        famiglia: 'effetti', nome: 'Velocità: vento in poppa e mutageno, vale il bonus più alto', prepara: guardaVelocitaETaglia,
        passi: [beveMercurio, attiva(VENTO), accendi({ nome: 'Guanti', tipo: 'item', valore: 2, su: 'reflex' }), finisce(mercurio(0)), finisce(VENTO), spegni('Guanti')],
    },
    {
        famiglia: 'effetti', nome: 'Ingrandire porta Goffo e la taglia, e li riporta via', torna: true, prepara: guardaVelocitaETaglia,
        passi: [attiva(INGRANDIRE, { scelte: ['large'] }), accendi({ nome: 'Marziale', tipo: 'status', valore: 1, su: 'damage' }), finisce(INGRANDIRE), spegni('Marziale')],
    },
];

// ---------- Oggetti che lanciano ----------

const BACCHETTA = 'Magic Wand (1st-Rank Spell)', PERGAMENA = 'Scroll of 1st-rank Spell', BASTONE = 'Librarian Staff';
const guardaLanci = (t: Tavolo, m: Modello) => {
    m.osserva.set('lanci', {
        leggi: async () => {
            const out: Record<string, unknown> = {};
            for (const n of Object.keys(m.lanci)) out[n] = await t.lanciDi(n);
            return out;
        },
        atteso: () => Object.fromEntries(Object.entries(m.lanci).map(([n, l]) => [n, l.rotta || !l.max ? undefined : { usi: `${l.resta}/${l.max}`, lancia: l.resta > 0 }])),
    });
};
/** Mindlink (occulto, 1° rango) non tira dadi: il lancio non apre altre finestre. */
const conIncantesimo = (nome: string, ogniGiorno: boolean) => passo(`prende ${nome} con Mindlink`, async (t, m) => {
    await t.prendi(nome);
    await t.contiene(nome, 'Mindlink');
    m.lanci[nome] = { resta: 1, max: 1, ogniGiorno };
});
const lanciaDa = (nome: string) => passo(`lancia da ${nome}`, async (t, m) => {
    await t.lanciaDa(nome);
    const l = m.lanci[nome];
    l.resta--;
    // La pergamena si consuma
    if (!l.ogniGiorno) l.max--;
});

/** Un bastone: `dopo` sono le cariche che costa. Con lo slot ne costa una, e uno slot dello stesso rango. */
const COSTO: Record<string, number> = { 'Read Aura': 0, 'Share Lore': 1, 'Timely Tutor': 2 };
const guardaBastone = (t: Tavolo, m: Modello) => {
    guardaSlot(t, m);
    m.osserva.set('cariche', { leggi: () => t.cariche(), atteso: () => m.bastone && `${m.bastone.cariche}/${m.bastone.max}` });
    for (const [nome, costo] of Object.entries(COSTO)) m.osserva.set(nome, {
        leggi: () => t.dalBastone(nome),
        atteso: () => ({ cariche: !!m.bastone && m.bastone.cariche >= costo, slot: costo > 0 && !!m.bastone?.cariche }),
    });
};
const prepara = passo('prepara il bastone', async (t, m) => {
    await t.preparaBastone();
    const max = Math.min(9, Math.ceil(m.c.livello / 2));
    m.bastone = { cariche: max, max };
});
const dalBastone = (nome: string, slot = false) => passo(`${nome} dal bastone${slot ? ' con uno slot' : ''}`, async (t, m) => {
    await t.lanciaDalBastone(nome, slot);
    m.bastone!.cariche -= slot ? 1 : COSTO[nome];
    if (slot) m.slotUsati[COSTO[nome]] = (m.slotUsati[COSTO[nome]] ?? 0) + 1;
});

/** Per un incantatore occulto dal 7° al 10° livello: quattro o cinque cariche. */
export const OGGETTI_MAGICI: Scenario[] = [
    {
        famiglia: 'risorse', nome: 'bacchetta: una volta al giorno, sovraccaricata e rotta', prepara: guardaLanci,
        passi: [
            conIncantesimo(BACCHETTA, true), lanciaDa(BACCHETTA), riposa, lanciaDa(BACCHETTA),
            passo('la sovraccarica', async (t, m) => { await t.sovraccarica(BACCHETTA); m.lanci[BACCHETTA].sovraccarica = true; }),
            passo('prova riuscita: è rotta', async (t, m) => {
                await t.bacchettaRotta(BACCHETTA);
                m.lanci[BACCHETTA].rotta = true;
                // GM Core, Overcharging a Wand. Il successo rompe la bacchetta, che resta riparabile anche dopo il riposo.
                m.osserva.set('bacchetta', { leggi: () => t.statoBacchetta(BACCHETTA), atteso: () => 'rotta' });
            }), riposa,
        ],
    },
    {
        famiglia: 'risorse', nome: 'pergamena: si consuma e la notte non la rende', prepara: guardaLanci,
        passi: [conIncantesimo(PERGAMENA, false), lanciaDa(PERGAMENA), riposa],
    },
    {
        famiglia: 'risorse', nome: 'bastone: cariche, slot al posto delle cariche, nuova giornata', prepara: guardaBastone,
        passi: [
            cambia('prende il bastone', t => t.prendiArma(BASTONE), a => ({ ...a, armi: { ...a.armi, [BASTONE]: armaDaiDati('librarian-staff') } })),
            prepara, dalBastone('Read Aura'), dalBastone('Timely Tutor'), dalBastone('Share Lore', true), dalBastone('Timely Tutor', true), riposa, prepara,
            dalBastone('Share Lore'),
        ],
    },
];
