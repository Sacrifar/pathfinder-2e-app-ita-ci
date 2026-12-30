# Benedire e gli altri nomi di incantesimo sbagliati nelle descrizioni (branch claude/fix-benedire-desc)

## Esito

La descrizione di Benedire scrive «Benedire può controbilanciare» (prima: «Benedizione», che è Benediction). Stessa correzione per tutti i casi trovati nelle descrizioni italiane degli incantesimi, col nome preso dalla mappa `names` di `spells.it.json`. Nessun nome nuovo. Guardie verdi sulla base `4d74a5749`.

## File e comportamento

- `src/data/i18n/spells.it.json`: solo testi delle descrizioni (92 righe).
- `src/data/translations.ts`: la descrizione breve di Eternal Blessing diceva «Lancia benedizione come incantesimo di focalizzazione»; il talento dice che sei sempre circondato da Benedire.
- `src/data/nomiIncantesimiNelleDescrizioni.test.ts` (nuovo): quattro controlli (casi nominati, citazioni in chiaro, etichette dei link, nome proprio) con elenco chiuso delle eccezioni in prosa.

### Nomi di un altro incantesimo (stesso difetto di Benedire)

| Dove | Prima | Dopo |
|---|---|---|
| Bless | Benedizione (= Benediction) | Benedire |
| Earth and Sky → Gentle Landing | atterraggio morbido (= Soft Landing) | Atterraggio Dolce |
| Parch | disseccare (= Desiccate) | Inaridire |

### Altri incantesimi citati col nome sbagliato

Testo: Dispel Magic (dissolvi/dissolvere magie → Dissolvi Magia, due descrizioni), Detonate Magic (detonazione magica → Detonare la Magia), Detect Magic (individuazione della magia → Individuazione del Magico), Truesight (vista del vero → Vista Verace), Freeze Time (fermare il tempo → Tempo Congelato), Summon Animal (evocare animale → Evoca Animale), One with Plants (creatura vegetale → Unione con le Piante), Disintegrate (in inglese → Disintegrare). Maiuscole in «Maledizione»/«Benedizione» di Benediction e Malediction.

Etichette dei link: Gust of Wind (Folata → Raffica di Vento), Dispel Magic (Dissolvere → Dissolvi Magia), Force Barrage (Raffica → Sbarramento di Forza), Warp Mind (Distorcere → Deformare la Mente), Breath of Life (Soffio → Respiro di Vita), Atone (Espiazione → Espiare), Acid Splash (Spruzzo di Acido → Spruzzo Acido), Summon Animal (Evocare → Evoca Animale), Falling Stars (Stella Cadente → Stelle Cadenti).

### Incantesimi che chiamavano se stessi con un altro nome (o in inglese)

Ballata Rasserenante, Flagello, Deformare la Mente, Forma Donatrice di Vita, Individuare Scrutamento, Escrescenze Orribili, Lanterna del Mietitore, Dominio di Protezione, Spingere il Destino, Doppio d'Ombra, Respiro di Vita, Soggiogare, Faro Vitale, Pulsazione della Civiltà, Ipnotizzare, Disseccare, Casa delle Pareti Immaginarie, Mascherare la Magia, Postura dei Venti Selvaggi, Posizione delle Ombre Aggrappate, Ira di Medusa, Vista del Divinatore, Spingere le Probabilità, Accordo Celeste, Sguardo di Brace, Patto Daimonico, Officina Itinerante, Richiamo Verminoso, Marchio del Giustiziere, Stella dello Zenit, Mina Animus, Torrente di Luce Interiore, Campo Radiante, Salva di Schegge, Estrazione Umbrale, Lama Ardente, Respiro di Siccità, Pantano di Carogne, Imitare la Fauna, Bacio della Falena d'Ossa, Viticci Tonificanti, Reclamare Maledizione, Flagello Corallino, Connessione Vitale, Accelerazione Magnetica, Raggio di Luce Lunare, Pantano Onirico, Indicare la Strada, Segno della Convinzione, Trascrivere il Conflitto, Avanzata dell'Onda Indomita, Muro della Virtù, Respiro d'Inverno, Rappresaglia Anatematica, Porta sull'Aldilà, Forma del Famiglio, Formazione Protettiva, Trascrivere l'Istante, Pestilenza Abissale, Rovina del Bandito, Esalazioni Infiammabili, Mano Potente, Malfattori Speculari, Sifone d'Ombra, Riscrivere la Possibilità, Pulsazione Abrasiva, Balzo d'Ombra, Non Vacillerò Non Fuggirò, Incantesimo di Summerland, Furia del Poltergeist, Abissi Affamati.

## Lasciati com'erano

- Prosa, non nomi: le voci di `OWN_NAME_AS_PROSE` nel test; «parole melliflue», «mettere radici», «soffio di vento» e simili.
- Capacità delle forme che hanno lo stesso nome inglese di un incantesimo: «Manto di Fiamme» (Monstrosity Form), «Pietre Acuminate» (Element Embodied).
- La «Piaga Abissale» dei testi delle creature (Night Hag) è una capacità, non l'incantesimo.
- «Benedizione» in talenti, oggetti, background e creature: sono benedizioni in prosa o nomi di attivazioni, nessuna indica Benedire.

## Follow-up (fuori ambito: oggetti e talenti)

Etichette di link a incantesimi diverse dalla mappa: 5 in `equipment-combat.it.json`, 1 in `equipment.it.json`, 5 in `feats.it.json` (per esempio Carryall «Disco Fluttuante» invece di «Portatutto», Qi Blast «Esplosione di Ki»).

## Comandi eseguiti

- `npx vitest run src/data/nomiIncantesimiNelleDescrizioni.test.ts src/data/i18n src/i18n/glossarioVietati.test.ts src/data/translations` (2 fork): 25 file, 496 test verdi.
- `npx eslint` sul test e su `translations.ts`: pulito.
- test:guardie: esito tutto verde (principale 4714, audit 160, isolati 7), 530 s, dopo l'unione della base `4d74a5749`.
- `check:delegato` (con `tsc -b`, senza `--audit`): vedi la riga sotto la checklist.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | Sì, tutti e quattro |
| 2 | Stringhe in entrambe le lingue | Cambiano solo testi italiani |
| 3 | Nomi inglesi nell'interfaccia italiana | Tolti i nomi propri rimasti in inglese |
| 4 | Slug e `_id` | Nessuna chiave toccata |
| 5 | Livello | Non applicabile |
| 6 | Righe inerti nel pannello situazionale | Non applicabile |
| 7 | Dati calcolati salvati | Non applicabile |
| 8 | Desktop e mobile | Solo testo; non provato nel browser |
| 9 | Doppia applicazione | Non applicabile |
| 10 | Il report dice quello che fa il codice | Sì |
| 11 | Regola dal manuale | Eternal Blessing: letta la description completa del talento |
| 12 | Advisor | Consultato prima di scrivere e dopo |
| 13 | Estensione ad altri oggetti | Link di oggetti e talenti: vedi «Follow-up» |
| 14 | Test di tutta l'area | 25 file di traduzioni, poi le guardie |
| 15 | Tutte le strade dello stesso dato | Cercate le vecchie stringhe altrove: nessuna che conti |
| 16 | Collisioni e doppioni | Nomi presi dalla mappa `names` |

`check:delegato` (senza `--audit`): VERDE (tsc 0 errori, eslint 0 problemi, fixture QA e il test nuovo verdi).

## Test visti rossi prima del fix

I quattro test del file nuovo erano rossi sulla base 623c75041: 11 etichette, 9 citazioni in chiaro, 73 nomi propri, Benedire.

## Da ricontrollare nel browser

- In italiano, descrizione di Benedire: «Benedire può controbilanciare Flagello»; descrizione di Flagello: «Flagello può controbilanciare Benedire».
- Descrizione di Muro Cromatico: i link dicono «Sbarramento di Forza», «Deformare la Mente», «Dissolvi Magia».

## Non verificato

- Nessuna prova nel browser.
- Il test sul nome proprio si accontenta che il nome giusto compaia una volta: un secondo punto con un nome diverso non verrebbe segnalato. Contate a mano le descrizioni con meno citazioni dell'originale (cinque): nessuna variante sbagliata.
- La ricerca delle citazioni in chiaro (senza link) di nomi di una sola parola si basa sul contesto («lanci X», «come X»): una citazione scritta in altro modo può essere sfuggita.
