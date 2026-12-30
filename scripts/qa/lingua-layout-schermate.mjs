// Catalogo delle schermate di `npm run qa:lingua-layout`: quelle di `layout-schermate.mjs` (modali di tutte le classi comprese)
// più quelle che l'inventario della copertura segnava «senza controllo di layout», lato GM per primo.
//
// Campi di una schermata (vedi `eseguiGiro`): nome; fix (+ variante) o url; apri(page, V) = passi per arrivare allo stato; attendi =
// selettore che DEVE comparire (prova che si è aperta); scope = radice dei controlli quando c'è una finestra sopra la pagina;
// vps = larghezze in cui esiste ('desktop' | 'mobile'; senza, tutte e due; 768 lo aggiunge PRINCIPALI, in fondo); scena = 'gm' |
// 'giocatore' (sessione finta); lista = righe di un selettore da contare; scelta = come si riconosce la riga scelta; carta = foglio di stampa (misure in punti);
// schede = selettore delle schede interne da scorrere una per una; copre = componenti montati (per la tabella di copertura).
import { SCHERMATE_TUTTE, VP_BASE } from './layout-schermate.mjs';
import { testo, voce } from './testi-app.mjs';

const T = { timeout: 8000 };
const aspetta = (page, ms = 500) => page.waitForTimeout(ms);
const clic = async (page, selettore, testo) => {
  let l = page.locator(selettore);
  if (testo) l = l.filter({ hasText: testo });
  await l.filter({ visible: true }).first().click(T);
  await aspetta(page);
};
/** Più passi in fila: ognuno è `(page, V) => Promise`. */
const passi = (...fn) => async (page, V) => { for (const f of fn) await f(page, V); };
const su = (selettore, testo) => (page) => clic(page, selettore, testo);
const seMobile = (...fn) => async (page, V) => { if (V.mobile) await passi(...fn)(page, V); };

/** Scheda del personaggio: nome della scheda desktop / chiave della scheda mobile. */
const tab = (desktop, mobile) => async (page, V) => {
  if (V.mobile) await page.locator(`[role=tab][id$="-${mobile}"]`).click(T);
  else await page.locator('button.character-tab').filter({ hasText: new RegExp(`^\\s*${desktop}\\s*$`, 'i') }).click(T);
  await aspetta(page);
};
const sottoScheda = (re) => su('button.subtab-btn', re);
const menu = async (page) => { await page.getByRole('button', { name: /^Menu$/ }).first().click(T); await aspetta(page); };
const voceMenu = (re) => passi(menu, async (page) => { await page.getByRole('button', { name: re }).first().click(T); await aspetta(page, 700); });
const carta = (re) => async (page, V) => {
  await page.locator(V.mobile ? '.mobile-build-choice' : '.choice-card').filter({ hasText: re }).first().click(T);
  await aspetta(page, 700);
};
const pacchetto = (scheda) => passi(voceMenu(/Pacchetto personalizzato/), su('.cpm-tabs button', scheda), su('.custom-pack-modal button.btn-primary', /^\+ /));
const modaleClasse = passi(async (page, V) => {
  if (V.mobile) await page.getByRole('button', { name: /Privilegi e scelte di classe/i }).first().click(T);
  else await page.locator('[role="button"][title="Meccaniche di classe"]').first().click(T);
  await page.locator('.modal-overlay').first().waitFor({ timeout: 15000 });
  await aspetta(page, 900);
});

const G = 'A-guerriero-rune-incorporate-L5.json';
const BARDO = 'G-bardo-composizioni-L5.json';
const MAGO = 'Cbis-goblin-dokkaebi-mago-innato.json';
const EVOCAZIONI = 'Q10-mago-maestria-evocazioni-L20.json';
const CINETA = 'E-cineta-weapon-infusion-L5.json';
const PSICHICO = 'Q21d-psichico-L14.json';
const SCHEDA = ['CharacterSheetPage', 'DesktopCharacterLayout', 'CombatColumn', 'SurvivalHeader', 'SituationalEffectsPanel'];

const p = (nome, fix, dati) => ({ nome, fix, ...dati });
const modale = (nome, fix, apri, copre, altro = {}) => p(nome, fix, { apri, copre, scope: '.modal-overlay', attendi: '.modal-overlay', ...altro });

/** Le finestre dei compagni non hanno classi: si riconoscono dal velo scritto nello stile. */
const VELO = 'div[style*="position: fixed"][style*="rgba(0, 0, 0"]';

// ---- Scheda: schede interne ----
const SCHEDE = [
  p('scheda-risorse', G, { apri: tab('Risorse', 'gear'), attendi: '.resources-panel, .gear-panel', copre: [...SCHEDA, 'LevelSidebar', 'ResourcesPanel'] }),
  p('scheda-dettagli', G, { apri: tab('Dettagli', 'about'), attendi: '.select-deity-btn', copre: ['BiographyPanel'] }),
  p('scheda-note', G, { apri: passi(tab('Dettagli', 'about'), async (page, V) => { if (!V.mobile) await tab('Note', 'about')(page, V); }), attendi: '.rte-btn', copre: ['RichTextEditor'] }),
  p('scheda-azioni', G, { apri: tab('Azioni', 'actions'), attendi: '.actions-panel', copre: ['ActionsPanel'] }),
  p('scheda-creazione', 'Q17a-alchimista-bombe-L12.json', { apri: passi(tab('Creazione', 'gear'), seMobile(su('.mobile-crafting-section summary'))), attendi: '.crafting-tab', copre: ['CraftingPanel'] }),
  p('scheda-rituali', BARDO, { apri: passi(async (page, V) => { if (V.mobile) await passi(tab('', 'spells'), sottoScheda(/Rituali/))(page, V); else await tab('Rituali', '')(page, V); }), attendi: 'button:text-matches("(Sfoglia riti|Aggiungi rito)")', copre: ['RitualsPanel', 'RitualsTab'] }),
  // la riga a tre colonne del bug B700: «Aggiungi incantesimo», «Preparazione giornaliera» (Polimata esoterico) e
  // «Saggezza profonda» insieme
  p('incantesimi-pulsanti', 'QFA-27-bardo-deep-lore-spento-L18.json', {
    apri: tab('Incantesimi', 'spells'), attendi: '.spell-actions-row:has(.esoteric-polymath-btn):has(.deep-lore-btn)', copre: ['SpellsPanel'],
    variante: { chiave: 'incantesimi-pulsanti', patch: { variantRules: { freeArchetype: true } }, aggiungiTalenti: [{ featId: '4HZTLPKPteEFsa7n', level: 2, source: 'class', slotType: 'class' }] },
  }),
  p('incantesimi-focalizzazione', BARDO,{ apri: passi(tab('Incantesimi', 'spells'), sottoScheda(/focalizzazione/i)), attendi: 'button.subtab-btn.active:has-text("focalizzazione")', copre: ['FocusSpellsTab'] }),
  p('incantesimi-innati', 'Q23b-guerriero-innati-focus-L14.json', { apri: passi(tab('Incantesimi', 'spells'), sottoScheda(/innati/i)), attendi: '.innate-spells-header', copre: ['InnateSpellsTab'] }),
  p('scheda-forma', 'Q16-druido-forme-ordini-L12.json', { apri: tab('Forma', 'form'), attendi: '.battle-form-tab', copre: ['BattleFormTab'] }),
  p('compagno-animale', 'C-ranger-compagno-custom.json', { apri: tab('Compagni', 'pets'), attendi: '.pet-card', copre: ['PetsPanel', 'CompanionView'] }),
  p('compagno-eidolon', 'D-evocatore-eidolon-L5.json', { apri: tab('Compagni', 'pets'), attendi: '.pet-card', copre: ['EidolonView'] }),
  p('compagno-famiglio', 'D-strega-famiglio-L5.json', { apri: tab('Compagni', 'pets'), attendi: '.pet-card', copre: ['PetsPanel'] }),
  p('famiglio-abilita', 'D-strega-famiglio-L5.json', { apri: passi(tab('Compagni', 'pets'), su('.pet-card button[title="Modifica"], .pet-card button[aria-label="Modifica"]')), attendi: VELO, scope: VELO, copre: ['FamiliarAbilitiesModal'] }),
  p('compagno-aggiungi', 'Q37-guerriero-beastmaster-L6.json', { apri: passi(tab('Compagni', 'pets'), su('.pets-panel .panel-header button.btn-primary')), attendi: VELO, scope: VELO, copre: ['PetAddModal'] }),
  modale('evocazione-scegli', EVOCAZIONI, passi(tab('Compagni', 'pets'), su('.pets-panel .panel-header button.btn-secondary')), ['SummonPickerModal'], { attendi: '.summon-picker-modal', scope: '.summon-picker-modal' }),
  p('scheda-tattiche', 'Q21a-comandante-L5.json', { apri: tab('Azioni', 'actions'), attendi: '.tactics-panel', copre: ['TacticsPanel'] }),
  p('scheda-impulsi-intestazione', CINETA, { apri: tab('Impulsi', 'offense'), attendi: '.impulse-proficiencies-header', copre: ['ImpulsePanel', 'ImpulseProficiencyHeader'] }),
  p('impulso-dettaglio', CINETA, { apri: passi(tab('Impulsi', 'offense'), su('.impulse-name')), attendi: '.impulse-modal', scope: '.impulse-modal', copre: ['ImpulseDetailModal'] }),
  modale('psichico-amp', PSICHICO, passi(modaleClasse, su('button.psychic-tab', /Amp\s*$/)), ['PsychicAmpPanel']),
  modale('psichico-psiche', PSICHICO, passi(modaleClasse, su('button.psychic-tab', /Scatenare/)), ['PsycheActionsPanel', 'PsychicBlastsPanel']),
];

// ---- Solo mobile: le schede che il desktop non ha ----
const SOLO_MOBILE = ['build', 'skills', 'initiative'].map((k) => p(`mobile-${k}`, G, { vps: ['mobile'], apri: tab('', k), attendi: '[role=tablist]', copre: ['MobileCharacterSheet'] }));

// ---- Finestre della scheda ----
const FINESTRE = [
  p('punti-ferita', G, { apri: passi(seMobile(tab('', 'defense')), su('.hp-bar-container, .mobile-hp-bar')), attendi: '.hp-modal-content', scope: '.hp-modal-content', copre: ['HPManageModal'] }),
  modale('condizioni', G, passi(seMobile(tab('', 'defense')), async (page, V) => { if (V.mobile) await clic(page, 'button', /Aggiungi condizione/); else await clic(page, '.survival-action-btn', /Condiz/); }), ['ConditionBrowser'], { attendi: '.condition-browser-modal' }),
  ...[['bonus-preimpostazioni', /Preimpostazioni/, ['BuffBrowser']], ['bonus-personalizzato', /Bonus personalizzato/, ['BuffBrowser']], ['bonus-effetti', /^\s*Effetti/, ['EffectLibraryPicker']], ['bonus-modello-nuovo', /Libreria/, ['CustomBuffModal', 'CustomEffectEditor']]].map(([nome, re, copre]) => modale(nome, G,
    passi(seMobile(tab('', 'defense')), async (page, V) => { if (V.mobile) await clic(page, 'button', /Aggiungi bonus/); else await clic(page, '.survival-action-btn', /Bonus/); }, su('button.buff-tab', re), async (page) => { if (nome === 'bonus-modello-nuovo') await clic(page, '.buff-browser-modal button.btn-primary', /Nuovo/); }),
    copre, { attendi: nome === 'bonus-modello-nuovo' ? '.cpm-editor' : 'button.buff-tab.active' })),
  modale('abilita-azioni', G, async (page, V) => { if (V.mobile) { await tab('', 'skills')(page, V); await clic(page, '.mobile-sheet-content button', /^Acrobazia/); } else await clic(page, '.skill-name, .skill-row, .skill-item', /Acrobazia/); }, ['SkillActionsModal'], { attendi: '.skill-actions-modal' }),
  modale('azione-dettaglio', G, passi(tab('Azioni', 'actions'), su('.action-name')), ['DetailModal'], { attendi: '.detail-modal' }),
  p('menu', G, { apri: menu, attendi: '.main-menu-sidebar', scope: '.main-menu-sidebar', copre: ['MainMenu'] }),
  p('regole-varianti', G, { apri: voceMenu(/Configura regole varianti/), attendi: VELO, scope: VELO, copre: ['VariantRulesPanel'] }),
  modale('slot-custom', G, voceMenu(/Custom: incrementi/), ['CustomSlotsModal']),
  modale('pacchetto', G, voceMenu(/Pacchetto personalizzato/), ['CustomPackModal'], { attendi: '.custom-pack-modal' }),
  modale('pacchetto-pet', G, pacchetto(/^(Pet|Compagni)/), ['CustomPetEditor'], { attendi: '.cpm-editing' }),
  modale('pacchetto-ascendenza', G, pacchetto(/^Stirpi/), ['CustomAncestryEditor'], { attendi: '.cpm-editing' }),
  modale('pacchetto-classe', G, pacchetto(/^Classi/), ['CustomClassEditor'], { attendi: '.cpm-editing' }),
  modale('pacchetto-materiale', G, pacchetto(/^Materiali/), ['CustomMaterialEditor'], { attendi: '.cpm-editing' }),
  modale('pacchetto-incantesimo', G, pacchetto(/^Incantesimi/), ['CustomSpellEditor'], { attendi: '.cpm-editing' }),
  // un PG piccolo: con uno grande il link è troppo lungo per un QR e l'app mostra un avviso al posto della finestra
  p('condividi-qr', 'Cbis-elfo-veggente-guerriero.json', { apri: voceMenu(/Mostra QR/), attendi: '.share-qr-overlay', scope: '.share-qr-overlay', copre: ['ShareQrModal'] }),
  modale('armatura-opzioni', G, passi(tab('Difesa', 'defense'), async (page) => { await page.getByRole('button', { name: /Opzioni armatura/i }).first().click(T); }), ['ArmorOptionsModal'], { attendi: '.armor-options-modal' }),
  modale('scudo-opzioni', G, passi(tab('Difesa', 'defense'), async (page) => { await page.getByRole('button', { name: /Opzioni scudo/i }).first().click(T); }), ['ShieldOptionsModal'], { attendi: '.weapon-options-modal' }),
  // a 375 la prima .weapon-options-btn è la freccia di riordino (stessa classe): si sceglie per nome
  modale('arma-opzioni', G, passi(tab('Armi', 'offense'), su('.weapon-options-btn[aria-label="Opzioni arma"]')), ['WeaponOptionsModal'], { attendi: '.weapon-options-modal' }),
  modale('armi-browser', G, passi(tab('Armi', 'offense'), su('.weapons-panel button.header-btn')), ['WeaponsPanel'], { attendi: '.weapon-browser-modal' }),
  modale('equipaggiamento-browser', G, passi(tab('Equipaggiamento', 'gear'), su('button.header-btn', /Aggiungi equip/)), ['EquipmentBrowser'], { attendi: '.equipment-browser-modal' }),
  modale('equipaggiamento-armatura-propria', G, passi(tab('Equipaggiamento', 'gear'), su('button.header-btn', /Aggiungi equip/), seMobile(async (page) => { await page.locator('.equipment-browser-modal').getByText(/^\s*Filtri\s*$/).first().click(T); await aspetta(page); }), su('.modal-overlay button.filter-tab', /Armatura/), su('.modal-overlay .custom-item-create-btn')), ['CustomGearModal'], { attendi: '.custom-pack-modal' }),
  modale('equipaggiamento-oggetto-proprio', G, passi(tab('Equipaggiamento', 'gear'), su('button.header-btn', /Aggiungi equip/), su('.modal-overlay .custom-item-create-btn')), ['CustomItemModal'], { attendi: '.custom-item-modal' }),
  p('monete', G, { apri: passi(tab('Equipaggiamento', 'gear'), su('.edit-currency-btn')), attendi: '.currency-quick', copre: ['CurrencyEditor'] }),
  modale('incantesimo-browser', BARDO, passi(tab('Incantesimi', 'spells'), su('button.spell-action-btn', /Aggiungi incantesimo/)), ['SpellBrowserModal'], { attendi: '.spell-browser-modal' }),
  modale('incantesimo-dettaglio', BARDO, passi(tab('Incantesimi', 'spells'), su('.spell-row-name.clickable')), ['SpellsPanel'], { attendi: '.spell-detail-modal' }),
  modale('polimata-esoterico', 'Q31-mago-poligrafo-esoterico-L4.json', passi(tab('Incantesimi', 'spells'), su('.esoteric-polymath-btn')), ['EsotericPolymathModal'], { attendi: '.detail-modal' }),
  modale('divinita', G, passi(tab('Dettagli', 'about'), su('.select-deity-btn')), ['DeityBrowser'], { attendi: '.deity-browser-modal' }),
];

// ---- Selettori sul telefono nello stato più stretto: filtri aperti, una voce scelta e il suo dettaglio aperto. `lista` = le righe, di
// cui almeno tre devono restare intere (RIGHE_MINIME in lingua-layout-controlli.mjs); fra quelle intere ci deve essere la `scelta` ----
const selettore = (nome, fix, apri, riga, dettaglio, copre) => modale(nome, fix,
  passi(apri, su('.modal-overlay .browser-filters-toggle'), async (page) => { await page.locator(`.modal-overlay ${riga}`).nth(1).click(T); await aspetta(page); }),
  copre, { vps: ['mobile'], lista: riga, scelta: '.selected', attendi: `.modal-overlay > div:has(.browser-filters-check:checked) ${dettaglio}` });
const SELETTORI_TELEFONO = [
  selettore('selettore-talenti-filtri', G, carta(voce(['builder.classFeat', 'builder.generalFeat'])), '.browser-item', '.browser-detail > .detail-header', ['FeatBrowser']),
  selettore('selettore-incantesimi-filtri', BARDO, passi(tab('Incantesimi', 'spells'), su('button.spell-action-btn', /Aggiungi incantesimo/)), '.spell-list-item', '.spell-detail', ['SpellBrowserModal']),
  selettore('selettore-equipaggiamento-filtri', G, passi(tab('Equipaggiamento', 'gear'), su('button.header-btn', /Aggiungi equip/)), '.equipment-list-item', '.equipment-detail .feat-actions', ['EquipmentBrowser']),
  selettore('selettore-armi-filtri', G, passi(tab('Armi', 'offense'), su('.weapons-panel button.header-btn')), '.weapon-list-item', '.weapon-detail', ['WeaponsPanel']),
];

// ---- Costruzione del personaggio ----
const SCELTE = [
  modale('scegli-stirpe', G, carta(voce('builder.ancestry', { inizio: true })), ['AncestryBrowser'], { attendi: '.ancestry-browser' }),
  modale('scegli-retaggio', G, carta(voce('builder.heritage', { inizio: true })), ['HeritageBrowser'], { attendi: '.heritage-browser' }),
  modale('scegli-background', G, carta(voce('builder.background')), ['BackgroundBrowser'], { attendi: '.background-browser' }),
  modale('scegli-classe', G, carta(voce('builder.class', { inizio: true })), ['ClassBrowser'], { attendi: '.class-browser' }),
  modale('aumenti-caratteristica', G, carta(voce('builder.abilityBoosts')), ['AbilityBoostModal'], { attendi: '.ability-boost-modal' }),
  modale('aumenti-di-livello', G, carta(voce('builder.levelUpBoosts')), ['LevelUpBoostModal'], { attendi: '.ability-boost-modal' }),
  modale('addestramento-abilita', G, carta(voce('builder.skillTraining')), ['SkillTrainingModal'], { attendi: '.skill-training-modal' }),
  modale('aumento-abilita', G, carta(voce('builder.skillIncrease')), ['SkillIncreaseModal'], { attendi: '.skill-increase-modal' }),
  modale('privilegio-dettaglio', G, async (page, V) => { await carta(/COLPO REATTIVO/i)(page, V); }, ['DetailModal'], { attendi: '.detail-modal' }),
  modale('scelta-lingua', G, carta(/^\s*Lingue 1(?![\d/])/i), ['CharacterChoiceModal', 'LanguagePickerModal'], { attendi: '.language-picker-modal' }),
  modale('abilita-bonus-int', 'Q51-mago-gradi-talenti-archetipo-L20.json', carta(voce('builder.intBonusSkills')), ['IntBonusSkillModal'], { attendi: `.modal-overlay h2:has-text("${testo('builder.intBonusSkills')}")` }),
  modale('talento-del-retaggio', 'Q22f-umano-versatile-L1.json', carta(voce('builder.heritageFeat')),['HeritageFeatModal'], { attendi: '.modal-overlay .feat-browser-modal' }),
  modale('tattiche-scegli', 'Q21a-comandante-L5.json', carta(/^\s*Tattiche/i), ['TacticBrowser'], { attendi: '.modal-overlay .feat-browser-modal h2:has-text("Tattic")' }),
  modale('sapere-profondo', 'QFA-27-bardo-deep-lore-spento-L18.json', passi(tab('Incantesimi', 'spells'), su('.deep-lore-btn')), ['DeepLoreModal'],
    { variante: { chiave: 'sapere-profondo', patch: { variantRules: { freeArchetype: true } } } }),
  p('evocazione-scheda', EVOCAZIONI, { apri: passi(tab('Compagni', 'pets'), su('.pets-panel .panel-header button.btn-secondary'), su('.summon-picker-item'), su('.summon-picker-modal button', /^\s*Evoca\s*$/)), attendi: '.summon-card', copre: ['SummonModifiersPanel', 'GMMonsterStatBlock'] }),
  modale('classe-druid-compagno', 'Q34-druido-ordine-animale-L5.json', passi(modaleClasse, su('.modal-overlay [class$="-tabs"] button', /Compagn/i)), ['ClassCompanionPanel', 'DruidModal']),
];

// ---- Finestre d'archetipo: il Guerriero di prova con la dedizione in uno slot di Archetipo Gratuito ----
const ARCHETIPI = [
  ['pistolero', 'USt0jwK8XI5loG4E', 'Archetipo Tiratore', 'GunslingerArchetypeModal'],
  ['psichico', 'OW3W2vMARiojda7e', 'Archetipo Psichico', 'PsychicArchetypeModal'],
  ['spadaccino', 'eAlrvPVb8qt8Lruw', 'Archetipo Spadaccino', 'SwashbucklerArchetypeModal'],
  ['taumaturgo', 'gQAQRHxpFKEkNQFs', 'Archetipo Taumaturgo', 'ThaumaturgeArchetypeModal'],
  ['mutaforma', 'AfreuohzCrdqJdRt', 'Mannaro', 'WerecreatureArchetypeModal'],
  ['discepolo-del-drago', 'oo34CloLefFRi72w', 'Discepolo del Drago', 'DragonDiscipleModal', 5, false],
  ['signore-delle-bestie', 'DgYC8yxISZ6Dfmky', 'Sovrano delle Bestie', 'BeastLordModal', 12, false],
  ['fantasma', '52nzskpmUt9AjUf8', 'Fantasma', 'GhostModal', 5, false],
].map(([chiave, featId, etichetta, componente, livello = 5, schede = true]) => modale(`archetipo-${chiave}`, G,
  passi(modaleClasse, su('.modal-overlay .modal-content button.btn-primary', etichetta)), [componente],
  { schede, variante: { chiave: `archetipo-${chiave}`, patch: { level: livello, variantRules: { freeArchetype: true } }, aggiungiTalenti: [{ featId, level: livello >= 12 ? 12 : 2, source: 'bonus', slotType: 'archetype' }] } }));

// ---- Altre pagine ----
const PAGINE = [
  p('stampa', G, { suffisso: '/print', carta: true, attendi: '.print-sheet-root', copre: ['PrintSheet'] }),
  { nome: 'sfoglia-talenti', url: '/browse/feats', attendi: '.content-browser', copre: ['BrowsePage', 'ContentBrowser'] },
  { nome: 'sfoglia-dettaglio', url: '/browse/feats', apri: su('.content-browser [class*="card"], .content-browser [class*="item"]'), attendi: '.modal-overlay, .detail-modal', scope: '.modal-overlay, .detail-modal', copre: ['BrowseItemDetailModal'] },
  { nome: 'non-trovata', url: '/pagina-che-non-esiste', attendi: 'h1:has-text("404")', copre: ['NotFoundPage'] },
  { nome: 'home-pacchetto', url: '/', apri: su('button', /Pacchetto personalizzato/), attendi: '.custom-pack-modal', scope: '.modal-overlay', copre: ['CustomPackModal'] },
  { nome: 'partecipa-senza-accesso', url: '/join', attendi: 'main.gm-session', copre: ['GMSessionPage'] },
];

// ---- Giocatore collegato a una sessione (finta) ----
const IN_SESSIONE = [
  p('sessione-pg-scheda', G, { scena: 'giocatore', apri: seMobile(tab('', 'initiative')), attendi: '.sheet-initiative, .mobile-initiative', copre: ['SheetInitiativePanel', 'MobileInitiativePanel'] }),
  p('sessione-pg-menu', G, { scena: 'giocatore', apri: menu, attendi: '.main-menu-sidebar', scope: '.main-menu-sidebar', copre: ['MainMenu'] }),
  { nome: 'sessione-pg-pagina', url: '/join', scena: 'giocatore', attendi: '.gm-player-connected-card', copre: ['GMSessionPage', 'SessionPanel'] },
];

// ---- Lato GM ----
/** A 375 il pannello Combattimento mostra una vista alla volta (barra in basso). */
const vistaGM = (nome) => seMobile(su('.gm-mobile-bar-btn', new RegExp(`^\\s*${nome}`)));
const striscia = (re) => passi(vistaGM('Sessione'), su('button.gm-tab-btn', re));
const tracker = vistaGM('Iniziativa');
const pulsante = (re) => async (page) => { await page.locator('.gm-page button').filter({ hasText: re, visible: true }).first().click(T); await aspetta(page); };
const gm = (nome, dati) => ({ nome, scena: 'gm', url: '/gm/monsters?tab=combat', attendi: '.gm-page', ...dati });
/**
 * Riquadro che si apre SOPRA il tracker apposta: i controlli si fermano al riquadro (il tracker sotto è già in
 * `gm-combattimento`, e coprirlo non è un difetto).
 */
const riquadro = (selettore) => ({ attendi: selettore, scope: selettore });
const BASE_GM = ['GMMonstersPage', 'GMSessionManager', 'SessionPanel', 'GMMonsterStatBlock', 'GMQuickLookup'];

const GM = [
  gm('gm-combattimento', { apri: tracker, attendi: '.gm-initiative-score-pill', copre: BASE_GM }),
  gm('gm-giocatori', { apri: passi(vistaGM('Sessione'), pulsante(/^\s*Giocatori/)), ...riquadro('#gm-strip-panel-players'), copre: ['GMSessionManager'] }),
  gm('gm-note', { apri: passi(vistaGM('Sessione'), pulsante(/^\s*Note/)), ...riquadro('#gm-strip-panel-notes'), copre: ['GMEncounterNotes'] }),
  gm('gm-difficolta', { apri: passi(vistaGM('Sessione'), pulsante(/^\s*Difficoltà/), pulsante(/Aggiungi pericolo/)), ...riquadro('#gm-strip-panel-difficulty'), copre: ['GMEncounterDifficulty'] }),
  gm('gm-libreria-oggetti', { apri: striscia(/Libreria oggetti/), attendi: '.gm-item-library', copre: ['GMItemLibrary'] }),
  gm('gm-oggetto-nuovo', { apri: passi(striscia(/Libreria oggetti/), pulsante(/Crea oggetto personalizzato/)), attendi: '.modal-overlay', scope: '.modal-overlay', copre: ['CustomItemModal'] }),
  gm('gm-incontri', { apri: striscia(/Incontri/), attendi: '.gm-enclib', copre: ['GMEncounterLibrary', 'GMEncounterLibraryBackup'] }),
  gm('gm-incontro-nuovo', { apri: passi(striscia(/Incontri/), pulsante(/Nuovo incontro/)), attendi: '.gm-enclib-editor', copre: ['GMEncounterLibrary'] }),
  gm('gm-tesoro', { apri: striscia(/Tesoro/), attendi: '.gm-treasure', copre: ['GMTreasurePanel'] }),
  gm('gm-aggiungi-creatura', { apri: passi(tracker, pulsante(/^\s*Creatura\s*$/)), ...riquadro('.gm-add-creature-panel'), copre: ['GMAddCreaturePopover'] }),
  gm('gm-applica-effetto', { apri: passi(tracker, pulsante(/Applica effetto/)), ...riquadro('.gm-effect-apply-panel'), copre: ['GMEffectApplyPopover'] }),
  gm('gm-condizione', { apri: passi(tracker, pulsante(/^\s*Condizione\s*$/)), attendi: '.condition-browser-modal', scope: '.modal-overlay', copre: ['ConditionBrowser'] }),
  gm('gm-riga-dettagli', { apri: passi(tracker, async (page) => { await page.getByRole('button', { name: /^Dettagli:/ }).filter({ visible: true }).first().click(T); await aspetta(page); }), attendi: '.gm-combatant-more:not([hidden])', copre: ['CombatantStatsEditor'] }),
  gm('gm-cheatsheet', { apri: passi(vistaGM('Cerca'), su('.gm-cheat-open')), attendi: '.gm-cheat-modal', scope: '.gm-cheat-overlay', copre: ['GMCheatSheet'] }),
  gm('gm-scheda-mostro', { apri: vistaGM('Mostro'), attendi: '.gm-save-button', copre: ['GMMonsterStatBlock'] }),
  gm('gm-barra-telefono', { vps: ['mobile'], apri: vistaGM('Cerca'), attendi: '.gm-mobile-bar-btn.active:has-text("Cerca")', copre: ['GMMobileBar', 'GMQuickLookup'] }),
  gm('gm-editor', { url: '/gm/monsters?tab=editor', attendi: '.gm-workspace input', copre: ['GMMonsterEditor', 'GMMonsterStatBlock'] }),
  gm('gm-archivio', { url: '/gm/monsters?tab=archive', attendi: '.gm-creature-row', copre: ['GMCreatureBrowser'] }),
  gm('gm-archivio-creatura', { url: '/gm/monsters?tab=archive', apri: passi(async (page) => { await page.locator('input[type=search]').fill('goblin warrior'); await aspetta(page, 1500); }, su('.gm-creature-row')), attendi: '.gm-save-button', copre: ['GMCreatureBrowser', 'GMMonsterStatBlock'] }),
  gm('gm-pagina-sessione', { url: '/gm/session', attendi: '.gm-gm-banner', copre: ['GMSessionPage', 'GMSessionManager'] }),
  gm('gm-senza-sessione', { scena: 'gm-senza-sessione', apri: vistaGM('Sessione'), attendi: 'button:has-text("Crea sessione")', copre: ['GMMonstersPage', 'GMSessionManager'] }),
  gm('gm-sessione-da-creare', { scena: 'gm-senza-sessione', url: '/gm/session', attendi: '.gm-tab-header', copre: ['GMSessionPage'] }),
];

// ---- Schermate di layout-schermate.mjs: qui si aggiungono la prova di apertura e i componenti coperti ----
const BASE_NOTE = {
  home: ['.home-page', ['HomePage']],
  personaggi: ['.character-list-page', ['CharacterListPage']],
  difesa: [null, ['DefensePanel']],
  attacchi: ['.weapons-panel', ['WeaponsPanel']],
  incantesimi: ['.spells-panel', ['SpellsPanel']],
  talenti: [null, ['FeatsPanel']],
  equipaggiamento: [null, ['GearPanel', 'BulkTracker']],
  'selettore-talenti': ['.modal-overlay .browser-item', ['FeatBrowser']],
  'dettaglio-oggetto': [null, ['DetailModal', 'GearPanel']],
  riposo: ['.rest-modal-container', ['RestModal']],
  'browse-equip': [null, ['BrowsePage', 'ContentBrowser']],
  impulsi: ['.impulse-panel', ['ImpulsePanel']],
  'impulsi-tiri-a-parte': ['.impulse-panel', ['ImpulsePanel']],
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const DA_LAYOUT = SCHERMATE_TUTTE.map((s) => {
  if (s.nuova) return { ...s, vps: ['mobile'] };
  if (s.nome.startsWith('classe-')) return { ...s, schede: true, copre: [`${cap(s.nome.slice(7))}Modal`] };
  const [attendi, copre] = BASE_NOTE[s.nome] || [null, []];
  return { ...s, ...(attendi ? { attendi } : {}), copre };
});

const APERTE = [...DA_LAYOUT, ...SCHEDE, ...SOLO_MOBILE, ...FINESTRE, ...SELETTORI_TELEFONO, ...SCELTE, ...ARCHETIPI, ...PAGINE, ...IN_SESSIONE, ...GM];

// ---- Personaggi aperti solo per una finestra: i controlli si fermano alla finestra, le righe della scheda sotto non le guarda
// nessuno. Per ognuno si apre anche la scheda Incantesimi. L'elenco si calcola: una finestra nuova con un personaggio nuovo ci entra
// da sola. A 1440 chi non ha nessun incantesimo non ha la linguetta (sul telefono c'è sempre): quei personaggi stanno in
// SENZA_INCANTESIMI e aprono la scheda Difesa. Se ne manca uno la schermata non si apre e il giro è rosso. ----
const SENZA_INCANTESIMI = new Set(['talento-del-retaggio']);
const personaggio = (s) => [s.fix, s.classe, s.variante?.chiave].join('|');
const conScheda = new Set(APERTE.filter((s) => s.fix && !s.scope).map(personaggio));
const soloFinestra = APERTE.filter((s) => s.fix && !conScheda.has(personaggio(s)));
const SOTTO_LE_FINESTRE = soloFinestra.filter((s, i) => soloFinestra.findIndex((x) => personaggio(x) === personaggio(s)) === i)
  .map((s) => ({ nome: `pg-${s.nome}`, fix: s.fix, classe: s.classe, variante: s.variante,
    ...(SENZA_INCANTESIMI.has(s.nome) ? { apri: tab('Difesa', 'defense'), attendi: '.defense-panel', copre: ['DefensePanel'] }
      : { apri: tab('Incantesimi', 'spells'), attendi: '.spells-panel', copre: ['SpellsPanel'] }) }));

// ---- Larghezze: 1440 e 375 per tutte; 768 (tablet: layout desktop stretto) solo per le schermate principali, una per tipo di
// pagina, perché ogni schermata in più costa circa 5 secondi ----
const PRINCIPALI = new Set(['home', 'personaggi', 'difesa', 'attacchi', 'incantesimi', 'talenti', 'equipaggiamento', 'impulsi', 'selettore-talenti',
  'dettaglio-oggetto', 'riposo', 'browse-equip', 'classe-fighter', 'scheda-risorse', 'scheda-dettagli', 'scheda-azioni', 'incantesimi-pulsanti',
  'compagno-animale', 'condizioni', 'menu', 'equipaggiamento-browser', 'incantesimo-browser', 'arma-opzioni', 'scegli-classe',
  'gm-combattimento', 'gm-archivio', 'gm-editor', 'gm-pagina-sessione', 'sessione-pg-pagina']);
export const VP_GIRO = ['desktop', '768', 'mobile'];
export const CATALOGO = [...APERTE, ...SOTTO_LE_FINESTRE].map((s) => ({
  ...s, vps: [...(s.vps || VP_BASE).filter((v) => VP_BASE.includes(v)), ...(PRINCIPALI.has(s.nome) ? ['768'] : [])],
}));
const ignote = [...PRINCIPALI].filter((n) => !CATALOGO.some((s) => s.nome === n));
if (ignote.length) throw new Error('catalogo: schermate citate che non esistono: ' + ignote.join(', '));

/** Componenti che nessuna schermata può aprire: non sono montati da nessuna parte (nessun `<Nome>` né apertura nel codice). */
export const NON_MONTATI = ['BackgroundBoostModal', 'ClassSpecializationBrowser', 'HeritageSpellModal', 'KineticistImpulseBrowser',
  'KineticistJunctionBrowser', 'MagicalItemsPanel', 'SkillOverlapBonusModal', 'ZodiacSignModal'];

const doppi = CATALOGO.map((s) => s.nome).filter((n, i, a) => a.indexOf(n) !== i);
if (doppi.length) throw new Error('catalogo: nomi di schermata doppi: ' + doppi.join(', '));
