/**
 * Solo per i test: monta un albero React vero (react-dom/client + act) su un DOM finto minimo, perche' il progetto non ha jsdom.
 * Serve a far girare gli effetti degli hook e a leggere le props dei nodi (es. `onChange` di una spunta) senza eventi nativi.
 */
import { createElement, act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

export interface FakeNode {
    nodeType: number;
    nodeName: string;
    tagName: string;
    namespaceURI: string;
    ownerDocument: unknown;
    parentNode: FakeNode | null;
    childNodes: FakeNode[];
    style: Record<string, string>;
    textContent: string;
    nodeValue?: string;
    attributes: Record<string, string>;
    removeChild: (child: FakeNode) => FakeNode;
    [key: string]: unknown;
}

function makeNode(doc: unknown, nodeType: number, name: string): FakeNode {
    const node: FakeNode = {
        nodeType, nodeName: name, tagName: name.toUpperCase(), namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: doc,
        parentNode: null, childNodes: [], style: {}, textContent: '', attributes: {},
        get firstChild() { return node.childNodes[0] ?? null; },
        get lastChild() { return node.childNodes[node.childNodes.length - 1] ?? null; },
        get nextSibling() { const i = node.parentNode ? node.parentNode.childNodes.indexOf(node) : -1; return i >= 0 ? node.parentNode!.childNodes[i + 1] ?? null : null; },
        appendChild(child: FakeNode) { if (child.parentNode) child.parentNode.removeChild(child); child.parentNode = node; node.childNodes.push(child); return child; },
        insertBefore(child: FakeNode, before: FakeNode | null) {
            if (child.parentNode) child.parentNode.removeChild(child);
            child.parentNode = node;
            const i = before ? node.childNodes.indexOf(before) : -1;
            if (i < 0) node.childNodes.push(child); else node.childNodes.splice(i, 0, child);
            return child;
        },
        removeChild(child: FakeNode) { const i = node.childNodes.indexOf(child); if (i >= 0) node.childNodes.splice(i, 1); child.parentNode = null; return child; },
        setAttribute(key: string, value: unknown) { node.attributes[key] = String(value); },
        removeAttribute(key: string) { delete node.attributes[key]; },
        getAttribute(key: string) { return node.attributes[key] ?? null; },
        addEventListener() { /* nessun evento nativo */ },
        removeEventListener() { /* nessun evento nativo */ },
        contains: () => false,
    } as unknown as FakeNode;
    if (name.toLowerCase() === 'select') {
        // react-dom legge `select.options` per impostare la voce scelta
        Object.defineProperty(node, 'options', { get: () => { const out: FakeNode[] = []; collectTag(node, out, 'option'); return out; } });
    }
    if (name.toLowerCase() === 'option') {
        Object.defineProperty(node, 'value', { get: () => node.attributes.value ?? node.textContent, set: (v: string) => { node.attributes.value = String(v); } });
    }
    return node;
}

function collectTag(node: FakeNode, out: FakeNode[], tag: string) {
    if (node.nodeType === 1 && node.nodeName.toLowerCase() === tag) out.push(node);
    node.childNodes.forEach(c => collectTag(c, out, tag));
}

export function createFakeDocument() {
    const doc: Record<string, unknown> = {};
    doc.createElement = (name: string) => makeNode(doc, 1, name);
    doc.createElementNS = (_ns: string, name: string) => makeNode(doc, 1, name);
    doc.createTextNode = (text: string) => { const n = makeNode(doc, 3, '#text'); n.textContent = text; n.nodeValue = text; return n; };
    doc.addEventListener = () => undefined;
    doc.removeEventListener = () => undefined;
    return doc;
}

export interface FakeRoot {
    container: FakeNode;
    render: (element: ReactElement) => void;
    unmount: () => void;
    /** Testo di tutti i nodi di testo, separati da spazio */
    text: () => string;
    /** Trova nodi finti per tag (es. 'input') */
    find: (tag: string) => FakeNode[];
    /** Props React di un nodo (es. `onChange`) */
    props: (node: FakeNode) => Record<string, unknown>;
}

export function mountFake(): FakeRoot {
    const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean; window?: unknown };
    g.IS_REACT_ACT_ENVIRONMENT = true;
    const doc = createFakeDocument();
    // react-dom legge `window.event` per la priorita' degli aggiornamenti; addEventListener serve a chi ascolta `pf2e-session`
    const hadWindow = 'window' in g;
    const previousWindow = g.window;
    if (!hadWindow) g.window = { event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {} };
    const container = makeNode(doc, 1, 'div');
    const root = createRoot(container as unknown as Element);
    const walk = (node: FakeNode, out: FakeNode[], tag: string) => {
        if (node.nodeType === 1 && node.nodeName.toLowerCase() === tag) out.push(node);
        node.childNodes.forEach(c => walk(c, out, tag));
    };
    return {
        container,
        render: element => { act(() => { root.render(element); }); },
        unmount: () => {
            act(() => { root.unmount(); });
            if (!hadWindow) delete g.window; else g.window = previousWindow;
        },
        text: () => {
            const parts: string[] = [];
            // React imposta il testo di un elemento con un solo figlio-stringa via `textContent`, senza nodo di testo
            const collect = (node: FakeNode) => { if (node.childNodes.length === 0 && node.textContent) parts.push(node.textContent); node.childNodes.forEach(collect); };
            collect(container);
            return parts.join(' ');
        },
        find: tag => { const out: FakeNode[] = []; walk(container, out, tag); return out; },
        props: node => {
            const key = Object.keys(node).find(k => k.startsWith('__reactProps$'));
            return (key ? node[key] : {}) as Record<string, unknown>;
        },
    };
}

export { createElement };
