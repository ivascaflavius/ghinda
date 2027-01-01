![Ghindă: jocuri de cărți din Ardeal și Banat](art/share.jpg)

# Ghindă

Jocuri de cărți cu pachetul de tip unguresc, așa cum se joacă în Ardeal, Banat, Crișana și Maramureș. Joci singur, cu adversari care au fiecare graiul și felul lor de a juca.

*Transylvanian card games with the traditional William Tell pack, against opponents who each play, and talk, their own way. The whole game is in English too.*

### [▶ No, dă!](https://ivascaflavius.github.io/ghinda/)

Nu descarci nimic și nu îți faci cont. Merge în browser, pe telefon, tabletă și calculator, și se poate instala ca să joci fără internet.

## Ce e în el

- **Cruce**, în patru: tu și un partener contra altor doi, cu licitație, tromf și anunțuri. Merge și în doi sau în trei
- **Șeptic**, în doi, în trei sau în patru: șeptarii taie tot, iar tu aduni așii și zecile
- **Șaizeci și șase**, în doi, în trei sau în patru: cu tromf întors, anunțuri și pachet închis
- **Șeptic american**: dai la culoare sau la valoare, iar șeptarul schimbă culoarea
- **Douăzeci și unu**, pe boabe de porumb, cu banca ținută pe rând
- **Minți!**: iei o carte, spui ce ai luat și poți să minți
- **Popa prostu'**, cartea uitată pe ladă: strângi patru la fel și bați în masă
- **Șase adversari**: Florea din Crișana, badea Vasile din Ardealul de mijloc, uica Pătru din Banat, Ileana din Maramureș, Hans din Sibiu și Áron bácsi din Harghita
- **Harta**, cu versouri, locuri și povești de câștigat, iar la capăt **târgul**: șapte mese, câte un joc scurt la fiecare, și Ghinda de aur pentru patru câștigate
- **Șezătoarea**, după primul târg: trei jocuri scurte pe săptămână, aceleași pentru toți
- **Ce-ai da tu?** Cineva din spate îți șoptește o carte, iar după rundă Hans îți arată unde s-a rupt, la Cruce, Șeptic și 66
- **Ce a văzut Hans**: la sfârșitul partidei îți spune pe scurt cum ai jucat, și la 21 și la Minți!, iar în „Cum joci tu” ce greșeală repeți
- **Cărți ardelenești sau franțuzești**, după cum se joacă la voi, amândouă desenate de noi
- **Pachetul**: toate cărțile, de amestecat, întors și privit de aproape, cu cine e pe ele, cât fac la fiecare joc și povestea lor
- **Prima rundă de Cruce**, învățată cu badea Vasile, și **108 încuietori** la Cruce, Șeptic și 66: sfârșituri de rundă de dezlegat
- **Partida zilei**, aceeași pentru toată lumea, cu rezultatul de trimis prietenilor
- **Încă o dată**: o rundă pierdută se poate juca din nou cu aceleași cărți, iar o partidă întreagă se poate trimite cu un link
- **Provocarea gazdei**, una pe săptămână, **revanșa** cu aceiași oameni și un **album** cu rundele de ținut minte
- **Răbojul**, cu patruzeci de isprăvi de crestat, și o cameră în care merită să atingi lucrurile
- **Locuri și oameni**, pe scurt despre Ardeal, Banat, Crișana și Maramureș, cu „țările” lor: Oașul, Moții, Hațegul, Almăjul, Făgărașul și altele
- Trei niveluri și „regulile casei”, pentru că nu se joacă peste tot la fel
- Calculatorul nu trișează: fiecare adversar știe doar ce ar vedea un om de pe locul lui

Regulile jocurilor sunt în [docs/reguli.md](docs/reguli.md), iar restul pornește din [SPEC.md](SPEC.md).

## Bine de știut

Partida și setările rămân doar pe dispozitivul tău, iar din Recorduri le poți salva într-un fișier. Nu există conturi, reclame, bani sau urmărire. Jocul nu încurajează pariurile sau jocurile de noroc pe bani: se joacă pe boabe de porumb, de plăcere. Nu încurajează nici consumul de alcool în exces.

## Pentru cine vrea să umble la cod

Nu e nimic de compilat. Pornește orice server web în folder:

```bash
python3 -m http.server 4173
```

și deschide <http://localhost:4173>. Copiile locale sar peste varianta offline, ca să vezi mereu ultima modificare.

```bash
npm test                # regulile, textele, publicarea
npm ci && npx playwright install chromium
npm run test:balance    # nivelul greu chiar bate nivelul ușor (după schimbări în js/ai sau js/games)
npm run test:browser    # pagina adevărată, la unsprezece mărimi de ecran, și câte o partidă întreagă
npm run test:update     # trecerea de la o versiune la alta, descărcând doar ce s-a schimbat
```

Imaginile sunt gata făcute în repo. Se refac din planșele din `art/` cu `pip install -r tools/requirements.txt` și `python3 tools/make_images.py`. După orice fișier adăugat sau șters, `python3 tools/list_files.py` reface lista celor care merg fără internet.

Fiecare push pe `main` rulează testele și publică pe GitHub Pages. Trebuie ca **Settings > Pages > Source** să fie **GitHub Actions**.

## Mulțumiri și licență

O idee de [Flavius Ivașca](https://github.com/ivascaflavius), dezvoltată și construită cu ajutorul AI. Imaginile sunt generate cu AI, după modelul tradițional din secolul XIX. Harta e desenată cu `tools/make_map.py` după granițele din [Natural Earth](https://www.naturalearthdata.com/), date din domeniul public. Sunetele și muzica sunt originale, făcute cu `tools/make_sounds.py`. Fonturile Abril Fatface și Alegreya Sans sunt sub licența OFL, cu textele ei în `fonts/`. Literele vechi, opționale, sunt fontul [Arhaic Romanesc](https://www.dafont.com/arhaic-romanesc.font) de Liviu (Zamolxis), trecut ca gratuit pe dafont.com; aici are în plus legăturile pentru codurile de azi ale literelor Ș, Ț și Î.

Codul e sub licența [MIT](LICENSE).
