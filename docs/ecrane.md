# Ecranele, masa și harta

Parte din [specificație](../SPEC.md).

## Ecranele

1. **Coperta:** Florea, Ileana, badea Vasile și Hans la masă, aceiași în picioare și pe lat, titlul în stânga sus, „No, dă!” și cel mult încă trei butoane mari. „Instalează” stă jos, lângă „Despre”. Flacăra lămpii tremură. În picioare se vede și un geam, cu anotimpul de afară: fulgi, petale, licurici sau ploaie (`css/cover.css`). Pe lat nu e niciun geam, fiindcă acolo stau titlul și butoanele.
2. **Prima dată:** „De unde ești?”, cu cele șase locuri și „De altundeva”. Sub hartă, fiecare loc are un rând cu ce cuprinde (Bihor, Arad, Zarand, Șimleu), care se poate și atinge. Stabilește primul adversar și verso-ul. Apoi „Cum îți plac cărțile?”: pachetul și semnele din colțuri, amândouă cu ceva ales deja, deci se poate trece cu „No, dă!”. Altceva nu se întreabă la început. Toate se schimbă în Setări.
3. **Lada:** meniul. Șase sertare, câte un joc, iar pentru Popa prostu' un scăunel cu trei picioare, cu cărțile întinse și Popa deasupra, și cu numele pe o plăcuță ca la sertare. Pe telefonul în picioare stă în fața lăzii, altfel lângă ea. Ușa din colț duce înapoi la copertă. Jos: Harta, Recorduri, Cum se joacă, Setări; pe telefonul culcat stau în dreapta, una sub alta, ca să încapă și ce e pe ladă. Sertarul unui joc neterminat e lăsat întredeschis, cu cărțile în el. La Popa prostu', cărțile rămân împrăștiate pe scăunel.
4. **Înainte de joc:** adversarii, nivelul, regulile casei. Pe telefonul în picioare, ce ai ales ultima dată stă pe un singur rând („Florea · patru, pe echipe · Mediu · până la 11”), iar restul se deschide la atingere. Fiecare regulă are o icoană și un rând care o explică; da sau nu se alege cu ghinda, ca în Setări. Lângă titlu scrie câte sunt schimbate, iar un buton le pune ca la început. Ultima alegere rămâne, deci se pornește dintr-o atingere.
5. **Masa.** Cine a mai jucat un joc are pe sertarul lui un buton care pornește direct, cu ultimele alegeri.
6. **Rezultatul:** scorul, o replică, „Încă una” și „La ladă”.
7. **Harta**, o fereastră peste ladă: o hartă veche a celor șase regiuni, cu tuș și acuarelă, după hotarele regiunilor vechi, nu ale județelor (`tools/make_map.py`, din `art/harta/map.json` și `art/harta/hotare.json`): Aradul e tăiat pe Mureș, Orșova e în Banat, Zarandul la Crișana, Sătmarul e lângă Maramureș, Tășnadul și vestul Sălajului la Crișana, Lăpușul în Ardeal, estul Mureșului la Secuime. Orașele din `TOWNS` opresc scriptul dacă ajung în altă parte. Sub hartă scrie că hotarele sunt orientative. **Se vede că sunt parte din România:** linia groasă e granița țării, iar restul țării continuă spre sud și est, din ce în ce mai șters, numai cu hotarele vechi: granița Bucovinei, Milcovul și Oltul. Sus stau două rânduri la fel de late: întâi „România”, apoi, cu roșu, „Transilvania”, în înțelesul larg, pentru toate regiunile colorate. În stânga lor, țara întreagă e pictată pe blidul cu ștergar din semnul jocului, cu trei cercuri, albastru, galben și roșu, pe margine și un fir tricolor pe pânză: regiunile sunt colorate, iar un contur verde arată bucata care se vede mai jos. Moldova e scrisă de-a lungul Carpaților. Bucovina, Moldova, Muntenia și Oltenia sunt scrise mic, cu aceleași litere ca restul hărții, fără culoare și fără portret, ca să nu pară locuri de câștigat; Dobrogea rămâne în afara foii. Pe fiecare regiune stă portretul gazdei, cu trei boabe care se umplu pe măsură ce câștigi. Regiunile câștigate au culoarea mai puternică. Aceeași hartă, cu peisajele, întreabă la început „De unde ești?”. Cum se împart județele e doar o alegere pentru joc.
8. **Cum se joacă:** pentru fiecare joc, scurt, cu cărți desenate. Prima partidă de Cruce are indicii pe masă.
9. Pe telefonul culcat, filele ferestrelor de citit stau în stânga, iar butonul de închis e un X în colțul din dreapta, pe rândul titlului; la fel pe hartă și înainte de joc, unde celelalte butoane stau lângă el. Ferestrele de citit (Setări, Cum se joacă, Despre, Recorduri, Răbojul, Locuri și oameni, lexiconul, un loc de pe hartă) au mereu înălțimea ecranului, ca filele să nu sară. Mai mult de trei file merg în lateral. Întrebările scurte rămân mici. Setări (pe trei file de hârtie, care rămân sus când derulezi, ca și în lexicon: La masă, împărțită în Cum joci, Ajutor și Reguli, apoi Înfățișare, Sunet și vorbă; cât de vechi arată cărțile, adică noi, purtate (așa pornește) sau vechi, se alege după imagine; da sau nu se alege cu o ghindă care alunecă într-un canal, iar locurile și versourile după imagine), Recorduri, Răbojul, Despre, Pauză, Eroare.
10. **Partida zilei**, de pe copertă: același joc, aceiași oameni și aceleași cărți pentru toți, după dată. Pachetul nu se taie, altfel cărțile ar diferi. Fără Popa prostu', care ține de reflexe. Se socotește prima partidă terminată, iar rezultatul se poate trimite cu un link (`?zi=2026-12-26`) care deschide aceeași partidă. O zi mai veche se joacă doar de plăcere.
11. **Locuri și oameni**, din Hartă și din Despre: un mic muzeu. Câteva rânduri despre regiune, apoi alegi un loc și vezi obiceiul, graiul, portul, bucatele și un obiect, apoi **„țările” de aici** (`region.lands`), fiecare cu un singur lucru, cel mai al ei, și cine mai trăiește acolo. La Hans, portul, bucatele și obiectul sunt ale românilor din Mărginime, Bran și Sibiel, iar **moștenirea săsească** are partea ei. Se spun lucrurile bune: fără războaie, deportări sau alte nenorociri. File sus: Împreună (regiunea și povestea cărților), cele șase locuri și Peste an, **calendarul satului** cu 14 sărbători și munci, cea de acum prima. Scurt și pe margine, că jocul e lucrul principal.
    **De știut**, din Despre: că jocul e făcut din pasiune, că nu încurajează pariurile, păcănelele sau jocurile de noroc pe bani, nici consumul de alcool în exces, că poate avea greșeli și lipsuri, că nu susține idei separatiste sau iredentiste, că vrea să arate conviețuirea celor de aici și că nu vrea să jignească pe nimeni: Áron și Hans vorbesc maghiara și germana standard, nu graiurile locului, fiindcă sunt mai ușor de recunoscut. Cu un buton spre GitHub pentru cine găsește o greșeală.
12. **Vorbe de pe la noi**, din Hartă, Cum se joacă, Despre și Locuri și oameni: lexiconul, pe trei file (de la masă, de la cărți, din sat). Înțelesurile se văd toate de la început. Când cineva zice o vorbă la masă, umbra lui devine portret și se trece replica. Originea se scrie numai unde se știe. La douăzeci de vorbe auzite, o crestătură pe răboj.
13. **Mai multe file la un loc:** Recorduri, Răbojul, Cum joci tu și Albumul stau în aceeași fereastră. La fel Harta, Locuri și Vorbe, de oriunde le-ai deschide; numai în timpul jocului vorbele stau singure. Ce e înăuntrul unei file se alege dintr-un rând de cuvinte subliniate, care merge în lateral și are o săgeată unde mai e ceva. Șezătoarea se găsește la Partida zilei.
14. **O partidă trimisă** (`js/sent.js`): din pauză și de la sfârșit, un link (`?joc=...`) duce oamenii, regulile, cărțile și cum s-a tăiat pachetul la fiecare rundă. Are locul ei de salvat și nu se trece la recorduri. O regulă nouă a casei se pune la sfârșitul listei `OPTIONS` a jocului, cu felul în care se juca până atunci ca primă valoare: așa se deschid și linkurile de dinainte.
15. **Ce e nou:** un buton pe copertă după o versiune mare, până e citit. Rămâne în Despre.
16. **Cât de mare e scrisul:** trei mărimi, din Setări > Înfățișare. Hârtiile cresc mai mult decât masa.
17. După 25 de partide fără salvare în fișier, jocul amintește o dată că totul stă doar pe dispozitiv.

### Pe ecran mare

De la 1200 px lățime și 640 px înălțime, în `css/wide.css`:

- Portretele sunt mai mari, iar fiecare își ține cărțile în mână, în evantai, câte mai are. La Minți! și la Douăzeci și unu cărțile arătate rămân pe masă.
- Mâna jucată e mai răsfirată. Fiecare tabără are grămada ei, cu numărul mâinilor luate; atinsă, arată ultima mână.
- Scorul stă pe o tăbliță, cu rundele dinainte tăiate cu creta.
- La Minți! felurile stau pe un singur rând, cu câte mai pot fi din fiecare.
- Setările, Cum se joacă și Recordurile au filele în stânga. Harta are alături locul ales, Locuri se citește pe două pagini, iar rezultatul rundei are mâinile lângă scor.
- Ultima mână vine și din două clicuri pe masă sau din rotiță. Vorbele subliniate, tromful și licitația se explică la trecerea cu mouse-ul.

### Răbojul

Patruzeci de crestături pentru isprăvi, în `js/raboj.js`: momente din fiecare joc, partide câștigate în feluri aparte, partida zilei, lucruri găsite prin cameră și două pentru citit: toate cele șase regiuni și povestea cărților, amândouă până la ultimul rând, unde se stă o clipă. **Fiecare se poate face pe telefon, pe tabletă și pe calculator:** niciuna nu cere ceva ce se vede doar pe unele ecrane (blidele de pe perete, pâinea, cana cu vin și lampa de pe masă). „Oala de lut” a luat locul melodiei de pe blide, iar cine o avea pe aceea o păstrează. Patru sunt ascunse până vin (pisica hoață, ursul, boabele de sub blid și partida terminată după miezul nopții), iar în locul lor scrie câte un indiciu. Nu dau niciun avantaj. Deasupra listei stau bețele de răboj (`js/ui/stick.js`), câte zece crestături pe fiecare, iar la sfârșitul partidei cea nouă se taie pe băț cu cuțitul.

### Sfârșitul partidei

Câștigul și pierderea arată altfel. Câștigată: două ramuri de stejar lângă titlu, boabe care cad și portretele celor bucuroși care tresar, plus patru măsuri cântate pe instrumentul celui ales la masă. Pierdută: aceeași foaie, cu lumina mai mică. Scorul mai mare e roșu, oricine l-ar avea.

- **Drumul tău** (`js/flow/ahead.js`): un singur rând cu ce e mai aproape: locul celui de la masă, târgul, alt loc început, partida zilei, încuietorile sau răbojul. Nimic nu se pierde dacă nu-l urmezi.
- **Revanșa:** aceiași oameni, pe aceleași locuri și cu aceleași reguli, iar unul dintre ei ține minte cum a fost adineauri. „Încă una” rămâne când la masă sunt mai mult de doi, fiindcă aduce alți oameni.

### Provocarea gazdei și albumul

- **Provocarea gazdei** (`js/challenge.js`), la Partida zilei: una pe săptămână, aceeași pentru toți, schimbată lunea: ceva de făcut la un joc cu unul dintre cei șase la masă. Nu dă premii, iar una sărită nu se pierde de undeva. Lista ei și ordinea nu se schimbă la mijloc de săptămână.
- **Albumul** (`js/album.js`), a patra filă din Recorduri: cel mult 20 de runde de Cruce, Șeptic sau 66, puse de jucător din „Cum a fost runda” și revăzute mână cu mână. Stau pe dispozitiv și în fișierul salvat.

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
- **Povestea:** patru scene, de la atelierul din Pesta până la masa din sat. Ce nu se știe sigur se spune că nu se știe. Imaginile sunt în `art/pachet`, prelucrate cu `tools/images/deck.py`.

### Cărțile franțuzești

În Setări → Înfățișare, „Cu ce cărți joci”: cele ardelenești (implicit) sau cele franțuzești, care în restul țării sunt mai obișnuite. Regulile, punctele, partidele salvate și linkurile rămân aceleași, fiindcă pe dinăuntru cartea își păstrează numele (`js/franceze.js`).

- **Semnele:** ghindă – treflă, verde – pică, roșu – cupă, dubă – caro. **Figurile:** pătrar – popă (K), treiar – damă (Q), doiar – valet (J). La Popa prostu' K se cheamă „rege”, iar Popa rămâne craiul pe măgar. La Șeptic american valetul e cel care dă două cărți.
- **Desenele** sunt ale noastre, cu oameni de pe la noi: treflă pădurea, pică stâna, cupă nunta, caro târgul. Se fac cu `tools/images/french.py` din `art/franceze`; literele, numerele, așii și chenarul sunt compuse din cod.
- **Textele** nu sunt scrise de două ori: frazele în care e vorba de cărți trec prin înlocuirile din `js/franceze.js`, cu acordul la feminin pentru damă. Un test verifică să nu rămână niciun cuvânt din celălalt pachet. Lexiconul, poveștile și „Povestea” pachetului rămân cu cele ardelenești.

### Încuietori

60 de sfârșituri de rundă la Cruce, cu 3, 4 sau 5 cărți și toate pe față: iei toate mâinile, ultima mână sau un număr de puncte. Ceilalți doi răspund mereu cel mai bine pentru ei (`js/locks.js`). Prima alegere adevărată are o singură carte bună, care nu e cea la îndemână. Pe lângă ele sunt câte 24 la Șeptic, în patru, unde cine a început mâna poate da mai departe, și la 66, în doi, cu pachetul gata, perechi și zece puncte la ultima mână. Se fac cu `tools/make_locks.mjs`, care le lasă cum sunt pe cele vechi, fiindcă ce s-a deschis se ține minte după numărul lor (`js/lockset.js`), iar un test le deschide pe toate. Cele deschise cu ajutor nu se numără.

### Poveștile gazdelor

Când câștigi locul cuiva de pe hartă, îți spune o întâmplare de la el din sat. Sunt născocite de noi, iar ecranul o spune.
- **Ținerea de minte:** cine a jucat contra ta în altă zi poate începe cu o vorbă despre cum a fost atunci.

### Lucruri uitate prin jur

- **Pe masă**, privită de sus, sunt numai lucruri desenate de sus, așezate lângă mână, niciodată sub cărți: o tavă cu pălincă și gustarea adusă de unul dintre cei de la masă, alta la fiecare partidă: slănină Florea, brânză badea Vasile, roșii uica Pătru, murături Ileana, nuci și prune Hans, sare cu ardei iute Áron. Pe ecranele late mai sunt pâinea, o cană cu vin și lampa. Pe tavă e și o cănuță cu vin, deci vinul se vede și pe telefon. Dacă atingi tava, se ciocnește, cineva zice „noroc” pe limba lui, iar paharele și sticla se golesc în trei rânduri. Gustarea și pâinea se mănâncă pe rând, din câteva atingeri, cana se bea, iar lampa se dă mai mic. Rar, la o împărțire nouă, o lăbuță fură slănina, brânza sau cozonacul. La un pumn în masă tremură toate.
- **Pe margini**, văzute din față: la Pauză și la sfârșitul rundei, colțul ferestrei poartă pălăria cuiva de la masă: de paie a lui badea Vasile, neagră a lui Áron. Pisica stă pe Recorduri, cu coada peste margine, tăblița pe indicii, sticla cu pahare pe o partidă câștigată, cu cana pe una pierdută, iar după un târg terminat atârnă un ștergar.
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
- **Scândura și bula:** ce spune jocul (crestături, sărbători, vorbele din odaie, sfatul din spate) vine pe o singură scândură, sus (`js/ui/notice.js`), care se închide la atingere. Răspunsul la o atingere apare imediat, restul își așteaptă rândul. În picioare, la masă, scândura vine sub scor și tromf, iar la sfârșit de jos. Ce zice cineva de la masă stă în bula albă de lângă portret; a celui din față, pe telefonul în picioare, stă sub el, ca să i se vadă numele și cărțile.
- **Cum își zic:** la început și când cineva ia o carte bună, oamenii de la masă își vorbesc uneori pe nume, fiecare după cum se cuvine (`address` din texte, `toThem` din `js/tongue.js`): Ileana zice „Áron bácsi”, badea Vasile „domnu' dascăl”, Hans „domnule Vasile”. Numai cei în vârstă au titlu și în nume.
- **La „Minți!”** cartea se întoarce de pe spate pe față, și abia apoi se spune cine a avut dreptate.
- **Ultima carte a rundei**, dacă e pierdută și nu face nimic, vine uneori cu spatele în sus și se întoarce pe față după o clipă.
- **Boabele** la 21 și la Minți! stau în grămezi care cresc și trec de la unul la altul (`trade` din `js/ui/table/count.js`). **Tromful**, când se află, apare mare în mijloc și apoi merge la locul lui, la Cruce și la 66.
- În mână, cărțile se suprapun în evantai, cu tromful la un capăt după ce se știe. O carte trasă în lateral își schimbă locul până la runda următoare, iar rotița sau două degete strâng evantaiul. Cele care nu se pot juca sunt mai stinse, cu explicație la atingere: „Trebuie să dai verde”.
- O atingere dă cartea. Din Setări se poate cere ca prima atingere doar să o ridice, iar a doua să o joace.
- Cine a dat primul are lângă portret semnul culorii cerute (la Șeptic, valoarea), până se ia mâna. Când ești la rând scrie și în cuvinte: „badea Vasile cere verde” sau „N-ai verde, tai cu tromf”.
- **Trântești tu cartea:** opțiune, oprită implicit. Cartea se aruncă în sus cu degetul; aruncată repede, bubuie masa. Atingerea merge în continuare. Cade unde ai aruncat-o, iar prea tare răstoarnă un pahar. După trei partide jocul spune o dată că opțiunea există.
- O atingere pe masă, sau mâna trasă spre tine, trece mai repede peste o mână strânsă.
- Când te gândești mult, cineva bate darabana pe masă. Áron nu.
- La Cruce și Șeptic în patru, partenerul are semnul „cu tine”.
- Butoanele de la masă au câte o mână desenată deasupra cuvântului (`images/maini/`, din `art/masa/hands.jpg`).
- **Duci tot (Cruce):** când ești la rând să începi și nimeni nu mai poate lua vreo mână, poți da toate cărțile rămase deodată. Se judecă numai după cărțile văzute de toți, ca butonul să nu dea nimic de gol. Personajele fac la fel. Apoi fiecare, pe rând, își întinde toate cărțile în fața lui, ca să se vadă ce avea; o atingere le arată pe toate, încă una le strânge.
- **Punctele rundei** se văd sub scor pe Ușor și Mediu. Pe Greu sunt ascunse, ca la o masă adevărată, dacă nu le pornește jucătorul din Setări.
- **Cum a fost runda:** la rezultat, un buton arată toate mâinile pe rând, cu cine a luat, câte puncte și scorul de după. Deasupra lor, o tăbliță cu punctele strânse mână cu mână și linia până la care trebuie ajuns (la Cruce cât s-a zis, la 66 chiar 66). În timpul rundei se poate vedea numai ultima mână, ca să nu se trișeze.
- **Cum a mers jocul:** la sfârșitul partidei, aceeași tăbliță (`js/ui/slate.js`) arată cu creta scorul de la o rundă la alta, câte o linie de fiecare, cu ținta partidei și cu locul unde câștigătorul a trecut în față. Fiecare rundă are un punct de cretă, iar unde sunt numai două linii și scorul scris lângă el, câte încap: întâi cel mai jos și cel mai sus, apoi întoarcerile, și numai unde s-a schimbat ceva. Sub zero tăblița bate în roșu. Dedesubt scrie de la ce minus s-a revenit sau în ce rundă s-a pierdut cel mai mult. Un deget sau săgețile merg de-a lungul ei. La Minți! merge carte cu carte, la 21 tură cu tură. Popa prostu' n-are, fiindcă acolo sunt numai litere. Drumul scorului se ține împreună cu partida (`js/path.js`); una începută înainte de 1.32 n-are, și nici una de o singură rundă.
- Tromful, licitația și scorul se văd tot timpul. Scorul, tromful și butonul de pauză (o clepsidră) sunt scânduri de nuc.
- Deasupra mâinii fiecare are locul lui: la stânga semnul că împarți, la mijloc ce ai de făcut, la dreapta coțofenele. Pe ecranele late, ele stau chiar lângă cărți. O replică nu acoperă cărțile arătate, boabele sau scorul.
- Cărțile care nu se pot da sunt mai palide și puțin mai jos, dar ușor de citit.
- **Mărimea** crește cu ecranul: cărțile, portretele și masa după înălțime, iar scândurile și hârtiile din treaptă în treaptă (`--z` și `--zp` în `css/base.css`). Pe ecranele foarte late, oamenii rămân aproape de mijloc.
- **Lumina** e cea de la ora de acum, după anotimp (`js/light.js`): dimineața rece, ziua albă, spre seară caldă, noaptea închisă la margini. Umbrele cad dinspre lampă unde e una pe masă și dinspre lumina de sus în rest.
- **Pe tot ecranul** (`js/whole.js`): jocul instalat pe Android se deschide așa din manifest. În browser se pornește de pe butonul de lângă titlu sau din Setări > Înfățișare și revine la prima atingere din fiecare vizită. Ceasul și bateria le arată jocul, sus; bateria numai unde o spune browserul (Chrome). Pe iPhone nu se poate, iar bara lui rămâne.
- **Lumina** (`js/lamp.js`, Setări > Înfățișare) e una pentru tot jocul: „Ca afară” (la început, după oră), „Lampa aprinsă” și „Lampa stinsă”, care ține loc de temă închisă. Lampa de pe masă și cea din cameră schimbă același lucru, iar alegerea se păstrează. Aprinsă din nou, e ca înainte să fie stinsă. Cu lampa, la masă cărțile rămân luminate, iar lemnul, mâncarea și ceilalți intră în umbră. În rest cade un văl peste toată pagina, deci scrisul rămâne la fel de clar pe hârtia lui.
- Masa verticală pe ecrane înalte, cea orizontală pe ecrane late. Ștergarul rămâne vizibil la orice proporție.
- Lampa, văzută de sus, are două desene, cu flacără și fără (`tools/images/lamp.py`), și stă doar unde e loc, cu o pâlpâire lentă, oprită la „mișcare redusă”.
- Viteza: Tihnit, Normal, Iute.

## Harta și târgul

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
