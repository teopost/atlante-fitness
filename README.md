# Atlante anatomico del fitness

Atlante interattivo dei muscoli e degli esercizi in palestra, costruito sulle tavole litografiche di Julien Bouglé.

Passando il mouse su un muscolo delle due figure, anteriore e posteriore, ne compaiono il nome italiano e quello latino. Con un clic si apre la scheda del muscolo, con descrizione, funzione ed esercizi divisi in principali, secondari e stabilizzatori. Scegliendo un esercizio, i muscoli coinvolti si colorano secondo il loro ruolo.

## File

- `index.html`, `style.css`: pagina e stile
- `data.js`: muscoli ed esercizi
- `anatomy.js`: contorni dei muscoli, ricalcati in coordinate pixel sulle tavole
- `app.js`: interazione
- `tavola-anteriore.webp`, `tavola-posteriore.webp`: tavole scontornate

È una pagina statica senza dipendenze: basta aprire `index.html` o servirla con GitHub Pages.

## Fonti

Tavole: Julien Bouglé, *Le corps humain en grandeur naturelle*, Parigi, J.-B. Baillière, 1899. Sono in pubblico dominio e provengono da Wikimedia Commons («Bougle whole2 retouched.png» e «Bougle whole5.jpg»).

I ruoli muscolari degli esercizi sono indicativi.
