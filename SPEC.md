# Ghindă: specificație

Jocuri de cărți din Ardeal și Banat, cu pachetul de tip unguresc folosit în Ardeal, Banat, Crișana și Maramureș. **Doar pentru un jucător:** locurile celelalte sunt ținute de calculator, cu adversari care au fiecare locul, graiul și felul lor de a juca.

- **Adresă:** `https://ivascaflavius.github.io/ghinda/`
- **Titlu:** Ghindă
- **Subtitlu:** Jocuri de cărți din Ardeal și Banat
- **Butonul de start:** No, dă!
- **Iconiță:** ghinda de pe cartea craiului, pe fond ivoriu, cu chenar de cusătură roșie. În tab-ul browserului, doar ghinda, fără chenar.

Punctele marcate cu **[de confirmat]** sunt propuneri. Se construiesc așa cum sunt scrise, dar trebuie ușor de schimbat.

## 1. Principii

1. **Cartea e vedeta.** Trebuie recunoscută dintr-o privire și pe un ecran de 320 px.
2. **Adversarii nu trișează.** Calculatorul decide doar din ce ar vedea un om așezat pe locul lui.
3. **Umor cu respect.** Glumim pe seama firii personajelor, nu a etniei sau a accentului.
4. **Regulile casei.** Unde se joacă diferit de la o zonă la alta, există o opțiune, cu o valoare implicită bună.
5. **Fără bani.** Se joacă pe boabe de porumb. Nu există plăți, reclame sau pariuri reale.

## 2. Pachetul

32 de cărți, patru culori, opt valori. În cod, id-ul este `culoare-valoare`, de exemplu `ghinda-as`.

| Culoare | Id | Ce se vede |
|---|---|---|
| Ghindă | `ghinda` | ghinde maro cu verde |
| Verde | `verde` | frunze |
| Roșu | `rosu` | inimi |
| Dubă | `duba` | clopoței galben, roșu și verde |

| Carte | Id | Puncte la Cruce și 66 | Desen |
|---|---|---|---|
| As | `as` | 11 | anotimpul |
| Zece | `10` | 10 | X |
| Pătrar (craiul) | `4` | 4 | crai călare |
| Treiar | `3` | 3 | personaj, semnul în colțul de sus |
| Doiar | `2` | 2 | personaj, semnul jos, lângă linia din mijloc |
| Nouar | `9` | 0 | IX |
| Optar | `8` | - | VIII |
| Șeptar | `7` | - | VII |

- Numele cărților: as, zece, pătrar, treiar, doiar, nouar, optar, șeptar.
- Așii: primăvara pe roșu, vara pe dubă, toamna pe verde, iarna pe ghindă.
- **Lizibilitate:** „Semnele din colțuri”, la prima pornire și în Setări, pune valoarea și culoarea mărite pe cărți. Se alege după imagine, pe o carte din pachetul ales. Simple din start. Cine n-a trecut pe la întrebarea de la prima pornire e întrebat la masă: numai pe ecrane mici (sub 600 px pe latura scurtă), o singură dată, când are primele cărți în mână. O atingere pe scândurică îl pornește. Prima rundă, cu badea Vasile, are semnele pe ecrane mici până alegi altfel.
- Pentru cititoare de ecran, fiecare carte are nume întreg: „As de ghindă”.

## 3. Jocurile

Toate regulile stau în module fără ecran, ceas sau `Math.random()`. Hazardul vine dintr-un generator cu seed.

### 3.1 Cruce

Vedeta colecției. Patru jucători, două echipe față în față, 24 de cărți (fără șeptari și optari). Implicit în patru, dar se poate și în doi sau în trei.

**Mersul jocului**

1. Fiecare primește 6 cărți.
2. Licitația începe de la jucătorul de după cel care împarte. Fiecare vorbește o singură dată: pas sau un număr de la 1 la 4, mai mare decât ultimul spus. Dacă toți zic pas, se împarte din nou, iar împărțitul trece mai departe.
3. Cine câștigă licitația dă prima carte. Culoarea ei devine tromf.
4. La fiecare mână trebuie să dai la culoare. Dacă nu ai, dai tromf. Dacă nu ai nici tromf, dai orice.
5. Câștigă cel mai mare tromf, iar fără tromf cea mai mare carte din culoarea cerută. Ordinea este as, zece, pătrar, treiar, doiar, nouar. Câștigătorul începe mâna următoare.

**Anunțul:** pătrarul și treiarul de aceeași culoare aduc 20 de puncte, sau 40 la tromf. Se anunță când începi mâna cu una dintre ele și o ai și pe cealaltă. Jocul îl face automat și personajul îl strigă.

**Scorul**

- Punctele echipei din mâini și anunțuri se împart la 33, fără rest.
- Echipa care a licitat primește tot ce a făcut dacă și-a atins licitația. Altfel pierde cât a licitat.
- Cealaltă echipă primește mereu ce a făcut.
- Se joacă până la 11, 15 sau 21. Dacă ambele echipe trec pragul în aceeași rundă, câștigă scorul mai mare. La egalitate se mai joacă o rundă.
- Verificare pentru teste: cărțile dau exact 120 de puncte, iar cu toate anunțurile 220.

**În doi:** câte 6 cărți, restul pachet. După fiecare mână trage fiecare câte una, întâi cine a luat-o. Cât mai sunt cărți în pachet se dă orice; după aceea se dă la culoare și se taie cu tromf. Licitația se face după primele 6 cărți.

**În trei:** câte 8 cărți, fiecare pentru el, cu licitație și scor separat. **[de confirmat]**

**Regulile casei**

| Opțiune | Implicit | Alternativă |
|---|---|---|
| Până la | 11 | 15, 21 |
| Când licitezi | după toate cele 6 cărți | după primele 3 |
| Licitația maximă | 4 | 6 |
| La iber: musai să bați, dacă poți | da (de la 2.0.6) | nu |
| Anunțul | când începi mâna | la prima carte din perechea jucată |
| Avans de 2 puncte la final | nu | da |

Valorile implicite sunt **[de confirmat]** cu cineva care joacă des.

### 3.2 Șeptic

32 de cărți, câte 4 în mână, în doi sau în patru pe echipe.

- Primul dă orice carte. Mâna o ia ultimul care a dat o carte de aceeași valoare sau un șeptar. Culoarea nu contează.
- După ce au dat toți, cel care a început poate continua cu o carte de aceeași valoare sau cu un șeptar, ori se oprește. Poate continua numai cât mâna e la adversari; altfel mâna se încheie singură.
- La sfârșitul mâinii se completează până la 4 cărți, începând cu câștigătorul, cât mai sunt în pachet.
- Așii și zecile fac câte un punct: 8 în total. 4 la 4 este egal.
- O partidă înseamnă 3 runde câștigate, sau 1 ori 5 la alegere.
- **În trei:** 30 de cărți, fără optarii de verde și de dubă, iar ceilalți doi taie ca șeptarii. Joacă fiecare pentru el, iar runda o ia cine are singur cele mai multe din cele opt.

### 3.3 Șaizeci și șase

În doi, 24 de cărți, câte 6 în mână. Următoarea carte se întoarce și arată tromful.

- Cât mai sunt cărți în pachet nu ești obligat să dai la culoare. După fiecare mână trag amândoi, întâi câștigătorul.
- Nouarul de tromf se poate schimba cu tromful întors, când ești la rând și ai câștigat cel puțin o mână.
- Pătrar și treiar de aceeași culoare: 20, sau 40 la tromf, când începi mâna. Se socotesc de la prima mână luată.
- Poți închide pachetul când ești la rând. Din acel moment, sau când se termină pachetul, trebuie să dai la culoare și să bați dacă poți, altfel dai tromf.
- Se joacă în doi, în trei (fiecare pentru el, cu 6 cărți și 6 în pachet) sau în patru, pe echipe. În patru se împart toate cărțile, ultima, a celui care împarte, arată tromful, nu se schimbă și nu se închide nimic, iar culoarea e mereu obligatorie. În trei, dacă cel care a închis nu ajunge la 66, iau puncte amândoi ceilalți.
- Runda se încheie singură când cineva ajunge la 66. Dacă nu ajunge nimeni, ultima mână aduce 10 puncte și câștigă cine are mai mult.
- Câștigi 1 punct de joc, 2 dacă adversarul are sub 33, 3 dacă n-a luat nicio mână. Dacă ai închis și n-ai ajuns la 66, adversarul ia 2, sau 3 dacă nu avea nicio mână la închidere.
- Se joacă până la 7.

### 3.4 Șeptic american

Doi până la patru jucători, 32 de cărți, câte 5 în mână.

- Dai o carte de aceeași culoare sau valoare cu cea de sus.
- Șeptarul merge oricând și alegi tu culoarea care urmează. Alegerea se face din patru plăcuțe cu semnul mare și cu câte cărți ai din fiecare culoare.
- Dacă nu poți da, tragi până găsești una care se potrivește. Pe aceea o poți da imediat.
- Când se termină pachetul, se amestecă toate cărțile jucate, în afară de cea de sus.
- La ultima carte personajul strigă. Pentru jucător anunțul e automat, dacă nu e pornită regula casei „Zici singur «ultima»”: atunci se zice înainte de a da penultima carte, iar cine uită trage una. Uită uneori și personajele. Altă regulă a casei, „Dai mai multe deodată”: cărțile de același fel se pot da pe toate în aceeași tură; culoarea e a ultimei, fiecare doiar adaugă două cărți, fiecare as mai ține pe cineva o tură.
- Regulă a casei, oprită din start: „Jucați până la ultimul”, în trei sau patru. Cine scapă de cărți iese, iar ceilalți continuă. Primul ia boabele ca de obicei, câte cărți aveau ceilalți în clipa aceea, iar următorii câte un bob pentru fiecare om rămas după ei: în patru, 2 și 1. Ultima carte își face efectul ca oricare alta. După ce ieși, ceilalți joacă de două ori mai repede. „Vezi rezultatul” termină runda pe loc; atunci se gândesc mai puțin, ca telefonul să nu stea.
- Cine termină primul primește câte un punct pentru fiecare carte rămasă la ceilalți. Se joacă până la 15, sau 10 ori 30.

**Regulile casei [de confirmat]:** tragi până poți da (implicit da, de la 2.0.5). La as, următorul stă o tură (implicit da); în doi vine tot rândul tău, deci acoperi asul. Doiarul dă două cărți următorului (implicit da); dacă răspunde cu alt doiar, cel de după ia patru, apoi șase.

### 3.5 Douăzeci și unu

Unul ține banca, ceilalți joacă fiecare cu ea. 32 de cărți.

- Valori: as 11, zece 10, nouar 9, optar 8, șeptar 7, pătrar 4, treiar 3, doiar 2. Asul e mereu 11.
- Pui 1 până la 5 boabe, primești două cărți, apoi ceri sau stai.
- Peste 21 pierzi. Doi ași din prima fac 22, dar sunt „foc”: singura excepție de la regula asta. Focul câștigă pe loc, bate și 21 și se plătește dublu. Dacă îl are banca, îi bate pe toți, chiar și alt foc, și ia miza simplă. Doi ași strânși din mai multe cărți nu sunt foc. **[de confirmat]**
- La bancă se vede numai prima carte. Când o ține calculatorul trage până la 17; când o ții tu, hotărăști singur. La egalitate câștigă banca.
- Banca trece la următorul după 2 ture, sau 1 ori 3 la alegere.
- Toți încep cu 20 de boabe. Cine rămâne fără primește 10 de la gazdă, o singură dată pe partidă.
- Partida se termină după ce a ținut fiecare banca o dată.

### 3.6 Minți!

Joc propriu, pornit de la „iei o carte, spui ce ai luat, poți să minți”. Doi până la patru jucători, 32 de cărți, câte 20 de boabe și o grămadă comună. **[de confirmat după primele partide]**

1. La rândul tău tragi o carte, te uiți la ea și spui ce ai luat, adevărat sau nu.
   Alegi dintre opt cărți desenate, cu numele și boabele lor, iar cea adevărată poartă semnul „asta e”.
2. Pe rând, ceilalți te cred sau zic „Minți!”. Pe buton scrie cât câștigi sau pierzi. Primul care te acuză oprește întrebarea.
3. **Te cred toți:** iei din grămadă valoarea spusă, iar cartea rămâne cu fața în jos.
4. **Te acuză și ai mințit:** îi plătești acuzatorului valoarea spusă.
5. **Te acuză și ai zis adevărul:** acuzatorul îți plătește dublu.
6. Cărțile arătate rămân la vedere, deci poți socoti ce mai e posibil.
7. Se termină odată cu pachetul sau când rămâi tu fără boabe. Câștigă cine are mai multe. Cine rămâne fără iese.

| Ce spui | Boabe |
|---|---|
| șeptar, optar, nouar | 1 |
| doiar | 2 |
| treiar | 3 |
| pătrar | 4 |
| zece | 5 |
| as | 6 |

**Vorba îi dă de gol.** Fiecare personaj are un semn când minte: Florea devine prea vesel, badea Vasile răspunde prea repede, Ileana îți zice pe nume, uica Pătru se laudă, Hans dă o explicație în plus, Áron vorbește. Semnul apare în circa 65% din minciuni și în 15% din adevăruri, deci ajută, dar nu e sigur.

Echilibrul se reglează prin simulare: niciun mod simplu de joc (mereu adevărul, mereu asul, mereu „Minți!”, mereu „Te cred”) nu are voie să câștige peste 40% din mesele de patru împotriva unor adversari de nivel mediu.

### 3.7 Popa prostu'

Jocul ascuns de pe capacul lăzii. Tu și trei personaje, partide de un minut, pe reflexe. **[de confirmat]**

- Se folosesc 17 cărți: câte patru de as, pătrar, treiar și doiar, plus **Popa**. Fiecare primește patru, iar cel care împarte primește cinci.
- Cine are cinci cărți dă una vecinului din stânga, cu fața în jos. Vecinul are acum cinci și dă și el una mai departe. Popa se poate da ca orice altă carte.
- Cine are patru cărți de aceeași valoare, oricare ar fi a cincea, trântește mâna pe masă: atingi butonul mare „Bate!”.
- Ceilalți trebuie să bată și ei cât mai repede. Ultimul ia o literă.
- Dacă bați fără să ai patru la fel și înainte să fi bătut altcineva, iei tu litera.
- Cine are Popa în mână când se bate și nu e primul ia și el o literă. Dacă e tot ultimul, ia două.
- Cine adună P-O-P-A pierde partida și e popa prostu'.
- Dacă nu bate nimeni după 60 de pasări, se împarte din nou, fără litere.

**Ritmul:** la început ai 4 secunde să dai o carte, apoi din ce în ce mai puțin, până la 2. Dacă nu alegi, jocul dă cartea cea mai puțin folositoare. Personajele bat după 350 până la 1200 ms, după fire și nivel, iar uneori se păcălesc.

**Tihnit:** o opțiune fără ceas și fără reflexe. Când bate cineva, fiecare trage o carte din celelalte rămase, iar cea mai mică ia litera. La egalitate se trage din nou.

**Fețele:** Florea se bucură prea devreme când mai are nevoie de o carte, iar Áron nu clipește când îți dă Popa.

## 4. Personajele

| Id | Nume | De unde | Fire | Joc |
|---|---|---|---|---|
| `florea` | Florea | Crișana | gălăgios, vesel | licitează mult, blufează des |
| `vasile` | badea Vasile | Ardealul de mijloc | molcom, bun la suflet | sigur, rar riscă |
| `patru` | uica Pătru | Banat | mândru | ține la licitație, riscă pentru scor mare |
| `ileana` | Ileana | Maramureș și Sătmar | ageră | ține minte cărțile jucate |
| `hans` | Hans, dascălul | Sudul Ardealului | exact | numără punctele, joacă la procent |
| `aron` | Áron | Secuime | tăcut, sec | răbdător, lovește la final |

### Cum gândesc

- Fiecare are reglajele lui în `js/ai/characters.js`: `curaj`, `memorie`, `bluf`, `react` (cât îi ia să observe o bătaie), `pumn` (cât de ușor trântește cartea) și `gol` (fața care îl dă de gol).
- La Cruce și 66: din ce știe, împarte de mai multe ori la întâmplare cărțile nevăzute, joacă până la capăt cu reguli simple și alege media cea mai bună. Respectă ce s-a aflat, de exemplu cine nu mai are o culoare.
- La Șeptic și Șeptic american: reguli scrise, plus aceeași încercare la întâmplare spre final.
- La Popa prostu' dau cartea cea mai puțin folositoare, dar uneori se răzgândesc. Fără asta, patru jucători care strâng fiecare altceva nu termină niciodată.
- **Firea la cărți** (`js/ai/temper.js`): când două cărți ies aproape la fel de bune, alege ce îi place fiecăruia. Florea începe cu așii și taie, badea Vasile ține tromful și îți pune puncte, uica Pătru începe cu tromf, Ileana joacă unde știe că n-ai, Áron păstrează ce-i tare pentru sfârșit, iar Hans merge numai după socoteală. Pragul (`near`) e mic, ca să nu slăbească.
- **Cât se gândesc:** o carte silită vine repede, una între două aproape egale mai târziu, fiecare după firea lui (`thinking`). La Minți! timpul e la întâmplare, ca să nu dea de gol.
- **Greșelile de pe Ușor** sunt de om neatent: uită ce s-a dat și judecă după o singură încercare (`careless`), nu dă o carte la întâmplare.
- **Dispoziția:** după a doua rundă pierdută la rând uica Pătru licitează mai sus, badea Vasile mai jos; Florea prinde curaj de la pahar. Nu la Partida zilei și la șezătoare.
- **Învață cum joci:** dacă zici des mai mult decât faci, Hans și Ileana te lasă cu licitația. Se oprește din Setări.
- **Încercat și lăsat:** la Cruce, ghicirea cărților după licitație n-a adus nimic (50% din 2400 de partide), și nici de șase ori mai multe încercări (50%).
- **Nivel:** Ușor (uită multe, puține încercări), Mediu, Greu. Nivelul schimbă memoria și numărul de încercări, niciodată cărțile primite.
- O decizie ia cel mult 150 ms pe un telefon obișnuit. Dacă e mai mult, calculul se mută într-un worker. Pauza de „gândire” vizibilă este de 500 până la 1200 ms.
- Partenerul de la Cruce joacă pentru echipă: nu taie mâna pe care o iei deja și îți pune puncte.

### Replici

- La Cruce, partenerul poate avea după rundă o vorbă despre o carte anume a ta (`remark`, `T.mateSays`).
- Apar într-o bulă lângă portret, cel mult una odată. Atingerea o închide.
- Cam una la trei mâini, plus momentele mari. Aceeași replică nu revine în aceeași partidă până nu s-au terminat celelalte.
- În Setări: **Vorbă** cu Tace, Molcom, Slobod la gură.
- **În afară de Minți! și Popa prostu', replicile și fețele nu dau de gol cărțile ascunse.**
- Cuvintele rare au explicație la atingere și stau toate în lexicon (`T.words`, `js/lexicon.js`). Fiecare e zis de cel puțin un personaj, verificat de un test.
- Uica Pătru vorbește bănățenește: „șe fași”, „dzâc”, „acu”, „tot”, perfectul simplu („vădzui”), nu cu „amu” și „tăt”, care sunt din nord. **[de confirmat]** de cineva din Banat, ca și Ileana de cineva din Maramureș.
- La Popa prostu' fețele pot trăda, ca la Minți!.
- Momente: `start`, `mana_buna`, `gandesti_mult`, `ia_mana`, `pierde_mana`, `partener`, `acuza`, `castiga`, `pierde`.
- Țintă la lansare: cel puțin 4 replici de personaj pentru fiecare moment.

Replicile de pornire, de citit de câte un om din fiecare zonă **[de confirmat]**:

| | Începe | Te grăbește | Pierde | Câștigă |
|---|---|---|---|---|
| Florea | No, servus! Dă cărțile, că nu stăm pân' mâne. | Amu, ori dai, ori merem acasă? | Tulai, Doamne, că rău mi-o mărs! | No, bugăt pe amu! |
| badea Vasile | No, apăi, să fie într-un ceas bun. | Nu-i bai, cugetă liniștit. | D-apăi, așa-i la cărți. | No, că s-o nimerit. |
| uica Pătru | Hai, măi, să vezi cum să joacă la noi. | Șe fași, măi, le numeri? | Lasă, că vine ea și a mea. | Tot Banatu-i fruncea! |
| Ileana | No, hai, că-s gata de mult. | Mă, da' mult te mai gândești! | Bine, mă. Țin minte. | Ți-am știut cărțile, mă. |
| Hans | Bun. Începem la timp. | Avem tot timpul. Dar nu chiar tot. | Am greșit cu două puncte. | Ordnung. Așa am socotit și eu. |
| Áron | Hát... să jucăm. | ... | Hm. | Ai pierdut. |

## 5. Ecranele

1. **Coperta:** Florea, Ileana, badea Vasile și Hans la masă, aceiași în picioare și pe lat, titlul în stânga sus, „No, dă!” și cel mult încă trei butoane mari. „Instalează” stă jos, lângă „Despre”.
2. **Prima dată:** „De unde ești?”, cu cele șase locuri și „De altundeva”. Sub hartă, fiecare loc are un rând cu ce cuprinde (Bihor, Arad, Zarand, Șimleu), care se poate și atinge. Stabilește primul adversar și verso-ul. Apoi „Cum îți plac cărțile?”: pachetul și semnele din colțuri, amândouă cu ceva ales deja, deci se poate trece cu „No, dă!”. Altceva nu se întreabă la început. Toate se schimbă în Setări.
3. **Lada:** meniul. Șase sertare, câte un joc, iar pentru Popa prostu' un scăunel cu trei picioare, cu cărțile întinse și Popa deasupra, și cu numele pe o plăcuță ca la sertare. Pe telefonul în picioare stă în fața lăzii, altfel lângă ea. Ușa din colț duce înapoi la copertă. Jos: Harta, Recorduri, Cum se joacă, Setări; pe telefonul culcat stau în dreapta, una sub alta, ca să încapă și ce e pe ladă. Sertarul unui joc neterminat e lăsat întredeschis, cu cărțile în el. La Popa prostu', cărțile rămân împrăștiate pe scăunel.
4. **Înainte de joc:** adversarii, nivelul, regulile casei. Pe telefonul în picioare, ce ai ales ultima dată stă pe un singur rând („Florea · patru, pe echipe · Mediu · până la 11”), iar restul se deschide la atingere. Fiecare regulă are o icoană și un rând care o explică; da sau nu se alege cu ghinda, ca în Setări. Lângă titlu scrie câte sunt schimbate, iar un buton le pune ca la început. Ultima alegere rămâne, deci se pornește dintr-o atingere.
5. **Masa.** Cine a mai jucat un joc are pe sertarul lui un buton care pornește direct, cu ultimele alegeri.
6. **Rezultatul:** scorul, o replică, „Încă una” și „La ladă”.
7. **Harta**, o fereastră peste ladă: o hartă veche a celor șase regiuni, cu tuș și acuarelă, după hotarele regiunilor vechi, nu ale județelor (`tools/make_map.py`, din `art/map.json` și `art/hotare.json`): Aradul e tăiat pe Mureș, Orșova e în Banat, Zarandul la Crișana, Sătmarul e lângă Maramureș, Tășnadul și vestul Sălajului la Crișana, Lăpușul în Ardeal, estul Mureșului la Secuime. Orașele din `TOWNS` opresc scriptul dacă ajung în altă parte. Sub hartă scrie că hotarele sunt orientative. **Se vede că sunt parte din România:** linia groasă e granița țării, iar restul țării continuă spre sud și est, din ce în ce mai șters, numai cu hotarele vechi: granița Bucovinei, Milcovul și Oltul. Sus stau două rânduri la fel de late: întâi „România”, apoi, cu roșu, „Transilvania”, în înțelesul larg, pentru toate regiunile colorate. În stânga lor, țara întreagă e pictată pe blidul cu ștergar din semnul jocului, cu trei cercuri, albastru, galben și roșu, pe margine și un fir tricolor pe pânză: regiunile sunt colorate, iar un contur verde arată bucata care se vede mai jos. Moldova e scrisă de-a lungul Carpaților. Bucovina, Moldova, Muntenia și Oltenia sunt scrise mic, cu aceleași litere ca restul hărții, fără culoare și fără portret, ca să nu pară locuri de câștigat; Dobrogea rămâne în afara foii. Pe fiecare regiune stă portretul gazdei, cu trei boabe care se umplu pe măsură ce câștigi. Regiunile câștigate au culoarea mai puternică. Aceeași hartă, cu peisajele, întreabă la început „De unde ești?”. Cum se împart județele e doar o alegere pentru joc.
8. **Cum se joacă:** pentru fiecare joc, scurt, cu cărți desenate. Prima partidă de Cruce are indicii pe masă.
9. Pe telefonul culcat, filele ferestrelor de citit stau în stânga, iar butonul de închis e un X în colțul din dreapta, pe rândul titlului; la fel pe hartă și înainte de joc, unde celelalte butoane stau lângă el. Ferestrele de citit (Setări, Cum se joacă, Despre, Recorduri, Răbojul, Locuri și oameni, lexiconul, un loc de pe hartă) au mereu înălțimea ecranului, ca filele să nu sară. Mai mult de trei file merg în lateral. Întrebările scurte rămân mici. Setări (pe trei file de hârtie, care rămân sus când derulezi, ca și în lexicon: La masă, împărțită în Cum joci, Ajutor și Reguli, apoi Înfățișare, Sunet și vorbă; cât de vechi arată cărțile, adică noi, purtate (așa pornește) sau vechi, se alege după imagine; da sau nu se alege cu o ghindă care alunecă într-un canal, iar locurile și versourile după imagine), Recorduri, Răbojul, Despre, Pauză, Eroare.
10. **Partida zilei**, de pe copertă: același joc, aceiași oameni și aceleași cărți pentru toți, după dată. Pachetul nu se taie, altfel cărțile ar diferi. Fără Popa prostu', care ține de reflexe. Se socotește prima partidă terminată, iar rezultatul se poate trimite cu un link (`?zi=2026-12-26`) care deschide aceeași partidă. O zi mai veche se joacă doar de plăcere.
11. **Locuri și oameni**, din Hartă și din Despre: un mic muzeu. Câteva rânduri despre regiune, apoi alegi un loc și vezi obiceiul, graiul, portul, bucatele și un obiect, apoi **„țările” de aici** (`region.lands`), fiecare cu un singur lucru, cel mai al ei, și cine mai trăiește acolo. La Hans, portul, bucatele și obiectul sunt ale românilor din Mărginime, Bran și Sibiel, iar **moștenirea săsească** are partea ei. Se spun lucrurile bune: fără războaie, deportări sau alte nenorociri. File sus: Împreună (regiunea și povestea cărților), cele șase locuri și Peste an, **calendarul satului** cu 14 sărbători și munci, cea de acum prima. Scurt și pe margine, că jocul e lucrul principal.
    **De știut**, din Despre: că jocul e făcut din pasiune, că nu încurajează pariurile, păcănelele sau jocurile de noroc pe bani, nici consumul de alcool în exces, că poate avea greșeli și lipsuri, că nu susține idei separatiste sau iredentiste că vrea să arate conviețuirea celor de aici și că nu vrea să jignească pe nimeni: Áron și Hans vorbesc maghiara și germana standard, nu graiurile locului, fiindcă sunt mai ușor de recunoscut. Cu un buton spre GitHub pentru cine găsește o greșeală.
12. **Vorbe de pe la noi**, din Hartă, Cum se joacă, Despre și Locuri și oameni: lexiconul, pe trei file (de la masă, de la cărți, din sat). Înțelesurile se văd toate de la început. Când cineva zice o vorbă la masă, umbra lui devine portret și se trece replica. Originea se scrie numai unde se știe. La douăzeci de vorbe auzite, o crestătură pe răboj.
13. **Trei file la un loc:** Recorduri, Răbojul și Cum joci tu stau în aceeași fereastră. La fel Harta, Locuri și Vorbe, de oriunde le-ai deschide; numai în timpul jocului vorbele stau singure. Ce e înăuntrul unei file se alege dintr-un rând de cuvinte subliniate, care merge în lateral și are o săgeată unde mai e ceva. Șezătoarea se găsește la Partida zilei.
14. **O partidă trimisă** (`js/sent.js`): din pauză și de la sfârșit, un link (`?joc=...`) duce oamenii, regulile, cărțile și cum s-a tăiat pachetul la fiecare rundă. Are locul ei de salvat și nu se trece la recorduri. O regulă nouă a casei se pune la sfârșitul listei `OPTIONS` a jocului, cu felul în care se juca până atunci ca primă valoare: așa se deschid și linkurile de dinainte.
15. **Ce e nou:** un buton pe copertă după o versiune mare, până e citit. Rămâne în Despre.
16. **Cât de mare e scrisul:** trei mărimi, din Setări > Înfățișare. Hârtiile cresc mai mult decât masa.
17. După 25 de partide fără salvare în fișier, jocul amintește o dată că totul stă doar pe dispozitiv.

### Pe ecran mare

De la 1200 px lățime și 640 px înălțime, tot în `style.css`:

- Portretele sunt mai mari, iar fiecare își ține cărțile în mână, în evantai, câte mai are. La Minți! și la Douăzeci și unu cărțile arătate rămân pe masă.
- Mâna jucată e mai răsfirată. Fiecare tabără are grămada ei, cu numărul mâinilor luate; atinsă, arată ultima mână.
- Scorul stă pe o tăbliță, cu rundele dinainte tăiate cu creta.
- La Minți! felurile stau pe un singur rând, cu câte mai pot fi din fiecare.
- Setările, Cum se joacă și Recordurile au filele în stânga. Harta are alături locul ales, Locuri se citește pe două pagini, iar rezultatul rundei are mâinile lângă scor.
- Ultima mână vine și din două clicuri pe masă sau din rotiță. Vorbele subliniate, tromful și licitația se explică la trecerea cu mouse-ul.

### Răbojul

Treizeci și trei de crestături pentru isprăvi, în `js/raboj.js`: momente din fiecare joc, partide câștigate în feluri aparte, partida zilei lucruri găsite prin cameră și două pentru citit: toate cele șase regiuni și povestea cărților, amândouă până la ultimul rând, unde se stă o clipă. **Fiecare se poate face pe telefon, pe tabletă și pe calculator:** niciuna nu cere ceva ce se vede doar pe unele ecrane (blidele de pe perete, pâinea, cana cu vin și lampa de pe masă). „Oala de lut” a luat locul melodiei de pe blide, iar cine o avea pe aceea o păstrează. Trei sunt ascunse până vin (pisica hoață, ursul și boabele de sub blid), iar în locul lor scrie câte un indiciu. Nu dau niciun avantaj.

### Ajutor la masă

- **Încă o dată, cu aceleași cărți:** după o rundă pierdută la Cruce, Șeptic sau 66, runda se poate încerca din nou. Nu se socotește, iar partida așteaptă.
- **O iau înapoi:** pe Ușor, o carte pe rundă, cât timp nu s-a mișcat nimeni după tine.
- **Ultima mână:** cele două cărți mici de sub masă arată din nou ultima mână, cu cine a luat-o (la jocurile cu mâini).
- **Mâna care a costat:** după o rundă pierdută la Cruce sau la 66 se arată mâna cea mai scumpă.
- **„Ce-ai da tu?”:** butonul rotund cu coțofene, când ești la rând. Răspunde cineva care nu e la masă, după firea lui, și vede doar cărțile tale. Cartea se ridică, cu chenar verde. Nu apare la Popa prostu', la Partida zilei și la șezătoare. Se oprește din Setări.
- **Unde s-a rupt runda (Cruce, Șeptic și 66):** la „Cum a fost runda”, Hans împarte din nou runda (`js/hindsight.js`) și cântărește fiecare carte a ta numai după ce se vedea atunci. O alegere contează dacă a costat în medie cel puțin 0,6 puncte pe tablă (0,5 la 66; la Șeptic, 18% din șansa de a lua runda). Apoi joacă restul rundei de 16 ori cu cărțile pe care le aveau toți, în ambele feluri. Vorbește numai dacă și așa câștigul trece de prag și dacă de cele mai multe ori ieșea mai bine decât a ieșit runda, deci la egalitate tace. Spune cel mai mic dintre cele două câștiguri și ale cui erau punctele: luai tu mai mult sau luau adversarii mai puțin. Aceeași regulă ține și la sfârșitul partidei și la „Cum joci tu”.
- **Hans la sfârșitul partidei (Cruce, Șeptic, 66, 21 și Minți!):** două-trei propoziții pe ecranul de la sfârșit, iar restul la o apăsare: „Rundă cu rundă”, „Tură cu tură” sau „Minciună cu minciună”. La Șeptic american lipsește, fiindcă mutările nu se păstrează și norocul la tras contează mult, iar la Popa prostu' fiindcă ține de reflexe.
  - **Regulile lui:** judecă numai după ce se vedea de pe locul tău, niciodată după cum a ieșit. Dacă ai pierdut fără greșeală, o spune. Vorbește scurt, nu oprește jocul și nu cere nimic. Dacă a jucat și el, zice întâi ceva despre asta, după cum v-a fost partener, te-a bătut sau l-ai bătut (`roleOf`), ca să se știe că acum vorbește dascălul, nu adversarul.
  - **Cruce, Șeptic, 66:** câte runde au fost fără greșeală și cartea care a costat cel mai mult, din ce a găsit după fiecare rundă. Se țin cu partida salvată (`game.hans`). Dacă ultima rundă nu e gata, spune că mai socotește.
  - **21** (`js/hans.js`): pentru fiecare „mai trag” sau „stau” compară, din cărțile nevăzute, cât aduce fiecare în medie, cu banca trăgând până la 17. O spune de la 0,2 din miză în sus. Când ții tu banca, socotește că ceilalți se opresc de la 14 în sus. Miza nu se judecă. Comparat cu mii de ture jucate, iese la câteva sutimi.
  - **Minți!:** numai fapte, fără note: de câte ori ai mințit și te-au prins, de câte ori ai zis „Minți!” și ai avut dreptate, câte minciuni ai crezut și de la cine. Singura greșeală sigură e să crezi o carte când le-ai văzut deja pe toate patru.
- **Cum joci tu**, din Recorduri (`js/habits.js`): ultimele 12 săptămâni sau luni, cu partidele câștigate și pierdute, pentru toate jocurile sau pentru unul, și ultimele 4 față de cele dinainte (partide câștigate, licitații ținute, runde fără greșeală), dacă sunt măcar 5 de fiecare parte. Se țin sume pe săptămână, cel mult 60 de săptămâni, de la versiunea 1.29. Apoi cât zici și cât faci la licitația de la Cruce, cu cine câștigi în patru și ce greșeală repeți, după Hans, la Cruce, Șeptic și 66, fiecare cu felurile ei de greșeli (`SLIPS` în `js/hindsight.js`). Verdictele vin abia după câteva runde.

### Învață cu badea Vasile

Câte o rundă scurtă din fiecare joc, cu cărți pregătite (`js/lesson.js`), din pagina jocului și din „Cum se joacă”. Badea Vasile stă în față, la Cruce ca partener, iar la jocurile în doi contra ta, și spune la fiecare pas ce să faci și de ce; cartea sau butonul are chenar verde, iar altceva nu se poate. Șeptic și Minți! încep de pe la mijloc, ca să fie scurte. `tests/lessons.test.js` le joacă pe toate și verifică și ce spune la sfârșit. Nu se salvează și nu se trece nicăieri.

### Pachetul

O fereastră cu două file, deschisă din „Cum se joacă”, din Harta → Locuri, din Despre și din cutia de pe ladă (pe ecrane de la 640 px în sus).

- **Cărțile:** toate 32, Popa și cele șase versouri. Se amestecă, se taie, se rânduiesc și se întorc cu fața în jos. O carte atinsă se vede mare (`images/mari/`, aduse numai la nevoie): se întoarce, se apropie și se plimbă cu degetul, iar cu o tragere într-o parte vine următoarea. Lângă ea scrie cine e pe carte și cât face la fiecare joc, din aceleași valori ca regulile (`js/pachet.js`).
- **Povestea:** patru scene, de la atelierul din Pesta până la masa din sat. Ce nu se știe sigur se spune că nu se știe. Imaginile sunt în `art/pachet`, prelucrate cu `tools/prepare_deck.py`.

### Cărțile franțuzești

În Setări → Înfățișare, „Cu ce cărți joci”: cele ardelenești (implicit) sau cele franțuzești, care în restul țării sunt mai obișnuite. Regulile, punctele, partidele salvate și linkurile rămân aceleași, fiindcă pe dinăuntru cartea își păstrează numele (`js/franceze.js`).

- **Semnele:** ghindă – treflă, verde – pică, roșu – cupă, dubă – caro. **Figurile:** pătrar – popă (K), treiar – damă (Q), doiar – valet (J). La Popa prostu' K se cheamă „rege”, iar Popa rămâne craiul pe măgar. La Șeptic american valetul e cel care dă două cărți.
- **Desenele** sunt ale noastre, cu oameni de pe la noi: treflă pădurea, pică stâna, cupă nunta, caro târgul. Se fac cu `tools/prepare_french.py` din `art/franceze`; literele, numerele, așii și chenarul sunt compuse din cod.
- **Textele** nu sunt scrise de două ori: frazele în care e vorba de cărți trec prin înlocuirile din `js/franceze.js`, cu acordul la feminin pentru damă. Un test verifică să nu rămână niciun cuvânt din celălalt pachet. Lexiconul, poveștile și „Povestea” pachetului rămân cu cele ardelenești.

### Încuietori

60 de sfârșituri de rundă la Cruce, cu 3, 4 sau 5 cărți și toate pe față: iei toate mâinile, ultima mână sau un număr de puncte. Ceilalți doi răspund mereu cel mai bine pentru ei (`js/locks.js`). Prima alegere adevărată are o singură carte bună, care nu e cea la îndemână. Se fac cu `tools/make_locks.mjs`, iar un test le deschide pe toate. Cele deschise cu ajutor nu se numără.

### Poveștile gazdelor

Când câștigi locul cuiva de pe hartă, îți spune o întâmplare de la el din sat. Sunt născocite de noi, iar ecranul o spune.
- **Ținerea de minte:** cine a jucat contra ta în altă zi poate începe cu o vorbă despre cum a fost atunci.

### Lucruri uitate prin jur

- **Pe masă**, privită de sus, sunt numai lucruri desenate de sus, așezate lângă mână, niciodată sub cărți: o tavă cu pălincă și gustarea adusă de unul dintre cei de la masă, alta la fiecare partidă: slănină Florea, brânză badea Vasile, roșii uica Pătru, murături Ileana, nuci și prune Hans, sare cu ardei iute Áron. Pe ecranele late mai sunt pâinea, o cană cu vin și lampa. Pe tavă e și o cănuță cu vin, deci vinul se vede și pe telefon. Dacă atingi tava, se ciocnește, cineva zice „noroc” pe limba lui, iar paharele și sticla se golesc în trei rânduri. Gustarea și pâinea se mănâncă pe rând, din câteva atingeri, cana se bea, iar lampa se dă mai mic. Rar, la o împărțire nouă, o lăbuță fură slănina, brânza sau cozonacul. La un pumn în masă tremură toate.
- **Pe margini**, văzute din față: la Pauză și la sfârșitul rundei, colțul ferestrei poartă pălăria cuiva de la masă: de paie a lui badea Vasile, neagră a lui Áron. Pisica stă pe Recorduri, cu coada peste margine, tăblița pe indicii, sticla cu pahare pe o partidă câștigată, cu cana pe una pierdută, iar la sfârșitul nunții atârnă un ștergar.
- **Pe ladă** doarme pisica. Dacă o atingi, toarce, la a treia atingere deschide un ochi, iar la a cincea se întoarce cu spatele. Lângă ea stau **sticla de pălincă și paharul**: atingi sticla și toarnă, atingi paharul și se bea. Sticla ține șase pahare pe zi. După al treilea, scăunelul cu cărți se vede dublu câteva secunde. În celălalt capăt e **blidul**, cu ce-i în anotimpul de acum: mere și nuci iarna și până la Paști, apoi ouă roșii și cireșe, prune vara, struguri toamna. Din două atingeri s-a gătat, până a doua zi.
- **Pe perete:** blidele sună fiecare pe nota lui, iar după cinci vine melcul, lampa se stinge și rămân doar ochii pisicii, iar unde e loc atârnă ardeii.
- **Mai rar:** pisica doarme uneori pe scăunel, iar sub blidul gol e câte un bob pe zi, șapte fac o crestătură. De Sântandrei, în locul ardeilor stă usturoi, iar înaintea colindătorilor latră câinele. La masă vine uneori o muscă la mâncare, rămân urme de vin, de pahare și de firimituri, iar o carte poate avea un colț îndoit, pe care Ileana îl știe. După miezul nopții lampa scade și unii cască, iar vântul o poate stinge o clipă. Dacă atingi scorul de cinci ori, Hans îl verifică. Áron râde cel mult o dată pe partidă. Partida zilei, șezătoarea și partidele trimise n-au nimic din ce schimbă masa.
- **La fereastră** (`js/ui/outside.js`): peisajul urmează anotimpul, iar din când în când trece ceva potrivit cu locul și luna: găini, gâște, oi, căruța cu fân, barza la Sibiu (aprilie până în august), ursul în Harghita (iarna doarme), sania, iepurele, boul împodobit de Rusalii. Atinse, scot un sunet și fug. Nu apar cu mișcare redusă.
- **Obiectul de sărbătoare:** la fiecare din cele 12 momente din calendar apare ceva pe masă; atins, spune ce e. La Crăciun și la Paști se schimbă gustarea.
- **Strigături:** la sfârșit, cine câștigă strigă două versuri. Tu alegi din două. Versurile sunt ale noastre. Uica Pătru se laudă în proză, că în Banat nu se strigă la joc, Hans nu prinde rima, Áron zice „Hopp!”. Pe „Tace” nu strigă nimeni.
- **După calendar** (`js/holidays.js`): ninsoare afară din decembrie până în februarie; colindători la ușă, o singură dată pe zi și numai dacă stai puțin în cameră, cu zurgălăi, dobă, voci și fluier pe o melodie a noastră, după felul dubașilor din Bihor și Hunedoara, și cozonac pe masă între 20 decembrie și 7 ianuarie; ouă roșii de Paști, și la cel ortodox, și la cel catolic și protestant.
- **Ursul lui Áron** trece uneori prin fața porții, după o victorie pe Greu cu Áron la masă.
- Sunt numai de decor: nu acoperă cărțile, nu dau nicio informație, nu schimbă jocul și dispar când nu e loc de ele.

### Împărțitul

- Un pachet mic lângă portret arată cine împarte.
- La fiecare rundă, cel care împarte amestecă, cel dinaintea lui **taie sau bate**, apoi cărțile pleacă în pachete, ca la masă: câte trei la Cruce și 66, câte două la Șeptic, una câte una la Popa.
- Când vine rândul tău, te întreabă „Tai sau bați?”. Pachetul se vede pe muchie și se rupe unde îl atingi; o atingere pe pachetul de pe masă îl bate. Butoanele rămân. Tăiatul chiar schimbă cărțile: partea de sus trece dedesubt. Dacă bați, pachetul rămâne cum e.
- Uneori se zărește o clipă cartea unde s-a tăiat, iar Ileana poate să o spună.
- Fiecare împarte în felul lui: Florea iute și strâmb, badea Vasile încet, Hans egal, uica Pătru cu o răsucire. Rar de tot, lui Florea îi scapă una cu fața în sus și se împarte din nou.
- **Împarți tu:** opțiune, oprită implicit. Fiecare atingere a pachetului dă câte un rând.
- **Cărțile vin cu fața în jos** și se ridică toate deodată la atingere, sau singure după o secundă.
- **Tromf pe neve:** regulă a casei la Cruce, oprită implicit. Se licitează după jumătate din cărți, iar cine câștigă fie le vede pe toate, fie alege una dintre cele nevăzute, care se arată și face tromful. Licitația rămâne cum s-a încheiat: după ea nu se mai schimbă și nici nu se mai poate cere tură dublă.
- **Tură dublă:** regulă a casei la Cruce, oprită implicit. Cu sub 15 puncte în mână, cu trei nouari din primele trei cărți sau cu toți patru, jucătorul poate cere la rândul lui să se împartă din nou, iar runda valorează dublu (cel mult de opt ori).
- **Pachetul nu se amestecă:** regulă a casei la Cruce, Șeptic și 66, oprită implicit. Cărțile rundei dinainte se adună și se taie (`gather` din `js/games/pack.js`).
- Florea și uica Pătru bat des, Hans taie aproape mereu.
- Se poate opri din Setări („Pachetul se taie și se împarte”).

### Masa

- Tu jos, ceilalți în jur. Portretele au 64 până la 96 px pe telefon, cu numele, numărul de cărți și boabele sau scorul.
- **Fiecare la locul lui:** mărimea lucrurilor de pe masă și locul celorlalți se hotărăsc după câte cărți se împart, înainte de prima carte, și nu se schimbă pe parcurs.
- **Cărțile se mișcă, nu sar** (`js/ui/motion.js`): vin în mână în ordinea împărțită, apoi ies puțin și alunecă la locul lor, după culoare și mărime. Cartea dată pleacă din locul ei din mână, iar restul se strâng lin; cartea trasă vine din pachet; una care nu se poate da tremură scurt. Când echipa ta ia mâna, „+16” zboară spre punctele rundei, dacă ele se arată. Toate urmează Viteza din Setări și lipsesc când telefonul cere mai puțină mișcare.
- **Aranjează cărțile singur** (`sorts`), pornit din start, pentru toate jocurile: după culoare și mărime, cu tromful întâi de când se știe; la Șeptic după număr, la Popa prostu' cele la fel împreună; la 21 și la Minți! rămân cum vin. Oprit, cărțile stau cum s-au împărțit, cea trasă vine la capăt, iar un buton rotund lângă mână le pune în ordine o dată. Oricum, o carte trasă într-o parte se mută unde vrei, și pe două rânduri, până la împărțirea următoare. Prima rundă cu badea Vasile le aranjează mereu.
- **Butoanele** coboară toate la fel, cu doi pixeli, și revin după atingere (`js/ui/press.js`), chiar dacă pagina se desenează din nou. Un buton cu două nume e lat cât cel mai lung. Cărțile, scăunelul și ghindele din Setări răspund în felul lor.
- **Scândura și bula:** ce spune jocul (crestături, sărbători, vorbele din odaie, sfatul din spate) vine pe o singură scândură, sus (`js/ui/notice.js`), care se închide la atingere. Răspunsul la o atingere apare imediat, restul își așteaptă rândul. Ce zice cineva de la masă stă în bula albă de lângă portret.
- În mână, cărțile se suprapun în evantai, cu tromful la un capăt după ce se știe. O carte trasă în lateral își schimbă locul până la runda următoare, iar rotița sau două degete strâng evantaiul. Cele care nu se pot juca sunt mai stinse, cu explicație la atingere: „Trebuie să dai verde”.
- O atingere dă cartea. Din Setări se poate cere ca prima atingere doar să o ridice, iar a doua să o joace.
- Cine a dat primul are lângă portret semnul culorii cerute (la Șeptic, valoarea), până se ia mâna. Când ești la rând scrie și în cuvinte: „badea Vasile cere verde” sau „N-ai verde, tai cu tromf”.
- **Trântești tu cartea:** opțiune, oprită implicit. Cartea se aruncă în sus cu degetul; aruncată repede, bubuie masa. Atingerea merge în continuare. Cade unde ai aruncat-o, iar prea tare răstoarnă un pahar. După trei partide jocul spune o dată că opțiunea există.
- O atingere pe masă, sau mâna trasă spre tine, trece mai repede peste o mână strânsă.
- Când te gândești mult, cineva bate darabana pe masă. Áron nu.
- La Cruce și Șeptic în patru, partenerul are semnul „cu tine”.
- Butoanele de la masă au câte o mână desenată deasupra cuvântului (`images/maini/`, din `art/hands.jpg`).
- **Duci tot (Cruce):** când ești la rând să începi și nimeni nu mai poate lua vreo mână, poți da toate cărțile rămase deodată. Se judecă numai după cărțile văzute de toți, ca butonul să nu dea nimic de gol. Personajele fac la fel. Apoi fiecare, pe rând, își întinde toate cărțile în fața lui, ca să se vadă ce avea; o atingere le arată pe toate, încă una le strânge.
- **Punctele rundei** se văd sub scor pe Ușor și Mediu. Pe Greu sunt ascunse, ca la o masă adevărată, dacă nu le pornește jucătorul din Setări.
- **Cum a fost runda:** la rezultat, un buton arată toate mâinile pe rând, cu cine a luat, câte puncte și scorul de după. Deasupra lor, o tăbliță cu punctele strânse mână cu mână și linia până la care trebuie ajuns (la Cruce cât s-a zis, la 66 chiar 66). În timpul rundei se poate vedea numai ultima mână, ca să nu se trișeze.
- **Cum a mers jocul:** la sfârșitul partidei, aceeași tăbliță (`js/ui/slate.js`) arată cu creta scorul de la o rundă la alta, câte o linie de fiecare, cu ținta partidei și cu locul unde câștigătorul a trecut în față. Fiecare rundă are un punct de cretă, iar unde sunt numai două linii și scorul scris lângă el, câte încap: întâi cel mai jos și cel mai sus, apoi întoarcerile, și numai unde s-a schimbat ceva. Sub zero tăblița bate în roșu. Dedesubt scrie de la ce minus s-a revenit sau în ce rundă s-a pierdut cel mai mult. Un deget sau săgețile merg de-a lungul ei. La Minți! merge carte cu carte, la 21 tură cu tură. Popa prostu' n-are, fiindcă acolo sunt numai litere. Drumul scorului se ține împreună cu partida (`js/path.js`); una începută înainte de 1.32 n-are, și nici una de o singură rundă.
- Tromful, licitația și scorul se văd tot timpul. Scorul, tromful și butonul de pauză (o clepsidră) sunt scânduri de nuc.
- Deasupra mâinii fiecare are locul lui: la stânga semnul că împarți, la mijloc ce ai de făcut, la dreapta coțofenele. Pe ecranele late, ele stau chiar lângă cărți. O replică nu acoperă cărțile arătate, boabele sau scorul.
- Cărțile care nu se pot da sunt mai palide și puțin mai jos, dar ușor de citit.
- **Mărimea** crește cu ecranul: cărțile, portretele și masa după înălțime, iar scândurile și hârtiile din treaptă în treaptă (`--z` și `--zp` în `style.css`). Pe ecranele foarte late, oamenii rămân aproape de mijloc.
- **Lumina** e cea de la ora de acum, după anotimp (`js/light.js`): dimineața rece, ziua albă, spre seară caldă, noaptea închisă la margini. Umbrele cad dinspre lampă unde e una pe masă și dinspre lumina de sus în rest.
- **Pe tot ecranul** (`js/whole.js`): jocul instalat pe Android se deschide așa din manifest. În browser se pornește de pe butonul de lângă titlu sau din Setări > Înfățișare și revine la prima atingere din fiecare vizită. Ceasul și bateria le arată jocul, sus; bateria numai unde o spune browserul (Chrome). Pe iPhone nu se poate, iar bara lui rămâne.
- **Lumina** (`js/lamp.js`, Setări > Înfățișare) e una pentru tot jocul: „Ca afară” (la început, după oră), „Lampa aprinsă” și „Lampa stinsă”, care ține loc de temă închisă. Lampa de pe masă și cea din cameră schimbă același lucru, iar alegerea se păstrează. Aprinsă din nou, e ca înainte să fie stinsă. Cu lampa, la masă cărțile rămân luminate, iar lemnul, mâncarea și ceilalți intră în umbră. În rest cade un văl peste toată pagina, deci scrisul rămâne la fel de clar pe hârtia lui.
- Masa verticală pe ecrane înalte, cea orizontală pe ecrane late. Ștergarul rămâne vizibil la orice proporție.
- Lampa, văzută de sus, are două desene, cu flacără și fără (`tools/lamp_out.py`), și stă doar unde e loc, cu o pâlpâire lentă, oprită la „mișcare redusă”.
- Viteza: Tihnit, Normal, Iute.

## 6. Harta și târgul

Toate jocurile sunt deschise de la început. Harta dă doar un motiv de a reveni.

- Câștigi trei partide cu fiecare, din orice joc, ca să primești **verso-ul locului** și **masa locului** (peisajul se vede pe fereastra din spatele mesei, cu pervaz de lemn). Victoria se socotește celui ales înainte de joc.
- Fiecare pornește cu verso-ul locului de unde a spus că este.
- După toate șase vine **târgul**: șapte mese, câte o partidă scurtă din fiecare joc (cât de scurtă, spune `short` din `js/kinds/`). Fiecare gazdă are masa ei și te primește cu o vorbă, iar la a șaptea stă cel pe care l-ai bătut cel mai des și vrea revanșa. Între mese se văd tarabele, cu ce ai luat și ce ai pierdut, iar de la masă se vede târgul. Patru mese aduc **Ghinda de aur**, care rămâne pe ladă, iar toate șapte îi pun și panglică. Se poate întrerupe și relua. După a patra masă pierdută se poate începe alt târg: partidele jucate rămân la recorduri, cea lăsată la mijloc nu se numără. Până la 1.27 a fost nuntă, de aceea unele nume păstrate pe dispozitiv sunt `nunta` și `wedding`.
- După primul târg se deschide **șezătoarea** (`js/evening.js`): în fiecare săptămână, de luni, trei jocuri scurte, Cruce și alte două, cu aceleași cărți și aceiași oameni pentru toți, pe Mediu. Se socotește prima dată.
- **Acasă la gazdă** (`js/hosts.js`): opțiune, oprită implicit. Cruce și Șeptic american se joacă după regulile celui ales la masă. Sunt alese după firea personajului, nu ca reguli ale zonei. Nicio gazdă nu lasă anunțul la mijlocul mâinii: 20 sau 40 anunță doar cine începe, afară de cazul în care ai schimbat tu regula. **[de confirmat]** cu oameni de acolo, dacă vrem să le numim așa.
- **Regulile mesei:** o foaie doar de citit, din pauză sau cu o atingere pe tăbliță (cinci atingeri repezi îl supără tot pe Hans). Arată până la cât se joacă și fiecare regulă, cu cele diferite de cum joci tu (iar la masa ta, de cum e de obicei) primele și marcate. La începutul unei partide noi, o scândurică spune ce diferă și dispare singură. „Spune regulile la început” din Setări: când diferă (implicit), mereu, deloc.
- **La târg** se joacă după regulile gazdei, în varianta scurtă, iar pagina târgului le spune dinainte. Jocul zilei și șezătoarea rămân la regulile obișnuite, ca să fie la fel pentru toți.
- Recorduri: partide câștigate pe joc și nivel, cea mai mare licitație reușită, cele mai multe minciuni crezute.
- Se poate salva și încărca progresul dintr-un fișier. Ce nu se potrivește în el, de pildă după o modificare de mână, se lasă la o parte, fără să oprească jocul (`fit` din `js/settings.js`). Tot acolo, „Ia-o de la început” șterge tot ce e pe dispozitiv, afară de limbă, după o întrebare care oferă întâi salvarea.

| Loc | Gazda | Imagine |
|---|---|---|
| Curte din Crișana | Florea | `crisana` |
| Stână | badea Vasile | `stana` |
| Uliță din Banat | uica Pătru | `banat` |
| Șură din Maramureș | Ileana | `maramures` |
| Sat cu biserică fortificată | Hans | `sibiu` |
| Poartă secuiască | Áron | `harghita` |

## 7. Imaginile

Originalele se țin în `art/`, care nu se publică. Versiunile pregătite merg în `images/`, în format WebP, și se fac cu `tools/prepare_cards.py`, `tools/prepare_pictures.py` și apoi `tools/prepare_props.py` (mâncarea pe jumătate mâncată, sticla goală, ouăle, cozonacul, emblemele răbojului, obiceiurile, muzeul).

| Fișier pregătit | Din | Pregătire |
|---|---|---|
| `cards/<culoare>-as`, `-4`, `-3`, `-2` | planșele pe culori | decupat, jumătatea de sus oglindită prin rotire cu 180°, numele șterse |
| `cards/<culoare>-7` până la `-10` | un simbol decupat din planșă | **compuse din cod**, cu numărul corect de simboluri |
| `cards/popa` | `art/cards/popa.jpg` | un crai păcălit, călare pe măgar, nu un preot |
| `cards/semn-<culoare>` | același simbol | pentru tromf și semnele mari |
| `cards/verso-<id>` | cele șase versouri | decupate pe contur, numite după personaj |
| `people/<id>-<expresie>` | portrete | doar fața, 300 px, transparent |
| `places/<loc>` | peisaje | chenarul tăiat, aceeași proporție |
| `table-tall`, `table-wide` | cele două mese fără lampă | - |
| `table-wide-mare`, `cover-wide-mare` | aceleași, la mărimea întreagă | numai peste 2100 px; se aduc la nevoie și rămân salvate |
| `chest/sertar-1` până la `-6` | `art/dulap.jpg`, `drawers.webp`, `placuta.jpg`, `sertare-oameni.jpg` | sertarele goale de pe lada crestată, cu desenele luate de pe sertarele vechi, cărțile noastre, oamenii de pe planșa lor și plăcuța |
| `things/cana*`, `sticla*`, `pahar-*`, `table/tava*`, `ulcior*`, `muraturi*`, `people/patru-*`, `maini/tine-*` | planșele pe magenta: `cana`, `cana-lada`, `sticla-pahar`, `tava`, `muraturi`, `patru`, `maini-evantai` | `off_magenta` scoate fondul, și prin sticlă |
| `chest/joc-1` până la `-6`, `joc-popa` | la fel | aceleași desene, mai mari, fără plăcuță: la târg, la șezătoare și la Cum se joacă, unde numele e scris lângă ele |
| `chest/capac`, `picioare`, `lemn` | `art/dulap.jpg` | decupate |
| `places/<id>-mic`, `<id>-<anotimp>` | peisaje | mic pentru „De unde ești?” și hartă, iar în spatele mesei cel din anotimpul de azi; acestea se aduc la nevoie și rămân salvate |
| `afara/<cine>` | animale și căruțe | trec pe la fereastră, merg spre dreapta |
| `muzeu/*-hans`, `obiceiuri/hans` | `port-marginime`, `branza-in-coaja`, `icoana-pe-sticla`, `junii` | cele săsești de pe planșele vechi sunt `*-sasi` |
| `tari/<nume>` | `tari-1` până la `-5` | câte șase, tăiate prin golul dintre ele, iar pe ultimele patru și două |
| `calendar/<id>` | obiecte de sărbătoare | pe masă și în calendar |
| `targ/` | târgul, văzut pe lat, în picioare și de la masă, și Ghinda de aur | - |
| `ghinda` | ghinda împodobită de lângă titlu | conturul crem scos |
| `setari/`, `harta/`, `despre/` | icoanele setărilor, desenele de pe hartă și de la Despre | tăiate din planșe |
| `cover-tall`, `cover-wide` | patru personaje la masă, câte o imagine pentru ecrane înalte și late | - |
| `art/share.jpg` | coperta jocului, cu titlul ca în joc (`tools/make_share.mjs`) | pentru linkuri trimise |
| `things/<obiect>` | planșa cu obiecte | câte un fișier de obiect; pălăriile sunt decupate din portretele lui badea Vasile și Áron; `bob` e un singur bob de porumb |

**Atenție la planșele cu cărți:**

- Toate cele 16 cărți numerice au un număr greșit de simboluri. Nu se folosesc ca atare.
- Doiarul de verde are semnul sus, ca un treiar. Se mută jos, lângă linia din mijloc, ca la celelalte culori.
- Pe asul de dubă sunt două semne, iar pe ceilalți ași patru. Se completează la patru.
- Lângă doiarul de ghindă a rămas un semn mic, ca un „®”. Se șterge.
- Se folosesc planșele pe culori, nu cea cu toate cărțile, care are alte desene.

**Expresii:** `normal`, `vesel`, `ingrijorat`, `banuitor`, `siret`, pentru toate cele șase personaje.

**Versouri:** `art/cards/verso.jpg` (Crișana), `-ardeal`, `-banat`, `-maramures`, `-sibiu`, `-harghita`.  La cel de Maramureș se folosește jumătatea de jos, fiindcă cea de sus are un cerc stricat. Nunta e în `art/wedding.jpg`.

**Mărime:** prima deschidere sub 1,5 MB, iar ce urmează se aduce din timp, câte două, și se oprește cât timp cineva atinge ecranul; cine are deja jocul primește pozele ferestrelor de pe ecranul de pornire încă din ecranul de încărcare (`NEXT` din `js/pictures.js`); din muzică se ține în memorie numai melodia care se aude, un portret sub 90 KB, un peisaj sub 250 KB. Peisajele și expresiile se încarcă doar când e nevoie.

## 8. Înfățișare și sunet

- Gravură colorată de secol XIX: ivoriu, roșu de cusătură, verde de ghindă, ocru, maro, contur aproape negru.
- Titluri cu un font cu aer de tipar vechi, text cu unul foarte lizibil. Ambele cu ș și ț corecte, păstrate în repo. În Setări, „Titluri cu litere vechi” pune la titluri și pe sertare fontul Arhaic Romanesc, care are numai majuscule; cifrele și semnele de pe cărți rămân cum sunt. Pornit implicit, menționat la Despre.
- **Ferestrele** sunt foi de hârtie veche, ruptă. **Butoanele** sunt scânduri: stejar crestat, vopsite roșu pentru pasul principal, nuc în meniul lăzii, simple la masă. Opțiunile sunt scânduri simple: stejar cele libere, nuc cu un bob de porumb pe colț cea aleasă. Glisoarele au drept buton o ghindă.
- **Sertarele** sunt de lemn crestat, vopsit albastru și ros de vreme, cu belciuge de fier și câte un desen pentru fiecare joc: cărți în cruce, șeptarul de roșu, craiul și treiarul, cele patru culori, doi ași cu boabe, un viclean cu o carte.
- Un ecran apare lin, întreg, abia când are toate imaginile. Cine așteaptă mai mult de o jumătate de secundă vede o ghindă, iar după 6 secunde ecranul se arată oricum.
- **Lada** stă într-o cameră de casă țărănească, cu titlul scris pe grindă, blide și ștergare pe perete și meniul pe podeaua de lut. Ușa din colț duce la copertă. Pe capac stau la distanțe egale pisica, pălinca și paharul, cana și blidul, cât de mari cere lada. Din cană se beau trei guri de vin pe zi; goală, se ridică și sub ea e un bob de porumb. E din lemn nevopsit, crestat cu rozete, dinți de lup și funie, ca lăzile de zestre de la noi. Cutia cu cărți stă închisă; la atingere i se ridică întâi capacul, apoi se deschide pachetul.
- Iconițele stau lângă cuvinte, numai în meniul lăzii, la Pauză și la rezultat.
- O singură înfățișare, caldă, ca seara la lampă. În loc de temă închisă se stinge lampa. `color-scheme` se pune explicit.
- **Sunete de obiecte, nu tonuri electronice:** hârtie groasă pe lemn, masa de brad care răspunde, boabe, cretă, sertar. Sunt fișiere în `sounds/`, calculate toate de `tools/make_sounds.py`, deci fără licențe străine. Fiecare are până la patru variante. Amestecatul e cel de mână, nu cel de cazinou. Când intri în camera cu lada scârțâie ușa. Fiecare lucru apăsat sună a ce e făcut (`answer` din `js/audio.js`): scândura e o bătaie moale în lemn, cea roșie una mai plină, alegerea un bob pus pe masă, ghinda alunecă și se oprește mai sus la Da și mai jos la Nu, fila foșnește scurt, iar glisorul are câte un tic la fiecare treaptă. Ce are deja alt sunet îl păstrează pe acela. Ferestrele se așază ca o foaie pusă pe masă, cu fundalul întunecat treptat, și se sting coborând. Ferestrele de hârtie foșnesc ca o pagină întoarsă când se deschid și mai încet când se închid. Se pot înlocui oricând cu înregistrări adevărate, sub același nume. Tăria se măsoară cum o aude urechea, nu după vârf, iar fiecare fel de sunet are un nivel hotărât în `EFFECTS`: cartea pe masă e măsura, anunțurile și sfârșitul rundei sunt puțin peste, hârtia dedesubt. Metalele au greutate (`struck`): fiecare ton e dublu și bate ușor, iar sub el se aude lovitura. Talanga e de tablă groasă, la vite; zurgălăii, de alamă, la sanie și la colindători. Zurgălăii n-au lovitura de dedesubt, altfel sună a tobă. Câinele deschide gura brusc și n-o închide încet, altfel pare un om care zice „bau”; în jurul lui se aude curtea. Latră abia după ce se vede camera.
- **Trei feluri de a da cartea:** pusă, trântită (tai cu tromf sau cu șeptar) și **cu pumnul în masă**. Pumnul vine când tai o mână cu as sau zece, când dai ultima carte la Șeptic american, la „foc”, la închiderea pachetului, la „Minți!” și la prima bătaie de la Popa prostu'. Cărțile, portretele și lampa sar puțin, iar telefoanele care pot vibrează scurt, la fel la cartea trântită și la una care nu se poate da. „Vibrații” din Setări > Sunet și vorbă e pornit din start, dacă telefonul nu cere mai puțină mișcare, merge și cu sunetul oprit și apare numai unde se poate (pe iPhone nu).
- **Firea se aude:** Florea și uica Pătru trântesc des, badea Vasile și Áron rar, iar Hans nu dă niciodată cu pumnul. După 60% din drum spre țintă trântesc toți mai des.
- **Muzica** e originală, compusă în `tools/make_sounds.py`, câte o melodie în felul fiecărui loc: Florea o învârtită bihoreană cu vioară, badea Vasile o purtată la fluier, uica Pătru un joc bănățean la taragot, Ileana vioară cu zongoră și dobă, Hans un ländler săsesc la țiteră, Áron un csárdás la țambal, întâi rar, apoi iute. La târg e o polcă. La o masă cântă întâi locul celui ales, apoi pe rând ceilalți; în doi, pe rând cu locul tău. La târg fiecare masă are muzica gazdei, iar polca o deschide pe prima și revine între ele. Fiecare are trei înregistrări: melodia, aceeași cu alt instrument în față (`-alt`) și una domoală (`-rar`). O dată se cântă melodia și apoi cealaltă față a ei, data următoare cea domoală. Intră în 3,5 secunde și se stinge în 4, apoi tace 8–18 secunde, deci cântă cam patru cincimi din timp (`programOf`, `partsOf` din `js/audio.js`).
- **Din jur:** în fundal trosnește soba, iar la târg se aude murmur de lume. Cât nu cântă nimeni se aude din când în când ceva de afară, după oră și anotimp (`heardAround`): vrăbii, găini, talange și, primăvara, cucul; noaptea câini care își răspund, vara greieri, foarte rar o bufniță; iarna vânt în horn, pași prin zăpadă și zurgălăi; spre seară și duminica dimineața un clopot departe; oricând, un lemn pus pe foc. Uneori, înaintea unei melodii, cineva își acordează coardele. Cine se gândește mult aude degete pe masă, un scaun care scârțâie sau o gură de vin. La fel în camera cu lada, mai rar și fără muzică. În momentele strânse muzica se dă la o parte și se aude ceasul de perete.
- Muzica pornește încet (35 din 100), numai la masă. „Efecte”, „Muzică” și „Din jur” au fiecare volumul lor, iar „Fără sunet” le oprește pe toate.
- Totul tace când pagina e ascunsă. Niciun lucru nu se află doar din sunet.
- Mai târziu, eventual: replici înregistrate de oameni din fiecare zonă. Nu se folosesc voci sintetice.

## 9. Limbi

Româna și engleza, cu tot jocul în amândouă (din 3.0.0). Meniurile și regulile sunt în limbă obișnuită, iar graiul apare numai în replici. Cum se alege limba și ce rămâne netradus scrie la Tehnic, la „Engleza”.

- Titlul rămâne **Ghindă**, iar subtitlul e **Card games from Transylvania and Banat**.
- Graiul **nu se traduce în dialect englezesc**. Replicile sunt în engleză simplă, cu gluma păstrată și cu câteva vorbe de-ale lor, explicate la o atingere. „Ca acasă” le lasă în original, cu traducerea dedesubt.
- Jocurile își păstrează numele, iar la „Cum se joacă” scrie ce înseamnă și cum se citesc.

| Română | Engleză |
|---|---|
| Ghindă, Verde, Roșu, Dubă | Acorns, Leaves, Hearts, Bells |
| As, Pătrar, Treiar, Doiar | Ace, King, Ober, Unter |
| Tromf | Trump |

## 10. Tehnic

- HTML, CSS și module ES simple, fără framework și fără build. GitHub Pages, publicat prin GitHub Actions după teste.
- Pornit din proiectul de bază al skill-ului `responsive-webapp`. Codul și comentariile în engleză, textele în română.
- Versiunea se vede sub titlu, iar în Despre și luna ei (`APP_MONTH` din `js/version.js`, schimbată odată cu versiunea).
- **Butonul Înapoi** (`js/navigation.js`): pe Chrome din Android pagina îl aude direct (`CloseWatcher`), fără niciun pas adăugat în istoric. În rest se ține un pas în plus cât timp e la ce te întoarce. Pe ecranul de pornire Înapoi iese din joc.
- **O fereastră deschisă din alta stă peste ea.** Sunt trei locuri (`#beneath`, `#overlay`, `#parting`), care își schimbă numele între ele; nimic nu e mutat, ca să nu fie redesenat. Se țin cel mult două deodată. Cea de dedesubt rămâne aceeași și derulată unde era, dacă între timp nu s-a salvat nimic. La cartea următoare se schimbă doar cartea și ce scrie despre ea, nu toată foaia: una alunecă și se stinge, cealaltă vine după ea, sau o tragi cu degetul. Se mișcă și se sting doar straturi care rămân (`will-change`). O carte scoasă din pachet zboară de la locul ei și înapoi (`fly` din `js/ui/pack.js`).
- **Ferestrele se desenează o singură dată.** Fundalul întunecat, foaia și textul ei au fiecare stratul lor, care rămâne și după ce se oprește mișcarea; umbra foii e un `box-shadow`, nu un filtru, iar foaia urcă drept, fără rotire. Altfel Chrome pe Android refăcea toată foaia la sfârșitul animației și se vedea o clipă fundalul.
- **Engleza** (`js/language.js`, `js/text/en.js`, `en-people.js`, `en-places.js`): tot jocul. La prima pornire e româna, dacă e printre limbile dispozitivului sau ceasul e pe București ori Chișinău, altfel engleza. Se schimbă din butonul „EN” / „RO” de pe ecranul de pornire și din Setări, la Înfățișare; jocul repornește, partida rămâne. Numele jocurilor și ale oamenilor rămân în română, la fel „No, dă!”, și se scriu o singură dată, în `ro.js`. În replici rămân câteva vorbe de-ale lor (amu, tulai, pălincă, hát), subliniate și explicate în lexiconul englezesc, care are lista lui. La „Cum se joacă”, engleza spune și ce înseamnă numele jocului și cum se citește (`named`). Pătrarul, treiarul și doiarul sunt king, ober și unter, iar cu cărți franțuzești king, queen și jack. Replicile nu încep cu „No”, că s-ar citi ca un refuz. `tests/english.test.js` găsește orice text rămas netradus.
- **Mod dev** (`js/dev.js`), pentru căutat probleme pe un dispozitiv anume: șapte atingeri pe versiunea din Despre îl pornesc și lasă acolo un buton, iar încă una îl oprește. Arată peste ecran cadrele, pozele care se mai aduc, ce face service worker-ul, memoria JavaScript și cât a durat ultima deschidere. Are comutatoare care scot câte un lucru (umbre, animații, straturi, încărcarea din fundal, Înapoi fără istoric) și un raport de copiat. Până e pornit nu face nimic.
- **Cât vorbesc ca acasă** (`js/tongue.js`), la Sunet și vorbă, patru trepte pentru toți, în ambele limbi. „Deloc”: română standard sau engleză curată (`js/text/plain.js`). „Câte puțin”, din start: replicile din `ro.js` și `en-people.js`, cu vorbele explicate la o atingere, iar Áron și Hans pun câte un cuvânt maghiar sau german într-o replică din vreo zece. „Ca acasă”: graiul, cu vorbele rare explicate direct dedesubt; Áron vorbește maghiară și Hans germană (`js/text/native.js`), iar în engleză ceilalți patru vorbesc română, toți cu traducerea dedesubt. Strigăturile de la final rămân cum sunt, fiind rimate, la fel ce explică Hans și tot ce scrie jocul. Vorbele se adună la răboj doar când le zice cineva. După prima partidă cu cineva care are altă limbă, o scândurică întreabă o singură dată dacă vrei să-l auzi așa; atinsă, pornește „Ca acasă”. Maghiara și germana n-au fost citite încă de un vorbitor nativ. Hans nu vorbește săsește: graiul diferea de la sat la sat și nu avem o sursă sigură. „Fără tălmaci” (`singur`): la fel ca acasă, dar replica e subliniată punctat și spune ce înseamnă numai la o atingere, la masă și la sfârșit. O partidă câștigată așa, cu cineva care vorbește altă limbă și fără nicio atingere (`game.alone`), e o crestătură.
- **Bara de derulare** e o ghindă pe o sfoară, în marginea foii (`js/ui/rope.js`), la fel pe orice sistem. Derulează tot browserul; ghinda arată unde ești și poate fi trasă. Bara browserului e ascunsă și nu mai ocupă loc.
- **Butoanele pe două coloane:** când sunt fără pereche, ultimul ia tot rândul. Un test verifică pe fiecare ecran.
- **Fiecare buton are un semn**, același pentru același lucru (`SIGNS` din `js/dom.js`): ușa închide sau duce înapoi, cartea spune cum se joacă, cărțile pornesc jocul. Pe copertă, în picioare, semnul stă deasupra cuvântului.
- Când panoul telefonului vine peste joc, pagina se rearanjează și se desenează ca un singur strat (`.unseen`), fără fereastra de dedesubt, altfel rămân bucăți nedesenate.
- **Istoricul versiunilor**, în Despre, sub „Caută actualizări”: un rând pentru fiecare x.y, pe zile, în amândouă limbile (`js/text/changes.js`). Un test cere rândul versiunii de acum.
- **„Caută actualizări”**, în Despre, sub versiune: spune dacă e gata una nouă, cât a venit din ea sau că n-a putut căuta. Altfel se caută singură la pornire și pe copertă.
- **Modul dezvoltator** (`js/dev.js`) scrie pe o tăbliță mică, în colț: o atingere o deschide, cu tot jurnalul și bară de derulare, iar trasă de sus se mută mai sus sau mai jos. Cadrele se numără doar cât se întâmplă ceva și față de ritmul ecranului (`js/frames.js`). În repaus nu cere nimic, altfel ecranul ar fi redesenat fără oprire.
- Merge fără internet și se poate instala. Iconița e blidul de la pornire, fără ștergar; în tab are ghinda mai mare. O iconiță nouă primește un nume nou de fișier, altfel Chrome n-o oferă celor care au jocul instalat. La pornire, un ecran de încărcare (`js/boot.js`): blidul cu ghindă și un jgheab care se umple cu boabe. Caută cel mult 2,5 secunde o versiune nouă; dacă este, o aduce și pornește direct cu ea, iar cine nu vrea să aștepte apasă „Joacă acum”. Se descarcă numai fișierele schimbate: la publicare, `tools/stamp.mjs` scrie în `sw.js` amprenta fiecăruia, iar ce e deja pe dispozitiv cu aceeași amprentă se copiază. Apoi așteaptă numai imaginile copertei (`FIRST` din `js/pictures.js`, sub 1 MB), iar restul vin pe urmă, în fundal, în ordinea în care e probabil să fie nevoie de ele. Fiecare ecran își așteaptă imaginile lui. Dacă versiunea nouă apare mai târziu, lângă numărul versiunii de pe copertă e butonul „Actualizează”.
- 320 × 568 până la 2560 × 1080, în picioare și pe lat. Atingere, mouse sau tastatură. Fără comenzi pe ecran.
- **Din taste** (`js/keys.js`): săgețile merg din aproape în aproape, iar la masă numai printre cărțile care se pot da; Enter dă cartea, cifrele licitează sau aleg a câta carte, prima literă apasă butonul, S cere sfat, U arată ultima mână, M oprește sunetul, F deschide pe tot ecranul, ? arată lista. Lista e și în Cum se joacă și în pauză, unde e mouse.
- Butonul Înapoi merge câte un pas în aplicație și nu te scoate din joc.
- Partida se salvează după fiecare carte. Pauză când pagina e ascunsă.
- Fiecare partidă are un seed, afișat la Pauză, ca o problemă să poată fi reprodusă.
- Fără conturi, server sau urmărire.

```
index.html  style.css  sw.js  manifest.webmanifest
js/
  main.js        ecranele și dialogurile
  play.js        mersul unei partide: rândul, ritmul, cine ce spune
  deck.js  random.js  settings.js  speech.js  navigation.js  audio.js  ...
  games/         regulile: cruce.js, septic.js, saizecisase.js, apoi american.js, douazecisiunu.js, minti.js, popa.js
  kinds/         ce arată și ce spune masa la fiecare joc; kinds.js le ține pe toate
  ai/            characters.js și câte un fișier pentru fiecare joc
  pachet.js      pachetul de răsfoit; ui/pack.js cum arată
  franceze.js    celălalt pachet: pozele și cuvintele lui
  hindsight.js   ce vede Hans după rundă; hans.js la 21, la Minți! și la sfârșit; habits.js cum joci tu; lesson.js prima rundă; locks.js încuietorile (data/locks.js)
  ui/table.js    masa; ui/props.js ce mai e pe ea; ui/room.js camera cu lada
  daily.js  holidays.js  raboj.js  share.js
  text/ro.js     toate textele
images/  icons/  fonts/  tests/  tools/  art/
```

**Fiecare joc oferă același lucru:** `create(options, seed)`, `legalMoves(state, seat)`, `apply(state, move)`, `view(state, seat)`, `result(state)`. Calculatorul primește doar `view`, niciodată `state`, iar un test verifică asta.

**Teste**

Testele de browser rulează mai multe odată, iar în GitHub Actions pe trei mașini. Nu așteaptă animațiile, le duc la capăt. Verifică și că nimic de pe masă nu acoperă scorul, cărțile arătate sau obiectele de lângă mână. Simulările dintre niveluri (`tests/balance/`) rulează numai când s-a schimbat felul în care se joacă.

- 1000 de partide la întâmplare pentru fiecare joc: se termină, nu dispare nicio carte, nu apare nicio mutare ilegală.
- Cruce: 120 de puncte pe rundă fără anunțuri, scorul la licitație reușită și ratată, toate opțiunile casei.
- Popa prostu': exact 17 cărți, un singur Popa, regulile de bătut date cu timpi ficși, fără ceas real.
- `view` nu conține cărțile altora.
- Nivelul Greu câștigă mai mult decât Ușor, pe 500 de partide.
- Partide începute în versiuni vechi (`tests/saved.json`) se termină cu regulile de acum.
- Diacritice corecte, cu virgulă, și nicio replică goală.
- În browser: o partidă întreagă doar prin atingere, în picioare și pe lat, la 320 px.

## 11. Mai târziu, dacă place

Toate cele șapte jocuri, harta și târgul sunt gata. Jocul între mai mulți oameni, de la distanță sau pe același ecran, nu este planificat.

## 12. De încercat și de confirmat

Flavius a confirmat specificația pe 25 decembrie 2026. Rămân de văzut la joc:

1. Regulile implicite de la Cruce: 6 cărți înainte de licitație, licitație până la 4, partida până la 11.
2. Dacă la Cruce anunțul se face doar când începi mâna.
3. Dacă la Șeptic american mai contau și alte cărți în afară de șeptar.
4. Minți!: dacă seamănă destul cu jocul din amintire.
5. Douăzeci și unu: după câte ture trece banca și cât plătește focul.
6. Popa prostu': dacă așa se juca, sau se trăgea din mâna vecinului și se făceau perechi.
7. Cum sună pe telefon cărțile, pumnul în masă și muzica.
8. Replicile, citite de oameni din fiecare zonă.

## Surse pentru reguli

- Cruce: [dam-o-cruce.ro](https://dam-o-cruce.ro/reguli), [joci-cruce.ro](https://joci-cruce.ro/en/regulament), [cazinouri.info](https://www.cazinouri.info/blog/cum-se-joaca-cruce.php)
- Jocuri din România și numele cărților: [pagat.com](https://www.pagat.com/national/romania.html)
- Șeptic: [Wikipedia, Sedma](https://en.wikipedia.org/wiki/Sedma)
- Șaizeci și șase: [Wikipedia, Sixty-six](https://en.wikipedia.org/wiki/Sixty-six_(card_game))
- Modelul cărților: [International Playing-Card Society](https://i-p-c-s.org/pattern/tell-4.html)
