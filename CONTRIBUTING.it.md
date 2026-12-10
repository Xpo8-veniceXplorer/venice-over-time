# Contribuire a Venezia nel tempo

[Read in English](CONTRIBUTING.md)

Venezia nel tempo è un atlante aperto di Venezia dal 421 a oggi. Ogni edificio, canale e luogo che contiene si basa su fonti datate, e chiunque può aiutare a renderlo più accurato. Chi partecipa segue il [codice di condotta](CODE_OF_CONDUCT.md), in inglese.

## Come aiutare

- **Proporre una correzione.** Apri un luogo sulla mappa e scegli **Proponi una modifica**. Si apre il modulo di correzione con il luogo, l'edizione e la vista già compilati. Scrivi che cosa è sbagliato o manca e, se puoi, quale fonte lo mostra. Non hai un account GitHub? La stessa scheda propone un'email a [contact@venicexplorer.com](mailto:contact@venicexplorer.com) con il luogo, l'edizione e la vista già compilati, e una persona la registra come segnalazione per te.
- **Proporre una fonte.** Una pianta, una veduta, una fotografia, un rilievo o un documento datato che l'atlante non usa ancora è il contributo più prezioso. Apri una segnalazione con il modulo **Proponi una fonte** e indica titolo, data, istituzione che la conserva, link o segnatura e diritti. Puoi allegare foto o scansioni alla segnalazione.
- **Segnalare un errore del sito.** Se il visualizzatore o le pagine della ricerca non funzionano, apri una segnalazione con il modulo **Segnala un errore del sito**.
- **Modificare i dati o il codice.** Fai un fork del repository, fai la modifica su un ramo e apri una pull request. Le sezioni seguenti spiegano come.

Puoi scrivere le segnalazioni in italiano o in inglese.

## Quanto è sicuro l'atlante

Ogni attributo modellato (posizione, impronta, altezza, tetto, aspetto e data) ha un grado di evidenza, visibile in **Esamina la ricostruzione**:

| Grado | Significato |
| --- | --- |
| A · Misurato | Una misura per l'edizione, o per le date più vicine prima e dopo |
| B · Raffigurato | Visibile in una pianta, veduta o fotografia datata |
| C · Inferito | Dedotto da testimonianze successive o comparabili, con il ragionamento messo per iscritto |
| D · Segnaposto | Un valore provvisorio dove nessuna testimonianza fissa ancora l'attributo. In un sito dettagliato, solo l'altezza e il tetto di un elemento datato prima del 900 possono avere grado D. |

Una modifica che alza un grado richiede la fonte che la giustifica. [Evidence and audit](research/notes/city/city-evidence.md) e [Historical sources](research/notes/city/city-sources.md) descrivono le regole, e [Rights](docs/rights.md) elenca le condizioni di ogni fonte distribuita con l'atlante. Questi documenti sono in inglese.

## Come si costruisce il modello 3D

Le fonti datate diventano dati in `research/data/`: piante georeferenziate, contorni ricalcati, eventi datati e schede di evidenza. Il bake della città trasforma quei dati e la mappa moderna nei muri, nelle altezze e nei tetti di ogni edizione, in `public/city/tiles/` e `public/roofscape/`. Il visualizzatore in `src/` li disegna. [Rebuilding the dated geography](research/notes/city/city-geography.md) riporta i comandi del bake, che richiedono [uv](https://docs.astral.sh/uv/) e Python 3.13.

Non serve eseguire il bake. Se la tua pull request cambia uno dei suoi dati di partenza, una volta approvata un agente applica i tuoi file di dati a `main`, rifà il bake con gli script di `main` e apre una pull request con i nuovi tile e tetti che ti riconosce il contributo. Quella pull request viene unita al posto della tua.

## Lavorare sul codice

Usa Node.js 22.12 o successivo. La cronologia contiene ogni tile rigenerato, circa 1 GiB, quindi è più rapido un clone parziale che scarica solo i file che usi:

```sh
git clone --filter=blob:none https://github.com/AuvreyDurelle/vx-interactive-old-map.git
cd vx-interactive-old-map
npm ci
npm run dev
```

Esegui i quattro controlli prima di aprire una pull request. GitHub Actions li ripete su ogni pull request, e il suo controllo `ci-ok` deve passare prima che la pull request possa essere unita:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Scrivi in italiano o in inglese. Ogni nuovo file di ricerca o link citato richiede una voce in [`research/directory/`](research/directory/) con il testo in entrambe le lingue, e `npm test` indica quelle che mancano. Se scrivi in una sola lingua, lascia il test in errore: un agente aggiunge l'altra lingua alla tua pull request prima che venga unita, quindi quando la apri consenti le modifiche ai manutentori.

Per le modifiche al visualizzatore, esegui anche i test nel browser che lo riguardano (`npm run test:e2e`, dopo `npx playwright install chromium`), che la CI non esegue, e riporta i risultati nella pull request. Non includere nei commit output di build, log o screenshot.

## Revisione

Un revisore indipendente, cioè qualcuno che non ha fatto la modifica, controlla ogni pull request sulle sue fonti e riporta nella pull request ciò che trova. Poi un manutentore, [AuvreyDurelle](https://github.com/AuvreyDurelle) o [MustafaFahmy93](https://github.com/MustafaFahmy93), approva e unisce ogni pull request di chi contribuisce dall'esterno. Il controllo `maintainer-approval` la trattiene fino ad allora. Le correzioni sono riconosciute nella pull request e nella sua cronologia.

## Licenza dei contributi

Mantieni il diritto d'autore sul tuo contributo e lo concedi in licenza alle condizioni dei file che modifica: la [licenza MIT](LICENSE) per il codice, e CC BY 4.0 per la ricerca, i testi di lettura e i dati, oppure l'altra licenza che [Licences for the research and data](LICENSE-RESEARCH.md) assegna a un file. Contribuisci solo con materiale che hai il diritto di concedere in licenza in questo modo.
