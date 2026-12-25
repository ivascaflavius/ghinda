![Ghindă: jocuri de cărți de peste munți](art/share.jpg)

# Ghindă

Jocuri de cărți cu pachetul de tip unguresc, așa cum se joacă în Ardeal, Banat, Crișana și Maramureș. Joci singur, cu adversari care au fiecare graiul și felul lor de a juca.

*Transylvanian card games with the traditional William Tell pack, against opponents who each play, and talk, their own way. In Romanian.*

### [▶ No, dă!](https://ivascaflavius.github.io/ghinda/)

Nu descarci nimic și nu îți faci cont. Merge în browser, pe telefon, tabletă și calculator, și se poate instala ca să joci fără internet.

## Ce e în el

- **Cruce**, în patru: tu și un partener contra altor doi, cu licitație, tromf și anunțuri
- **Șeptic**, în doi sau în patru: șeptarii taie tot, iar tu aduni așii și zecile
- **Șaizeci și șase**, în doi: cap la cap, cu tromf întors, anunțuri și pachet închis
- **Șase adversari**: Florea din Crișana, badea Vasile din Ardealul de mijloc, uica Pătru din Banat, Ileana din Maramureș, Hans din Sibiu și Áron din Harghita
- Trei niveluri și „regulile casei”, pentru că nu se joacă peste tot la fel
- Calculatorul nu trișează: fiecare adversar știe doar ce ar vedea un om de pe locul lui

Urmează Șeptic american, Douăzeci și unu, Minți! și Popa prostu'. Planul întreg e în [SPEC.md](SPEC.md).

## Bine de știut

Partida și setările rămân doar pe dispozitivul tău. Nu există conturi, reclame, bani sau urmărire.

## Pentru cine vrea să umble la cod

Nu e nimic de compilat. Pornește orice server web în folder:

```bash
python3 -m http.server 4173
```

și deschide <http://localhost:4173>. Copiile locale sar peste varianta offline, ca să vezi mereu ultima modificare.

```bash
npm test                # regulile, textele, publicarea
npm ci && npx playwright install chromium
npm run test:browser    # pagina adevărată, la zece mărimi de ecran, și câte o partidă întreagă
```

Cărțile din `images/cards` se fac din planșele din `art/` cu `python3 tools/prepare_cards.py`, iar celelalte imagini cu `python3 tools/prepare_pictures.py`.

Fiecare push pe `main` rulează testele și publică pe GitHub Pages. Trebuie ca **Settings > Pages > Source** să fie **GitHub Actions**.

## Mulțumiri și licență

O idee de [Flavius Ivașca](https://github.com/ivascaflavius), dezvoltată și construită cu ajutorul AI. Imaginile sunt generate cu AI, după modelul tradițional din secolul XIX. Fonturile Abril Fatface și Alegreya Sans sunt sub licența OFL, cu textele ei în `fonts/`.

Codul e sub licența [MIT](LICENSE).
