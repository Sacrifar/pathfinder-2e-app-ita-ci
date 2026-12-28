# QA con login: ondata 1 dei fix

Base: `origin/lavoro/migliorie-6` a `6bdc9a657`, dati rigenerati, server 5181 (GM) e 5182 (giocatore) riavviati, login validi. Pannello browser, finestra emulata a 1440×900 e 375×812, italiano salvo dove la riga chiede anche l'inglese. Codice nuovo verificato: «Forma ibrida (Bestiale)» presente su un Bestiale.

**Metodo:** le schede di prova «QAO1 …» sono costruite nella pagina con le funzioni dell'app (`createEmptyCharacter` + `recalculateCharacter`) e aggiunte a `localStorage`; le righe che riguardano le caselle del piano si provano dall'interfaccia. Le righe sugli strumenti (`flussi-noti.json`, lingua-layout) si provano a mano sul comportamento e con una ricerca nel file: **`qa:flussi` non viene lanciato** (avvia un suo server e un browser senza login).

Le sezioni «Da ricontrollare» dei 13 report contengono 63 voci; scomposte per sotto-casi (più 3 righe dal testo di revisione di 1K) sono **78 righe**.

Esiti: **OK**, **DIFETTO**, **NP** (non provata). «—»: la riga nomina una sola larghezza.

Nel testo, **DIF-n** sono i difetti delle righe e **FL-n** le cose fuori lista; A1…M12 sono gli id delle righe.

## Esito

78 righe su 78.

| Esito | Righe |
|---|---|
| OK alle larghezze richieste | 69 |
| Con DIFETTO | 5: J3 (DIF-1), C2, C3, C4 (DIF-2), C6 (DIF-3) |
| NP | 3: D6 e M9 (strumento), F7 (a 375 la riga del bonus non c'è) |
| Controllo sul file non soddisfatto | 1: M8 (nota N-M8) |

Difetti nuovi: tre, tutti **bassi** (DIF-1, DIF-2, DIF-3). Fuori lista: sei, di cui uno **medio** (FL-1: allo Spellshot compaiono le gesta di tutte le Vie) e cinque bassi.

## Righe

| Id | Report | Riga | 1440 | 375 |
|---|---|---|---|---|
| A1 | 1a | Famiglio: CA e TS senza effetti attivi, fermi con Spaventato e scudo alzato | OK | OK |
| A2 | 1a | Strega 6 con famiglio: limite abilità 4 | OK (la 5ª non si aggiunge) | OK |
| A3 | 1a | Compagno Spirituale Specializzato: «Benedetto dagli Spiriti» fisso, seconda specializzazione | OK | OK |
| B1 | 1b | Siccatite + runa: «Compra» spento con avviso (arma, armatura, scudo); tolta, si riaccende | OK | OK |
| B2 | 1b | Grievous: livello 9, 700 mo | OK («Grave») | OK |
| B3 | 1b | Runa di energia superiore: livello 15, 6.500 mo | OK (tutte e cinque) | OK |
| B4 | 1b | «Inganno» (Glamered) assente su armatura nuova, presente e togliibile se salvata | OK (vedi N-B) | OK |
| B5 | 1b | Finestra Mutaforma con Animal Fleetness: +3 m nel riepilogo | OK (vedi N-B) | OK |
| C1 | 1c | Azarketi: 6 m / nuoto 9 m; Respiro di Nebbia 7,5 / 4,5 m; stampa | OK (anche stampa) | OK |
| C2 | 1c | Guerriero: Blocco con lo Scudo concesso e reazione una volta; stampa | **DIFETTO DIF-2** (stampa) | OK (stampa: DIF-2) |
| C3 | 1c | Campione: idem | **DIFETTO DIF-2** (stampa) | OK (stampa: DIF-2) |
| C4 | 1c | Custode: idem | **DIFETTO DIF-2** (stampa) | OK (stampa: DIF-2) |
| C5 | 1c | Magus Sparkling Targe: idem | OK | OK |
| C6 | 1c | «Colpo Reattivo» una volta; Warrior of Legend senza Blocco con lo Scudo | **DIFETTO DIF-3** | **DIFETTO DIF-3** |
| C7 | 1c | Scheda salvata con Blocco con lo Scudo a mano: due copie, nota, sostituibile (IT/EN) | OK (vedi N-C) | OK |
| C8 | 1c | Altri talenti concessi con copia a mano sopra/sotto il livello | OK (vedi N-C) | OK (quattro casi) |
| C9 | 1c | Alchimista: quattro caselle di Fabbricazione Alchemica, contatore del libro | OK (vedi FL-4) | OK (in Equipaggiamento → «Creazione») |
| C10 | 1c | Animista Medium: talento della pratica e due spunte Relinquish Control | OK (vedi FL-5) | OK |
| C11 | 1c | Animista Shaman al 2° e al 9°: talenti del famiglio | OK | OK |
| C12 | 1c | Custode 3: Tenace, morente massimo 5 | OK (vedi FL-6) | OK |
| D1 | 1d | Animal Senses, Hold Mark, Mortal Possibility: nessuna riga senza scelta, poi solo quella | OK | OK |
| D2 | 1d | Kitsune Foxfire senza tipo: niente Colpo, casella evidente | OK | OK |
| D3 | 1d | Born of Item con Morphic Strike: idem | OK | OK |
| D4 | 1d | Sister of the Golden Erinys: casella della santificazione | OK | OK |
| D5 | 1d | Mutaforma col tipo: righe di Velocità senza condizione col tipo | OK | OK |
| D6 | 1d | Flussi Mutaforma e lingua-layout (controllo sul file) | NP (strumento) | NP |
| D7 | 1d | Hold Mark scelto: spunta sul TS con la sola tradizione scelta | OK | OK |
| E1 | 1e | «Riponi» su armatura e scudo senza voce: restano nello zaino (+ file) | OK | OK |
| E2 | 1e | GM: numero + Invio nel riquadro PF, una volta e chiude | OK (29 → 26) | — |
| E3 | 1e | GM 375: Esc con barra fuori schermo chiude senza spostare | — | OK |
| E4 | 1e | Opzioni + runa + «Compra»/«Salva» su oggetto senza voce: una voce sola, resta indossato | OK | OK |
| E5 | 1e | GM: «Danno»/«Cura» a filo del bordo senza spostare la lista | OK | — |
| F1 | 1f | Nobile Brevic: solo casella del casato; Surtova dà Inganno e Conoscenza (Politica) | OK | OK |
| F2 | 1f | Figlio della Notorietà: nessuna casella Conoscenza; Intimidire dà Malavita | OK | OK |
| F3 | 1f | Il Braccato: talento scelto tra i talenti | OK | OK |
| F4 | 1f | Sarangay della Luna Calante: abilità addestrata | OK | OK |
| F5 | 1f | Salvato dall'Orologeria: iniziativa +2 | OK (+5 → +7) | OK |
| F6 | 1f | Centauro Andatura da Pony: Riflessi +1 | OK | OK (Altri +1) |
| F7 | 1f | Telefono, elenco bonus: nome della fonte | — | NP: nessuna riga a schermo |
| G1 | 1g | Forma Angelica Corale: spunta +1 CA | OK (42 → 43) | OK |
| G2 | 1g | Fey Form Unicorn e Cosmic Form Moon: riga della proprietà sotto i Colpi | OK | OK |
| G3 | 1g | Devouring Dark Form Tentacle: Colpo, nota, avviso | OK | OK |
| G4 | 1g | Devil Form Levaloch: spunta sul TS | OK (nota N-G) | OK |
| G5 | 1g | Daemon Form: spunta sul TS | OK (nota N-G) | OK |
| H1 | 1h | Androide: Diplomazia/Intrattenere −1; spunta «Costruito» sul TS | OK | OK |
| H2 | 1h | Halfling Guerriero: «Occhi Acuti» entro 9 m | OK | OK |
| H3 | 1h | Merfolk: «Grazia Acquatica» sul grado di successo | OK | OK |
| H4 | 1h | Spiritello: Colpi col tratto Magico | OK | OK |
| H5 | 1h | Centauro: limiti di Ingombro +2 (pannello e stampa) | OK | OK |
| H6 | 1h | Samsarano: abilità non addestrate +1 | OK | OK (vedi FL-2) |
| I1 | 1i-a | Animale Risvegliato: 11 attacchi in italiano; Artiglio al posto del Pugno; stampa | OK (nota N-I1) | OK |
| I2 | 1i-a | Anadi Intrappolatrice: «Forma di ragno», Zanne con Afferrare e Sbilanciare | OK («Lotta», «Sgambetto») | OK |
| I3 | 1i-a | Surki Frantumatore: «Cuneo da scavo attivo» | OK (vedi FL-3) | OK |
| I4 | 1i-a | Surki Guscio Duro: Armoniche Smorzanti tra le Azioni | OK | OK |
| J1 | 1i-b | Umano Custode (BB) Mago: Tempra Esperto; armatura media nella CA | OK | OK |
| J2 | 1i-b | Lucertoloide Makari: trucchetto divino, senza Manipolazione | OK | OK |
| J3 | 1i-b | Marchiato dalla Maledizione: riga spenta e accesa, testo «solo se» | **DIFETTO DIF-1** | **DIFETTO DIF-1** |
| K1 | 1j | Umano Ambizioso 5 con Veloce al 3°: due voci, 9 m, una nota (IT/EN) | OK | OK |
| K2 | 1j | Background con talento già preso al 2° (IT/EN) | OK | OK |
| K3 | 1j | Androide Artigiano, background prima dell'eredità: una Fabbricazione Specializzata (IT/EN) | OK | OK |
| K4 | 1j | «Rimuovi» sulla copia a mano toglie solo quella (IT/EN) | OK (in italiano) | OK (in inglese) |
| K5 | 1j | Scheda salvata con talento a mano sopra il 1°: casella e avviso (IT/EN) | OK (vedi N-K) | OK |
| L1 | avviso | Umano Versatile con Blocco con lo Scudo nel retaggio: nota, poi sparisce (IT/EN) | OK (vedi N-K) | OK |
| L2 | avviso | Ladro con Coercizione Rapida, poi Guardia: nota col background (IT/EN) | OK | OK |
| L3 | avviso | Robustezza dentro Addestramento Generale, poi Fortuna Protetta: nota rientrata (IT/EN) | OK (PF contati una volta) | OK |
| L4 | avviso | Q01: una sola nota sotto il generale del 3° (IT/EN) | OK (con C7) | OK |
| M1 | 1k | Monello di Willowshore: «Dono Stagionale» tra le Azioni, dettaglio, stampa | OK | OK |
| M2 | 1k | Ospite Volontario: azione passiva senza icona di costo, dettaglio, stampa | OK | OK |
| M3 | 1k | Esemplare: «Spostare l'Immanenza» | OK | OK |
| M4 | 1k | Ladro Vendicatore: «Cacciare la Preda» | OK | OK |
| M5 | 1k | Pistolero Spellshot: «Colpo di Energia» | OK | OK |
| M6 | 1k | Beastkin senza Dedizione: «Forma ibrida (Bestiale)», «Fauci» | OK | OK |
| M7 | 1k | Beastkin lupo mannaro: due righe, 2 e 1 «Fauci», una alla volta | OK | OK |
| M8 | 1k | `mutaforma-tipi`: voci note sparite (controllo sul file) | vedi nota N-M8 | — |
| M9 | 1k | Lingua e layout: elenco noto (controllo sul file) | NP (strumento) | NP |
| M10 | 1k | Abitante della Periferia: spunta «Dono Stagionale» sul tiro d'iniziativa (7°: +3) | OK | OK |
| M11 | 1k | Spellshot 15: le due gesta tra le Azioni | OK | OK |
| M12 | 1k | Comandante: niente «Spostare l'Immanenza» | OK | OK |

## Note alle righe

**N-A:** A1: senza effetti CA 11, TS +9/+7/+9 per PG e famiglio; con Spaventato 1 e scudo alzato il PG cambia (CA 12, TS +8/+6/+8), il famiglio resta com'era (a 375 riletto con gli stessi effetti). A3: pulsante acceso e disattivato, descrizione tra le capacità; con in più «Specialized Companion (Druid)» le specializzazioni sono «(1/2)», si sceglie «Prepotente» e diventano «(2/2)».

**N-B:** B1 con borsellino pieno (200.000 mo). B4: la scheda «salvata con Glamered» è costruita modificando i dati salvati (l'app oggi non la produce); la runa è in elenco, scelta, si toglie, e dopo «Salva senza pagare» non è più offerta (77 rune contro 78), senza spendere monete. B5: la finestra è «Meccaniche di classe → Creatura Mutaforma → Trasformazione»; lupo mannaro 12 m a terra, pipistrello mannaro 6 m e volo 7,5 m (base 3 e 4,5 m), uguali alla scheda.

**N-C:** C1: «Respiro di Nebbia» è l'eredità Mistbreath Azarketi. C7: la scheda è costruita con la copia a mano nello slot generale del 3° (come Q01); la nota è una sola, in italiano e in inglese, leggibile a 375; scegliendo «Robustezza» sparisce e resta la sola voce di classe (provato a 1440 e dal telefono). Personaggi esistenti: tra i 27 già salvati non di prova «QAO1», 7 sono di una classe che concede uno di quei talenti (schede dei giri di QA precedenti) e **nessuno ha una copia a mano** (letto dai dati salvati, senza aprirli). C8: Fabbricazione Alchemica, Conoscenza Dubbia, Caduta del Gatto, Tenace, Famiglio Potenziato e Cedere il Controllo; presa sopra il livello: due voci e la nota; al livello della concessione o sotto: una voce sola. Dove al livello della concessione c'è uno slot (Tenace al 3°, Famiglio Potenziato al 2°) la riga ha la nota anche con una voce sola: è la regola scritta in `levelSections.ts` (si chiede alle concessioni, non alle voci salvate), quindi non è segnata come difetto. C9: a 1440 confermate quattro formule e contatore a 4; a 375 la sezione «Creazione» sta, richiudibile, in fondo a «Equipaggiamento», con le quattro caselle, e una formula confermata entra nel libro.

**N-D:** confronto con personaggi di controllo senza il talento: senza scelta le righe e i sensi sono gli stessi. Scelte: «Fiuto» aggiunge il solo senso in alto; «Teschio» la sola spunta «+1 Stato … Incantesimo e Primordiale»; per «Possibilità Mortale» (serve un'abilità offerta: gli aumenti di Atletica sono stati aggiunti nella scheda di prova) l'abilità passa a leggendaria (+29) e compare la sola riga «+3 Stato (Possibilità Mortale)», che il report dichiara senza effetto sulle prove. «Fuoco» dà «Fuoco Volpino», «Contundente» «Superficie d'Urto». La casella da compilare ha il bordo dorato e «Scelta richiesta».

**N-E:** E1/E4: «scheda vecchia» costruita nei dati (armatura e scudo negli slot, nessuna voce nello zaino, scudo a 11 PF). E1: nascono due voci con il loro `instanceId`, lo scudo tiene gli 11 PF. E4: armatura con «Compra» (160 mo), scudo con «Salva senza pagare»; una voce a testa, restano indossata e imbracciato (nella scheda Difesa). In `docs/audit/flussi-noti.json` **non ci sono più** voci di `inventario-stati`, `gm@1440` né `gm-scorrimento` (restano i conteggi delle attese e le due voci di `mutaforma-tipi`, N-M8). E2, E3, E5 su 5181, nella sessione di prova già esistente `901015FF` (non ne ho create); i PF toccati sono stati rimessi a 29/29 e sono uscito senza chiudere la sessione. E2: Invio ed E3: Esc premuti con la tastiera del pannello. E3: pagina ferma a 527 px prima e dopo Esc, barra fuori schermo. E5: barra per metà sopra il bordo della lista, «Danno» e «Cura» premuti da script: lo scorrimento della lista non cambia.

**N-F:** F1-F4 provate dalle caselle del piano a 1440; a 375 rilette sulle stesse schede (F1 anche cambiando casato dalla casella del telefono). F7: nella scheda Difesa a 375 i bonus di «Salvato dall'Orologeria» e «Andatura da Pony» non hanno una riga nell'elenco dei bonus (salvati con il nome inglese della fonte), quindi il nome non è visibile.

**N-G:** mago di prova di 20° con gli incantesimi nel repertorio (anche «Forma Oscura Divorante», senza un Animista). Le varianti «Corale» e «Levaloch» sono scelte della variante base «[legacy]». La spunta sul tiro salvezza è nel pannello situazionale e vale anche per il tiro lanciato dall'intestazione («Tiro salvezza: Riflessi (+2 Forma Diabolica)», poi si consuma); nell'intestazione non c'è una casella visibile per i tiri salvezza (ce n'è solo per la CA). Meladaemon usato per la Daemon Form. I nomi inglesi di alcuni Colpi («Piercing Hymn», «Moonbeam») sono quelli fuori dal lotto secondo il report del fix.

**N-H:** H1: Diplomazia e Intrattenere −2 contro Inganno −1 (stessa caratteristica). H5: Centauro For +2 «max 14», stampa «sovraccarico oltre 9»; Umano di controllo For +1 «max 11», «oltre 6». H6: Samsarano, ogni abilità non addestrata a caratteristica +1.

**N-I1:** la finestra si intitola «Animale Rampicante»; la dicitura «Attacco senz'armi» scritta nel report del fix non compare (le 11 voci sì).

**N-J1:** «Tempra» +3 → +5; con «Armature medie» e la Corazza indossata CA 17 (Comp +3), con «Tempra» CA 14.

**N-K:** scelte fatte dalle caselle del piano. A schermo i nomi sono «Piè Veloce» (Veloce), «Fabbricazione Specializzata» = «Artigianato Specialistico», «Fortuna Protetta» = «Fortunato Protetto» (Shielded Fortune). K5: scheda costruita nei dati (Androide Artigiano con la copia a mano al 2°); ci sono due caselle «Artigianato Specialistico — scelta», una sotto «Talento libero» e una sotto il talento del 2°, e l'avviso è solo sulla riga a mano. L1: con la classe Guerriero già scelta il selettore segna «Blocco con lo Scudo» come «Già selezionato» e non lo fa prendere; il caso si ottiene scegliendo il talento del retaggio **prima** della classe (la casella si chiama «Talento di retaggio»); la parte in inglese a 375 è riletta sulla scheda rimessa nello stesso stato dai dati salvati.

**N-M (M1-M7):** M1-M5 lette sulla carta tra le Azioni e nel suo dettaglio a 1440 e a 375. M1: icona «Azione Gratuita», dettaglio e stampa in italiano (+13 → +16 in M10, spunta consumata dal tiro). M2: «Ospitare lo Spirito» senza icona né costo; la carta è alta come le altre e il nome comincia dove le altre hanno l'icona; in stampa il riquadro del costo è vuoto. M3 e M4 con «1 Azione», M5 «Azione Gratuita». La stampa (M1, M2) è letta dalla pagina `/print` in un riquadro largo 1200 px.

**N-M8:** in `docs/audit/flussi-noti.json` le due voci di `mutaforma-tipi` sul Beastkin **ci sono ancora**. Il commit `0f1dde8f0` ha tolto solo il conteggio del giro «normale» (`n.normale`); resta `n.completa: 1`. Il comportamento nell'app è quello corretto (M6, M7).

**N-M9:** il report chiede solo che l'elenco noto «possa cambiare»: serve `qa:lingua-layout`, non lanciato.

## Difetti

### DIF-1 (J3, bassa): «Disable Hazard» in inglese nel «solo se»
- **Passi:** Umano con background «Marchiato dalla Maledizione» → pannello situazionale → modificatori opzionali (riga spenta o accesa).
- **Atteso:** condizioni in italiano («maledizione», «disattivare un pericolo»).
- **Visto:** «+2 Circostanza – Tutte le abilità (…; solo se: Tratto origine: Maledizione, Effetto con tratto: Maledizione, **Disable Hazard**)», a 1440 e a 375, con +2 e con −2. Il resto della riga passa: spenta elenca i due −2 «dipende anche dal tiro», accesa le due spunte diventano −2.

### DIF-2 (C2-C4, bassa): in stampa «Blocco con lo Scudo» è scritto due volte
- **Passi:** Guerriero (o Campione, o Custode) di 3° → Menu → «Stampa / Salva come PDF» → pagina 2, «Talenti di classe e di archetipo, privilegi di classe», riga del 1°.
- **Atteso:** il talento una volta sola.
- **Visto:** Guerriero «Blocco con lo Scudo, Colpo Reattivo, Blocco con lo Scudo»; Campione e Custode: due volte nella stessa casella (il privilegio e il talento concesso). Il Magus Sparkling Targe lo ha una volta. La reazione tra le azioni stampate è una sola. A schermo privilegio e talento stanno in sezioni diverse.

### DIF-3 (C6, bassa): al Guerriero Leggendario resta scritto il privilegio «Blocco con lo Scudo»
- **Passi:** Guerriero di 3° con Warrior of Legend.
- **Atteso:** niente Blocco con lo Scudo.
- **Visto:** il talento e la reazione non ci sono (giusto), ma il nome compare ancora tra i privilegi di classe: riga del 1° nel piano (1440 e 375), «Privilegi speciali» nella scheda Talenti a 375 e casella dei privilegi in stampa («Tenace, Colpo Reattivo, Blocco con lo Scudo»). Il giocatore può credere di averlo. Origine (nuova o preesistente) non verificata.

## Fuori lista

- **FL-1 (media):** Pistolero Spellshot di 15° senza talenti: tra le Azioni compaiono come «Talento» anche le gesta delle altre Vie («Abbatterli», «Aprire un Varco», «Ricarica Coperta», «Un Colpo, Una Morte» e altre, 24 carte in tutto). È il primo «Seguito» di `fix-1k-azioni.md`, lì non provato sulla scheda.
- **FL-2 (bassa):** a 375, scheda Abilità: quando compare la colonna «Altri» (es. Samsarano) i nomi si spezzano a metà parola («Acroba/zia», «Diplom/azia», «Medici/na»). Nessun valore tagliato; senza la colonna la scheda va bene. Origine non cercata.
- **FL-3 (bassa):** Surki Frantumatore con il cuneo attivo: sulla carta dell'Artiglio il tratto si legge «Versatile-Force», in inglese. La tendina dell'evoluzione mostra «Digging Wedge», «Claw Spikes», «Dampening Field» (limite già dichiarato in `fix-1i-a-colpi.md`).
- **FL-4 (bassa):** finestra dell'Alchimista in italiano, riga del Formulario: «formule di **Alchemical Crafting** e del campo di ricerca sono extra».
- **FL-5 (bassa):** Animista Medium in italiano: le due spunte si chiamano «**Relinquish Control** attivo» e «**Relinquish Control**, TS contro controllo/influenza (+4)», mentre il talento è «Cedere il Controllo».
- **FL-6 (bassa):** in stampa la traccia «Morente» ha quattro caselle anche per chi ha Tenace (a schermo: «muori a morente 5»).

## Dati di prova creati (da cancellare a cura dell'utente)

**103 personaggi**, tutti con il nome che comincia per «QAO1 », nel profilo del server 5182 (se la sincronizzazione li ha portati nel cloud, vanno cancellati anche lì). Io non ho cancellato niente.

- **1k (9):** Bestiale, Willowshore, Ospite, Esemplare, Vendicatore, Spellshot 15, Periferia, Comandante, Bestiale lupo.
- **1h (7):** Androide, Halfling, Merfolk, Spiritello, Centauro, Controllo Umano, Samsarano.
- **1i (7):** Animale, Anadi, Surki Frantumatore, Surki Guscio, Custode Mago, Makari, Maledetto.
- **1f (6):** Brevic, Notorieta, Braccato, Sarangay, Orologeria, Pony.
- **1g (1):** Forme 20.
- **1d (16):** Animal Senses, ctrl Bestiale, Hold Mark, ctrl Orco, Mortal Possibility, ctrl Umano20, Kitsune Foxfire, Nato Oggetto, Erinni, Mortal maestro, AnimalSenses 375, HoldMark 375, Foxfire 375, NatoOggetto 375, Erinni 375, Mortal 375.
- **1a (4):** Strega famiglio, Strega 6, Compagno spirituale, Compagno doppio.
- **1b (4):** Rune, Fleetness, Inganno salvata, Pipistrello.
- **1c (29):** Azarketi, Azarketi Nebbia, Guerriero, Campione, Custode, Magus Targe, Guerriero Leggenda, Q01 copia a mano, Q01 copia a mano 375, Alchimista, Alchimista Bombarolo, Animista Medium, Shaman; «1c8» sopra e pari per alch, dubk, catf, die, enh, rel (quelli di alch e dubk ci sono **due volte**, per un primo giro interrotto: 16 in tutto).
- **1j e avviso (16):** «1j-d» e «1j-m» per Ambizioso, Guardia, Androide, Androide salvato, avviso Versatile, avviso Ladro, avviso Addestramento; «1j avviso Versatile senza classe» d e m.
- **1e (4):** e1d, e4d, e1m, e4m «slot senza voce».

**Sessioni GM:** nessuna creata. Usata la sessione di prova già esistente `901015FF`: solo PF di due «Pitborn Adept», tornati a 29/29; lasciata aperta. **Horatio** non è stato modificato (ultima modifica del 22 novembre). La lingua è tornata italiano.

## Non verificato

- `qa:flussi` e `qa:lingua-layout` non lanciati (D6, M9): avviano un loro server e un browser senza login.
- F7 a 375: manca la riga a schermo da leggere.
- DIF-3: non ho stabilito se ci fosse già prima dell'ondata 1.
- Stampa: controllata dal testo della pagina `/print` (finestra larga 1200 px), non su carta né in PDF.
- Le «schede salvate» vecchie sono costruite modificando i dati salvati (dichiarato riga per riga): l'app di oggi non le produce.
- Per i personaggi di prova costruiti nella pagina le scelte non richieste dalla riga restano vuote.
- Molti pulsanti sono stati premuti da script nella pagina (stessi pulsanti dell'interfaccia); Invio ed Esc di E2 ed E3 con la tastiera del pannello.

## Secondo giro

Fix di DIF-1, DIF-2 e DIF-3 (#378, `fix-qa-ondata1.md`). Branch portato a `origin/lavoro/migliorie-6` (`52785bd4a`), dati rigenerati, 5181 e 5182 riavviati, login validi. Prove a 1440 e a 375 come giocatore (server 5182), in italiano. Nessuna riga di questo giro riguarda il GM.

**Esito: i tre difetti risultano corretti. Nessun nuovo difetto nelle righe provate.**

| Punto | 1440 | 375 | Cosa si vede |
|---|---|---|---|
| DIF-1 (J3) | OK | OK | «Marchiato dalla Maledizione», spunta delle abilità spenta e accesa: il «solo se» dice «… Disattivare un pericolo». |
| DIF-2, Guerriero 3 | OK | OK | In stampa, pagina 2, riga del 1°: «Blocco con lo Scudo» una volta. Il nome compare anche una volta a pagina 3. |
| DIF-2, Campione 3 | OK | OK | Come sopra. |
| DIF-2, Guardiano 3 | OK | OK | Come sopra. |
| DIF-2, Comandante 1 | OK | OK | Come sopra. |
| DIF-2, in più: Esemplare 1 | OK | non provato | Una volta in pagina 2. |
| DIF-2, in più: Guerriero 20 | non provato | OK | Una volta in pagina 2. Druido e Forgiarune non provati. |
| DIF-3, Guerriero Leggendario 3 | OK | OK | Nessun «Blocco con lo Scudo» nel piano, nei Talenti, nelle Azioni e in stampa; a 375 neanche in «Privilegi speciali». Al 1° resta «Colpo Reattivo», talento libero «Tenace». |
| DIF-3, Dedizione del Bastione (Guerriero Leggendario 4) | OK | OK | «Manca: Blocco con lo Scudo». |
| DIF-3, talento preso a mano (generale di 3°) | OK | OK | Il talento è nel piano, nei Talenti e la reazione è nelle Azioni; in stampa una volta in pagina 2 e una a pagina 3. Al 4°, Dedizione del Bastione non segnala mancanze. |
| DIF-3, ritorno a «Guerriero standard» | OK | OK | Tornano talento libero, privilegio (piano, e a 375 «Privilegi speciali»), reazione e stampa (una volta in pagina 2). La scelta è stata cambiata dall'interfaccia a 1440; a 375 è stato guardato il risultato. |

**Limite sul talento preso a mano:** ho dato al personaggio un Brocchiere e l'ho alzato a 1440 (CA da 15 a 16). Non ho trovato un comando che applichi da solo la riduzione del danno della reazione, quindi «funziona» vuol dire: reazione presente, prerequisito soddisfatto e stampa corretta.

**Informazione richiesta (non è un difetto):** sì, nel piano del 1° del Guerriero «Blocco con lo Scudo» compare in **due righe**: «Talento libero: Blocco con lo Scudo» e, più sotto, la riga del privilegio «Blocco con lo Scudo» (dopo «Colpo Reattivo»). Succede a 1440 e a 375 («Creazione»). A 375, «Talenti» → «Privilegi speciali» mostra solo la riga del privilegio.

**Dati di prova di questo giro** (profilo del 5182, da cancellare insieme ai «QAO1»; se sono finiti nel cloud, anche lì): **3 personaggi**, copie di «QAO1 1c Guerriero Leggenda» fatte duplicando i dati salvati nel browser (per quello del Bastione anche il livello 4 è impostato nei dati):

- «QAO2 WoL base» (3°, ora Guerriero standard);
- «QAO2 WoL a mano» (4°, Blocco con lo Scudo preso a mano, Brocchiere);
- «QAO2 WoL bastione» (4°).

I 103 «QAO1» ci sono ancora tutti. Nessuna sessione GM creata, Horatio non aperto, niente cancellato nel cloud. La lingua è rimasta italiano.

**Non verificato:** DIF-1 in inglese; stampa su carta o in PDF (controllata dal testo e dall'aspetto della pagina `/print`); doppia classe con un Guerriero Leggendario; `qa:flussi` e `qa:lingua-layout`. Molti pulsanti sono stati premuti da script nella pagina.
