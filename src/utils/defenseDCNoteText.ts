// Text of a conditional `*-dc` note in the GM's view (e.g. "CD su Tempra +4 contro Spingere, Riposizionare dopo Presa sul Terreno (Stivali di Radici)"):
// descriptive only, never in a number. The document comes from another device, so every field is read defensively.
import type { DCNote } from './defenseDCs';

const DC_LABEL: Record<string, string> = {
    fortitude: 'gm.fortitudeDc', reflex: 'gm.reflexDc', will: 'gm.willDc', perception: 'gm.perceptionDc', athletics: 'gm.athleticsDc', deception: 'gm.deceptionDc',
};

export function dcNoteText(note: DCNote, t: (key: string) => string, language: 'en' | 'it' = 'en'): string {
    const bonus = Number(note.bonus);
    const signed = `${bonus > 0 ? '+' : ''}${Number.isFinite(bonus) ? bonus : 0}`;
    const known = (key: string) => { const text = t(key); return text && text !== key ? text : undefined; };
    // A client older or newer than the one that published may carry an atom without a label: it is simply left out
    const when = (Array.isArray(note.when) ? note.when : []).map(a => known(`gm.dcWhen.${String(a)}`)).filter((x): x is string => !!x);
    const activation = typeof note.activation === 'string' ? known(`gm.dcActivation.${note.activation}`) : undefined;
    let tail = when.length > 0 ? `${t('gm.dcNoteAgainst')} ${when.join(', ')}` : t('gm.dcNoteConditional');
    if (activation) tail += ` ${t('gm.dcNoteAfter')} ${activation}`;
    const source = language === 'it' && note.sourceIt ? note.sourceIt : note.source;
    return `${t(DC_LABEL[note.dc] ?? 'gm.classDCShort')} ${signed} ${tail}${source ? ` (${String(source)})` : ''}`;
}
