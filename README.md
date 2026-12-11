# Sănătate V3.2.0

PWA (HTML/CSS/JS, fără server) pentru monitorizarea sănătății, cu dosar medical pe pacient. Datele rămân **doar pe telefon**: IndexedDB + copie localStorage, sumă de control, instantanee zilnice, parolă cu criptare AES-256 sau Face ID. Pozele sunt criptate separat (AES-256-GCM).

## Noutăți V4.0
- **Azi:** pe Acasă, o listă a zilei cu inel de progres: pastile, tensiune, apă, mișcare, programări, prevenție. Serie de zile cu toate pastilele, mesajul zilei și, dacă ai mai mulți pacienți, un card „Familia”.
- **Siguranța datelor:** card „Datele mele” în Setări (câte înregistrări sunt salvate), backup cu foaia de partajare iOS (Salvează în Fișiere), avertisment roșu dacă nu ai backup de peste 14 zile.
- **Vizita la medic:** întrebările tale dinainte, fișă PDF cu tensiune, tratament, analize și simptome, apoi „După vizită” trece concluziile în dosar.
- **Cronologie:** diagnostice, analize, documente, consultații, tratamente și prevenție într-o singură listă pe luni, cu filtre.
- **Prevenție:** vaccinuri, controale și screening-uri cu scadență calculată și memento în calendar (.ics).
- **Card de urgență** pe ecran (alergii, tratament, contact, 112) și **zile rămase din pastile**.
- **Analize:** introducere rapidă (toate valorile de pe o hârtie într-un formular). Citirea din poză e mai conservatoare și arată întotdeauna valorile spre verificare.
- **Import tensiuni din CSV** (cu antet sau fără; verifică înainte de import).
- **Aspect (V3.2):** Acasă cu 6 iconițe mari, săgeată „înapoi” în pagini, meniu lateral ☰, fără zoom accidental.

## Publicare pe GitHub
Încarcă în rădăcina repository-ului, fără foldere, cele 16 fișiere: `index.html, app.js, app.css, store.js, sw.js, manifest.webmanifest, jspdf.min.js, pdffont.js, tesseract.min.js, worker.min.js, tesseract-core-simd-lstm.wasm.js, tesseract-core-lstm.wasm.js, ron.traineddata.gz, icon-180.png, icon-192.png, icon-512.png`.

**Nu încărca niciodată backup-ul JSON pe GitHub** (date medicale). **Nu șterge iconița de pe ecranul iPhone-ului**: se șterg și datele. Pentru actualizare, închide aplicația și redeschide-o.

## Limite
Citirea textului din poze nu e sigură pe poze înclinate sau cu umbre; verifică valorile. Intervalele și indicii sunt orientative. Aplicația nu trimite notificări (iOS nu permite fără server); folosește calendarul .ics.


## V4.1
- Dosar pe specialități: pagina Rezumat (afecțiuni, tratament, valori în afara limitelor, programări) și câte o secțiune pentru fiecare specialitate, cu PDF propriu și PDF pentru dosarul complet.
- Specialitățile se gestionează în Setări (adaugă, redenumește, șterge). Fiecare înregistrare se asociază automat după conținut și poate fi schimbată manual.
- Import de adăugare (fișier JSON cu `__merge`) care nu înlocuiește datele existente.

## V4.2
- Navigare cu butoane mari pentru Tensiune, Dosar, Rapoarte și Activitate (fără bare cu file); antet nou cu titlu și rezumat; ‹ urcă un nivel.
- Alcool: băutură, porție, număr de porții, volum și % exacte, total în ml, unități și grame de alcool pur, marcă.
- Medicamente la nevoie: cantitate exactă, dată, oră și motiv; stocul scade cu cantitatea luată.

## V4.3.0 — citire PDF și orice tip de document
- **PDF-uri citite în aplicație**: butonul „Citește textul” extrage textul din PDF-urile tipărite (buletine de analize, scrisori medicale) cu pdf.js, apoi detectează valorile de analize, cu confirmare înainte de adăugare. Paginile scanate (fără text) sunt citite automat prin OCR.
- **Orice fișier se poate atașa**: Word (.docx), text/CSV, Excel, imagini HEIC etc. Se păstrează criptat, se deschid/descarcă din aplicație. Textul se poate citi din .docx, .txt, .csv, .md, .json, .html.
- Fișiere noi de pus pe GitHub (în rădăcină): `pdf.min.js`, `pdf.worker.min.js`.

## V4.4.0 — Programări
- Modul nou **Programări** (consultații, analize, investigații, proceduri): dată, oră, loc, medic, specialitate, notă.
- Apare **primul pe Acasă** (cu „azi / mâine / în X zile”), ca buton mare la începutul Dosarului, în pagina fiecărei specialități, în Rezumat și în calendarul .ics.
- Programările depășite apar separat („De bifat sau reprogramat”). La „Efectuat” aplicația îți propune să adaugi rezultatul în dosar.
- Include și biletele de trimitere cu dată și controalele recomandate din consultații.
- Fix: la ștergerea unui pacient se șterg acum și prevenția și programările lui.

## V5.0.0 — Agenda Mea (pasul 1)
- Aplicația se numește acum **Agenda Mea**: ecran principal comun + bară jos (Acasă, Buget, Sănătate, Mai mult).
- **Acasă** adună pastilele rămase azi, programările din 30 de zile, ultima tensiune și o observație simplă (media pe 7 zile față de săptămâna dinainte).
- **Sănătate** este aplicația de până acum, neschimbată (`sanatate.html`), deschisă în interior. Datele rămân la fel dacă urci fișierele în același repository.
- **Buget**: loc rezervat, vine la pasul următor. Backup unic: pasul 3.
- Fișiere noi: `sanatate.html`, `agenda.js`, `agenda.css`; `index.html` este acum ecranul Agenda Mea; icon nou.

## V5.1.0 — Agenda Mea: Bugetul intră înăuntru (pasul 2)
- Tab-ul **Buget** deschide Bugetul Meu V29 (`buget.html`), cu scanarea de bonuri. Datele lui rămân separate de ale Sănătății.
- **Acasă** arată acum: plățile planificate din buget în lista „Azi și în curând”, cardul Buget (rămas din plan, sau cheltuit luna asta) și acțiuni rapide (Scanează bon, Cheltuială, Măsoară, Am luat).
- Datele Bugetului nu se mută singure din aplicația veche: fă **Backup** în aplicația veche și **Importă** în tab-ul Buget → Setări.
- Fișiere noi (rădăcină): `buget.html`, `b_*.js`, `b_app.css`, `b-tesseract.min.js`, `b-worker.min.js`, `b-core.js`, `b-core-simd.js`, `ron.traineddata`.

## V5.1.1
- Acasă spune clar de ce nu arată datele Sănătății (fără profil, fișiere vechi, eroare, încărcare) în loc de „Se încarcă” permanent.

## V5.1.2
- Fix pentru iPhone: iframe-urile ascunse (Sănătate, Buget) nu se mai pornesc cu `display:none`, ci rămân încărcate în fundal, ca ecranul Acasă să le citească imediat, fără să deschizi mai întâi tabul.

## V5.2.0 — navigare uniformă
- **Buget** are acum același stil ca Sănătate: antet albastru, buton înapoi, butoane mari (Scanează bon, Cheltuială, Istoric, Rapoarte, Planificare, Economii, Situația lunii, Persoane, Datorii, Carduri, Setări). Fără meniu lateral.
- **Un singur ＋** pentru toată aplicația (Scanează bon, Cheltuială, Măsoară tensiune, Am luat pastila, Programare). Dispar ＋ propriu din Buget și Sănătate și rândul de butoane mici de pe Acasă.
- **Apăs din nou pe tabul curent** = revin la ecranul lui cu butoane mari.
- Titlurile sunt unice: „Buget”, „Sănătate” (nu mai sunt trei „Acasă”).
- Acasă: un singur card „Pe scurt” (tensiune + buget).

## V5.3.0 — Backup unic funcțional
- **Mai mult → Backup unic**: salvează Buget + Sănătate (cu pozele și documentele din dosar) într-un singur fișier; deschide foaia de partajare a iPhone-ului (Fișiere / iCloud Drive).
- **Importă backup**: acceptă backup unic sau backup separat de Sănătate / Buget. Arată ce conține, cere confirmare, face instantaneu de siguranță.
- **Setări Buget** accesibile din Mai mult. Acasă avertizează dacă ultimul backup unic e mai vechi de 14 zile.

## V5.8.0
- Acasă nu mai rămâne blocat pe „Se încarcă Sănătatea…” la redeschidere: aplicațiile din interior anunță când sunt gata, iar Acasă reîncearcă la fiecare 0,6 s (în loc să aștepte 20 s). Cardul Buget se arată imediat ce Bugetul e gata, chiar dacă Sănătatea încă se încarcă.

## V6.0.0
- Sănătate: card „Medicul meu de familie” (Sună, E-mail, Navighează, Programare), program cabinet și e-mail în Contacte.
- Programări: telefon, cost, plată (CNAS/Privat/Parțial), trimitere, pregătire, rezultat, notă, repetare automată (1/3/6/12 luni).
- Dosar: ecran „Tipărește / Exportă” cu filtre pe specialități, perioadă și secțiuni; PDF generat pe telefon.

## V6.1.0
- Setări → Aspect: mod Luminos / Întunecat (carduri sticlă, accent la alegere, în toată aplicația).

## V6.2.0
- Meniu lateral (limba din stânga / glisare de la margine): Buget, Sănătate, submeniuri, acces direct la rapoarte, programări, export dosar.

## V6.3.0
- Sănătate Acasă: scor de sănătate (inel), carduri Tensiune/Tratament, cronologie recentă. Buget hub: Disponibil mare, conturi, obiective cu inel, donut pe categorii, ultimele 6 luni.

## V6.4.0
- Animații comune (fx.js): numere care urcă, inele/bare/grafice care se desenează, intrare în cascadă, ondulație la atingere, FAB pulsatoriu; respectă „reduce motion”.

## V6.4.1
- Fix: butonul + → Scanează bon nu mai duce în ecranul principal; bon cu „N BUC x preț” sub produs și rânduri TURA/DOC; mai puțină încărcare grafică (blur, puls).

## V6.5.0
- Scanare bon: orientare automată (bon întors cu capul în jos / pe o parte), nume produs din rândul următor când se citește zgomot. Meniul lateral din stânga a fost scos.

## V6.5.1
- Butonul + arată doar acțiunile ecranului curent (Buget: bon, cheltuială; Sănătate: tensiune, pastilă, programare).

## V6.6.0
- Sănătate → Analize: bifare „de refăcut”, grupare pe dată/tip, filtru, listă PDF și copiere text.
- Buget → Setări: Resetare cheltuieli (filtru categorie/perioadă/cont/bonuri scanate), cu instantaneu automat de siguranță.

## V6.7.0
- Backup: card pe Acasă „Salvează backup acum” (un tap), reamintire zilnică/săptămânală/oprită (Mai mult).

## V6.8.0
- Buget → Datorii: rezumat sus (total rămas, plătit, rate, scadențe), carduri cu progres și „Plătește”, scadență/rată/notă; secțiunea „Mi se datorează” (bani de primit, lucruri împrumutate) cu reamintire prin mesaj.

## V6.9.0
Carduri „Pe scurt” (total, ultima dată, valori importante) deasupra ecranelor: Sănătate – Analize, Documente, Consultații, Diagnostice, Prevenție, Programări, Cronologie, Pastile; Buget – Planificare, Economii, Carduri, Setări (fișier nou: b_sum.js).

## V6.9.1 (stabilă)
Istoric Buget: filtrele încap pe ecrane înguste (320px). Dosar → Tipărește: panoul „Va conține” nu mai e fixat peste conținut. Adăugat GHID.md.

## V6.9.2
Analize: butoane „Bifează toate”, „Debifează toate”, „Doar în afara limitelor” și „Bifează toată recoltarea” pe fiecare dată.

## V7.0.0
Meniu de adăugare (foaie care urcă, buton + în centrul barei, 13 opțiuni Sănătate/Buget). Teme: Curat, Bancar, Contrast mare, Colorat (luminos/întunecat) din Mai mult → Aspect. Rapoarte și export fără numele/telefonul medicului (fișa de urgență le păstrează).

## V7.1.0
Card „Azi pe scurt” pe Acasă (cumulat Sănătate + Buget), în Sănătate și în Buget: pastile, tensiune, programări, cheltuit azi, plăți și datorii scadente.

## V7.1.1
Fără dubluri: pe Acasă cardul „Azi pe scurt” are doar tensiune, cheltuieli, datorii; în Sănătate cardul „De urmărit” are analize și prevenție.

## V7.1.2
Butonul + nu mai rămâne ascuns după derulare: reapare după 0,5 s și la schimbarea ecranului.

## V7.2.0
Formă iPhone (liste grupate, titluri mari, butoane capsulă, bară pilulă) – se poate comuta pe „Clasică” din Setări → Aspect → Formă. Glisare între Acasă · Buget · Sănătate · Setări. Setările Sănătate/Buget au fost mutate în Setări (cu „‹ Setări” pentru întoarcere). Acasă: grupuri Sănătate și Buget + buton Adaugă.

## V7.4.1
- Buget: Datorii (listă, detaliu cu istoric plăți, plan de achitare — V7.3), Planificare, Economii, Persoane, Carduri tichete, Istoric: rezumat sus + progres + estimări (`b_v74.js`).
- Sănătate: Istoric tensiune (medie 30 zile + tendință + grupare pe zile), Pastile (aderență și stoc pe tratament), Analize (schimbări față de recoltarea anterioară) (`src/v74.js`).
- Acasă: bandă de cifre sub butoane, rânduri noi în listele Sănătate/Buget (analize în afara limitelor, stoc pastile, datorii, economii, după facturi), carusel „Statistici”; graficul de 7 zile se ascunde când nu ai cheltuit nimic. Date noi în `AGENDA_API` (`st`, `debt`, `goals`, `after`).

## V7.4.1
- Buget → Setări: „Resetare completă” (alegi ce ștergi: operațiuni, datorii, împrumuturi, obiective, planificări, carduri, bugete, solduri inițiale), cu instantaneu de siguranță și confirmare scrisă (`b_reset.js`).

## V7.5.0
- Buget (ecranul principal): card „Disponibil acum” cu inel de buget, comutator Azi / 7 zile / Luna cu comparație față de perioada anterioară, carusel „Statistici” (datorii, economii, după facturi, persoane, carduri, medie pe zi, top categorie), widget-uri iPhone în locul tile-urilor colorate.

## V7.5.1 — Scanare bon mai robustă
- Citire în până la 5 treceri OCR (scări/praguri/psm diferite), îndreptare automată a înclinării, alegerea celui mai bun rezultat și completarea câmpurilor lipsă (dată, magazin, total prin vot între treceri).
- Recunoaștere transport public (CTP Cluj etc.) → categoria Transport; linii „1 BUC 108.00 A” normalizate; TVA nu mai e confundat cu totalul.

## V7.5.2
- Total lipsă pe bon: se deduce din rândul TVA (21/11/9/19/5%) și se potrivește cu o sumă citită; produsele care nu se potrivesc sunt corectate.

## V7.5.3
- Sănătate → Tensiune nouă: „Citește din poză” (cititor local de afișaj cu 7 segmente: sistolică, diastolică, puls când se vede clar). Valorile se completează în formular, nu se salvează automat.

## V7.5.4
- Citire tensiometru: funcționează și pe poze foarte apropiate (ecran plin), cu culori de iPhone; ignoră rama albastră și petele de pe margini.

## V7.5.5
- Citire tensiometru: pulsul nu se mai ghicește (cifre prea șterse); după citire cursorul trece direct în câmpul Puls.

## V7.6.0
- Buget → ecranul principal: sold, butoane colorate (Cheltuială/Venit/Transfer/Scanează), cifre utile (medie/zi, estimare final de lună, cea mai mare cheltuială, zile fără cheltuieli), frază de concluzii, „Cheltuieli pe categorii”, ultimele 5 operațiuni cu modifică/duplică/șterge.

## V7.6.1
- Acasă: graficul de tensiune cu linie a fost înlocuit cu plăcuțe colorate (SYS/DIA pe zile) + listă cu bare; media și câte măsurători optime.

## V7.7.0
- Setări → Temă: 10 aspecte noi pentru toată aplicația (Neo-brutal galben, Mentă pastel, Neon noapte, Ocean albastru, Hârtie, Monocrom, Apus de soare, Pădure întunecată, Lavandă, Negru-galben), cu previzualizare de culoare.

## V7.7.1
- Sănătate și Buget respectă tema aleasă în Setări (vechiul mod întunecat propriu din Sănătate/Buget nu mai suprascrie tema).

## V7.7.2
- Buget: o lună fără operațiuni nu mai arată sume, grafice, statistici sau operațiuni din alte luni; apare „Nicio operațiune în <luna>” cu salt la luna cu date. Lista de operațiuni de pe ecranul principal arată doar luna aleasă. Soldul „acum” nu mai include operațiuni cu dată în viitor; pentru alte luni apare „Sold la sfârșitul lunii”.

## V7.8.0
- Sănătate → Rapoarte → Analize: căutare, „Doar în afara limitelor”, filtre pe tipuri (Hemogramă, Lipide, Ficat, Rinichi…), grupuri pliabile, fișa analizei (grafic cu limite, toate valorile, explicație).
- Buget: câmp Magazin la cheltuieli (cu sugestii), filtru după magazin în Istoric, totaluri „Pe magazine” (sumă, nr. cumpărături, medie, ultima), card „Unde ai cumpărat” pe ecranul principal; bonurile scanate salvează magazinul.

## V7.8.1
- Buget: o încasare care pare depunere/retragere de numerar e semnalată pe ecranul principal, cu buton „Transformă în transfer” (nu mai e numărată la venituri). În editare, o încasare poate fi schimbată în transfer.
- Adaugă cheltuială: butoane „Alege rapid” cu magazinele folosite deja.

## V7.9.0
- Buget: câmp Persoană la cheltuieli (ex. chirie → proprietar), cu butoane rapide; filtru Persoană în Istoric; persoana apare în listă și se poate edita.
- Rapoarte → „Magazine și persoane”: pe Lună/An/Tot; magazine (total, nr. cumpărături, medie, categorii, 
## V7.9.0
- Buget: câmp Persoană la cheltuieli (ex. chirie → proprietar), cu butoane rapide; filtru Persoană în Istoric; persoana apare în listă și se poate edita.
- Rapoarte → „Magazine și persoane”: pe Lună/An/Tot; magazine (total, nr. cumpărături, medie, categorii, procent); persoane (cheltuit către ea/el, împrumutat, dat înapoi, mai ai de dat / de primit, progres).

## V7.9.1
- Buget: separare Datorii (firme: Kruk, Viva Credit… – plățile nu se scad din „Rămas”) vs Împrumuturi (persoane – restituirile și banii dați se scad din „Rămas”, banii recuperați se adună).
- Datorii: buton „👤 E o persoană → mută la Împrumuturi” (convertește datoria și plățile ei, cu Anulează).
- „Persoane” redenumit „Împrumuturi”; raportul pe persoane arată doar împrumuturi și cheltuieli către persoane.

## V7.10.0
- Scanarea scoasă din interfață: Buget (bon/chitanță, meniu, butoane rapide, Acasă) și Sănătate (citire tensiometru, „Citește textul” la documente).
- Adaugă cheltuială: „🧾 Detalii produse” – rânduri produs + valoare, totalul se calculează și se trece automat la Sumă; produsele se salvează pe cheltuială și apar în Istoric și în rapoartele de produse/magazine.

## V7.10.1
- Buget: casetele Cheltuieli / Venituri / Rămas se ating și arată din ce se compun (pe categorii, împrumuturi, calculul „Rămas”).
- „Fără magazin trecut” se poate atinge: arată exact cheltuielile fără magazin (ex. Chirie, Utilități).
- Istoric deschis din butoane/meniu pornește fără filtre vechi (nu mai rămâne blocat pe un magazin, ex. SuperBet).

## V7.11.0
- Buget → ecran principal: „🏦 Pe conturi” – pentru Card și Numerar: sold la început de lună, fiecare intrare/ieșire pe tip (venituri, transferuri, cheltuieli, împrumuturi, rate), sold la final; buton spre operațiunile contului.
- „⚠️ De verificat”: cheltuieli fără magazin/persoană, fără notă, categorii aproape identice, date în viitor, sold negativ, datorii restante, nicio rată trecută luna asta, nicio încasare; fiecare deschide locul de corectat.
- Istoric: totaluri „Pe conturi” (intrări/ieșiri pentru lista afișată), atingi ca să filtrezi.

## V7.11.1
- Acasă: cardurile „🏦 Bani pe conturi” (Card/Numerar: sold, început, intrări, ieșiri) și „⚠️ De verificat în Buget”; dacă luna curentă e goală, se arată ultima lună cu date.

## V7.11.2
- Sold 0 afișat corect (nu mai apare „-0,00” și nici avertizarea „Sold negativ” pentru 0).
- După importul unui backup, „Nu ai făcut încă backup” nu mai apare.

## V7.12.0
- Iconiță nouă (bento 4 culori).
- Buget: „📆 De plătit luna asta” – plăți fixe lunare (cu categorie și cont, se pot trece automat) + rate la firme (setezi rata și ziua, „Plătește” cu un tap).
- „⚖️ Corectează soldul”: scrii cât ai real pe card și numerar; diferența se trece ca „Cheltuieli neînregistrate” sau „Corecție sold”.
- Acasă: „📄 Raport lunar (PDF)” – bani + sănătate pe o lună, cu ‹ › pentru lună și Salvează PDF; „🆘 Card de urgență” direct de pe Acasă.

## V7.12.1
- „Pe conturi”: fiecare rând (Cheltuieli, Transferuri, Împrumuturi…) se atinge și se desface: pe categorii, unde/cui s-au dus banii (magazin/persoană), lista operațiunilor cu ✎ și totalul.
- „De verificat”: categoriile aproape identice (ex. Mâncare/Mancare) se unesc cu un tap (cu Anulează).

## V7.13.0
- Sănătate → Mâncare (iconiță nouă + în meniul ＋ „Masă”): jurnal pe zi (ora, tip masă, ce ai mâncat, produse cu cantitate, etichete sărat/dulce/gras/ușor/alcool/cafea/suc/târziu, cum te-ai simțit), pastilele din jurul mesei, tensiunea zilei.
- Săptămâna: zile colorate, mese sărate, cine târzii, zile cu alcool, cafea/zi; tensiunea medie în zile sărate / ușoare / cu alcool (30 zile); legătura cu analizele (colesterol, trigliceride, glicemie).
- Sugestii: mesele obișnuite + produsele din Buget. Datele intră în backup.

## V7.13.1
- Mâncare: „＋ Băutură” separat (apă, cafea, ceai, suc, lapte, bere, vin… + cantitate; apa intră la obiectivul de apă); total lichide pe zi.
- Produsele trecute apar sub fiecare masă; atingi masa → tabel cu produse/cantități, Modifică, „↻ Din nou acum”, Șterge.
- „Rapid” completează și produsele/etichetele de data trecută.
- Acasă: card „🍽 Mâncare azi” (mese cu ora, produse, băuturi, mese sărate) cu ＋ Masă / ＋ Băutură.

## V7.13.2
- Mâncare: ⭐ mese preferate (din masa deschisă → „Preferată”; un tap = trecută acum; ține apăsat ca s-o ștergi), memento de apă (ziua și pe Acasă, +250 ml cu un tap), poză opțională la masă, secțiune Mâncare în Raportul lunar PDF.

## V7.14.0
- Mâncare: apa din Activitate nu mai apare în meniu; băuturile se trec doar din „＋ Băutură” (inclusiv apa) și apar în meniu. Mementoul de apă ține cont de ambele.
- 8 aspecte noi: Cireșe, Cafea cu lapte, Gheață, Grafit, Roz pastel, Oliv, Albastru regal, Terminal retro.

## V7.14.1
- „🌙 Ce e bine să mănânci diseară” (pe Acasă în cardul Mâncare și în Mâncare, după ora 15, până treci cina): ce e bine / ce să eviți, adaptat la tensiune, analize (trigliceride, colesterol, glicemie), apnee și la ce ai mâncat deja azi.

## V7.14.2
- Mâncare: băuturile au card separat „🥤 Băuturi” (total ml, listă, butoane rapide Apă 250 / Cafea 100 / Ceai 250 / Suc 330, „＋ Adaugă băutură”); mesele au cardul lor cu „＋ Adaugă masă”.
- Meniul ＋: buton separat „Băutură”.

## V7.14.3
- Setări: „💾 Spațiu folosit” (procent, MB, câte poze la mese), avertizare la 80% și buton „Șterge pozele meselor mai vechi de 30 zile” (mesele rămân).

## V7.14.4
- Mâncare: băuturile se trec în aceeași masă, într-o secțiune separată „🥤 Băuturi la masă” (butoane rapide Apă 250, Cafea 100, Ceai 250, Suc 330, Lapte 200, Bere 500, Vin 150 sau altă băutură + ml). La masa deschisă: „Produse” și „Băuturi” separat; totalul ml pe zi.
- Băuturile trecute separat înainte se mută automat în masa de la aceeași oră (±45 min). Scos cardul separat de băuturi și butonul „Băutură” din ＋.

## V7.15.0 — Meniu
- Sănătate → Meniu (iconiță nouă, și „📋 Meniu” pe Acasă) cu 4 părți:
  - Plan: săptămâna (‹ ›), mic dejun/prânz/cină propuse automat după analize, tensiune, diagnostice, cămară și repetări; ce gătești tu (ex. Fasole cu cârnați, „greu/sărat”, pe 1–3 zile) rămâne fixat și echilibrează restul; atingi o masă: rețetă, „Am mâncat asta”, „Repetă și mâine”, Fixează, Golește, alegi altă rețetă; zile de post, câte persoane; zilele trecute se pot edita și arată ce ai mâncat.
  - Rețete: 42 incluse + ale tale (adaugi, modifici, ștergi, „Copiază și modifică”); filtre (poți găti acum, ușoare, post, pește, sub 20 min, mic dejun, cină); ingrediente cu bifă „am acasă”, lipsurile pe listă, pași, „Pune în plan”, „Am gătit-o”.
  - Cumpărături: listă automată din plan minus cămară, pe raioane, cantități adunate, bifare, produse proprii, scoatere; „Am cumpărat” → produsele intră în Cămară și deschid o cheltuială în Buget cu „Detalii produse” completate.
  - Cămară: ce ai acasă, sugestii din Buget, „Poți găti acum”.
- Acasă: „📋 Plan azi” în cardul Mâncare.

## V7.15.1
- Backup programat: în Setări alegi frecvența (zilnic/săptămânal) și ora (8, 12, 18, 21, 22). După ora aleasă, la deschiderea aplicației apare „E ora backup-ului” → un tap → Salvează în Fișiere; „Mai târziu” amână 2 ore.
- Corecție internă: funcțiile adăugate recent pe Acasă/Setări (raport lunar, spațiu, curățare poze) rulează în același context (reîmprospătarea Setărilor după curățare funcționează).

## V7.16.0 — Mâncare și meniu (unite)
- Un singur loc „Mâncare și meniu”, cu file Azi · Săptămâna · Frigider · Rețete · 🛒 (stil listă iPhone + cronologie cu farfurii).
- Azi: săptămâna sus (buline colorate), rezumat (mese, lichide, sărate, tensiune), cronologia zilei cu mesele mâncate și cele din plan (punctate, cu „✓ Am mâncat”, „Rețeta”, „Altceva”); masa deschisă: produse, băuturi, acțiuni.
- Frigider: rafturi pe categorii, termen de consum (estimat automat, modificabil), „S-a terminat”, rețete posibile ordonate după ce expiră, „✨ Fă-mi meniul pe 3 zile din frigider”; la gătit, ingredientele se scot din frigider (cu Anulează).
- Săptămâna arată ce ai mâncat în fiecare zi (verde) și ce era în plan.

## V7.17.0 – Acasă nouă (B+C)
- Antet colorat cu alertele (De verificat, pastile întârziate) și butoane rapide: Adaugă, Cheltuială, Pastile, Masă.
- 4 carduri: Bani (cu Card/Numerar), Tensiune (ultimele 7), Pastile azi, Mâncare + apă.
- „Azi” pe linie de timp: mese, pastile, programări, tensiunea, planul de masă, cu linia ACUM.
- „De urmărit” doar cu ce nu se repetă; conturi, grafic tensiune, raport PDF și card de urgență în „Mai mult”.
- Scoase de pe Acasă: statisticile duble, „Ultimele 7 zile”, „Ultimele bonuri”.
- Buget: card principal colorat cu procent + carduri Card/Numerar (roșu la sold negativ).
- Sănătate: cardurile Tensiune/Tratament colorate.

## V7.18.0 – acțiuni direct din Acasă
- Pastile azi: „luate / total” azi, cerc cu progresul zilei.
- Pastilele de la aceeași oră grupate pe un rând, cu „✓ Luate” direct pe Acasă.
- „✓ Am mâncat” pe mesele din plan, direct pe Acasă (scade și din frigider, ca în Meniu).
- Buton „＋250” apă pe cardul Mâncare; apa arată „x / 2.000 ml”.
- Card „Mâine”: programări, pastile, plăți.
- Sănătate: antet cu scor și alerte, 4 carduri colorate, scurtături Dosar/Rapoarte/Programări/Urgență, apoi pastilele de azi; dale vechi, scor mare și tensiunea dublă scoase.
- Buget: scos textul „Setează bugete…”.

## V7.19.0 – sursa încasărilor + mese fără ore fixe
- Încasare: „De la cine ai primit banii” — 🏢 Firmă/instituție sau 👤 Persoană, cu butoane rapide; se poate completa și la editare.
- Raport „Magazine și persoane” → tab nou 💰 Încasări: pe firme/instituții, pe persoane, „Fără sursă” (atinge ca să completezi).
- Istoric: filtrele magazin/persoană merg și pentru încasări.
- Câmpul Data nu mai iese din chenar.
- Mese: planul de azi nu mai are ore fixe (apare la „Din planul de azi”); la „✓ Am mâncat” alegi ora (Acum / acum 30 min / acum 1 oră / oră aleasă), atât pe Acasă cât și în Mâncare.

## V7.20.0 – actualizare sold oricând
- Atingi cardul 💳 Card / 💵 Numerar (Buget) sau 💳/💵 de pe cardul de bani (Acasă) → „Actualizează soldul”.
- Scrii suma reală; vezi diferența; alegi: ⚖️ doar corectez soldul (nu intră la cheltuieli/venituri), 💸 cheltuială neînregistrată sau 💰 venit neînregistrat.
- Tip nou în Istoric: „Ajustare sold (+/−)”, editabil/ștergibil. Cardul arată „actualizat azi HH:MM”.

## V7.21.0 – meniul nu mai pune mese singur
- Planul conține doar ce adaugi tu; la deschidere nu se mai completează automat săptămâna.
- Curățare unică: mesele puse automat (nefixate, nemâncate) sunt scoase; ce ai pus/mâncat rămâne.
- „💡 Propune-mi ce să gătesc”: 3 idei din frigider, intră în plan doar cu „＋ În plan”; „🔄 Alte idei”.
- „💡 Propune săptămâna” doar la cerere; ordinea pe zi corectă: mic dejun, prânz, cină.

## V7.22.0 – mâncare gătită (aragaz / frigider / congelator)
- Frigider → secțiunea „🍲 Mâncare gătită”: unde e, când ai gătit, porții, cât mai ține (culori verde/portocaliu/roșu).
- Reguli (USDA/FSA): la cald max. 2 ore; frigider 3 zile (orez/paste 1 zi); congelat ~3 luni; după decongelare 3 zile.
- Butoane: Am mâncat o porție (intră în jurnal, cu ora), Am pus-o în frigider, Congelez, Am scos la decongelat, ✎, 🗑 (cu Anulează).
- După „Am mâncat” din plan întreabă dacă au rămas porții.
- Acasă: alerte în antet, card „Gătit acasă”, „✓ Am mâncat” pentru ce expiră. Ideile încep cu mâncarea gătită.

## V7.23.0 – Buget combinat (A–L)
- 🤖 Pe scurt: rezumat ca într-o conversație (disponibil, azi, următoarea rată, categoria care a crescut, estimare) cu butoane rapide.
- 📊 Luna în cifre corectă: plățile fixe (chirie, utilități, rate…) o singură dată + restul pe zi; estimarea apare după 7 zile.
- 🗓 Calendarul lunii: zile colorate după cât ai cheltuit, ratele cu chenar albastru; atingi o zi → Istoric pe ziua aceea.
- 🛒 Pe categorii: comparație cu luna trecută la aceeași dată (+/−%), „plicuri” dacă ai bugete.
- 🧾 Ultimele operațiuni grupate pe zile (Azi, Ieri…), doar ultimele 6.
- ▶ Luna în cartonașe: 5 cartonașe pe tot ecranul (povești).
- 📆 Ratele lunare: suma + ziua pentru toate datoriile pe un singur ecran.
- De verificat: doar cheltuieli fără niciun detaliu; fără alertă de rată înainte de scadență. Scos rândul de 4 butoane.
- Istoric: numele lunii, filtrele active ca butoane cu ✕.

## V7.24.0 – 24 de stiluri + 15 teme albe + Împrumut rapid
- Setări → Aspect → **Stil** (24): iOS, Material 3, Fluent, Bootstrap, Neo-brutal, Neumorfism, Metro, Editorial, Compact, Sticlă, Cartoon, Windows 95, Caiet, Bauhaus, Admin, Capsule, Zen, Lux, Contur, Gradient, Hârtie, Terminal, Bule, Carduri mari. Se schimbă forma, chenarele, umbrele, fonturile, antetul și bara de jos — separat de culoare. Fișier nou: stiluri.css.
- **Temă (culori)**: +15 teme albe (Alb iOS, Mentă, Hârtie crem, Lavandă, Piersică, Cer senin, Roz pudră, Salvie, Nisip, Perlă gri, Turcoaz, Coral, Bleumarin, Lămâie, Minimal alb).
- Buget → Adaugă: tab **🤝 Împrumut** (Am dat / Am primit, persoană, sumă, cont, termen) + listă împrumuturi deschise cu „Mi-a dat / I-am dat”. ＋ are acum Împrumut (Buget) și Am gătit (Sănătate). Fișier nou: b_v724.js.

## V7.25.0 – bucătării + listă de cumpărături automată
- Rețete → bucătării: Tradițională, Italiană, De post, Grecească, Asiatică, Mexicană, Franțuzească, Rapid, Pentru tensiune, Preferatele mele, Rețetele mele. Număr verde = poți face acum.
- 73 de rețete noi (115 total): sarmale (porc-vită, curcan, foi de viță de post), salată de boeuf (și de post), 20 de rețete italiene cu multe paste (carbonara, bolognese, aglio e olio, arrabbiata, pesto, cacio e pepe, amatriciana, lasagna, puttanesca, alfredo…).
- ❤️ Preferate (pornite cu sarmale, salată de boeuf, paste); rețete ordonate după ce ai în frigider; filtre Paste / Ciorbe / Feluri principale / Salate / Mic dejun / Desert.
- Rețeta: 1 sau 2 persoane (cantitățile se recalculează); „🛒 Gătesc asta” = în plan (zi + masă) și ce lipsește intră automat pe listă.
- Lista: pe următoarele 7 zile, fără ce ai în frigider, cantități adunate, cu rețeta pentru care e fiecare produs.
- Acasă: card „🛒 Lista de cumpărături” cu primele produse.

## V7.26.0 – frigider, congelator și cămară cu date
- Mâncare → Frigider: zone (raft, sertar, ușă, congelator, cămară, pe blat, băuturi), sus Expirate / În 3 zile / OK, „De folosit primul”.
- Fiecare produs: cantitate, 📅 cumpărat, ⏳ expiră, 🔓 cât ține după deschidere + „Am deschis azi”; „~” = dată estimată după tip.
- Atingi un produs: modifică, am deschis, am terminat (cu Anulează), mută în altă zonă, am terminat și pune pe listă. Preț opțional → Buget.
- 📸 „Încarcă ce am văzut în pozele tale”: ~55 de produse din frigider, ușă, sertar, congelator, cămară, blat și băuturi.
- Acasă: alertă pentru ce a expirat + card „⏳ Expiră curând” cu o idee de rețetă care le folosește.

## V7.26.1 – inventar azi, golește, adaug eu produsele
- 📋 „Fac inventarul azi”: șterg tot sau păstrez, apoi zonă cu zonă (7 zone) cu rânduri: produs, cât, expiră; cumpărat = azi.
- ＋ „Adaug eu produsele”: mai multe produse deodată într-o zonă.
- 🗑 „Golește”: doar expirate / doar frigiderul / doar zona / tot, cu Anulează.

## V7.27.0
- Frigider: buton „🔄 Actualizează stocul” (debifezi ce s-a terminat, schimbi cantitatea/data).
- Zona „🍲 Gătit”: mâncarea gătită din frigider, cu cât mai ține.
- „👩‍🍳 Din ce ai acum”: rețete din ce ai (ai tot / lipsesc 1–2), cu prioritate pentru ce expiră.
- „🔄 Refă meniul după ce am”: întâi mâncarea gătită (doar porții întregi), apoi rețete fără repetări.
- „Am cumpărat” din lista de cumpărături: foaie cu data cumpărării, zona și data expirării pentru fiecare produs (goală = estimată „~”); intră în stoc, apoi în Buget.
- Produsele „congelat(e)” merg automat în Congelator.

## V7.28.0
- Cantități unice: „câte × cât are unul” (2 × 375 g, 2 borcane × 400 g), cu total. Cantitatea scrisă în nume („Mălai 375 gr”) se mută automat; produsele existente se aranjează singure.
- 🔒 sigilat / 🔓 desfăcut pe fiecare produs (o atingere), cu termen scurtat după desfacere; „−” = am folosit un pachet.
- Frigider strâns pe zone (se deschid la atingere) + căutare.
- Butoanele de sus pe coloane: pagina nu mai iese în lateral (navigarea între ferestre merge din nou).
- „Sare, piper, boia, ulei – le am mereu” (comutator) pentru rețete și lista de cumpărături; scoase butoanele dublate.

## V7.28.1
- Buget → Cheltuială → Detalii produse: la fiecare produs câte × cât are unul (2 pachete × 375 g), unde îl pun și când expiră.
- „🧊 Trec produsele și în frigider / cămară” (pornit singur la Mâncare / Cumpărături): produsele intră automat în stoc, cu data cheltuielii ca dată de cumpărare.

## V7.29.0
- Masa salvată scade singură din frigider („📦 Am scăzut din frigider”): potrivire după nume (și scris diferit), debifezi ce nu vrei, „Anulează tot”.
- Produse din care mănânci (salate, smântână, unt, sosuri…): 🔓 început + cât a rămas (¾ ½ ¼ gol), cu bară în frigider.
- „🧊 Din frigider” la Adaugă masă: alegi cantitatea, scade exact fără întrebări.
- „Am gătit” o rețetă → scad ingredientele (scalat la persoane).
- 🛒 Aproape terminate → ＋ în listă; 📜 Istoric stoc cu ↩︎ anulare; comutator „Scad automat din stoc”.
- Actualizează stocul: coloana de cantitate mai lată.

## V7.30.0
- 10 stiluri noi (în loc de 24): Sticlă iOS 26, Material 3 Expressive, Curat, Card întunecat, Sănătate, Minimal, Hârtie, Jucăuș, Neo-brutal, Compact. Stilurile vechi trec automat la cel mai apropiat.
- Culoarea se alege separat (12 + orice culoare), mod Luminos / Întunecat / Automat.
- Butonul ＋ fără „cutie”, diferit pe fiecare stil; nu mai sare la derulare; pagina nu mai „arcuiește” sus-jos.

## V7.30.1
- Bara de jos: butonul ＋ nu mai acoperă butonul activ (Sticlă, Card întunecat, Minimal, Compact) – iconițe la distanțe egale, ＋ exact la mijloc.
- Tema se reaplică la fiecare schimbare de ecran (Buget/Sănătate nu mai rămân pe stilul vechi).

## V7.31.0
- 5 aspecte noi: Portofel (Apple Wallet), Jurnalul zilei (timeline cu filtre Tot / Sănătate / Bani), Revistă (Apple News), Neon (cyberpunk), Sport (Strava / Nike). Acum sunt 15 stiluri.
- Portofel, Jurnalul zilei și Revistă schimbă și așezarea ecranului Acasă.

## V7.31.1
- Mâncare gătită: atingi cardul (sau ⋯) → câte porții au rămas (− / +), Am mâncat (alegi câte porții), S-a terminat, Congelez, Modifică, Am aruncat-o.
- „Ai deja gătit” apare mereu la ziua de azi, nu doar când ceri idei.

## V7.32.0
- Cheltuială → Detalii produse: „Cumperi des de la <magazin>” (atingi și se adaugă cu ultimul preț), „🛒 Din lista de cumpărături”, „↻ Ca data trecută”.
- Sugestii când scrii numele produsului (preț, magazin, dată, cantitate) și semnal când s-a scumpit / ieftinit.
- Bifa „Trec în frigider / cămară” pornește singură la magazinele de mâncare și ține minte alegerea pe magazin.
- Rezumat după salvare: câte produse intră în frigider, ce s-a scos din listă, ce s-a scumpit.
- Bonul scanat trimite și el produsele în frigider. Cumpărăturile se adună la ce ai deja (2 ouă + 10 = 12).
- Când apare tastatura, bara de jos și ＋ se ascund.

## V7.33.0
- Acasă: „📌 Cel mai important acum” – 6 casete alese de tine (bani/zi, următoarea pastilă, tensiune 7 zile, plată, ce expiră, lista; opțional: gătit, apă, programare, datorii). Ce cere atenție urcă primul, colorat.
- „✎ alege”: pornești/oprești și schimbi ordinea (max. 6).
- „📊 Săptămâna ta”: tensiune medie + grafic pe zile, pastile %, cheltuit vs plan, mese, de reținut; săptămânile trecute cu ‹; Trimite. Duminică seara butonul se aprinde.

## V7.33.1
- Ferestrele de jos („Din frigider”, Istoric, Am scăzut…) și dialogurile sunt opace în toate stilurile – nu se mai vede formularul prin ele.
- „Din frigider” citește cantitățile corecte chiar dacă n-ai deschis Frigiderul înainte.
- Mesajele de jos sunt mai late (nu mai sunt înghesuite pe 6 rânduri).

## V7.34.0
- Rețete → 🍲 Am gătit → 🍽 Masă: ingredientele se scad o singură dată, la gătit; la masă se scade doar din bol / porția.
- „🍲 Am gătit” nou: recunoaște rețeta după nume și pune ingredientele (potrivite cu ce ai: ceapă albă în loc de roșie), „📦 din ce am”, „🥣 Un bol” sau porții, Pentru (azi / azi + mâine / 2–3 zile / congelez o parte), cât ține după ingrediente (salată cu ouă = 2 zile), cât a costat (din bonuri), ⭐ Salvez ca rețeta mea, 🛒 ce s-a terminat → pe listă, Anulează tot.
- Rețetă → „👩‍🍳 Am gătit-o acum”.
- „📦 Din ce am acasă”: tot inventarul (frigider, cămară, congelator, blat, băuturi) – Expiră curând, Folosite des, A–Z, căutare și filtre.
- Ecranul Mâncare: inele (mese, apă, tensiune), „🍲 De mâncat” cu bara bolului și Mănânc, carduri curate, butoane Am mâncat / Am gătit / ＋250 ml.
- Masa nouă pe pași: Când, Ce (🍲 Gătit · 📦 Din ce am · ⭐ Obișnuite), Pe farfurie, De băut, Detalii ascunse, Salvează mereu jos.
- Fix: ferestrele de jos opace în toate stilurile; „Din ce am” citește cantitățile corecte; mesaje mai late; ＋ se ascunde cât e deschis un formular.

## V7.34.1
- Am gătit: poți adăuga ce nu e în stoc („＋ Altceva”: ouă, sos făcut de mine) – intră în mâncare, nu se scade nimic. Ingredientele din rețetă care lipsesc apar ca butoane „＋ Cartofi”.
- „📦 Îl am acasă”: treci produsul uitat în stoc (ex. Cartofi 4 kg, Pe blat) și se scade direct cât ai pus (rămân 3,4 kg).
- „Din ce am”: dacă nu găsești ceva → „＋ Adaug … – nu e în stoc” și îți spune dacă s-a terminat recent (ex. ouăle la Gustare 17:17) și cum anulezi din Istoric.
- Potrivire mai bună cu rețeta (Măsline nu mai ia „Sos roșii măsline”); orice salată ține 2 zile.

## V7.34.2
- Același produs cu nume diferite: Bulion = Pastă de tomate (și „Paste de tomate”), Smântână = Smântână de gătit, Telemea = Telemea de vacă, Ulei = Ulei de floarea-soarelui, Cartofi = Cartofi albi etc. Nu mai apar pe lista de cumpărături dacă le ai, iar la gătit se scad din produsul tău.

## V7.35.0
- „📋 Meniu nou”: alegi zilele (azi / 3 / 5 / săptămâna), mesele, câți mănâncă, bucătăria (tradițională, de post, italiană, rapid, pentru birou), întâi ce expiră, ce ai gătit, doar preferate. Propune meniul pe zile cu „ai tot ✓” / „lipsește: …”, ↻ pe fiecare masă, „Altă variantă”, „✓ Păstrez” → lista de cumpărături se face singură.
- 🛒 devine „Ce am · Ce iau”: 📦 În stoc (tot, pe zone, cu căutare), 🛒 De luat (cu preț estimat din bonuri și 📤 Trimite), 🍽 Pentru meniu (cât folosești din fiecare produs din stoc).
- „🔄 Refă meniul după ce am” din Frigider deschide noul „Meniu nou”.

## V7.36.0
- Butoane mari peste tot unde se apasă des (cel puțin 44–56 px).
- „📦 Ce ai folosit”: atingi produsul și e ales; apar butoane mari − / ＋ sau Puțin / Jumătate / Tot / ✏️ Altă. Cartofii, ceapa etc. se aleg pe bucăți (4 buc ≈ 600 g). Borcanul început arată „Tot ce a rămas”. Zonele (Frigider, Cămară…) nu mai sunt tăiate, „⭐ Folosești des” e primul, lista nu mai sare sus, jos vezi ce ai ales și „Gata · N produse”.
- „🍲 Am gătit” pe pași 1-2-3: sugestii cu ce ai gătit înainte, buton mare „📦 Alege din ce am acasă”, „＋ Ceva ce nu e pe stoc”, comutator „Am mâncat și acum”, ✕ mare.
- Stoc: rânduri mari fără butoane mici; atingi produsul → Cât a rămas (¼ ½ ¾ Plin), Am folosit din el, S-a terminat, Pune pe listă, Desfăcut, Mută, Modifică. Toate intră în 📜 Istoric.
- Mâncare: la masă rămân Modifică / Din nou / ⋯ (⭐ și 🗑 sub ⋯). Mâncarea gătită pusă în plan apare o singură dată, la „De mâncat”, cu „📅 la cină”.
- Setări → Aspect: „🔠 Mărime text și butoane” (Normal / Mare / Foarte mare) pentru toată aplicația și „✋ Fără Copiați / Traducere la apăsare lungă” (pornit).
- Meniul nou nu mai pune mâncarea gătită la o masă pentru care nu ajung porțiile.

## V7.37.0
- Rețeta are două file: 🥕 Ingrediente și 👩‍🍳 Preparare. Sus: timp, pregătire, metodă (🍲 Fiert, 🍳 Tigaie, 🔥 Cuptor…), dificultate, cât ține. „Pentru câți?” cu − / ＋ (1–8 persoane).
- La ingrediente se vede singur din stoc: „✓ ai 3 kg” sau „lipsește · 🛒”.
- Toate cele 115 rețete au pași detaliați: metodă, foc sau temperatură, minute, „gata când…”, sfat și ustensile.
- 16 rețete au variante: aceeași rețetă la cuptor, la tigaie, în air fryer, la grătar sau fiartă — se schimbă pașii, timpul și temperatura.
- Un singur buton mare „👩‍🍳 Începe să gătești”, plus 📅 Pune în plan (zi, masă) și ⋯ (am gătit-o deja, am mâncat-o, listă, preferate, copiază / modifică).
- Mod gătit: un pas pe ecran, scris mare, ingredientele pasului, minutar la fiecare pas (mai multe deodată, pauză, ＋1 min), sunet și vibrație, ecranul rămâne aprins. La final: „Am gătit-o · scad din stoc”, stele și notiță care apare data viitoare.
- Rețete după cum gătești: Tigaie, Cuptor, Fiert, Înăbușit, Grătar, Air fryer, Abur, Fără gătit — și în fiecare bucătărie.
- Rețetele tale: fiecare pas cu metodă, foc / temperatură, minute, „gata când” și sfat; „Copiază și modifică” păstrează pașii detaliați.

## V7.38.0
- Acasă în stilul BT Pay: sus inițiala ta, „Bună, Marius” și ＋ rotund (în locul butonului plutitor).
- Card mare cu banii disponibili (≈ lei/zi, cât ai cheltuit, inel cu procentul), soldurile Card / Numerar și 5 butoane rotunde: Cheltuială · Pastile / Am luat · Tensiune · Masă · ＋250 ml apă.
- „Cel mai important acum” pe plăci mari (3 pe rând), cu cifra mare; le alegi tu din „✎ alege”. Banii nu se mai repetă în plăci.
- „De rezolvat”: alertele (cheltuieli fără detalii, sold negativ, pastile întârziate, ce expiră, lista de cumpărături, mâncarea gătită) pe carduri care se derulează.
- Bara de jos: Acasă · Buget · Sănătate · Toate. Ecranul nou „Toate”: 12 plăci mari (Tensiune, Pastile, Programări, Mâncare, Stoc, Rețete, Cumpărături, Buget, Bonuri, Dosar, Rapoarte, Setări) cu buline pentru ce cere atenție, „Mai multe” (Analize, Activitate, Meniu, Economii, Datorii, Urgență) și „Obiectivele tale”.
- Setările se deschid din placa ⚙️ Setări, cu „‹ Toate” pentru întoarcere.
- Merge cu toate stilurile, culorile și modul întunecat.

## V7.39.0
- Rețete → sus e câmpul „🥕 Ce ai sau ce vrei să găsești?”. Scrii cu virgulă (paste, dovlecel, ceapă, usturoi, sos roșii), apeși Enter sau dictezi (🎤 sau microfonul tastaturii). Fiecare ingredient devine o bulă mare; ✕ sau ⌫ o scoate. Cât scrii apar sugestii (ingrediente și rețete), iar dedesubt „＋ Adaugă din ce ai în stoc” (⏳ = expiră curând).
- „🔍 Arată rețetele (N)”: întâi „✅ Poți face acum”, apoi „🛒 Îți lipsește puțin”. La fiecare rețetă: bife verzi la ce ai scris, „lipsește X” în roșu, condimentele (busuioc, chili…) ca „opțional”, timpul și metoda. Comutatoare: „și unde lipsesc 1–2” și „🌿 De post”.
- Înțelege nume diferite pentru același lucru: paste = spaghete / penne / fusilli, sos roșii = pasată / bulion / roșii din conservă, pui = piept / pulpe. Dovlecelul nu se mai confundă cu dovleacul.
- „✨ Rețeta ta din toate N”: dacă nicio rețetă nu le folosește pe toate, îți face una exact din ce ai scris (paste, orez, cartofi, ouă, pește, ton, linte, fasole, năut, carne, legume, salată), cu pași, foc, minute și „gata când”. Nu se salvează singură: o păstrezi cu ⭐ (sau rămâne dacă începi s-o gătești, o pui în plan sau pe listă).
- Rețeta deschisă din listă arată „✓ ai scris că ai”, iar „Pune pe listă ce lipsește” pune doar ce chiar lipsește.
- Intrări noi: Azi → „🥕 Am niște ingrediente — ce gătesc?”, Toate → placa lată „🥕 Ce gătesc din ce am?”, Stoc → la orice produs „🍳 Ce gătesc cu …?”.
- ＋ plutitor nu mai acoperă butoanele de jos pe paginile de rețete.

## V7.40.0
- Design mai modern pe Acasă, Sănătate și Buget: același fel de antet peste tot, cu ＋ rotund sus (nu mai plutește peste cifre), carduri albe cu umbră fină, culoarea doar unde contează.
- Acasă: clopoțel cu numărul de lucruri de rezolvat, „Disponibil luna asta” cu bară de progres și „⚠ strâns / ✓ în grafic”, plăci 2 pe rând (prima lată), „De rezolvat” pe carduri albe cu dungă colorată, texte pe două rânduri în loc de „…”.
- Sănătate: scorul cu inel, tensiunea pe 7 zile cu linie netedă, carduri albe cu iconiță colorată. Buget: Card și Numerar pe carduri albe, negativul în roșu.
- Setări → 🎨 Aspect, nou: previzualizare pe loc a ecranului Acasă; 6 teme gata făcute (Liniștit, Clasic, Noapte, Mare și clar, Bancă, Natură); mod 🌅 Seara (întunecat automat de la 20:00 la 7:00); scrisul (Standard, Rotunjit, Elegant, Lizibil — fonturile iPhone-ului, merg fără internet); spațiere; colțuri (rotunde, medii, drepte); iconițe (emoji 3D, contur, bule colorate); bara de jos (plutitoare, clasică, cu ＋ la mijloc); aranjare Acasă (plăci, listă, compact); fundal (simplu, degrade, pastel, aurora); culori pe secțiuni (Buget verde, Sănătate roșu, Pastile mov, Mâncare portocaliu); contrast mai puternic; animații pornit/oprit.
- Cele 15 stiluri de dinainte sunt în „🧩 Stiluri avansate”. „Mărimea butoanelor” (dublură) a dispărut; backup-ul are cardul lui, „💾 Backup”. „↺ Revino la aspectul standard” anulează tot.

## V7.41.0
- Iconiță nouă: „Portofel cu inimă” — portofel alb cu o bancnotă verde și o inimă la închizătoare, pe mov spre roz.
- Pe Android iconița se potrivește și în forme rotunde (variantă „maskable”), iar ecranul de pornire și bara de sus folosesc culorile noului design.
- Pe iPhone iconița veche rămâne până ștergi aplicația de pe ecranul principal și o adaugi din nou (Safari → Partajează → Adaugă pe ecranul principal). Datele nu se pierd.
