import { Fragment, type ReactNode } from 'react';
import { Icon } from './Icon';
import { DAMAGE_TYPE_ICON } from '../../icons/damageTypes';
import { localizeSpellDamage } from '../../utils/spellText';

/** Parola mostrata (minuscola) → slug del tipo di danno, per lingua. Più lunghe per prime («senza tipo»). */
const wordMapCache: Record<string, { map: Map<string, string>; re: RegExp }> = {};

function getWordMap(language: string) {
    const key = language === 'it' ? 'it' : 'en';
    if (!wordMapCache[key]) {
        const map = new Map<string, string>();
        for (const slug of Object.keys(DAMAGE_TYPE_ICON)) {
            map.set(slug, slug);
            map.set(localizeSpellDamage(slug, key).toLowerCase(), slug);
        }
        // Sinonimi italiani del freddo: «gelo» (dizionario attuale) e «freddo» (nuovo termine), così funziona prima e dopo il cambio
        if (key === 'it') { map.set('gelo', 'cold'); map.set('freddo', 'cold'); }
        const words = [...map.keys()].sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        // Solo minuscolo (niente flag i): «Forza» caratteristica non è il danno da forza.
        wordMapCache[key] = { map, re: new RegExp(`(?<![\\p{L}])(${words.join('|')})(?![\\p{L}])`, 'gu') };
    }
    return wordMapCache[key];
}

/**
 * Un tiro è «di danno» se porta i dati di un'arma, di un impulso o di un incantesimo (o l'elemento) e non è una prova d20: criterio POSITIVO,
 * mai dedotto dal nome (i tiri liberi del GM, come «Soffio di fuoco - Ricarica», restano testo).
 */
export function isDamageRoll(roll: { weaponData?: unknown; impulseData?: unknown; spellData?: unknown; element?: string; damage?: boolean; formula?: string }): boolean {
    if (roll.damage === true) return true; // marcato esplicitamente da chi crea il tiro (tiri di danno dei mostri del GM)
    return !!(roll.weaponData || roll.impulseData || roll.spellData || roll.element) && !/d20/i.test(roll.formula ?? '');
}

/**
 * Etichetta di un tiro di danno: solo le parti tra parentesi (il tipo generato dal programma, «(tagliente)», «(+1 fuoco)») diventano icone;
 * il nome scritto dall'utente fuori dalle parentesi resta testo.
 */
export function DamageLabel({ text, language }: { text: string | null | undefined; language: string }) {
    if (!text) return null;
    // `wordInText`: il titolo è testo da leggere (finestra dei dadi, registro, vista GM): la parola del tipo resta nel testo accanto all'icona,
    // altrimenti chi legge il testo vede «Spada d'Arme ()» (FL-D2)
    return <>{text.split(/(\([^()]*\))/).map((part, i) => (part.startsWith('(') ? <DamageFormula key={i} text={part} language={language} wordInText /> : <Fragment key={i}>{part}</Fragment>))}</>;
}

/**
 * Un tipo di danno come icona; title e aria-label = parola localizzata. Tipo senza icona: resta la parola.
 * `wordInText`: la parola sta anche nel testo, nascosta alla vista (`.sidebar-sr-only`, regola globale di layout.css) e l'icona diventa decorativa:
 * il testo copiato o letto riporta il tipo, e il lettore di schermo lo dice una volta sola.
 */
export function DamageTypeIcon({ type, language, label, wordInText, persistent }: { type: string; language: string; label?: string; wordInText?: boolean; persistent?: boolean }) {
    if (!type) return null; // tipo mancante (dati salvati vecchi): niente icona, niente parola
    const slug = type.toLowerCase();
    const iconName = DAMAGE_TYPE_ICON[slug];
    // label: la parola che quel pannello usava già (dizionario `damage.*` ecc.), per non cambiare i nomi accessibili
    const word = label || localizeSpellDamage(slug, language);
    if (!iconName) return <>{word}</>;
    // `persistent` (celle dei danni): come `wordInText`, e la classe `is-persistent` fa vedere la parola su telefono (desktop.css)
    if (wordInText || persistent) {
        return (
            <span className={persistent ? 'damage-type-icon is-persistent' : 'damage-type-icon'} title={word}>
                <Icon name={iconName} />
                <span className="sidebar-sr-only">{word}</span>
            </span>
        );
    }
    return (
        <span className="damage-type-icon" title={word}>
            <Icon name={iconName} label={word} />
        </span>
    );
}

/** Danno piatto di un altro tipo, fuori dal totale del tiro (`DiceRoll.typedExtras`): «+ 3 [icona]», con il tipo come title e nome accessibile */
export function TypedExtras({ extras, language }: { extras: ReadonlyArray<{ damageType: string; value: number }> | undefined; language: string }) {
    if (!extras?.length) return null;
    return <>{extras.map((e, index) => <span key={`${e.damageType}-${index}`} className="roll-typed-extra" style={{ marginLeft: 6, fontSize: '0.85em', opacity: 0.9 }}>+ {e.value} <DamageTypeIcon type={e.damageType} language={language} /></span>)}</>;
}

/**
 * Formula di danno già localizzata («2d6+4 tagliente + 1d6 fuoco»): i tipi di danno diventano icone,
 * il resto (dadi, «persistente», guarigione, parole sconosciute) resta testo. Solo resa visiva: la stringa
 * usata altrove (title, stampa, log) resta con la parola. `persistentWords`: il tipo di un danno persistente
 * («10 sanguinamento persistente», «10 persistent bleed») tiene anche la parola, leggibile senza suggerimento.
 */
export function DamageFormula({ text, language, wordInText, persistentWords }: { text: string | null | undefined; language: string; wordInText?: boolean; persistentWords?: boolean }) {
    if (!text) return null;
    const { map, re } = getWordMap(language);
    const out: ReactNode[] = [];
    let last = 0;
    re.lastIndex = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
        const slug = map.get(m[1]);
        if (!slug) continue;
        if (m.index > last) out.push(text.slice(last, m.index));
        // Parola inglese (slug) in un testo mostrato in italiano (es. dado extra dei compagni «+ 1d4 poison»): title/aria nella lingua corrente
        const label = language === 'it' && m[1] === slug ? localizeSpellDamage(slug, 'it') : m[1];
        const persistent = persistentWords && (/^\s+persistente(?!\p{L})/u.test(text.slice(m.index + m[1].length)) || /(?<!\p{L})persistent\s+$/u.test(text.slice(0, m.index)));
        out.push(<DamageTypeIcon key={m.index} type={slug} language={language} label={label} wordInText={wordInText} persistent={persistent} />);
        last = m.index + m[1].length;
    }
    if (last === 0) return <>{text}</>;
    if (last < text.length) out.push(text.slice(last));
    return <>{out.map((n, i) => <Fragment key={i}>{n}</Fragment>)}</>;
}
