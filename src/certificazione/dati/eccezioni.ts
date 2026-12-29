/**
 * Registro nominale degli scarti noti dei controlli su tutti i dati. Una voce per scarto, con il motivo:
 *  - `eccezione`: il testo dell'app è giusto, è il confronto a non poterlo sapere;
 *  - `difetto`: errore vero dell'app non ancora corretto (il banco non corregge). Quando si corregge, la voce diventa rossa e va tolta.
 * La firma dev'essere esatta: se lo scarto cambia, la voce non lo copre più. Gravità e casi minimi: docs/report/banco-dati.md.
 */
export interface Noto { scarto: string[]; tipo: 'eccezione' | 'difetto'; motivo: string }

/** Ciò che non torna fra gli scarti trovati e il registro: scarti nuovi o cambiati, voci del registro superate */
export function fuoriRegistro(trovati: Record<string, string[]>, registro: Record<string, Noto>, ambito: RegExp): string[] {
    const nuovi = Object.entries(trovati).flatMap(([voce, scarto]) => {
        const noto = registro[voce];
        if (!noto) return [`nuovo: ${voce} | ${scarto.join(' ;; ')}`];
        return JSON.stringify(noto.scarto) === JSON.stringify(scarto) ? [] : [`cambiato: ${voce} | ${scarto.join(' ;; ')} (nel registro: ${noto.scarto.join(' ;; ')})`];
    });
    const superati = Object.keys(registro).filter(voce => ambito.test(voce) && !trovati[voce]).map(voce => `superato, da togliere dal registro: ${voce}`);
    return [...nuovi, ...superati];
}

const eccezione = (motivo: string, ...scarto: string[]): Noto => ({ scarto, tipo: 'eccezione', motivo });
const difetto = (motivo: string, ...scarto: string[]): Noto => ({ scarto, tipo: 'difetto', motivo });

// ---- Punto 3: danni degli incantesimi ----

const PERSISTENTE_PERSO = 'al potenziamento a ranghi fissi `getHeightenedSpellData` scrive la parte senza «persistent»: si tira come danno immediato';
const SPARGIMENTO_PERSO = 'il loader non porta la categoria «splash»: lo spargimento si legge e si tira come danno normale, raddoppiato dal critico';

export const SCARTI_DANNI: Record<string, Noto> = {
    'spells/f9m9DayyGy3meqUX Dehydrate': difetto(PERSISTENTE_PERSO, 'dal rango 3 (8 ranghi): atteso «4d6 persistente fire», mostrato «4d6 fire»'),
    'spells/avT46uIH3xYJPSv4 Teeth to Terror': difetto(PERSISTENTE_PERSO, 'dal rango 4 (7 ranghi): atteso «2d4 persistente mental + 4d4 mental», mostrato «2d4 mental + 4d4 mental»'),
    'spells/7uL4XhHpxZpgNJPh Blinding Foam': difetto(PERSISTENTE_PERSO, 'dal rango 8 (3 ranghi): atteso «2d6 persistente acid + 9d10 acid», mostrato «2d6 acid + 9d10 acid»'),
    'spells/MFPvs0ARxtThYPFq Dimensional Excision': difetto(PERSISTENTE_PERSO, 'dal rango 10 (1 ranghi): atteso «16d10 untyped + 3d10 persistente bleed», mostrato «16d10 untyped + 3d10 bleed»'),
    'spells/gISYsBFby1TiXfBt Acid Splash': difetto(SPARGIMENTO_PERSO, 'dal rango 1 (10 ranghi): atteso «1 spargimento acid + 1d6 acid», mostrato «1 acid + 1d6 acid»'),
    'spells/v89KwyaBd6g5rWVS Exploding Earth': difetto(SPARGIMENTO_PERSO, 'dal rango 2 (9 ranghi): atteso «1d6 spargimento bludgeoning + 4d6 bludgeoning», mostrato «1d6 bludgeoning + 4d6 bludgeoning»'),
    'spells/iG1USiSRXMjCDGAr Percussive Impact': difetto(SPARGIMENTO_PERSO, 'dal rango 3 (8 ranghi): atteso «1d4 spargimento sonic + 4d8 bludgeoning», mostrato «1d4 sonic + 4d8 bludgeoning»'),
    'spells/CBPcGH1FFDG9vf4Z Purging Toxins': difetto('la formula del dato è `@item.rank` e `damage` resta «@item.rank poison» a ogni rango invece del numero', 'dal rango 3 (8 ranghi): atteso «3 poison», mostrato «NaN poison»'),
    'spells/f8hRqLJaxBVhF1u0 Acid Arrow': eccezione('il persistente sta solo nel testo: l\'app lo aggiunge apposta (SPELL_PERSISTENT_FROM_TEXT) e la formula coincide col testo', 'dal rango 2 (9 ranghi): atteso «3d8 acid», mostrato «1d6 persistente acid + 3d8 acid»'),
    'spells/zPVJI8Jltt3ERkaU Boomerang Shot': eccezione('nel dato i ranghi 7 e 9 hanno un id di danno diverso dal base; il testo dice «increases to 9d10», come mostra l\'app', 'dal rango 7 (4 ranghi): atteso «7d10 bludgeoning + 9d10 bludgeoning», mostrato «9d10 bludgeoning»'),
};

export const SCARTI_PERSISTENTI: Record<string, Noto> = {
    'spells/nb7qD4UXemhQJrSd Spray of Salt': eccezione('fallimento critico: danno doppio, quindi il doppio dei dadi scritti nel testo per il fallimento', 'dal rango 2 (9 ranghi): tabella «4d4 persistente spirit», testo «2d4 persistente spirit»'),
};

/** Qui l'app ripete un errore dei dati di Foundry: il testo dell'incantesimo (e il manuale, dove controllato) dice altro */
export const SCARTI_POTENZIAMENTI: Record<string, Noto> = {
    'spells/Hnc7eGi7vyZenAIm Breath of Life': difetto('manuale (Player Core) e testo: +1d8 ogni 2 ranghi; l\'app cura 1d8 in più a ogni rango', 'ogni 2 nel testo, ogni 1 nei dati'),
    'spells/R5FHRv7VqyRnxg2t Wall of Ice': difetto('manuale (Player Core) e testo: +1d6 ogni 2 ranghi; l\'app lo aggiunge a ogni rango', 'ogni 2 nel testo, ogni 1 nei dati'),
    'spells/91ZbBll8M7IXQ4yw Gluttonous Growth': difetto('manuale (Howl of the Wild) e testo: +2d6 a ogni rango; l\'app ogni 2', 'ogni 1 nel testo, ogni 2 nei dati'),
    'spells/NyxQAazFBdBAqZGX Elemental Annihilation Wave': difetto('i contundenti crescono di 3d6 ogni 2 ranghi, l\'app ne aggiunge 1d6', 'testo +3d6, +1d6; dati +1d6, +1d6'),
    'spells/wZ4lIsrswCpyD7oI Theatrical Throwdown': difetto('nessun potenziamento nei dati: l\'app mostra 4d6 a ogni livello', 'il testo dice +1d6 ogni 1, i dati non aumentano il danno'),
    'spells/S6es42lZUxs3Aocp Tacky Pine Sap': difetto('nessun potenziamento nei dati: l\'app mostra 1d6 a ogni rango', 'il testo dice +1d6 ogni 2, i dati non aumentano il danno'),
    'spells/XYp8htNTPkw8LLUn Lost Things Returned': difetto('nessun potenziamento nei dati: l\'app mostra 5d10 a ogni rango', 'il testo dice +1d10 ogni 1, i dati non aumentano il danno'),
};

// ---- Punto 1: nomi e testi ----

export const SCARTI_NOMI: Record<string, Noto> = {
    'actions/zB1g4oa3UKARhCSY Adopt Persona': difetto('azione del talento Talon\'s Mark: la traduzione «Adottare una Persona» sta fra i talenti e l\'azione resta in inglese', 'nome italiano assente'),
};

const MIGLIAIA = 'migliaia scritte all\'inglese («20,000»): in italiano la virgola è dei decimali, si legge 20';
const SUPERFICIE = '«N-foot-square» è un quadrato di N piedi di lato; l\'italiano lo converte come N piedi quadrati (0,9 m² invece di 9 m²)';
const IN_LETTERE = 'il numero italiano è scritto in lettere, giusto';
const VOLUME = 'il cubo di 30 cm di lato si scrive «circa 28 L» o «cubo di 30 cm» (glossario), non «8 galloni»';

const TABELLA_COSTI = 'numeri: EN [1080, 13500, 1500, 19500, 2100, 3000, 30000, 4200, 45000, 6000, 9000] IT [1.08, 1.5, 13.5, 19.5, 2.1, 3, 30, 4.2, 45, 6, 9]';

export const SCARTI_TESTI: Record<string, Noto> = {
    // Difetti: il giocatore legge una regola diversa
    'feats/DavIoulC8GmZ1SNR Impose Order (Infernal Pactbreaker)': difetto('il tiro nel testo italiano è fermo a 2d6, in inglese sale col livello fino a 6d6',
        'annotazioni: EN [Damage (ternary(gte(@actor.level,20),6,ternary(gte(@actor.level,17),5,ternary(gte(@actor.level,13),4,ternary(gte(@actor.level,10),3,2)))))d6[mental]] IT []', 'numeri: EN [] IT [2d6]'),
    'heritages/32oX6hHUY6K8N70Q Charhide Goblin': difetto('«ridotta a semplice»: manca la CD 5 con l\'aiuto di un\'altra creatura', 'numeri: EN [CD 5] IT []'),
    'familiar-abilities/0R18Nd0CotPo9KD7 Lightning Needles': difetto('mancano 1d4 danni da elettricità persistenti alle creature bagnate; inoltre Maldestre dura fino alla fine del LORO prossimo turno, non all\'inizio del tuo (la durata non la vede il controllo, solo la lettura)', 'numeri: EN [1d4] IT []'),
    'spells/kLxJx7BECVgHh2vb Temporal Ward': difetto('la prova per disattivare è di Furto (Thievery), l\'italiano dice Furtività (Stealth)', 'termini assenti in italiano: Thievery'),
    'equipment/Mz6Q1bawtWXtAifO Fan Buckler': difetto('Deception si chiama Inganno, il testo dice Raggiro', 'termini assenti in italiano: Deception'),
    'familiar-abilities/xXMPZXcwQgKRAu38 Familiar of Enticing Negotiation': difetto('l\'italiano aggiunge un\'immunità di 10 minuti che il testo inglese non ha', 'numeri: EN [] IT [10 min]'),
    'familiar-abilities/iBZzOaRNodGtfMVJ Absorb Familiar': difetto('manca la prova di Percezione CD 20 per riconoscere il famiglio', 'numeri: EN [CD 20] IT []'),
    'familiar-abilities/tEWAHPPZULvPgHnT Tattoo Transformation': difetto('manca la prova di Percezione CD 20 per riconoscere il famiglio', 'numeri: EN [CD 20] IT []'),
    'feats/J7b0h6t09kS5e0R4 Essence Overflow': difetto('manca la frase «all\'8° livello e ogni 2 livelli +1d6» (il tiro cresce comunque)', 'numeri: EN [1d6, 2, 8] IT []'),
    'feats/w0nSRBNwexM5Dh0D Whirling Throw': difetto('manca il tiro della distanza già calcolata col modificatore di Forza (la formula a parole c\'è)', 'annotazioni: EN [tiro 10+(5*@actor.abilities.str.mod)] IT []'),
    'spells/10VcmSYNBrvBphu1 Massacre': difetto('«30 danni da vuoto aggiuntivi» ripetuto accanto al tiro da 30', 'numeri: EN [] IT [30]'),
    'spells/sLzPzk7DJnfuORJ0 Animate Object': difetto(MIGLIAIA, TABELLA_COSTI),
    'spells/6nPc5CPRUbSSRDP1 Create Mycoguardian': difetto(MIGLIAIA, TABELLA_COSTI),
    'spells/s0SerOrkkUd7SAH9 Bacchanalia': difetto(MIGLIAIA, 'numeri: EN [1000, 10000] IT [10]'),
    'spells/LN7bFOw8PFs5Q5rD Cloudborne Haven': difetto(MIGLIAIA, 'numeri: EN [100000, 22000] IT [100, 22]'),
    'spells/ZwwIUavMbEwcZz35 Create Demiplane': difetto(MIGLIAIA, 'numeri: EN [20000] IT [20]'),
    'spells/2CNqkt2s2IYkVnv6 Imprisonment': difetto(MIGLIAIA, 'numeri: EN [2000, 6000] IT [2, 6]'),
    'spells/fr1AGcQo7WuvLvUi Raise Runelord': difetto(MIGLIAIA, 'numeri: EN [10000, 20000, 3000, 5000] IT [10, 20, 3, 5]'),
    'equipment/7V5fKnnvW7DUgbAd Animal Repellent (Minor)': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/YVLwV9IGzNqIzbmV Animal Repellent (Lesser)': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/OHxRdRv4ZLBGPQi6 Animal Repellent (Moderate)': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/OjNaLZI13rWlyqmM Animal Repellent (Greater)': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/PxrYRcawI6a3lRcf Animal Repellent (Major)': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/EXXqJp8rU6HR5Ufg Instant Fortress': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/FW1Ml15eeMItIxS2 Miraculous Paintbrush': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/jUiva1MoZDtbi6xI Quickmelt Slick (Greater)': difetto(SUPERFICIE, 'numeri: EN [3 lato] IT [0.9 m2]'),
    'equipment/7fS4k3K3p6SFLxKe Freeze Ammunition': difetto(SUPERFICIE, 'numeri: EN [1.5 lato] IT [0.45 m2]'),
    'equipment/OkYPLMDxprdm24hH Cryomister (Major)': difetto('«20 per 6 m»: il primo lato è rimasto in piedi (6 per 6 m)', 'numeri: EN [20] IT [20 m]'),
    'equipment/Bh0coFwyMiKf8H78 Mat of Resilience': difetto('«linea di 6 m per 5»: il secondo lato è rimasto in piedi (1,5 m)', 'etichette: Template line|distance:20 {linea di 6 m per 5}'),
    'equipment/USHK6XQRwmq17xKh Signal Whistle': difetto('mezzo miglio è 750 m (1 miglio = 1,5 km), il testo dice 792 m', 'numeri: EN [] IT [792 m]'),
    'familiar-abilities/REJfFezELjc5Gzsy Recall Familiar': difetto('1 miglio è 1,5 km, il testo dice 1,6 km', 'numeri: EN [1500 m] IT [1600 m]'),

    // Eccezioni: il testo italiano è giusto
    'feats/uMjczqcXuteoP7lf Claws of the Dragon': eccezione('l\'italiano spiega che l\'incantesimo Remaster ha sostituito Artigli di Drago, quindi non ne ripete dadi e resistenze', 'numeri: EN [1, 10, 15, 1d4, 1d6, 20, 5, 9] IT []'),
    'feats/2jd9qqXPPXKDxBBZ Dalang\'s Ally': eccezione('«a 360 gradi» rende un\'espressione inglese senza numero', 'numeri: EN [] IT [360]'),
    'feats/gbBUxaWSD4nA9X7d Craft Runewell': eccezione('«hundred miles» in lettere, 150 km giusto', 'numeri: EN [] IT [150000 m]'),
    'feats/sPCLWu1JdTFqKZVH Purify Element': eccezione(VOLUME, 'numeri: EN [32 L] IT []'),
    'spells/CxpFy4HJHf4ACbxF Putrefy Food and Drink': eccezione(VOLUME, 'numeri: EN [32 L] IT []'),
    'spells/EqdSKqr8Qj5TUhMR Approximate': eccezione(VOLUME, 'numeri: EN [27.5 L] IT []'),
    'spells/alzFVef99eoNmDVP Tenebrous Freedom': eccezione('la prova di Atletica è scritta come azione Lottare contro la CD degli incantesimi: stesso tiro', 'annotazioni: EN [Check athletics|against:spell] IT []'),
    'spells/pmP8HhXvvEKP3LqU Primal Herd': eccezione('«1 foot» è l\'attacco con la zampa a 1 azione, non una misura', 'numeri: EN [0.3 m] IT []'),
    'spells/yrZA4k2VAqEP8xx7 Repulsion': eccezione('l\'inglese ripete l\'area in testa alla descrizione, l\'italiano la dice una volta', 'numeri: EN [12 m] IT []'),
    'equipment/4CnzS57PB3Em02YN Fulu Compendium': eccezione('l\'inglese scrive due volte la stessa CD 25', 'numeri: EN [CD 25] IT []'),
    'equipment/8Rt9cf86G5Ve9Ent Magnetic Construction Set': eccezione('«un quarto di pollice» in lettere: 6 mm da glossario', 'numeri: EN [] IT [0.006 m]'),
    'equipment/XQ57G0xuxu3nSzcD Probing Cane': eccezione('«several feet long» reso con una misura indicativa, circa 1,5 m', 'numeri: EN [] IT [1.5 m]'),
    'backgrounds/n2JN5Kiu7tOCAHPr Market Runner': eccezione(IN_LETTERE, 'numeri: EN [30 anno] IT []'),
    'backgrounds/uF9nw15tK6b1bgre Ruby Phoenix Fanatic': eccezione(IN_LETTERE, 'numeri: EN [300 anno] IT []'),
    'backgrounds/7fONTw7ykwEKwZqJ Scarnetti-Connected': eccezione(IN_LETTERE, 'numeri: EN [17] IT []'),
    'backgrounds/oOdccGudZUqZZKpy Lived Through Hell': eccezione(IN_LETTERE, 'numeri: EN [10] IT []'),
    'heritages/Rz0hZM6CFvX5LnXg Pearl Dragonet': eccezione('l\'italiano riporta per esteso la reazione che l\'inglese incorpora con @Embed (una volta ogni 10 minuti)', 'numeri: EN [] IT [10 min]'),
};
