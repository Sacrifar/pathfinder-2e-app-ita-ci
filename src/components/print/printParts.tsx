// Pezzi comuni delle pagine della scheda stampabile (riquadro con titolo, campo con etichetta, «+N altri»).
import type { ReactNode } from 'react';

export type Translate = (key: string) => string;

export function Field({ label, value, wide }: { label: string; value: ReactNode; wide?: boolean }) {
    return (
        <div className={`ps-field${wide ? ' ps-field-wide' : ''}`}>
            <div className="ps-field-value">{value || ' '}</div>
            <div className="ps-field-label">{label}</div>
        </div>
    );
}

export function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
    return (
        <div className={`ps-section${className ? ` ${className}` : ''}`}>
            <h3 className="ps-section-title">{title}</h3>
            {children}
        </div>
    );
}

/** Intestazione delle pagine 2 e 3: nome del personaggio e, in piccolo, livello e classe. */
export function PageHead({ name, subtitle }: { name: string; subtitle: string }) {
    return (
        <header className="ps-subhead">
            <span className="ps-subhead-name">{name || ' '}</span>
            <span className="ps-subhead-info">{subtitle}</span>
        </header>
    );
}
