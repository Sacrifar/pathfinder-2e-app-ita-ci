# Effetti sull'arma scelta (selettore `{item|flags…}-damage|attack`)

Branch `claude/fix-selettore-arma` da `lavoro/migliorie-6` (84dc22865).

## Esito

Il selettore compare in 121 regole di 75 voci, tutte nelle cartelle degli effetti: in talenti, oggetti e privilegi (regole proprie) non compare mai. Nessuna era nella libreria degli effetti (la libreria escludeva le scelte su un oggetto posseduto e i `DamageDice`): oltre a non
essere letti, non si potevano nemmeno accendere. Ora 47 sono in libreria: da «+Bonus → Effetti» si sceglie l'arma dell'inventario, e l'effetto vale per il Colpo di quell'arma e solo per quella.

| Cosa | Come |
| --- | --- |
| Dove si salva la scelta | `ActiveEffect.choices[<flag>]` = `instanceId` della voce d'inventario, come l'arma designata (`designatedItems.ts`) |
| Fasciature dei Colpi Potenti | scelte come «arma», valgono per tutti i Colpi senz'armi |
| Tratti, materiale, specializzazione critica | sulla carta dell'arma scelta: Santificato (Impeto d'Arma, Arma dell'Araldo), versatile fuoco (Fiamme Funebri), sacro/empio come scelto col talento (Sangue e Spirito), ferro freddo/argento (Bagliore Prezioso), specializzazione critica (Armamenti Celestiali) |
| Arma tolta dall'inventario | la scelta resta salvata e non fa niente; la scheda degli effetti accesi lo dice |
| Parte sempre attiva (danno extra, bonus, rune, tipo di danno) | nel Colpo: riga, dettaglio, tiro, stampa, anteprima delle opzioni dell'arma |
| Persistente, solo sul critico, condizioni sul bersaglio | pulsanti «Danno persistente» e spunte del tiro di quell'arma |
| Pannello situazionale | nessuna riga |

## File

- Nuovo `src/utils/weaponChoiceEffects.ts`: armi proposte, etichetta della scelta, bonus/danno/rune per Colpo, pulsanti e spunte.
- `src/data/effect-library.json` (+47 voci), `src/data/effectLibrary.ts` (scelta `weapon`, nomi «… (Arma)»), `src/data/effectNamesIt.ts`.
- `src/data/errataSystem.ts`: Funeral Flames (1d6 persistente, 1d8 contro non morti) e Emblazon Armament (solo la metà sull'arma).
- `src/utils/strikeData.ts` (`applyWeaponEffects`, rune), `pf2e-math.ts` (`buffsWithWeaponEffects`), `damageBreakdown.ts`, `weaponOptionalModifiers.ts`.
- `src/utils/effectInstances.ts`: le regole con quel selettore non arrivano ai lettori generali.
- Interfaccia: `EffectLibraryPicker.tsx` (armi del personaggio, avviso se non ce n'è una adatta), `effectDescribe.ts` («Nel Colpo di: …»), `effectChoiceLabels.ts`, `WeaponsPanel.tsx`
  (anteprima delle opzioni), `GMEffectApplyPopover.tsx` (il GM non vede le 5 penalità sull'arma: non ha l'inventario del giocatore), `i18n/en.ts` e `it.ts`.
- Audit: `loader.fidelity.audit.test.ts` e `ruleCoverage.ts` contano come lette le regole che `weaponChoiceEffects.ts` legge (`isWeaponChoiceRule`); 4 voci «volutamente ignorate» con motivo
  (tre interruttori che sono già la spunta o la condizione sul Colpo, e il bonus di Disarmare che va all'avversario) e in `ruleCoverage.json` la Durezza di Arma Blasonata.

## Voci in libreria (47)

- Incantesimi: Draw the Lightning, Funeral Flames, Helpful Reload, Precious Gleam, Serrate, Shillelagh, Sun's Fury, Weapon Surge.
- Oggetti: Beastmaster's Sigil (arma a distanza), Commandant's Scabbard, Conduct Energy, Energized Cartridge, Energizing Rune, Flaming Star, Grim Sandglass, Grudgestone, Jolt Coil,
  Mighty Counterweight, Oath of the Devoted, Pickled Demon Tongue, Polished Demon Horn, Rime Crystal, Sanguine Fang, Slayer's Stone, Spiny Lodestone, Thorn Triad, Trinity Geode,
  Valorous Coin, War Blood Mutagen (4 versioni).
- Talenti e capacità: Apparition's Enhancement, Blood and Spirit, Celestial Armaments (e Alleati), Emblazon Armament, Herald's Weapon, Left-Hand Blood, Lightning Armillary,
  Prayer-Touched Weapon, Tail Toxin.
- Subiti: Weapon Tampered With (2), Disarm (Success), due penalità -2 del Mazzo dei Fallimenti Critici.

## Lasciati fuori

- Già modellati altrove: Blink Charge, Bespell Strikes, Divine Weapon, Sanctify Armament, Emblazon Energy, Psi Strikes, Offensive Boost, Poison Weapon (e Improved, Deadly), Shadow Sheath.
- Con motivo: Conductive Weapon (runa folgorante e dado sostituito contro il metallo), Extract Poison (serve un numero di livello), Hand of the Apprentice (tiro per colpire con
  incantesimo, non un Colpo), Commanding Draw (tiro doppio), Drop of Convergent Waters (modifiche dell'oggetto e della gittata), Phantasmal Doorknob, Emblazon Antimagic e Shining
  Arms (solo note), Phasing Trine (CA del bersaglio), Consume Energy (capacità deviante), Crash Against Me (vale per il nemico), Helpful Tinkering (innovazione dell'alleato), Mutate
  Weapon (gradino del dado), Starlit Transformation (l'arma diventa dardi), Walking the Cardinal Paths (contenuto d'avventura).
- Effetti di capacità dei mostri (`bestiary-effects`): Invoke Rune (arma del gigante delle rune) e Temper Armament (+1 di circostanza al danno di un'arma, o +1 Durezza).

## Parti non modellate delle voci in libreria

- La nota del critico di Celestial Armaments (TS o accecato): resta nel testo dell'effetto.
- Metà sullo scudo (+1 alla Durezza) di Emblazon Armament. (I PF temporanei di Valorous Coin ci sono: test.)
- La scelta propone tutte le armi adatte dell'inventario, impugnate o no.
- Durate («prossimo Colpo», «1 round»): l'effetto resta acceso finché il giocatore non lo toglie, come gli altri effetti della libreria.

## Checklist

1. Test rosso prima: sì per il primo giro (sotto). I test del secondo giro (tratti, materiale, specializzazione critica, PF temporanei, cartuccia, mano sinistra) sono scritti dopo il codice e non sono stati visti rossi.
2. Stringhe nelle due lingue: sì (`effects.choiceLabel.*`, `effects.noWeapon`, `effects.weaponGone`, `effects.onWeapon`, condizioni delle spunte).
3. Nomi inglesi e slug in italiano: i 47 hanno un nome italiano; la scelta salvata è un `instanceId` e a video c'è sempre il nome dell'arma.
4. Slug e `_id`: l'arma è identificata dalla voce d'inventario, non da slug né `_id`.
5. Livello: i numeri con `@item.level` seguono rango o livello dell'effetto; Tail Toxin segue il livello della scheda.
6. Righe inerti nel pannello situazionale: nessuna riga (test).
7. Dati calcolati non salvati: bonus, rune e danno sono derivati a ogni lettura; si salva solo la scelta.
8. Desktop e mobile: 1440 e 375, IT ed EN.
9. Doppia applicazione: le regole con quel selettore sono tolte dai lettori generali; gli effetti già modellati altrove sono rimasti fuori; bonus di oggetto non si sommano.
10. Report = codice: sì.
11. Regole e casi limite: Funeral Flames corretta in errata; Bende, arma tolta, nessuna arma adatta coperti.
12. Advisor: consultato sul meccanismo e a lavoro finito.
13. Estensione ad altri oggetti: fatte tutte le voci con lo stesso selettore, tranne quelle elencate sotto «Lasciati fuori».
14. Test dell'area: sì (sotto).
15. Tutte le strade dello stesso dato: carta, dettaglio del danno, tiro, stampa (`getEquippedStrikeItems`), anteprima delle opzioni dell'arma.
16. Collisioni e doppioni: due copie della stessa arma restano distinte (test).

## Test visti rossi prima del fix

`src/utils/weaponChoiceEffects.test.ts`: 23 su 25 rossi prima del collegamento (i due verdi lo erano a vuoto, senza voci in libreria).

Rilievo B1 della revisione (Fiamme Funebri): il test chiedeva solo i due pulsanti base e ne ha trovati sei, poi verde.

## Rilievo B1 della revisione

Il fuoco persistente di Fiamme Funebri lo infligge il Congedo dell'incantesimo dopo il colpo, non il Colpo: ora ha solo il pulsante base (1d6, e 1d8 contro i non morti), senza ×2 e ×3
(`errataSystem.ts` `notFromStrike`, `weaponOptionalModifiers.ts`). Ho riletto i testi dei 47 effetti: è l'unico con un danno che non viene dal Colpo. Sangue della Mano Sinistra e
Tossina della Coda restano con ×2 e ×3: il loro persistente scatta col colpo di quel Colpo. Sigillo del Domatore, Conduct Energy e Cartuccia Energizzata sono già «solo sul critico».

## Test e comandi

- Nuovi: `weaponChoiceEffects.test.ts` (ogni voce cambia l'arma scelta e non la sua copia, più i casi con i numeri), `EffectLibraryPicker.weaponChoice.dom.test.tsx`.
- Aggiornati: `activeEffects.test.ts` (tetto a 500, 53 subiti, voci sull'arma provate a parte), `allyExtraRules.test.ts`, `effectSuggestions.test.ts` (conteggi per fonte), `__fixtures__/effectsWithoutSource.ts` (+6).
- 140 file che importano `strikeData`, `weaponOptionalModifiers`, `damageBreakdown`, `errataSystem`: 2334 test verdi (prima del riordino finale di `strikeData` per l'anteprima; dopo ho rilanciato i file di finestra, opzioni dell'arma e il test nuovo).
- 47 file della libreria degli effetti, poi 30 file di finestra, opzioni dell'arma e cicli di import (`importCycles`, `chunkCycles`): verdi dopo gli aggiornamenti.
- `eslint` sui file cambiati: 0 errori (4 avvisi preesistenti).
- `traitLabel.ts`: in inglese `versatile-fire` si legge «Versatile Fire» (prima «Versatile-Fire»), per tutte le armi. Nel tiro del danno nessun lettore usa i tratti `versatile-*`
  (il Danno della Clava con Fiamme Funebri non è stato tirato).
- Secondo giro (tratti, materiale, specializzazione, audit): `weaponChoiceEffects.test.ts` 35 verdi (con `traitLabel` e i tratti italiani: 54); 105 file che importano `strikeData`, `weaponStrikeView`, `weaponChoiceEffects` o
  `WeaponsPanel`, più i cicli di import: 1737 test verdi.
- `vitest.isolated.config.ts gameDataModuleScan`: 2/2.
- Audit che leggono la libreria (`loader.fidelity`, `ruleCoverage`, `rangeRules`, `testoItLib`, `totmRollOption`): 120/120. Sul primo commit (3f50ce500) `loader.fidelity` e
  `ruleCoverage` erano rossi: corretto in questo giro.

## Controlli finali (col via del coordinatore, sullo stato di `aa7740cd0`)

- `npm run check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (`tsc -b` 0 errori, eslint 0 problemi su 27 file, test dei file cambiati 26 file verdi; «area» saltata, senza `--allow`).
- `npm run test:guardie` (con gli audit): tutto verde in 636 s (principale 89 file, 4988 test; audit 12 file, 160; isolati 3 file, 14).

## Verifiche nel browser (dev server, Playwright)

1440 e 375, IT ed EN, effetto acceso dalla finestra «+Bonus → Effetti», Guerriero 16 con Spada Lunga e Pugnale:

- Zanna Sanguigna superiore sul Pugnale: i tre pulsanti del sanguinamento (1d6) solo sul Pugnale; il tiro parte.
- Impeto d'Arma sulla Spada: attacco +23 → +24, danno 1d8+7 → 1d8+7 +1d6 spirituale; Pugnale e Pugno invariati; l'anteprima di «Opzioni arma» dà gli stessi numeri.
- Pietra del Rancore superiore sulla Spada: spunta +5 solo sulla carta della Spada.
- Senza armi: avviso e «Attiva» spento. Nessuno scorrimento orizzontale.
- Tiro con Impeto d'Arma sulla Spada: Attacco con +24; Danno «(+1d6 spirituale)», d8 + d6 + 7.
- Pietra dell'Uccisore («Funghi e vegetali»): spunta «solo se: Tratto bersaglio: Fungo o Tratto bersaglio: Pianta» solo sulla Spada. Fiamme Funebri sulla Clava: Clava +1, versatile
  fuoco, pulsanti 1d6 e 1d8 «non morti».
- Triade di Spine sulla Spada (1d4 sanguinamento) e Sigillo del Domatore su un Arco Lungo Composito (solo critico, con la condizione), invariato il resto.
- Impeto d'Arma e Bagliore Prezioso insieme: «Santificato» sulla Spada, «Ferro freddo» sul Pugnale.

## Non verificato

- Gli audit di `audit:effects` che `test:guardie` non lancia (restano alla CI).
- B1 nel browser: Fiamme Funebri coi soli pulsanti base è coperto dal test, non rivisto a schermo.
- Nel browser: Fasciature dei Colpi Potenti, Shillelagh, Arma dell'Araldo, Armamenti Celestiali, Sangue e Spirito, stampa della scheda (coperti solo dai test, la stampa da nessun
  test dedicato).

## Da ricontrollare nel browser

| Scheda | Passi | Atteso |
| --- | --- | --- |
| Guerriero 16 con Spada Lunga e Pugnale | +Bonus → Effetti → «Zanna Sanguigna (Arma)», Superiore, Pugnale, Attiva | pulsanti «Danno persistente 1d6 sanguinamento» (anche ×2 e ×3) solo sul Pugnale; effetto acceso con «Nel Colpo di: Pugnale» |
| stessa | «Triade di Spine (Arma)» e «Sigillo del Domatore (Arma a distanza)» con un Arco lungo | Triade: sanguinamento persistente sull'arma scelta; Sigillo: solo sul critico, con la condizione sul bersaglio adiacente |
| stessa | «Impeto d'Arma» sulla Spada | Spada +24/+19/+14, 1d8+7 +1d6; Pugnale invariato; stesso risultato in «Opzioni arma» |
| stessa | «Pietra del Rancore», Superiore, Spada | spunta «+5 … (solo se: contro la creatura che ha attivato la pietra)» solo sulla Spada |
| stessa, poi togliere il Pugnale | con la Zanna accesa sul Pugnale | l'effetto dice «arma non più nell'inventario»; nessun errore |
| Monaco con Fasciature dei Colpi Potenti | «Impeto d'Arma» sulle Fasciature | vale per il Pugno e gli altri Colpi senz'armi |
| Guerriero con Spada Lunga e Pugnale | «Impeto d'Arma» sulla Spada, «Bagliore Prezioso» (Ferro freddo) sul Pugnale | etichetta «Santificato» solo sulla Spada, «Ferro freddo» solo sul Pugnale |
| Mago con una Spada Lunga | «Armamenti Celestiali» sulla Spada | la carta mostra la specializzazione critica della spada |
| Personaggio col talento Sangue e Spirito (empio) | accendere «Sangue e Spirito» su un'arma tagliente | etichetta «Empio» su quell'arma |
| qualsiasi scheda senza armi | «Zanna Sanguigna (Arma)» | «Nessun'arma adatta nel tuo inventario», «Attiva» spento |
| GM in sessione | «Applica effetto…», cercare «Disarmare» | le penalità sull'arma non sono in elenco |
| Guerriero con una Clava | «Fiamme Funebri» sulla Clava, rango 1 | solo «Danno persistente 1d6 fuoco» e «1d8 fuoco (non morti)», nessun pulsante ×2 o ×3 |

## Decisioni richieste

1. Va bene la divisione in libreria / lasciati fuori qui sopra? In particolare Poison Weapon (e Improved, Deadly): sono già gestiti dal Ladro, ma mi sembra che diano solo 1d4; da verificare in un lotto a parte.
2. Il GM non può applicare le cinque penalità sull'arma (non ha l'inventario del giocatore): le accende il giocatore dal filtro «Subiti».

## Seguiti non miei (dal lotto precedente)

- L'artiglio del Piscodaemon mostra 2d10 invece di 2d10+10.
- «Glaive» non tradotto nella scheda Forma in italiano.
- Nome «Intimidazione Furiosa» in attesa di approvazione.
