# Atlante anatomico del fitness

Atlante interattivo dei muscoli e degli esercizi in palestra, costruito sulle tavole litografiche di Sigismond Laskowski e Sigismond Balicki.

Passando il mouse su un muscolo delle due figure, anteriore e posteriore, ne compaiono il nome italiano e quello latino. Con un clic si apre la scheda del muscolo, con descrizione, funzione ed esercizi divisi in principali, secondari e stabilizzatori. Scegliendo un esercizio, i muscoli coinvolti si colorano secondo il loro ruolo.

## File

- `index.html`, `style.css`: pagina e stile
- `data.js`: muscoli ed esercizi
- `anatomy.js`: contorni dei muscoli, ricalcati in coordinate pixel sulle tavole
- `app.js`: interazione
- `tavola-anteriore.webp`, `tavola-posteriore.webp`: tavole scontornate (e le versioni `-seppia.webp` usate quando c'è una selezione)

È una pagina statica senza dipendenze: basta aprire `index.html` o servirla con GitHub Pages.

## Fonti

Tavole: Sigismond Laskowski, *Anatomie normale du corps humain*, Ginevra, 1894, tavole V e VI («Myologia»), disegni di Sigismond Balicki, litografia Braun & Cie. Sono in pubblico dominio e provengono da Wikimedia Commons («Laskowski Anatomie normale 05.jpg» e «Laskowski Anatomie normale 06.jpg», scansione della National Library of Medicine). Le scansioni disponibili arrivano a 1200 px di larghezza.

I ruoli muscolari degli esercizi sono indicativi.
