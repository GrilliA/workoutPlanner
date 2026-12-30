# Audit di drift del design system

Confronta la libreria DS di Figma con i token del codice e cerca i valori fuori token nell'app. Applica [principi e flusso comune](core.md). È in sola lettura come [QA Only](workflows.md#qa-only): produce un report, non corregge. Le correzioni scelte dall'utente diventano un [Refactor](workflows.md#refactor) per categoria, con il gate grafico.

Checkpoint specifico: nel file del task registra file Figma e nodi letti, token confrontati, ricerche eseguite e categorie ancora da esaminare.

## Input

- **File Figma della libreria DS.** Chiedi all'utente la fileKey o l'URL se non è nel piano o nella conversazione. Se i file token citano i nodi Figma di riferimento, parti da quelli.
- **Perimetro.** Tutte le categorie oppure quelle indicate: colori, tipografia, spaziature, raggi, ombre, motion.

## 1. Token Figma contro token del codice

Usa solo il Figma MCP (`create_session`, poi `get_variable_defs` e `get_design_context`/`get_screenshot` sui nodi delle foundation). Leggi i token del codice nella cartella del design system indicata in [project-context](project-context.md) (colori, tipografia, spaziature, raggi, ombre, motion).

Registra `categoria | token Figma | valore Figma | token codice | valore codice | esito` con esito *allineato*, *valore diverso*, *manca nel codice*, *manca in Figma* (token solo del codice) o *dubbio*. Confronta i valori risolti: rem → px a 16 px, alpha esadecimale → percentuale. Un nodo non leggibile è Blocked, non allineato.

## 2. Valori fuori token nell'app

Cerca nei sorgenti frontend, esclusi la cartella dei token, le stories e i file generati (adatta glob ed estensioni allo stack):

- colori letterali: `rg -n --glob '*.{scss,css,tsx,jsx,ts,js}' -e '#[0-9a-fA-F]{3,8}\b' -e 'rgba?\(' -e 'hsla?\('`;
- tipografia: `rg -n --glob '*.{scss,css}' -e 'font-size:\s*[0-9.]+(px|rem)' -e 'line-height:\s*[0-9.]+(px|rem)' -e 'font-weight:\s*[0-9]{3}'`;
- spazi, raggi e ombre: `rg -n --glob '*.{scss,css}' -e '(margin|padding|gap)[a-z-]*:\s*[^;]*[1-9][0-9.]*(px|rem)' -e 'border-radius:\s*[0-9]' -e 'box-shadow:\s*[0-9]'`;
- stili inline nei componenti: `rg -n --glob '*.{tsx,jsx}' -e 'style=\{\{[^}]*(color|fontSize|margin|padding|gap)'`.

Per ogni occorrenza indica se un token o mixin esistente riproduce il valore (va sostituito), se il valore è fuori scala (decisione aperta, come da memoria «flag off-scale typography») o se è giustificato (misura di frame registrata, commento motivato). Raggruppa per valore e proprietario: cento righe dello stesso `#fff` sono un solo finding con l'elenco dei file.

## 3. Componenti duplicati

Cerca markup locale che replica un componente DS (loader, Banner, Button, Select, Chip, EmptyState, Icon con misure esplicite) confrontando con la mappatura dei componenti del design system del progetto, se esiste. Segnala solo i casi in cui il componente DS copre davvero l'uso, verificando i consumer.

## Report

Usa il [formato condiviso](reporting.md) con questa struttura:

1. **Token**: differenze trovate nella tabella del passo 1, senza elencare quelli allineati.
2. **Valori fuori token**: finding raggruppati e ordinati per impatto visivo (colori e tipografia di testo principale, poi spazi, poi casi isolati), con numero di occorrenze e file principali.
3. **Componenti duplicati**.
4. **Proposte numerate** (D1, D2… con ID stabili tra un turno e l'altro): una per categoria correggibile in un Refactor separato, con file coinvolti e verifica browser prevista. Le decisioni aperte (valori fuori scala, token mancanti in Figma) restano all'utente.
5. **Limiti**: nodi non letti, categorie escluse, ricerche statiche che non vedono valori calcolati a runtime.

Non creare branch, commit o task schedulati senza richiesta esplicita.
