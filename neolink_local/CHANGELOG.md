# Changelog

## 1.0.21

- **La card delle telecamere ora è un progetto a sé:
  [Live Camera Card](https://github.com/domotica-lab/live-camera-card).**
  Per un utilizzo ottimale delle telecamere Neolink usa quella: funziona con
  qualsiasi telecamera, ha i pulsanti e il PTZ sul video, la posizione di LIVE
  e del nome a scelta e l'editor visuale per ogni telecamera.
- L'integrazione non carica più `neolink-camera-card`. **Prima di aggiornare
  installa Live Camera Card da HACS**: le card `custom:neolink-camera-card`
  già nelle dashboard continuano a funzionare con lei, senza cambiare YAML.
- L'add-on non cambia (stessa immagine della 1.0.15).

## 1.0.20

Card delle telecamere ridisegnata nello stile di Camera Gallery Card.

- **Vista live arrotondata** dentro la card, senza la fascia scura sotto.
- **Parte da sola la prima telecamera** (o quella di `autoplay`) quando apri
  la card; cambiando telecamera la precedente si chiude, chiudendo il popup si
  ferma tutto. Niente più "Scegli una telecamera" né pulsante ✕.
- Sul video solo l'essenziale: stato *Live* in alto, nome in basso, audio e
  schermo intero in piccoli pulsanti semitrasparenti.
- Mentre si collega si vede l'ultima immagine nitida, con lo stesso taglio del
  video, invece di una versione sfocata.
- Griglia a 2 colonne con nome e batteria (solo percentuale) sulla stessa riga;
  la telecamera in onda è evidenziata, le altre attenuate.
- L'add-on non cambia (stessa immagine della 1.0.15).

## 1.0.19

- **Card delle telecamere: miniature in griglia** (2 per riga di
  predefinito, opzione `columns` da 1 a 4) invece di una fila che tagliava
  l'ultima telecamera.
- **Modalità video `webrtc,mse` predefinita:** il player prova WebRTC (meglio
  su iPhone) e, dove il browser non lo supporta, passa da solo a MSE (ad
  esempio su alcuni Android). Si cambia con l'opzione `mode` o dall'editor
  visuale.
- L'add-on non cambia (stessa immagine della 1.0.15).

## 1.0.18

Card delle telecamere ridisegnata nello stile di Home Assistant.

- Il video occupa tutta la larghezza in cima alla card, come nelle card
  immagine di Home Assistant, ed è pulito: niente barra di avanzamento, tempo,
  pausa o scritta "MSE" del player (sono viste live).
- Un'unica barra sotto il video, come una card Tile: nome, stato *Live* e
  batteria, e i pulsanti audio, schermo intero e chiudi (non più doppi).
- Miniature con nome e batteria su due righe, senza nomi troncati; colori,
  icone della batteria e caratteri presi dal tema di Home Assistant.
- L'add-on non cambia (stessa immagine della 1.0.15).

## 1.0.17

- **Editor visuale per la card delle telecamere:** aggiungendo o modificando
  la *Neolink Camera Card* dalla dashboard compare un modulo al posto dello
  YAML. Scegli le telecamere (e il loro ordine) da un elenco, quale far partire
  da sola all'apertura, l'audio all'avvio e il player. La card compare anche
  nell'elenco *Aggiungi scheda* con l'anteprima.
- L'add-on non cambia (stessa immagine della 1.0.15).

## 1.0.16

Nuova card per guardare le telecamere, una alla volta.

- **Card `custom:neolink-camera-card`** (integrazione Neolink Local): in alto
  un visore grande, sotto una striscia di miniature. Tocchi una telecamera e
  parte in alta qualità; quella che stavi guardando si chiude subito, così sul
  Wi-Fi passa un solo video alla volta (più flussi insieme fanno perdere
  pacchetti alle camere a batteria). Le miniature sono l'ultima immagine
  salvata e non svegliano le camere. Su ogni telecamera: batteria (con
  ricarica) e stato collegata / in standby. Il video si ferma da solo quando
  chiudi il popup o cambi scheda. La card è caricata dall'integrazione: basta
  aggiungere `type: custom:neolink-camera-card` alla dashboard.
- L'add-on non cambia (stessa immagine della 1.0.15).

## 1.0.15

Immagine pulita anche quando il Wi-Fi perde pacchetti.

- **Nuova opzione `freeze_on_loss`** (per camera, spenta di default): quando
  un pacchetto video perso viene saltato, invece di mostrare l'immagine
  spalmata o a blocchi fino al fotogramma chiave successivo, l'add-on tiene
  ferma l'ultima immagine buona e riparte dal fotogramma completo successivo,
  come fa l'app Reolink. L'audio continua. Nel registro, una riga al minuto
  `freeze_on_loss: last minute held the picture …` dice quante volte e per
  quanto l'immagine è rimasta ferma.
- Consiglio: con `freeze_on_loss: true` prova `udp_gap_skip_ms: 1000`, così i
  fermi immagine durano meno.

## 1.0.14

Revisione dell'affidabilità: una camera che va in errore ora si riprende da
sola, senza dover riavviare l'add-on.

- **Le camere si riprendono da sole:** se un processo interno di una camera si
  fermava, la camera sembrava attiva ma non si ricollegava più fino al riavvio.
  Ora viene ricreata automaticamente (al massimo una volta al minuto, così una
  password sbagliata non viene riprovata a ogni aggiornamento di Home Assistant
  e l'account della camera non si blocca).
- **Gli indirizzi RTSP tornano da soli:** dopo un errore dello stream ripartono
  con un'attesa crescente (da 1 a 60 secondi). Mentre la camera viene ricreata
  restano attivi con l'immagine di attesa, mai un "non trovato" (che fa
  smettere alcuni NVR come Blue Iris).
- **Connessione persa rilevata prima:** se la camera chiude la connessione
  neolink si ricollega subito invece di aspettare circa 50 secondi. In TCP il
  tentativo di connessione si arrende dopo 10 secondi (prima circa 2 minuti) e
  una camera che perde la corrente viene notata in pochi secondi.
- **Modifiche al config via MQTT ricollegano solo le camere cambiate**, non più
  tutte.
- Il conteggio di chi sta usando una camera non può più sbagliare (in rari casi
  la teneva collegata per sempre o la scollegava mentre qualcuno guardava).
- Il rilevamento del movimento non ripete la richiesta ogni secondo se la
  camera la rifiuta.
- Niente più crash in chiusura (`RefCell already borrowed`).
- **Due camere con lo stesso nome ora sono un errore** con un messaggio chiaro
  all'avvio (prima la seconda veniva ignorata in silenzio).

## 1.0.13

- **Video di nuovo fluido:** dalla 1.0.9 neolink aspettava fino a 1,2 secondi a
  ogni pacchetto perso prima di andare avanti, e con una Wi-Fi che perde molti
  pacchetti il video restava quasi sempre fermo e si apriva più lentamente. Ora
  si torna ad aspettare al massimo 500 ms, come prima: al peggio l'immagine si
  sporca un attimo, ma il video scorre. Restano tutte le altre correzioni.

## 1.0.12

- **Niente più disconnessioni per un singolo pacchetto illeggibile:** durante
  lo streaming, un solo pacchetto UDP rovinato o di tipo sconosciuto chiudeva la
  connessione con la camera (nel log `Connection Lost: BcUDP reciver dropped:
  NoneRecieved`), seguito da 3-7 secondi di riconnessione. Succedeva soprattutto
  con Wi-Fi debole. Ora il pacchetto viene scartato e il video continua; una
  volta al minuto il log indica quanti ne sono stati ignorati.
- Se la connessione si chiude davvero, il log ora ne scrive la causa reale
  (`UDP socket to … closed: …`).

## 1.0.11

- **Ricezione video più fluida:** i pacchetti ricevuti passavano al decoder
  attraverso una coda troppo piccola (100 pacchetti, meno di un fotogramma
  chiave). Quando si riempiva, neolink smetteva per un attimo di confermare i
  pacchetti alla camera, che lo interpretava come una connessione debole e
  rallentava o rispediva. Ora la coda è di 2048 pacchetti.
- Le conferme (ACK) alla camera stanno sempre in un solo pacchetto di rete.
- La riga `UDP loss from …` del log ora indica anche se la consegna al decoder
  si è bloccata (`delivery to decoder blocked`).

## 1.0.10

- **Collegamento più rapido delle camere a batteria:** neolink non prova più il
  TCP sulle camere a batteria (non ce l'hanno), che prima potevano perdere fino
  a 1,5 secondi a ogni collegamento. Le riconosce dal livello di batteria che
  riportano.
- **Meno blocchi dell'immagine:** l'attesa per un pacchetto perso ora arriva al
  massimo a 1,2 secondi (prima 2). I log hanno mostrato che la camera rispedisce
  il pacchetto dopo circa 0,8 secondi; aspettare di più bloccava l'immagine
  senza recuperare quasi niente.

## 1.0.9

- **Meno immagini rovinate su Wi-Fi debole:** le camere Reolink rispediscono un
  pacchetto perso con un loro ritardo, e spesso arrivava subito dopo i 500 ms di
  `udp_gap_skip_ms`, quando neolink l'aveva già saltato. Ora neolink se ne
  accorge e aspetta il tempo giusto per ogni camera (al massimo 2 secondi), poi
  torna a 500 ms quando non serve più. Una volta al minuto il log mostra una riga
  `UDP loss from …` con i pacchetti saltati e quelli arrivati in ritardo.

## 1.0.8

- **Il TCP automatico ora funziona anche con le camere in modalità `always`:**
  nella 1.0.7 neolink non conosceva ancora l'indirizzo delle camere quando
  queste si collegavano all'avvio, quindi restavano in UDP. Ora gli indirizzi
  salvati vengono caricati prima, e il TCP viene provato anche sull'indirizzo
  appena trovato (prima installazione o camera che ha cambiato IP).

## 1.0.7

- **Le camere alimentate usano il TCP da sole, come l'app Reolink:** con il solo
  `uid` neolink usava sempre l'UDP, dove ogni pacchetto perso sulla Wi-Fi diventa
  un'immagine rovinata (`UDP payload gap` nel log). Ora prova prima il TCP
  sull'ultimo indirizzo noto della camera, che rispedisce da solo i pacchetti
  persi. Neolink controlla che a quell'indirizzo ci sia proprio la camera giusta;
  le camere a batteria continuano a usare l'UDP. Non serve cambiare la
  configurazione: nel log compare `MEDIA PATH: TCP over LAN`.

## 1.0.6

- **Niente più video bloccato (e log pieno di errori `header.msg_id: 3`) se si
  perde il primo pacchetto di un flusso:** prima tutti i fotogrammi successivi
  venivano letti come testo e scartati finché la camera non si riconnetteva. Ora
  il flusso viene riconosciuto come video e l'immagine riparte al fotogramma
  chiave successivo.

## 1.0.5

- **Meno immagini rovinate (macchie grigie/viola) su Wi-Fi debole:** un pacchetto
  video perso veniva a volte saltato subito, senza aspettare che la camera lo
  rispedisse. Ora ogni pacchetto perso ha tutto il tempo di `udp_gap_skip_ms`.
- **Meno disconnessioni** con `Connection Lost: ... Magic invalid` quando si perde
  un pacchetto durante un fotogramma chiave.
- Documentazione: il valore consigliato di `udp_gap_skip_ms` è ora `500` (non
  più `150`, che causava le macchie). Se lo avevi impostato a 150, alzalo a 500.

## 1.0.4

- **Disponibile su GitHub**: si installa aggiungendo il repository
  `https://github.com/domotica-lab/neolink-local` e si aggiorna con un clic.
  Funziona anche su Raspberry Pi (aarch64).
- Integrazione installabile da HACS (repository personalizzato).
- **Apertura più rapida delle camere a batteria:** neolink si ricorda l'indirizzo
  IP di ogni camera e la cerca anche direttamente lì, oltre al messaggio a
  tutta la rete. L'indirizzo è salvato su disco e vale anche dopo un riavvio.
- Il registro mostra quanto dura ogni fase dell'apertura, per esempio
  `Local discovery: ... answered in 900 ms (asked at its last address)` e
  `Portone: Connected and logged in (2.1s: found in 0.9s, login 1.2s)`.

## 1.0.3

- *Ultima immagine* non torna più "Sconosciuto" dopo un riavvio: usa l'immagine
  salvata su disco.
- Il registro mostra ogni lettura della batteria (es. `Giardino: battery 76% (none)`),
  oppure `no battery reading` se la camera non la fornisce.
- Integrazione 1.0.3: tolto anche dai dispositivi già creati il "Firmware: 1.0.0"
  (era la versione dell'add-on, non della camera).

## 1.0.2

- **Batteria nell'integrazione:** nuovi sensori *Batteria* (%) e *In carica*
  per ogni camera a batteria. Il livello viene letto solo mentre la camera è
  già sveglia perché qualcuno la guarda (subito all'apertura, poi ogni 5
  minuti), quindi non la sveglia mai. L'ultimo valore resta visibile mentre la
  camera dorme ed è salvato su disco, così sopravvive ai riavvii. Negli
  attributi: ora della lettura, pannello solare, temperatura.

## 1.0.1

- Registro più pulito: le righe tecniche ripetute (collegamenti RTSP, code,
  smontaggio degli indirizzi all'arresto) sono ora visibili solo con
  `log_level: debug`.
- Integrazione 1.0.1: icona e logo propri; la scheda della camera non mostra più
  un "Firmware" che era in realtà la versione dell'add-on; *Ultima immagine* è
  ora tra i sensori diagnostici.

## 1.0.0

Prima versione di **Neolink Local**, basata su Neolink 0.7.19.

**Batteria**
- Ogni player che si chiude rilascia la camera, anche se si era ricollegato
  mentre la camera si svegliava. Dopo la chiusura compare
  `All permits dropped, disconnecting from camera relay` e la camera torna a
  dormire. Nell'originale poteva restare collegata per sempre.

**Video**
- Una sola connessione video per camera, condivisa da tutti i player. Chi si
  ricollega riparte subito dall'ultimo fotogramma completo, senza schermo nero.
- La chiusura di un player non ferma più il video degli altri (prima l'immagine
  poteva restare ferma fino a 60 secondi).

**Integrazione Home Assistant**
- Nuova integrazione *Neolink Local*: crea le camere da sola, con anteprime
  che non svegliano le camere e sensori *Collegata*, *Spettatori* e
  *Ultima immagine*.
- Interfaccia di stato locale (porta 8559, raggiungibile solo da questo Home
  Assistant). Opzioni `api_port` e `api_bind`.

**Add-on**
- Neolink già compilato: si installa in pochi minuti.
- Arresto pulito in circa 1,5 secondi invece della chiusura forzata
  (`exit code 137`).
- L'add-on parte con qualsiasi configurazione valida.
- Registro più leggibile: riepilogo per camera all'avvio; gli avvisi di
  pacchetti persi indicano l'indirizzo della camera.
- Icona, logo e descrizione in italiano e inglese di ogni opzione.
