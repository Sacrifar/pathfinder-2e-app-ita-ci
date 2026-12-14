"""Legge uno o più PDF (supporto di scripts/qa/print-pdf.mjs): testo e colore degli angoli di ogni pagina.

Uso: python print-pdf-text.py file1.pdf file2.pdf ...   (senza -I: l'isolated mode non vede i pacchetti installati con `pip install --user`)
Stampa su stdout un JSON {"<file>": {"text": [testo pagina 1, ...], "corners": [[[r,g,b] x4 angoli], ...]}}.
Gli angoli (alto-sx, alto-dx, basso-sx, basso-dx; un pixel dal bordo) servono a vedere se il margine/area oltre il
contenuto è bianco: con `color-scheme: dark` su <html> il fondo pagina usciva (18,18,18).
Richiede PyMuPDF: `pip install pymupdf` (Node/Playwright non sanno leggere il testo di un PDF).
"""
import json
import sys

import pymupdf

out = {}
for path in sys.argv[1:]:
    with pymupdf.open(path) as doc:
        text = []
        corners = []
        for page in doc:
            text.append(page.get_text())
            pix = page.get_pixmap(matrix=pymupdf.Matrix(0.5, 0.5), colorspace=pymupdf.csRGB, alpha=False)
            w, h = pix.width, pix.height
            pts = [(1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)]
            corners.append([list(pix.pixel(x, y)[:3]) for x, y in pts])
        out[path] = {"text": text, "corners": corners}
# ASCII con escape: lo stdout di Windows è cp1252 e le legature (ﬁ) lo farebbero fallire
sys.stdout.write(json.dumps(out))
