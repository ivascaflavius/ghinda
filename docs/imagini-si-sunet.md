# Imagini, înfățișare și sunet

Parte din [specificație](../SPEC.md).

## Imaginile

Originalele se țin în `art/`, care nu se publică, pe teme: `cards`, `franceze`, `pachet`, `people`, `places`, `anotimpuri`, `masa`, `camera`, `coperta`, `harta`, `muzeu`, `targ`, `semne` și `font`. În rădăcină e doar `share.jpg`, fiindcă aceea se publică.

Versiunile pregătite stau în `images/` și `icons/`, în repo, deci jocul nu are nevoie de Python. Toate se refac din `art/` cu o singură comandă, în ordinea potrivită, fiindcă unele scripturi pornesc de la ce au făcut altele:

```bash
pip install -r tools/requirements.txt
python3 tools/make_images.py
```

- Pașii sunt în `tools/images/`: `cards`, `pictures`, `props`, `french`, `deck`, `patina`, `lamp`. Se pot rula și numai unii, de exemplu `make_images.py cards`.
- O imagine publicată nu-și schimbă numele fără motiv: cine are jocul instalat ar descărca-o din nou.
- Un test caută imaginile pe care nu le mai cere nimeni.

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
| `chest/sertar-1` până la `-6` | `art/camera/`: `dulap`, `drawers`, `placuta`, `sertare-oameni` | sertarele goale de pe lada crestată, cu desenele luate de pe sertarele vechi, cărțile noastre, oamenii de pe planșa lor și plăcuța |
| `things/cana*`, `sticla*`, `pahar-*`, `table/tava*`, `ulcior*`, `muraturi*`, `people/patru-*`, `maini/tine-*` | planșele pe magenta: `cana`, `cana-lada`, `sticla-pahar`, `tava`, `muraturi`, `patru`, `maini-evantai` | `off_magenta` scoate fondul, și prin sticlă |
| `chest/joc-1` până la `-6`, `joc-popa` | la fel | aceleași desene, mai mari, fără plăcuță: la târg, la șezătoare și la Cum se joacă, unde numele e scris lângă ele |
| `chest/capac`, `picioare`, `lemn` | `art/camera/dulap.jpg` | decupate |
| `places/<id>-mic`, `<id>-<anotimp>` | peisaje | mic pentru „De unde ești?” și hartă, iar în spatele mesei cel din anotimpul de azi; acestea se aduc la nevoie și rămân salvate |
| `afara/<cine>` | animale și căruțe | trec pe la fereastră, merg spre dreapta |
| `muzeu/*-hans`, `obiceiuri/hans` | `port-marginime`, `branza-in-coaja`, `icoana-pe-sticla`, `junii` | cele săsești de pe planșele vechi sunt `*-sasi` |
| `tari/<nume>` | `tari-1` până la `-5` | câte șase, tăiate prin golul dintre ele, iar pe ultimele patru și două |
| `calendar/<id>` | obiecte de sărbătoare | pe masă și în calendar |
| `targ/` | târgul, văzut pe lat, în picioare și de la masă, și Ghinda de aur | - |
| `ghinda` | ghinda împodobită de lângă titlu | conturul crem scos |
| `setari/`, `harta/`, `despre/` | icoanele setărilor, desenele de pe hartă și de la Despre | tăiate din planșe |
| `coperta/<anotimp>`, `geam` | `art/coperta/cover-tall-<anotimp>` | numai ochiurile geamului, pe o foaie cât coperta, ca să stea la locul lor; iarna e pe copertă. `*-cade` și `lumina-*` sunt calculate |
| `things/ghirlanda`, `gramada-1` până la `-3`, `bat`, `cutit`, `aschie-*` | `art/masa/ghirlanda-boabe`, `art/camera/raboj-cutit` | `tools/images/moments.py` |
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

**Versouri:** `art/cards/verso.jpg` (Crișana), `-ardeal`, `-banat`, `-maramures`, `-sibiu`, `-harghita`. La cel de Maramureș se folosește jumătatea de jos, fiindcă cea de sus are un cerc stricat.

**Mărime:** prima deschidere sub 1,5 MB, iar ce urmează se aduce din timp, câte două, și se oprește cât timp cineva atinge ecranul; cine are deja jocul primește pozele ferestrelor de pe ecranul de pornire încă din ecranul de încărcare (`NEXT` din `js/pictures.js`); din muzică se ține în memorie numai melodia care se aude, un portret sub 90 KB, un peisaj sub 250 KB. Peisajele și expresiile se încarcă doar când e nevoie.

## Înfățișare și sunet

- Gravură colorată de secol XIX: ivoriu, roșu de cusătură, verde de ghindă, ocru, maro, contur aproape negru.
- Titluri cu un font cu aer de tipar vechi, text cu unul foarte lizibil. Ambele cu ș și ț corecte, păstrate în repo. În Setări, „Titluri cu litere vechi” pune la titluri și pe sertare fontul Arhaic Romanesc, care are numai majuscule; cifrele și semnele de pe cărți rămân cum sunt. Pornit implicit, menționat la Despre.
- **Ferestrele** sunt foi de hârtie veche, ruptă. **Butoanele** sunt scânduri: stejar crestat, vopsite roșu numai pentru pasul principal („Închide” nu e niciodată roșu), câte două alături pe orice ecran, nuc în meniul lăzii, simple la masă. Opțiunile sunt scânduri simple: stejar cele libere, nuc cu un bob de porumb pe colț cea aleasă. Glisoarele au drept buton o ghindă.
- **Sertarele** sunt de lemn crestat, vopsit albastru și ros de vreme, cu belciuge de fier și câte un desen pentru fiecare joc: cărți în cruce, șeptarul de roșu, craiul și treiarul, cele patru culori, doi ași cu boabe, un viclean cu o carte.
- Un ecran apare lin, întreg, abia când are toate imaginile. Cine așteaptă mai mult de o jumătate de secundă vede o ghindă, iar după 6 secunde ecranul se arată oricum.
- **Lada** stă într-o cameră de casă țărănească, cu titlul scris pe grindă, blide și ștergare pe perete și meniul pe podeaua de lut. Ușa din colț duce la copertă. Pe capac stau la distanțe egale pisica, pălinca și paharul, cana și blidul, cât de mari cere lada. Din cană se beau trei guri de vin pe zi; goală, se ridică și sub ea e un bob de porumb. E din lemn nevopsit, crestat cu rozete, dinți de lup și funie, ca lăzile de zestre de la noi. Cutia cu cărți stă închisă; la atingere i se ridică întâi capacul, apoi se deschide pachetul.
- Iconițele stau lângă cuvinte, numai în meniul lăzii, la Pauză și la rezultat.
- O singură înfățișare, caldă, ca seara la lampă. În loc de temă închisă se stinge lampa. `color-scheme` se pune explicit.
- **Sunete de obiecte, nu tonuri electronice:** hârtie groasă pe lemn, masa de brad care răspunde, boabe, cretă, sertar. Sunt fișiere în `sounds/`, calculate toate de `tools/make_sounds.py`, deci fără licențe străine. Fiecare are până la patru variante. Amestecatul e cel de mână, nu cel de cazinou. Când intri în camera cu lada scârțâie ușa. Fiecare lucru apăsat sună a ce e făcut (`answer` din `js/audio.js`): scândura e o bătaie moale în lemn, cea roșie una mai plină, alegerea un bob pus pe masă, ghinda alunecă și se oprește mai sus la Da și mai jos la Nu, fila foșnește scurt, iar glisorul are câte un tic la fiecare treaptă. Ce are deja alt sunet îl păstrează pe acela. Ferestrele se așază ca o foaie pusă pe masă, cu fundalul întunecat treptat, și se sting coborând. Ferestrele de hârtie foșnesc ca o pagină întoarsă când se deschid și mai încet când se închid. Se pot înlocui oricând cu înregistrări adevărate, sub același nume. Tăria se măsoară cum o aude urechea, nu după vârf, iar fiecare fel de sunet are un nivel hotărât în `EFFECTS`: cartea pe masă e măsura, anunțurile și sfârșitul rundei sunt puțin peste, hârtia dedesubt. Metalele au greutate (`struck`): fiecare ton e dublu și bate ușor, iar sub el se aude lovitura. Talanga e de tablă groasă, la vite; zurgălăii, de alamă, la sanie și la colindători. Zurgălăii n-au lovitura de dedesubt, altfel sună a tobă. Câinele deschide gura brusc și n-o închide încet, altfel pare un om care zice „bau”; în jurul lui se aude curtea. Latră abia după ce se vede camera.
- **Trei feluri de a da cartea:** pusă, trântită (tai cu tromf sau cu șeptar) și **cu pumnul în masă**. Pumnul vine când tai o mână cu as sau zece, când dai ultima carte la Șeptic american, la „foc”, la închiderea pachetului, la „Minți!” și la prima bătaie de la Popa prostu'. Cărțile, portretele și lampa sar puțin, iar telefoanele care pot vibrează scurt, la fel la cartea trântită și la una care nu se poate da. „Vibrații” din Setări > Sunet și vorbă e pornit din start, dacă telefonul nu cere mai puțină mișcare, merge și cu sunetul oprit și apare numai unde se poate (pe iPhone nu).
- **Mai nou:** cuțitul pe lemn la o crestătură, boabe puține sau multe, după câte trec de la unul la altul, oameni care se mișcă pe bănci la o mână grea și un sfârșit cântat pe instrumentul fiecărei gazde (`gata-*`).
- **Firea se aude:** Florea și uica Pătru trântesc des, badea Vasile și Áron rar, iar Hans nu dă niciodată cu pumnul. După 60% din drum spre țintă trântesc toți mai des.
- **Muzica** e originală, compusă în `tools/make_sounds.py`, câte o melodie în felul fiecărui loc: Florea o învârtită bihoreană cu vioară, badea Vasile o purtată la fluier, uica Pătru un joc bănățean la taragot, Ileana vioară cu zongoră și dobă, Hans un ländler săsesc la țiteră, Áron un csárdás la țambal, întâi rar, apoi iute. La târg e o polcă. La o masă cântă întâi locul celui ales, apoi pe rând ceilalți; în doi, pe rând cu locul tău. La târg fiecare masă are muzica gazdei, iar polca o deschide pe prima și revine între ele. Fiecare are trei înregistrări: melodia, aceeași cu alt instrument în față (`-alt`) și una domoală (`-rar`). O dată se cântă melodia și apoi cealaltă față a ei, data următoare cea domoală. Intră în 3,5 secunde și se stinge în 4, apoi tace 8–18 secunde, deci cântă cam patru cincimi din timp (`programOf`, `partsOf` din `js/audio.js`).
- **Din jur:** în fundal trosnește soba, iar la târg se aude murmur de lume. Cât nu cântă nimeni se aude din când în când ceva de afară, după oră și anotimp (`heardAround`): vrăbii, găini, talange și, primăvara, cucul; noaptea câini care își răspund, vara greieri, foarte rar o bufniță; iarna vânt în horn, pași prin zăpadă și zurgălăi; spre seară și duminica dimineața un clopot departe; oricând, un lemn pus pe foc. Uneori, înaintea unei melodii, cineva își acordează coardele. Cine se gândește mult aude degete pe masă, un scaun care scârțâie sau o gură de vin. La fel în camera cu lada, mai rar și fără muzică. În momentele strânse muzica se dă la o parte și se aude ceasul de perete.
- Muzica pornește încet (35 din 100), numai la masă. „Efecte”, „Muzică” și „Din jur” au fiecare volumul lor, iar „Sunet”, primul din listă, le pornește și le oprește pe toate. Oprit, celelalte trei se sting și nu se mai mișcă.
- Totul tace când pagina e ascunsă. Niciun lucru nu se află doar din sunet.
- Mai târziu, eventual: replici înregistrate de oameni din fiecare zonă. Nu se folosesc voci sintetice.
