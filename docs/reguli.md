# Jocurile și personajele

Parte din [specificație](../SPEC.md).

## Pachetul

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

## Jocurile

Toate regulile stau în module fără ecran, ceas sau `Math.random()`. Hazardul vine dintr-un generator cu seed.

### Cruce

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
| La iber: musai să bați, dacă poți | da | nu |
| Anunțul | când începi mâna | la prima carte din perechea jucată |
| Avans de 2 puncte la final | nu | da |

Valorile implicite sunt **[de confirmat]** cu cineva care joacă des.

### Șeptic

32 de cărți, câte 4 în mână, în doi sau în patru pe echipe.

- Primul dă orice carte. Mâna o ia ultimul care a dat o carte de aceeași valoare sau un șeptar. Culoarea nu contează.
- După ce au dat toți, cel care a început poate continua cu o carte de aceeași valoare sau cu un șeptar, ori se oprește. Poate continua numai cât mâna e la adversari; altfel mâna se încheie singură.
- La sfârșitul mâinii se completează până la 4 cărți, începând cu câștigătorul, cât mai sunt în pachet.
- Așii și zecile fac câte un punct: 8 în total. 4 la 4 este egal.
- O partidă înseamnă 3 runde câștigate, sau 1 ori 5 la alegere.
- **În trei:** 30 de cărți, fără optarii de verde și de dubă, iar ceilalți doi taie ca șeptarii. Joacă fiecare pentru el, iar runda o ia cine are singur cele mai multe din cele opt.

### Șaizeci și șase

În doi, 24 de cărți, câte 6 în mână. Următoarea carte se întoarce și arată tromful.

- Cât mai sunt cărți în pachet nu ești obligat să dai la culoare. După fiecare mână trag amândoi, întâi câștigătorul.
- Nouarul de tromf se poate schimba cu tromful întors, când ești la rând și ai câștigat cel puțin o mână.
- Pătrar și treiar de aceeași culoare: 20, sau 40 la tromf, când începi mâna. Se socotesc de la prima mână luată.
- Poți închide pachetul când ești la rând. Din acel moment, sau când se termină pachetul, trebuie să dai la culoare și să bați dacă poți, altfel dai tromf.
- Se joacă în doi, în trei (fiecare pentru el, cu 6 cărți și 6 în pachet) sau în patru, pe echipe. În patru se împart toate cărțile, ultima, a celui care împarte, arată tromful, nu se schimbă și nu se închide nimic, iar culoarea e mereu obligatorie. În trei, dacă cel care a închis nu ajunge la 66, iau puncte amândoi ceilalți.
- Runda se încheie singură când cineva ajunge la 66. Dacă nu ajunge nimeni, ultima mână aduce 10 puncte și câștigă cine are mai mult.
- Câștigi 1 punct de joc, 2 dacă adversarul are sub 33, 3 dacă n-a luat nicio mână. Dacă ai închis și n-ai ajuns la 66, adversarul ia 2, sau 3 dacă nu avea nicio mână la închidere.
- Se joacă până la 7.

### Șeptic american

Doi până la patru jucători, 32 de cărți, câte 5 în mână.

- Dai o carte de aceeași culoare sau valoare cu cea de sus.
- Șeptarul merge oricând și alegi tu culoarea care urmează. Alegerea se face din patru plăcuțe cu semnul mare și cu câte cărți ai din fiecare culoare.
- Dacă nu poți da, tragi până găsești una care se potrivește. Pe aceea o poți da imediat.
- Când se termină pachetul, se amestecă toate cărțile jucate, în afară de cea de sus.
- La ultima carte personajul strigă. Pentru jucător anunțul e automat, dacă nu e pornită regula casei „Zici singur «ultima»”: atunci se zice înainte de a da penultima carte, iar cine uită trage una. Uită uneori și personajele. Altă regulă a casei, „Dai mai multe deodată”: cărțile de același fel se pot da pe toate în aceeași tură; culoarea e a ultimei, fiecare doiar adaugă două cărți, fiecare as mai ține pe cineva o tură.
- Regulă a casei, oprită din start: „Jucați până la ultimul”, în trei sau patru. Cine scapă de cărți iese, iar ceilalți continuă. Primul ia boabele ca de obicei, câte cărți aveau ceilalți în clipa aceea, iar următorii câte un bob pentru fiecare om rămas după ei: în patru, 2 și 1. Ultima carte își face efectul ca oricare alta. După ce ieși, ceilalți joacă de două ori mai repede. „Vezi rezultatul” termină runda pe loc; atunci se gândesc mai puțin, ca telefonul să nu stea.
- Cine termină primul primește câte un punct pentru fiecare carte rămasă la ceilalți. Se joacă până la 15, sau 10 ori 30.

**Regulile casei:** tragi până poți da (implicit da). La as, următorul stă o tură (implicit da); în doi vine tot rândul tău, deci acoperi asul. Doiarul dă două cărți următorului (implicit da); dacă răspunde cu alt doiar, cel de după ia patru, apoi șase.

### Douăzeci și unu

Unul ține banca, ceilalți joacă fiecare cu ea. 32 de cărți.

- Valori: as 11, zece 10, nouar 9, optar 8, șeptar 7, pătrar 4, treiar 3, doiar 2. Asul e mereu 11.
- Pui 1 până la 5 boabe, primești două cărți, apoi ceri sau stai.
- Peste 21 pierzi. Doi ași din prima fac 22, dar sunt „foc”: singura excepție de la regula asta. Focul câștigă pe loc, bate și 21 și se plătește dublu. Dacă îl are banca, îi bate pe toți, chiar și alt foc, și ia miza simplă. Doi ași strânși din mai multe cărți nu sunt foc. **[de confirmat]**
- La bancă se vede numai prima carte. Când o ține calculatorul trage până la 17; când o ții tu, hotărăști singur. La egalitate câștigă banca.
- Banca trece la următorul după 2 ture, sau 1 ori 3 la alegere.
- Toți încep cu 20 de boabe. Cine rămâne fără primește 10 de la gazdă, o singură dată pe partidă.
- Partida se termină după ce a ținut fiecare banca o dată.

### Minți!

Joc propriu, pornit de la „iei o carte, spui ce ai luat, poți să minți”. Doi până la patru jucători, 32 de cărți, câte 20 de boabe și o grămadă comună. **[de confirmat]**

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

### Popa prostu'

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

## Personajele

| Id | Nume | De unde | Fire | Joc |
|---|---|---|---|---|
| `florea` | Florea | Crișana | gălăgios, vesel | licitează mult, blufează des |
| `vasile` | badea Vasile | Ardealul de mijloc | molcom, bun la suflet | sigur, rar riscă |
| `patru` | uica Pătru | Banat | mândru | ține la licitație, riscă pentru scor mare |
| `ileana` | Ileana | Maramureș și Sătmar | ageră | ține minte cărțile jucate |
| `hans` | Hans, dascălul | Sudul Ardealului | exact | numără punctele, joacă la procent |
| `aron` | Áron bácsi | Secuime | tăcut, sec | răbdător, lovește la final |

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
- O decizie ia cel mult 150 ms pe un telefon obișnuit. Pauza de „gândire” vizibilă este de 500 până la 1200 ms.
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
- Cel puțin 4 replici de personaj pentru fiecare moment.

Replicile de pornire, de citit de câte un om din fiecare zonă **[de confirmat]**:

| | Începe | Te grăbește | Pierde | Câștigă |
|---|---|---|---|---|
| Florea | No, servus! Dă cărțile, că nu stăm pân' mâne. | Amu, ori dai, ori merem acasă? | Tulai, Doamne, că rău mi-o mărs! | No, bugăt pe amu! |
| badea Vasile | No, apăi, să fie într-un ceas bun. | Nu-i bai, cugetă liniștit. | D-apăi, așa-i la cărți. | No, că s-o nimerit. |
| uica Pătru | Hai, măi, să vezi cum să joacă la noi. | Șe fași, măi, le numeri? | Lasă, că vine ea și a mea. | Tot Banatu-i fruncea! |
| Ileana | No, hai, că-s gata de mult. | Mă, da' mult te mai gândești! | Bine, mă. Țin minte. | Ți-am știut cărțile, mă. |
| Hans | Bun. Începem la timp. | Avem tot timpul. Dar nu chiar tot. | Am greșit cu două puncte. | Ordnung. Așa am socotit și eu. |
| Áron | Hát... să jucăm. | ... | Hm. | Ai pierdut. |

## Surse pentru reguli

- Cruce: [dam-o-cruce.ro](https://dam-o-cruce.ro/reguli), [joci-cruce.ro](https://joci-cruce.ro/en/regulament), [cazinouri.info](https://www.cazinouri.info/blog/cum-se-joaca-cruce.php)
- Jocuri din România și numele cărților: [pagat.com](https://www.pagat.com/national/romania.html)
- Șeptic: [Wikipedia, Sedma](https://en.wikipedia.org/wiki/Sedma)
- Șaizeci și șase: [Wikipedia, Sixty-six](https://en.wikipedia.org/wiki/Sixty-six_(card_game))
- Modelul cărților: [International Playing-Card Society](https://i-p-c-s.org/pattern/tell-4.html)
