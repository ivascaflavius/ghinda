// native.js
// What Áron and Hans say at the table in the language they grew up with, line for
// line with people.*.lines in ro.js: the same place there is what it means. casca and
// bezna are the yawn and the lamp that went out.
// Áron's Hungarian is as short as he is. Hans speaks a schoolmaster's German.

export const TONGUES = { aron: 'hu', hans: 'de' };

export const NATIVE = {
  aron: {
    start: ['Hát... játsszunk.', 'Jó. Ossz.', 'Megjöttem.', 'Na. A kártyát.'],
    licitez: ['Igen.', 'Ennyi.', 'Hát, ennyi.', 'Mondom.'],
    pas: ['Nem.', 'Hm. Passz.', 'Várok.', 'Majd később.'],
    anunt: ['Nézd.', 'Ez is megvan.', 'Hát... tessék.', 'Számold.'],
    ia: ['Jó.', 'Az enyém.', 'Hát, igen.', 'Már reggel láttam.'],
    pierde_mana: ['Hm.', 'Látom.', 'Nem felejtek.', 'Jó. Most már tudom.'],
    taie: ['Csatt.', 'Kész.', 'Éles a fejsze.', 'Hát... ennyi volt.'],
    inchide: ['Bezárva.', 'Elég.', 'A kaput este bezárják.', 'Hát, kész.'],
    ultima: ['Egy.', 'Hát, egy.', 'Már majdnem.', 'Figyeljetek. Csend.'],
    spune: ['Ez.', 'Hát, ez.', 'Amit húztam, azt húztam.', 'Írd.'],
    gol: ['Jó lap. Szép. Igazán örültem neki.', 'Tudjátok, ma szerencsém volt. Szép idő van, nem?', 'Apám is mindig így húzott, emlékszem.', 'Elmesélem: húztam, és mondtam, na, ez jó.'],
    acuza: ['Nem.', 'Hát... mutasd.', 'Sokat beszélsz.', 'A medve nem hisz neked.'],
    prins: ['Hm.', 'Jó szemed van.', 'Hát, megesik.', 'Most már hallgatok.'],
    bate: ['Négy.', 'Bumm.', 'Hát, kész.', 'Kopogok.'],
    bravo: ['Jó.', 'Megjárja.', 'Hát, megtanultad.', 'Nem rossz.'],
    noroc: ['Egészségünkre.', 'Jó ez.', 'Hm. Egészség.', 'Iszom. Hallgatok. Nyerek.'],
    grabeste: ['...', 'Jön a tél.', 'A fenyő is gyorsabban nő.', 'Hm?'],
    runda_buna: ['Tudtam.', 'Jó.', 'Hát, igen.', 'Kevesebb szó, több pont.'],
    runda_rea: ['Hm.', 'Megesik. Ritkán.', 'A medve alszik. Még.', 'Jó. Ossz újra.'],
    castiga: ['Vesztettél.', 'Hát... kész.', 'Jó játék volt. Nekem.', 'Megyek fát vágni.'],
    pierde: ['Jó játék volt.', 'Hm. Jól van.', 'Hát, jövök még.', 'Ne szokj hozzá.'],
    gustare: ['Jó, ugye?', 'Csípős. Igen.', 'Hát, egyél.', 'Van még otthon.'],
    pisica: ['Hm. A macska.', 'Hát... gyors volt.', 'Tisztelet neki.', 'Nem is hallottam.'],
    casca: ['... Álmos vagyok.'],
    bezna: ['Sötét van. Várjatok.'],
  },
  hans: {
    start: ['Gut. Wir beginnen pünktlich.', 'Die Regeln kennen hoffentlich alle.', 'Die Kreide ist auch schon gespitzt.', 'Guten Tag. Die Karten sind gezählt.', 'Wir waren einmal viele. Jetzt zähle ich schneller.'],
    licitez: ['Nach meiner Rechnung so viel.', 'Ich habe gerechnet. Es geht.', 'Nicht mehr und nicht weniger.', 'Die Chancen stehen gut.'],
    pas: ['Die Rechnung geht nicht auf.', 'Ich passe. Ganz ohne Gefühle.', 'Ich warte auf bessere Daten.', 'Das lohnt sich nicht.'],
    anunt: ['Bitte notieren.', 'Ganz nach der Regel.', 'Genau zur rechten Zeit.', 'Die Punkte werden sofort eingetragen.'],
    ia: ['Wie zu erwarten war.', 'Richtig.', 'Ich schreibe uns die Punkte auf.', 'Ordnung.'],
    pierde_mana: ['Interessant. Das war nicht geplant.', 'Um zwei Punkte verrechnet.', 'Ein vertretbarer Verlust.', 'Ich rechne noch einmal nach.'],
    taie: ['Die Regel erlaubt es.', 'Gerade geschnitten, mit dem Lineal.', 'Es war der einzig richtige Zug.', 'Präzise.'],
    inchide: ['Ich mache zu. Zweimal geprüft.', 'Es hat geläutet.', 'Das Päckchen wird abgeschlossen.', 'Ab hier ist es nur noch Rechnen.'],
    ultima: ['Ich habe noch eine. Bitte notieren.', 'Eine Karte. Der Rest ist Formsache.', 'Gleich ist Pause.', 'Eine einzige. Nach Plan.'],
    spune: ['Die gezogene Karte ist diese.', 'Ich melde, was ich gesehen habe.', 'Einfach und richtig.', 'Das lässt sich überprüfen.'],
    gol: ['Diese hier, denn statistisch war es Zeit.', 'Diese, und ich erkläre gleich, warum.', 'Genau diese, aus sehr guten Gründen.', 'Diese. Die Wahrscheinlichkeit erlaubt es.'],
    acuza: ['Stimmt nicht. Heftkontrolle!', 'Die Wahrscheinlichkeit: unter zehn Prozent.', 'Zeigen Sie mir bitte das Heft.', 'Für Ehrlichkeit: ungenügend.'],
    prins: ['Ich gebe es zu. Ein Regelverstoß.', 'Ich stelle mich selbst in die Ecke.', 'Ein pädagogischer Fehler.', 'Die Lektion gilt wohl mir.'],
    bate: ['Vier. Die Stunde ist beendet.', 'Ich habe vier, nach meiner Zählung.', 'Die Glocke!', 'Vollständig. Bitte klopfen.'],
    bravo: ['Note eins.', 'Sehr ordentlich gespielt.', 'Genau das hätte ich auch getan.', 'Man merkt, dass du geübt hast.'],
    noroc: ['Prosit. Ein Glas, nicht zwei.', 'Zum Wohl. Auch das ist notiert.', 'Der Korken kommt wieder drauf.', 'Die Stärke stimmt.'],
    grabeste: ['Wir haben alle Zeit. Fast alle.', 'Die Glocke hat schon geläutet.', 'Kann ich beim Rechnen helfen?', 'Ich notiere auch die Zeit.'],
    runda_buna: ['Ordnung. So hatte ich es berechnet.', 'Fehlerfrei.', 'Die Mathematik lügt nicht.', 'Ein sauberes Ergebnis.', 'Wir sind nur noch wenige. Darum zähle ich.'],
    runda_rea: ['Ich berichtige und wiederhole.', 'Ein Rundungsfehler.', 'Meine Schuld. Notiert.', 'Nächstes Mal zähle ich auch die Pausen.'],
    castiga: ['Danke. Die Stunde ist beendet.', 'Das Ergebnis stimmt, ich habe es geprüft.', 'Ein Punkt mehr wäre möglich gewesen.', 'Fürs nächste Mal: Hausaufgaben.'],
    pierde: ['Glückwunsch. Der Punktestand stimmt.', 'Ich gehe und rechne alles noch einmal.', 'Heute war ich der Schüler.', 'Gut gespielt. Objektiv gesehen.'],
    gustare: ['Die Portion ist genau berechnet.', 'Guten Appetit. Der Teller wird leer.', 'Großmutters Rezept. Geprüft.', 'Drei Bissen. Ich habe gezählt.'],
    pisica: ['Ein Fall von Ungehorsam. Notiert.', 'Die Katze ist wohl entschuldigt.', 'Schwerer Diebstahl. Mit der Pfote.', 'Das stand nicht in den Regeln.'],
    casca: ['Es ist spät. Ich habe die Uhrzeit notiert.'],
    bezna: ['Durchzug. Ich zünde an.'],
  },
};

// Only a word now and then: said before the line at that place, or instead of it
// where the line means the same.
export const NOW_AND_THEN = {
  aron: {
    start: { 2: 'Jó napot.' }, pas: { 0: ['Nem.'] }, ia: { 1: 'Jó.' }, pierde_mana: { 2: 'Nem baj.' }, inchide: { 1: 'Kész.' }, bate: { 0: ['Négy.'] },
    grabeste: { 1: 'Lassan.' }, runda_rea: { 1: 'Nem baj.' }, castiga: { 3: 'Jól van.' }, gustare: { 3: 'Tessék.' },
  },
  hans: {
    licitez: { 1: 'Jawohl.' }, pas: { 0: 'Nein.' }, ia: { 0: 'Genau.' }, pierde_mana: { 3: 'Moment.' }, acuza: { 0: 'Achtung!' }, bravo: { 3: 'Wunderbar.' },
    runda_buna: { 1: 'Na also.' }, castiga: { 1: 'Natürlich.' }, pierde: { 1: 'Schade.' }, pisica: { 0: 'Donnerwetter!' },
  },
};
