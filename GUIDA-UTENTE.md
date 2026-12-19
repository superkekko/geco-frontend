[🇬🇧 English](USER-GUIDE.md) · 🇮🇹 Italiano

# GECO — Guida utente

GECO è il gestionale della tua azienda: clienti, preventivi, progetti, task,
segnalazioni (issue), timesheet, pianificazione delle risorse e fatture, tutto
in un unico posto. Questa guida spiega come usarlo giorno per giorno.

> **Cosa vedi dipende dal tuo ruolo.** Il menu a sinistra mostra solo le
> sezioni a cui hai accesso, e dentro ogni sezione trovi solo i record che ti
> riguardano. Se ti manca una voce che ti serve, chiedi al tuo amministratore.

## 1. Primo accesso e password

### Primo accesso
Quando un amministratore crea il tuo utente ricevi un'**email con un link**.
Aprilo, scegli la tua password e conferma. Il link è valido **24 ore**: se
scade, dalla pagina di login usa «Password dimenticata?» (vedi sotto).

### Accedere
Inserisci **username** e **password** nella pagina di login e premi *Accedi*.
La sessione resta aperta per qualche giorno; se ti viene chiesto di rientrare,
è normale.

> Dopo **5 password sbagliate di fila** il tuo account viene disattivato per
> sicurezza. In quel caso chiedi a un amministratore di riattivarlo.

### Ho dimenticato la password
1. Nella pagina di login premi **«Password dimenticata?»**.
2. Inserisci l'email del tuo account e premi *Invia il link*.
3. Apri l'email che ricevi (controlla anche lo spam) e clicca il link.
4. Scegli la nuova password, ripetila e premi *Salva la password*.
5. Torni al login con un avviso di conferma: accedi con la nuova password.

Per sicurezza GECO risponde sempre allo stesso modo, anche se l'email non è
registrata: se non arriva nulla, controlla di aver scritto l'indirizzo giusto
oppure rivolgiti a un amministratore.

### Regole della password
Almeno **8 caratteri**, con una lettera **maiuscola**, una **minuscola**, un
**numero** e un **carattere speciale** (per esempio `! ? # €`).

### Cambiare la password
Da **Il mio profilo** (in alto a destra), sezione *Cambio password*: inserisci
la password attuale e due volte la nuova.

## 2. Come è fatta l'interfaccia

- **Menu a sinistra** — le sezioni dell'app. Su schermi piccoli si apre con il
  pulsante in alto.
- **Campanella** — le tue notifiche. Il numero indica quelle non lette; la pagina
  *Notifiche* le raccoglie tutte, raggruppate per data.
- **Elenchi** — ogni sezione parte da una tabella con:
  - una **casella di ricerca**;
  - dei **filtri** (per esempio per stato);
  - la **paginazione** in fondo.
  Clicca su una riga per aprire il **dettaglio**.
- **Schede del dettaglio** — dentro un record trovi delle linguette
  (*Informazioni, Note, Allegati…*). I campi con l'asterisco **\*** sono
  obbligatori nei moduli.
- **Note** — ogni record può avere note testuali con autore e data.
- **Allegati** — puoi caricare file su quasi tutti i record, scaricarli ed
  eliminarli. C'è un limite di dimensione per file (di norma 25 MB).
- **Lingua e numeri** — l'interfaccia è nella lingua scelta nel tuo profilo
  (italiano o inglese, vedi il capitolo 16). Date, importi e separatore
  decimale la seguono: virgola in italiano, punto in inglese.
- **Osservatori** — su task e issue puoi aggiungere persone che vogliono
  restare aggiornate: riceveranno le notifiche di quel record.

## 3. Dashboard

La pagina iniziale mostra numeri e grafici sintetici. Se il tuo ruolo ne
prevede più di una (per esempio *Operativa* e *Progetti*), trovi delle
linguette per passare dall'una all'altra. Le versioni disponibili sono:
Operativa, Progetti, Vendite, Risorse Umane, Contabilità, Amministrazione e —
per il gestore della piattaforma — SuperAdmin.

## 4. Clienti

*Chi la usa: Admin, Accounting, Seller, Seller Supervisor.*

L'anagrafica dei clienti. Il dettaglio ha le schede **Informazioni, Contatti,
Note, Allegati, Progetti, Fatture**.

- **Nuovo cliente** — pulsante in alto nell'elenco.
- **Contatti** — le persone di riferimento del cliente (*+ Nuovo contatto*).
- Le schede *Progetti* e *Fatture* mostrano tutto ciò che riguarda quel cliente.

## 5. Preventivi

*Chi la usa: Admin, Seller, Seller Supervisor.*

Ogni preventivo ha un **cliente**, un **importo**, un'**affidabilità (%)** e una
**data di chiusura prevista**. Il suo percorso è:

**Aperta → In negoziazione → Vinta** oppure **Persa**.

- Nella scheda **Attività** registri i contatti e le azioni fatte con il cliente.
- Quando un preventivo diventa **Vinta** compare il pulsante **Crea progetto**:
  ti porta a creare il progetto già collegato al preventivo.

## 6. Progetti

*Chi la usa: Admin, Project Manager, Tech Leader, Project Supervisor, Seller,
Seller Supervisor.*

Un progetto ha un **codice**, un **cliente**, un **tipo**, uno **stato**
(*Aperto, In corso, Sospeso, Chiuso*), le date di apertura e chiusura, un
**avanzamento (%)** e il **budget** di ricavo e di costo. Indica anche le
persone coinvolte: Project Manager, Supervisor, PMO, Venditore e Team leader
tecnico. **Ognuno vede i progetti in cui è coinvolto** (l'Admin li vede tutti).

Le schede del dettaglio:

- **Informazioni** — i dati generali.
- **Economics** — costi e ricavi del progetto, sia consuntivi sia **previsionali**
  (voci future: *+ Aggiungi voce*). I costi dei timesheet approvati vengono
  contabilizzati qui automaticamente. Le voci previsionali di mesi ormai passati
  vengono ripulite in automatico ogni mese, nel giorno che l'azienda ha
  scelto.
- **Task**, **Issue** — quelli del progetto.
- **Fatture** — le fatture collegate.
- **Allegati**.

## 7. Task

*Chi la usa: Admin, Project Manager, Tech Leader, Project Supervisor, Seller,
User.*

Un task è un'attività da svolgere all'interno di un progetto.

- Campi principali: **nome, progetto, assegnatario**, data di inizio e di
  fine, **avanzamento (%)**, *milestone*, **task padre**, **predecessore**,
  dettagli.
- Stati: **Da fare → In corso → Completato**.
- Puoi creare **task figlie** (scheda *Task figlie*) per scomporre il lavoro e
  vedere le **issue collegate**.
- Note, allegati e osservatori come negli altri moduli.

## 8. Issue

*Chi la usa: come i task.*

Le issue sono le segnalazioni (problemi, richieste, bug) legate a un progetto.

- Campi: **nome, progetto, assegnatario**, data di scadenza, **task collegato**,
  **issue padre**, dettagli.
- Stati: **Aperta → In corso → Chiusa**.
- Come i task, possono avere issue figlie, note, allegati e osservatori.

## 9. Timesheet

*Chi la usa: tutti gli utenti dell'azienda.*

Il timesheet è il riepilogo mensile di ore e spese di una persona.

### Compilarlo
1. Premi **+ Genera timesheet** e scegli il **mese**. (Chi ha il ruolo *Human
   Resource*, *Accounting* o *Admin* può generarlo anche per un altro utente.)
2. Nel dettaglio compaiono i giorni del mese. Per ogni giorno inserisci le
   **ore** e, se serve, la **commessa/progetto** su cui hai lavorato e una nota.
3. Per ferie, permessi, malattia, formazione e simili scegli l'**attività**
   corrispondente invece di un progetto.
4. Con **+ spesa** aggiungi le note spese (vitto, alloggio, trasporto,
   carburante, altro) con importo e, se vuoi, il giustificativo in allegato.

I giorni festivi sono riconosciuti automaticamente in base alla **sede** dell'utente.
Indica la località seguita dallo stato tra parentesi, ad esempio `Trento (IT)` o
`London (GB)`: verranno calcolate le festività nazionali di quello stato. Se non
indichi lo stato si considera l'Italia.

### Stati e approvazione
**aperto → inviato → approvato.**

- Finché è *aperto* puoi modificarlo. Quando hai finito lo passi a **inviato**.
- Chi ha il ruolo *Accounting*, *Human Resource* o *Admin* lo **approva**: al
  momento dell'approvazione i costi delle ore vengono contabilizzati sui
  progetti.
- Se serve correggere, un utente autorizzato può **riaprirlo**: i costi già
  contabilizzati vengono tolti e poi rifatti alla nuova approvazione.

### Ferie e permessi
La scheda **Ferie e permessi** dell'elenco mostra, per ogni utente, ferie e
permessi **disponibili**, **consumati** e **totali**.

## 10. Pianificazione

*Chi la usa: Admin, Project Manager, Tech Leader, Project Supervisor.*

Un calendario a barre che mostra **chi è impegnato su quale progetto e in quali
date**, su una finestra di tre mesi che puoi far scorrere.

Per assegnare una risorsa a un progetto crea una nuova voce indicando
**risorsa, progetto, data di inizio e data di fine**. Puoi modificare o
eliminare le voci esistenti.

## 11. Fatture

*Chi la usa: Admin, Seller, Seller Supervisor, Accounting.*

Le fatture emesse ai clienti. Ogni fattura ha i **dati generali** (tipo
documento, cliente, aliquote, condizioni di pagamento) e le **righe** (*+ Nuova
riga*), con imponibile, IVA e totali calcolati automaticamente.

- **Tipo di documento:** Fattura, Nota di debito o Nota di credito.
- **Stati:** **bozza → confermata → inviata → pagata**. Si può passare solo al
  passo successivo, senza salti né ritorni indietro, e si può **annullare** la
  fattura fino a prima del pagamento.
- **PDF** e **XML** — dal dettaglio scarichi la fattura in PDF e il file XML
  per la fatturazione elettronica (l'XML esiste solo per le aziende con profilo
  italiano, vedi il capitolo 14).
- **Lingua e valuta** — dipendono dal profilo dell'azienda (capitolo 14). Una
  fattura già emessa conserva la lingua e la valuta con cui è stata creata,
  anche se il profilo dell'azienda cambia in seguito.

> L'XML generato da GECO va sempre controllato e inviato attraverso il tuo
> canale abituale (intermediario o portale SdI): GECO non lo trasmette da solo.

## 12. Dipendenti

*Chi la usa: Admin, Human Resource.*

L'anagrafica del personale, con le schede **Informazioni, Account collegato,
Studi, Certificazioni, Competenze, Note, Allegati**. Studi, certificazioni e
competenze le inserisce il dipendente stesso da *Il mio profilo*; l'HR le vede
in sola lettura.

## 13. Utenti

*Chi la usa: Admin.*

Qui si creano e gestiscono gli account.

- **Nuovo utente** — compila nome, email, ruolo e sede. Se lasci vuota la
  password, all'utente arriva l'email di **primo accesso**.
- **Ruoli** — un utente può averne più di uno. I principali:
  - *Admin*: gestisce tutta l'azienda.
  - *Project Manager*, *Tech Leader*, *Project Supervisor*: lavorano su progetti,
    task e issue.
  - *Seller*, *Seller Supervisor*: clienti, preventivi, fatture.
  - *Accounting*: fatture, timesheet e contabilità.
  - *Human Resource*: dipendenti e timesheet.
  - *User*: task, issue e timesheet propri.
- **Attivo** — un utente disattivato non può accedere. Serve anche per
  **riattivare** chi è stato bloccato dopo troppi tentativi errati.
- **Posti (seat)** — il numero di utenti attivi è limitato dall'abbonamento della
  tua azienda: se sono finiti, non puoi crearne altri finché non ne liberi uno o
  non amplii l'abbonamento.

## 14. Company (azienda e abbonamento)

*Chi la usa: Admin, Accounting; il gestore della piattaforma per tutte le
aziende.*

I dati fiscali dell'azienda, la **fatturazione** dell'abbonamento (posti,
spazio, giorno di pulizia dei previsionali) e le fatture di abbonamento
ricevute.

**Lingua / profilo e valuta.** Solo **Admin** e **SuperAdmin** possono
impostare, nella scheda azienda, i campi *Lingua / profilo* e *Valuta*:

- **Italiano — fatturazione elettronica SDI**: fatture con XML per lo SDI e
  PDF, P.IVA e PEC obbligatorie, valuta euro.
- **English — solo PDF**: solo PDF in inglese, P.IVA e PEC facoltative, valuta
  euro o dollaro USA.

La lingua dell'azienda riguarda la fatturazione e non cambia la lingua
dell'interfaccia, che è personale.

**Sedi e festività.** Nella propria company, la scheda **Sedi** permette
all'Admin di definire le sedi dell'azienda: ognuna ha un paese (festività
nazionali) e festività proprie inserite a mano (patrono, chiusure aziendali,
festività regionali); quelle con *Ogni anno* si ripetono annualmente. Collega
ogni utente alla sua sede dal profilo utente (campo *Sede*): i suoi timesheet
segneranno quei giorni come festivi. Senza sedi si usano, come prima, le
festività nazionali del paese indicato nel campo *Sede* dell'utente.

**Installazione standalone.** Se l'applicazione è stata installata in modalità
*standalone* (una sola azienda, senza SuperAdmin), l'Admin gestisce tutto da sé:
nella schermata **Company** modifica i dati aziendali (ragione sociale, P.IVA, PEC,
sede), lingua e valuta; ha a disposizione anche il menù **Cron**. Abbonamento, posti,
fatture di abbonamento e creazione di altre aziende non esistono in questa modalità.

**Stati (task e issue).** Nella propria company, la scheda **Stati** permette
all'Admin di personalizzare gli stati di task e issue: rinominarli, aggiungerli,
riordinarli o eliminarli. Uno solo è lo stato **finale**: chiude l'elemento
(data di completamento, task al 100%) ed è nascosto da «nascondi chiusi».
Rinominare uno stato lo aggiorna anche sugli elementi esistenti; uno stato in
uso non si può eliminare. I nuovi elementi partono dal primo stato dell'elenco.
I nomi di default sono tradotti nella lingua dell'interfaccia; quelli
personalizzati sono mostrati come inseriti.

## 15. Strumenti (esporta e importa)

*Chi la usa: Admin.*

- **Esporta** — scarica in formato JSON i dati di un tipo alla volta: utenti,
  dipendenti, clienti, preventivi, fatture, timesheet, pianificazione, progetti,
  task, issue. Utile per backup parziali o per portare i dati altrove.
- **Importa** — al momento è possibile importare solo gli **utenti**, da un
  file JSON. L'importazione controlla tutte le righe e ti mostra **tutti gli
  errori insieme**, così puoi correggerli in una volta sola.

## 16. Il mio profilo e le notifiche

Da **Il mio profilo** puoi:

- modificare i tuoi dati e la **foto** (viene ritagliata in quadrato);
- cambiare la **password**;
- scegliere la **lingua dell'interfaccia** (*Lingua*: italiano o inglese; di
  default è l'italiano). Vale per il tuo utente, anche su altri dispositivi, e
  si applica pure alle email, alle notifiche e ai messaggi d'errore che ricevi;
- decidere se ricevere le **notifiche via email**;
- se sei un dipendente, aggiungere **studi, certificazioni e competenze**.

Le notifiche riguardano ciò che ti coinvolge (task, issue, preventivi assegnati
a te o che stai osservando). Compaiono nella campanella; se hai attivato le
email ricevi anche un **riepilogo** nei giorni feriali al mattino.

## 17. Domande frequenti

**Non trovo un progetto / un cliente che dovrebbe esserci.**
Vedi solo i record in cui sei coinvolto (o che riguardano il tuo ruolo). Chiedi al
project manager o a un amministratore di aggiungerti.

**Una voce del menu è sparita o non l'ho mai avuta.**
Dipende dal ruolo. Se ti serve, chiedi a un amministratore di assegnartene uno
aggiuntivo.

**Ho cambiato ruolo ma non vedo ancora le novità.**
Esci e rientra: i permessi si aggiornano al nuovo accesso.

**Non riesco a inviare o approvare un timesheet.**
L'approvazione è riservata a Accounting, Human Resource e Admin. Se il
timesheet è già *approvato*, va prima riaperto.

**Non riesco a creare un nuovo utente.**
Probabilmente i posti dell'abbonamento sono esauriti.

**Voglio usare GECO in inglese.**
Vai su **Il mio profilo**, scegli *English* in *Lingua* e salva le preferenze.
La lingua delle fatture, invece, dipende dal profilo dell'azienda.

**Non arrivano le email.**
Controlla lo spam. Se non arrivano nemmeno quelle di recupero password, avvisa
l'amministratore: potrebbe mancare la configurazione dell'invio email.

**Il link della mail dice «Token non valido o scaduto».**
Il link dura 24 ore e si può usare una volta sola. Richiedine un altro con
«Password dimenticata?».

**Ho un problema che qui non è descritto.**
Scrivi all'amministratore della tua azienda indicando la pagina, cosa stavi
facendo e l'eventuale messaggio d'errore.
