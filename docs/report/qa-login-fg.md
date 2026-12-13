# QA con login: giro F (#159-#161), correzioni #163, lotto G0 (#168)

## Esito
**Tutte le 10 righe provate: 10 OK** (la 7 con una nota: la spesa dell'amp è stata simulata). Nessun KO sulle righe. Alcune anomalie minori fuori lista (in fondo). Nessun codice modificato; nessun test eseguito.

Dev server del worktree su porta 5201, fermato a fine lavoro. GM: browser integrato (account «Fabio Gatti»). Giocatore: Chrome (account «Sacrifar», 1568 px). Sessione GM di prova: **BAE76073**; sessione senza GM: **698B7268**. Il pannello integrato era circa 800x367 (poi 1918x882): le righe a 1440+ valgono per il layout desktop; i 375 px sono l'emulazione mobile del browser integrato.

## Tabella righe

| # | Riga | D (1440+) | M (375) | Note |
|---|---|---|---|---|
| 1 | Badge «Vince i pareggi» (Pilgrim's Token) | OK | – | Con gettone (talento `pilgrim's-token` + oggetto «Pilgrim's Token»): nel pannello Iniziativa del giocatore «Arsenale QA FG L12: 15 · Vince i pareggi». Senza gettone (Spadaccino Q19f, stessa sessione): «Spadaccino Perfetto QA L16: 15», nessun badge. Il badge sta nell'elenco d'iniziativa **del giocatore** (`SheetInitiativePanel`), non nel tracker del GM; compare quando l'iniziativa ha un totale. Screenshot: `r1-con-gettone.jpg` |
| 2 | Danno persistente dei Colpi (Persistent Boost, Elemental Ammunition) | OK | – | Inventore L20 (Q17c + `persistent-boost`): GM vede «Danno persistente: Pugno - Potenziamento Persistente (1d8 fuoco persistente) = 1, 1d8 [1]» e il critico «(1d8) ×2 = 2 [1]». Ranger con Munizioni Elementali caricate nell'Arco Corto: «Danno persistente: Arco Corto - Munizioni Elementali (Moderate, Fuoco) = 8, 2d4 [4,4]» e «critico (×2) … = 10, (2d4) ×2 = 10 [4,1]». Tipo in italiano («fuoco»). Screenshot: `r2-gm-persistente-boost.jpg`, `r2-gm-munizioni-elementali.jpg` |
| 3 | Imposizione delle Mani (7d6 vitalità) + Giuramento dell'Uccisore | OK | – | Campione Q07b + `oath-of-the-slayer`: apre dal pannello dadi con la spunta «+3 Giuramento dell'Uccisore»; il GM vede «Tiro del danno: Imposizione delle Mani (+3 Giuramento dell'Uccisore) = 29, 7d6+3 vitalità [5,3,4,4,1,4,5]» (somma corretta). Screenshot: `r3-r6-gm-lay-on-hands-pugno.jpg` |
| 4 | Tiri del giocatore in sessione senza GM (B6) | OK | OK | Chrome (Campione) crea la sessione 698B7268; Fabio entra col Chierico. Tre tiri pubblici di Imposizione delle Mani (25, 20, 28) arrivano tutti nel registro dell'altro giocatore, la coda non si blocca. A 375: registro e iniziativa senza overflow. Screenshot: `r4-senza-gm-altro-giocatore.jpg`, `m375-sessione-giocatore.jpg` |
| 5 | Rune condizionali per arma (B5) | OK | – | Guerriero con Spada bastarda e Spada lunga entrambe «Colpitore Fiammante»: acceso «1d6» sulla bastarda, la lunga resta spenta. Pannello dadi: bastarda «2d8 + 7+1d6», lunga «2d8 + 7» |
| 6 | Carta del Colpo = finestra dadi = tiro al GM (B1) | OK (nota) | – | Pugno dell'Inventore con Offensive Boost: carta «1d4+6 +1d6», finestra «1d4 + 6+1d6», GM «1d4 + 6+1d6 [4,3] = 13» (4+3+6). Coincidono. Nota: l'etichetta del tiro è «Tiro del danno: Pugno ()» con parentesi vuote (vedi anomalie) |
| 7 | Psichico d'archetipo: stessa Riserva (B8) | OK (spesa simulata) | – | Guerriero con Psychic Dedication + Basic Psychic Spellcasting + Psi Development: il modale «Archetipo Psichico» mostra «Riserva di Focalizzazione 1 / 1» come la scheda (1 punto). Portata la riserva a 0 nel salvataggio (`spellcasting.focusPool.current = 0`) il modale mostra «0 / 1». «Rifocalizza» non c'è più nel modale («Si rifocalizza dalla finestra Riposo»). **Non provato** il percorso reale con un amp: nell'app gli amp stanno solo nel modale della **classe** Psichico (`PsychicAmpPanel`), non c'è un pulsante amp per l'archetipo, e l'icona del punto nella tab Incantesimi non spende |
| 8 | Tratto «Cineticista» (B9) | OK | – | Cinetista Q08: tab Impulsi con 15 badge «Cineticista» (`trait-kineticist`), «Kineticist» mai presente in nessuna tab |
| 9 | Bloodknuckles + Bendaggi (#163) | OK | – | Monaco con Nocche Sanguinose impugnate + Bendaggi investiti: sulla carta delle nocche «Hai indossato un secondo paio di guanti (Fasciature dei Colpi Potenti): vale un solo set di rune…». Tolti i Bendaggi (un solo paio): nessun avviso |
| 10 | Aura di Fede (Campione Q07b) accettata da un secondo giocatore | OK | OK | Il Chierico (account Fabio, sessione senza GM) vede in «Dagli alleati» «Aura di Fede — da Campione Aura di Fede QA L14 (aura del campione (4,5 m; 9 m con Espandere l'Aura))»; spuntandola diventa la carta «Aura di Fede da Campione…: I tuoi Colpi ottengono il tratto sacro» e il Pugno mostra «Sacro». L'offerta sparisce da «Dagli alleati». A 375 la carta sta nella tab Difesa, senza overflow. Screenshot: `r10-aura-di-fede-attiva.jpg`, `m375-aura-difesa.jpg` |

### 375 px, viste di sessione
- GM (Iniziativa, Mostro, Cerca, Sessione): `scrollWidth` 375, nessun elemento fuori dal viewport. `m375-gm-iniziativa.jpg`.
- Giocatore in sessione (`/join`): 375, nessun overflow. Scheda del Chierico, tutte le 10 tab mobili: 375.

## KO fuori lista (segnalato dall'utente): il danno persistente dei Colpi scrive il tipo a parole, senza icona
Altrove l'app mostra il tipo di danno con la sua icona (con `title` e nome accessibile: «perforante», «acido»…). I pulsanti del danno persistente **dei Colpi** (`PersistentStrikeButtons`) scrivono invece «fuoco» nel testo e il `title` contiene «2d4 fuoco»: nessuna icona (0 `svg`/`img` nel pulsante), nessun `aria-label`. Verificato a 1440+ (Chrome, 2040 px) e a 375 px (emulazione mobile). Causa probabile (verificata con grep, non corretta): `src/components/common/PersistentStrikeButtons.tsx:40` e `:57` compongono il testo con `localizeSpellDamage(b.damageType)` senza passare dal componente icona di `DamageFormula`.

| Dove | 1440+ | 375 | Esito |
|---|---|---|---|
| Carta del Colpo (Arco Corto con Munizioni Elementali; stesso componente per il Potenziamento Persistente dell'Inventore) | `img/qa-login-fg/k1-persistente-carta-1440.jpg`: la riga «DANNI: 1d6+2» ha l'icona del tipo, i tre pulsanti «Danno persistente 2d4 fuoco - …» sono solo testo | `k1-persistente-carta-375.jpg`: stesso difetto, i pulsanti vanno a capo su 3 righe | **KO** |
| Finestra dadi del Colpo | `k1-persistente-dadi-1440.jpg`: i pulsanti «Attacco / Danno / Critico / Triplo» hanno l'icona, i tre persistenti sono solo testo | `k1-persistente-dadi-375.jpg`: idem | **KO** |
| Incantesimi, riga dell'elenco (Spruzzo Acido) | `k1-incantesimi-riga-1440.jpg`: «3d6 ⚗ + 2 ⚗» con icona acido | `k1-incantesimi-riga-375.jpg` | OK (riferimento) |
| Incantesimi, finestra dadi | `k1-incantesimi-dadi-1440.jpg`: «Danno persistente (solo su colpo critico)» con icona fiamma e `title` «…: 3 acido persistente» | `k1-incantesimi-dadi-375.jpg` | OK: è il modello da seguire; il tipo non è nel testo visibile |

Nota: la riga della carta (`DANNI:`) mostra l'icona solo del danno normale; il tipo del persistente non è mai reso come icona. Nel registro del GM e dei giocatori l'etichetta condivisa resta a parole («(1d8 fuoco persistente)», «Moderate, Fuoco»): coerente con il resto del registro, non indagato.

## Anomalie fuori lista (non indagate)
1. **Fixture cancellate dal cloud al caricamento.** Seminando nel localStorage la fixture Q01 (e Q10) con lo stesso `id` usato nel giro m6c, al primo apertura la scheda era «404 Personaggio non trovato» e le due erano sparite dal localStorage: la sincronizzazione ha tolto i PG che nel cloud risultano cancellati (è lo stesso account). Le altre fixture (Q05, Q08, Q17b/c, Q21d, Q07b, Q19f) sono rimaste. Ho riseminato Q01 con un `id` nuovo. Coerente con una cancellazione a mano nel cloud, ma da sapere per chi riusa gli id.
2. Etichetta «Tiro del danno: Pugno ()» con parentesi vuote nel tiro del Pugno dell'Inventore (riga 6), sia nel pannello sia nel registro del GM (probabile tipo di danno non risolto per il dado d'Offensive Boost).
3. Nel nome della munizione elementale resta «Moderate» in inglese: «Munizioni Elementali (Moderate, Fuoco)».
4. Imposizione delle Mani con Giuramento dell'Uccisore: il GM vede «7d6+3 vitalità»: il +3 è danno spirituale ma finisce nella stessa formula con tipo «vitalità».
5. Dopo aver cambiato scheda nel menu mentre si è già in una sessione, la sessione continua a pubblicare la scheda vecchia (nome e dati) finché non ci si disconnette e ci si ricollega con quella nuova.
6. Il badge «Vince i pareggi» non è visibile nel tracker del GM (solo nell'elenco d'iniziativa del giocatore): se il GM dovesse vederlo, è un buco; altrimenti è voluto.

## Preparazione dei dati (fatta a mano nel localStorage di Sacrifar)
- Q01 riseminata come «Arsenale QA FG L12» (`qa0fg001…`): talento `pilgrim's-token` + oggetto Pilgrim's Token; poi Spada bastarda e Spada lunga con runa fiammante, entrambe impugnate.
- «Guerriero Psichico FG L12» (`qa0fg007…`, copia di Q01 senza gettone): Psychic Dedication, Basic Psychic Spellcasting, Psi Development.
- «Monaco Nocche FG L14» (`qa0fg009…`, da Q05): Bloodknuckles +1 striking impugnate e Bendaggi +2 striking investiti (poi tolti).
- «Ranger Munizioni FG L8» (`qa0fg002…`, da Q18): 10 Elemental Ammunition (Moderate, Fire) caricate nell'Arco Corto.
- Q17c «Inventore QA L20»: aggiunto `persistent-boost` (livello 16). Q07b «Campione Aura di Fede QA L14»: aggiunto `oath-of-the-slayer`. Q08 (Cinetista), Q19f, Q21d, Q05, Q17b, Q10 seminati dalle fixture. Nell'account Fabio: Chierico G-chierico-L5.

## Dati di prova sul cloud (da cancellare a mano)
- Sessioni **BAE76073** (GM Fabio) e **698B7268** (senza GM, creata da Sacrifar). Il dispositivo di Fabio è ancora collegato alla BAE76073 come GM e alla 698B7268 come giocatore.
- Account Sacrifar: PG «Arsenale QA FG L12», «Guerriero Psichico FG L12», «Monaco Nocche FG L14», «Ranger Munizioni FG L8», «Campione Aura di Fede QA L14», «Spadaccino Perfetto QA L16», «Cinetista QA L14», «Inventore QA L20», «Inventore QA L10», «Monaco QA L14», «Psichico QA L14» (se sincronizzati).
- Account Fabio: PG «Chierico Protezione QA», più (seminati per i 375 px del KO sulle icone, possono essersi sincronizzati) «Ranger Munizioni FG L8» e «Mago Persistente FG L10». In Sacrifar anche «Mago Persistente FG L10» (`qa0fg0aa…`, Q10o con Spruzzo Acido).

## Non verificato
- Riga 7: spesa reale di un punto con un amp (vedi sopra).
- Riga 2, critico dei Colpi: provato il tiro «critico (×2)» del persistente; il triplo (×3) non è stato tirato.
- 375 px: scheda del Campione su Chrome non misurata (misurato il Chierico nel browser integrato).
- Riga 1: il tracker del GM a 1440 non mostra il badge (si veda anomalia 6).

Lezione nuova: nessuna.
