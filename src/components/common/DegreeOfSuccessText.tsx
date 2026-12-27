import { Fragment } from 'react';

interface DegreeOfSuccessTextProps {
    text: string;
    /** Spell callers use Boolean(spell.save): a saving throw is rolled by the target. */
    targetRolls?: boolean;
    /** Foundry action texts: accept labels without ":" ("Success You move...") and show them with ":". */
    bareLabels?: boolean;
}

const LABELS = '(?:Successo [Cc]ritico|Fallimento [Cc]ritico|Critical Success|Critical Failure|Successo|Fallimento|Success|Failure)';
const LABEL_RE = new RegExp(String.raw`^(\s*)(${LABELS}[:.])(?=\s|$)`);
// Senza punteggiatura il grado deve essere seguito da una frase che inizia con maiuscola.
const BARE_LABEL_RE = new RegExp(String.raw`^(\s*)(${LABELS}(?=\s+[A-ZÀ-Þ]))`);

// Italian bulk translations lose the paragraph break: "...bersaglio.Successo Critico Il bersaglio...".
const GLUED_LABEL_RE = new RegExp(String.raw`(?<=[.!?\])])[ \t]*(?=${LABELS}\s+[A-ZÀ-Þ])`, 'g');

/** Renders cleaned, expanded descriptions; callers keep compact previews as plain text. */
export function DegreeOfSuccessText({ text, targetRolls = false, bareLabels = false }: DegreeOfSuccessTextProps) {
    return <span className="degree-of-success-text">
        {(bareLabels ? text.replace(GLUED_LABEL_RE, '\n') : text).split('\n').map((line, index) => {
            let match = line.match(LABEL_RE);
            let bare = false;
            if (!match && bareLabels) {
                match = line.match(BARE_LABEL_RE);
                bare = !!match;
            }
            if (!match) return <Fragment key={index}>{index > 0 && '\n'}{line}</Fragment>;

            const [, indentation, label] = match;
            const critical = /[Cc]ritico|Critical/.test(label);
            const success = /Successo|Success/.test(label);
            const good = success !== targetRolls;
            const outcome = `${critical ? 'crit-' : ''}${good ? 'good' : 'bad'}`;
            return <Fragment key={index}>
                {index > 0 && '\n'}{indentation}
                <span className={`degree-label degree-${outcome}`}>{label}{bare && ':'}</span>
                {line.slice(match[0].length)}
            </Fragment>;
        })}
    </span>;
}
