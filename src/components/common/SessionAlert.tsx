import { useEffect, useRef } from 'react';

/** Keep the result beside its action, above the fixed phone navigation. */
export function SessionAlert({ children }: { children: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        ref.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }, [children]);
    return <span ref={ref} role="alert" className="session-action-error">{children}</span>;
}
