# Limbi, cod și teste

Parte din [specificație](../SPEC.md).

## Limbi

Româna și engleza, cu tot jocul în amândouă (din 3.0.0). Meniurile și regulile sunt în limbă obișnuită, iar graiul apare numai în replici. Cum se alege limba și ce rămâne netradus scrie mai jos, la „Engleza”.

- Titlul rămâne **Ghindă**, iar subtitlul e **Card games from Transylvania and Banat**.
- Graiul **nu se traduce în dialect englezesc**. Replicile sunt în engleză simplă, cu gluma păstrată și cu câteva vorbe de-ale lor, explicate la o atingere. „Ca acasă” le lasă în original, cu traducerea dedesubt.
- Jocurile își păstrează numele, iar la „Cum se joacă” scrie ce înseamnă și cum se citesc.

| Română | Engleză |
|---|---|
| Ghindă, Verde, Roșu, Dubă | Acorns, Leaves, Hearts, Bells |
| As, Pătrar, Treiar, Doiar | Ace, King, Ober, Unter |
| Tromf | Trump |

## Tehnic

- HTML, CSS și module ES simple, fără framework și fără build. GitHub Pages, publicat prin GitHub Actions după teste.
- Pornit din proiectul de bază al skill-ului `responsive-webapp`. Codul și comentariile în engleză, textele în română.
- Versiunea se vede sub titlu, iar în Despre și luna ei (`APP_MONTH` din `js/version.js`, schimbată odată cu versiunea).
- **Butonul Înapoi** (`js/navigation.js`): pe Chrome din Android pagina îl aude direct (`CloseWatcher`), fără niciun pas adăugat în istoric. În rest se ține un pas în plus cât timp e la ce te întoarce. Pe ecranul de pornire Înapoi iese din joc.
- **O fereastră deschisă din alta stă peste ea.** Sunt trei locuri (`#beneath`, `#overlay`, `#parting`), care își schimbă numele între ele; nimic nu e mutat, ca să nu fie redesenat. Se țin cel mult două deodată. Cea de dedesubt rămâne aceeași și derulată unde era, dacă între timp nu s-a salvat nimic. La cartea următoare se schimbă doar cartea și ce scrie despre ea, nu toată foaia: una alunecă și se stinge, cealaltă vine după ea, sau o tragi cu degetul. Se mișcă și se sting doar straturi care rămân (`will-change`). O carte scoasă din pachet zboară de la locul ei și înapoi (`fly` din `js/ui/pack.js`).
- **Ferestrele se desenează o singură dată.** Fundalul întunecat, foaia și textul ei au fiecare stratul lor, care rămâne și după ce se oprește mișcarea; umbra foii e un `box-shadow`, nu un filtru, iar foaia urcă drept, fără rotire. Altfel Chrome pe Android refăcea toată foaia la sfârșitul animației și se vedea o clipă fundalul. Din același motiv, după o alegere foaia rămâne pe loc și se schimbă numai ce scrie pe ea (`rewrite` din `js/view.js`).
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
- De la 320 × 568 până la 3440 × 1440, în picioare și pe lat. Atingere, mouse sau tastatură. Fără comenzi pe ecran.
- **Din taste** (`js/keys.js`): săgețile merg din aproape în aproape, iar la masă numai printre cărțile care se pot da; Enter dă cartea, cifrele licitează sau aleg a câta carte, prima literă apasă butonul, S cere sfat, U arată ultima mână, M oprește sunetul, F deschide pe tot ecranul, ? arată lista. Lista e și în Cum se joacă și în pauză, unde e mouse.
- Butonul Înapoi merge câte un pas în aplicație și nu te scoate din joc.
- Partida se salvează după fiecare carte. Pauză când pagina e ascunsă.
- Fiecare partidă are un seed, afișat la Pauză, ca o problemă să poată fi reprodusă.
- Fără conturi, server sau urmărire.

```
index.html  sw.js  manifest.webmanifest
css/           pe ecrane, în ordinea din index.html, care contează
js/
  main.js        pornirea: pune ecranele și ferestrele la locul lor
  app.js         ce se întâmplă acum, pentru toți: ecranul, fereastra, partida
  view.js        desenează ecranul și ferestrele, și trece de la unul la altul
  screens/       ce arată fiecare ecran; dialogs/ la fel, pentru ferestre
  flow/          cum începe, merge și se termină o partidă; târgul și șezătoarea
  play.js        mersul la masă: rândul și ritmul; play/ împărțitul, mâna luată, vorbele, reflexele
  games/         regulile, fără ecran
  kinds/         tot ce are un joc al lui: ce arată masa, crestăturile, ținta; kinds.js le ține pe toate
  ai/            characters.js și câte un fișier pentru fiecare joc
  hindsight.js   ce vede Hans după rundă; hindsight/ ce știe la fiecare joc
  hans.js  habits.js  lesson.js  locks.js (data/locks.js)  pachet.js  franceze.js
  deck.js  random.js  settings.js  speech.js  navigation.js  audio.js  daily.js  raboj.js  ...
  ui/table.js    masa; ui/table/ mâna, ceilalți, mijlocul, scorul, butoanele
  ui/            props.js ce mai e pe masă; room.js camera cu lada; parts.js piesele mici; paper.js foile
  text/ro.js     toate textele
images/  icons/  fonts/  sounds/  tests/  tools/  art/
```

**Cine ce știe:** un modul din `screens/` sau `dialogs/` cere o desenare nouă din `view.js`, iar `view.js` nu știe de ele decât prin nume. Ce ține de un singur joc stă în fișierele lui din `games/`, `ai/` și `kinds/` (și `hindsight/`, dacă Hans îl judecă), nu în condiții prin restul codului. Importurile nu se închid în cerc, iar un test verifică.

**Fiecare joc oferă același lucru:** `create(options, seed)`, `legalMoves(state, seat)`, `apply(state, move)`, `view(state, seat)`. Cum s-a terminat se vede din stare: `phase`, `winner`, `score`. Calculatorul primește doar `view`, niciodată `state`, iar un test verifică asta.

**Teste**

Testele de browser rulează mai multe odată, iar în GitHub Actions pe trei mașini. Nu așteaptă animațiile, le duc la capăt. Verifică și că nimic de pe masă nu acoperă scorul, cărțile arătate sau obiectele de lângă mână. Simulările dintre niveluri (`tests/balance/`) rulează numai când s-a schimbat felul în care se joacă.

- 1000 de partide la întâmplare pentru fiecare joc: se termină, nu dispare nicio carte, nu apare nicio mutare ilegală.
- Cruce: 120 de puncte pe rundă fără anunțuri, scorul la licitație reușită și ratată, toate opțiunile casei.
- Popa prostu': exact 17 cărți, un singur Popa, regulile de bătut date cu timpi ficși, fără ceas real.
- `view` nu conține cărțile altora.
- Nivelul Greu câștigă mai mult decât Ușor la Cruce, Șeptic și 66, pe 60 de partide (24 la Cruce în doi și în trei).
- Partide începute în versiuni vechi (`tests/saved.json`) se termină cu regulile de acum.
- Diacritice corecte, cu virgulă, și nicio replică goală.
- În browser: o partidă întreagă doar prin atingere, în picioare și pe lat, la 320 px.
