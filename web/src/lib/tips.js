import { fmtDay, fmtNum } from './gear.js'
import { lookOf } from './bikeArt.js'

export const HOWTO = {
  chainMeasure: ["Schakel naar het grote blad en een middelste tandwiel, zodat de ketting gespannen staat.",
    "Gebruik een meter die van pen tot pen meet. Meters die op de rollen leunen, tonen vaak te veel slijtage.",
    "Zakt de 0,5 %-kant volledig tussen de schakels bij 11- of 12-speed, dan is de ketting op. Bij 10-speed of minder mag je tot 0,75 %.",
    "Zonder meter: 24 schakels zijn nieuw precies 30,48 cm (12 inch) van pen tot pen. Meet je 1,5 mm meer, dan is dat ongeveer 0,5 % rek.",
    "Meet om de 500 à 1000 km, en vaker als je veel in de regen rijdt."],
  wax: ["Ontvet de ketting volledig (eerste keer: grondig, daarna volstaat warm water).",
    "Dompel ze in gesmolten wax, of gebruik een wax-druppelsmeermiddel als onderhoud tussendoor.",
    "Laat afkoelen, breek de schakels los door de ketting een paar keer te buigen en monteer.",
    "Twee kettingen afwisselen maakt het snel: één in gebruik, één klaar."],
  pressure: ["Te hard is niet sneller: op gewone wegen stuitert een harde band en verlies je energie en grip.",
    "Bredere banden rijden met minder druk even snel en comfortabeler, omdat het contactvlak korter en breder wordt.",
    "Tubeless mag nog iets lager dan met binnenband, omdat er geen binnenband kan klemmen.",
    "Voor iets minder dan achter (ongeveer 5 %), omdat er minder gewicht op rust.",
    "Bij regen 0,2 à 0,3 bar lager voor meer grip."],
  tubeless: ["Kleine lekken dicht de melk vanzelf. Vul ze om de 3 à 6 maanden bij, ze droogt uit.",
    "Je kunt lager rijden zonder klemlekken: meer grip en comfort.",
    "Neem een plug-set mee voor grotere sneden."],
  padsDisc: ["Kijk van boven in de remklauw met een lampje: links en rechts zie je de blokken.",
    "Vervang als er nog ongeveer 0,5 à 1 mm remmateriaal op de metalen drager zit.",
    "Na vervangen: 10 à 20 keer stevig remmen vanaf ongeveer 25 km/u om in te remmen."],
  padsRim: ["De groefjes in het blok zijn slijtage-indicatoren. Zijn ze weg, dan vervangen.",
    "Haal metaalsplinters uit het blok na natte ritten: die krassen je velg."],
  zero: ["Klik uit en zet de crank verticaal, zonder kracht op de pedalen.",
    "Start de kalibratie (zero offset) op je fietscomputer of in de app.",
    "Doe dit voor elke rit, en zeker als binnen en buiten een groot temperatuurverschil hebben."],
  spindown: ["Fiets 10 minuten warm, zodat de trainer op temperatuur is.",
    "Start de spindown of kalibratie in de app van je trainer en volg de stappen.",
    "Herhaal maandelijks en na elke verhuis van de trainer."],
};
const tireKind = n => /4.?season|vier.?seizoen|all.?season|winter|gator|armadillo|durable/.test(n) ? "duurzaam"
  : /race|tt\b|time.?trial|speed|5000 s|s tr|tlr race/.test(n) ? "race" : /train|trainer|binnen/.test(n) ? "trainer" : "allround";
const TIRE_KIND = {
  race: "Racebanden hebben een dun karkas en zacht rubber: minder rolweerstand en meer grip, maar ze gaan korter mee (vaak 3000 à 4000 km) en zijn gevoeliger voor sneden.",
  allround: "Allroundbanden zitten tussen race en duurzaam: degelijke grip, redelijk snel, langer mee dan een raceband.",
  duurzaam: "Vierseizoenen- of duurzame banden hebben een dikker loopvlak en lekbescherming: 1,5 à 2 keer zoveel km en meer zekerheid in nat en vuil weer, ten koste van wat rolweerstand.",
  trainer: "Trainerbanden zijn gemaakt voor de rol: ze worden minder warm en slijten minder snel binnen, maar horen niet op de weg.",
};
function pastOf(gearData, c) {
  return (gearData?.bikes || []).flatMap(b => b.components.filter(x => x.part === c.part && x.retired && x.id !== c.id).map(x => ({ ...x, bike: b.name, km: gearData.stats?.[x.id]?.km || 0, wet: gearData.stats?.[x.id]?.km_wet || 0 })))
    .sort((a, b) => (b.retired || "").localeCompare(a.retired || ""));
}
export function tipsFor(gearData, b, c, t, st) {
  const tips = [], km = st.km || 0, wet = st.km_wet || 0, indoor = km ? (st.km_indoor || 0) / km : 0;
  const wetShare = km ? wet / km : 0, name = (c.name || "").toLowerCase(), pw = st.avg_power, past = pastOf(gearData, c);
  const add = (kind, title, text, more, moreLabel = "Hoe doe je dat?") => tips.push({ kind, title, text, more, moreLabel });
  if (st.status === "due") add("alert", "Aan vervanging toe", `${fmtNum(st.wear_km ?? km)} slijtage-km${c.limit_km ? ` op een grens van ${fmtNum(c.limit_km)} km` : ""}. Wacht niet te lang: een versleten onderdeel neemt andere mee.`);
  else if (st.status === "soon") add("alert", "Plan de vervanging", `Volgens je tempo van de laatste 8 weken rond ${fmtDay(st.eta)}. Leg het onderdeel nu al klaar.`);
  const life = wet > 0 && st.wear_km > km ? ` Door ${fmtNum(wet)} natte km telt het als ${fmtNum(st.wear_km)} km slijtage.` : "";
  const prevLine = past.length ? `Je vorige (${past[0].name || t.label}${past[0].bike !== b.name ? `, op ${past[0].bike}` : ""}) haalde ${fmtNum(past[0].km)} km${past[0].km && past[0].wet / past[0].km > .2 ? `, waarvan ${Math.round(past[0].wet / past[0].km * 100)} % nat` : ""}.` : "";
  switch (c.part) {
    case "chain": {
      add("onderhoud", "Meet in plaats van te tellen", `Een kettingmeter is betrouwbaarder dan km. Bij 0,5 % rek (11- en 12-speed) is de ketting op.${life}`, HOWTO.chainMeasure);
      if (/wax/.test(name)) add("onderhoud", "Opnieuw waxen", "Ongeveer elke 300 à 500 km, en na elke natte rit.", HOWTO.wax);
      else if (wetShare > .15) add("onderhoud", "Na natte ritten", `Droog en smeer de ketting dezelfde dag. ${Math.round(wetShare * 100)} % van de km op deze ketting was nat.`);
      const rec = /wax/.test(name) ? (wetShare > .25 ? "Je waxt al: dat blijft de beste keuze voor levensduur. Bij zoveel natte km loont een tweede gewaxte ketting om snel te wisselen." : "Je waxt al: blijf daarbij, het geeft de langste levensduur voor ketting en cassette.")
        : indoor > .6 ? "Je rijdt deze ketting vooral binnen: wax of een droge smering houdt alles proper en de ketting gaat merkbaar langer mee."
        : wetShare > .25 ? "Veel natte km: een natte smering blijft beter zitten, of wax met vaker bijwerken. Reken op een kortere levensduur."
        : "Droge buitenritten: wax of een droge smering geeft de langste levensduur voor ketting én cassette.";
      add("advies", "Bij vervangen", `${prevLine} ${rec} Neem een ketting met hetzelfde aantal versnellingen als je cassette.`.trim());
      if (pw && pw > 250) add("advies", "Hoog vermogen", `Gemiddeld ${pw} W op dit onderdeel. Een verse ketting voorkomt overslaan bij harde inspanningen.`);
      break; }
    case "cassette":
      add("onderhoud", "Twee à drie kettingen", "Een cassette gaat meestal 2 à 3 kettingen mee, als je de ketting op tijd vervangt. Slaat een nieuwe ketting over onder druk, dan is de cassette op.");
      { const ch = b.components.find(x => x.part === "chain" && !x.retired); if (ch && gearData.stats?.[ch.id]?.status === "due") add("alert", "Eerst de ketting", "De ketting op deze fiets is aan vervanging toe. Doe dat eerst, anders verslijt de cassette sneller."); }
      add("advies", "Bij vervangen", `${prevLine} Kies hetzelfde aantal versnellingen. Hetzelfde bereik houdt je verzetten vertrouwd; een groter grootste tandwiel helpt bij lange klimmen of lage cadans.`.trim());
      break;
    case "trainer_cassette":
      add("onderhoud", "Zweet afvegen", "Binnen komt er geen vuil maar wel zweet op. Veeg cassette en ketting na elke sessie af en smeer licht.");
      add("advies", "Zelfde opbouw als buiten", "Met dezelfde tandwielen als op je buitenwiel voelen schakelen en verzetten op de trainer gelijk aan.");
      break;
    case "tire_front": case "tire_rear": {
      const w = +(/(\d{2})\s*mm/.exec(name)?.[1] || 0), tl = /tubeless|\btl\b|tlr/.test(name), kind = tireKind(name);
      const range = w >= 30 ? "4 à 5" : w >= 28 ? "4,5 à 5,5" : w >= 25 ? "5,5 à 6,5" : null;
      if (range) add("advies", "Bandenspanning", `Bij ${w} mm${tl ? " tubeless" : ""} ligt de spanning voor de meeste renners rond ${range} bar. Gewicht en wegdek bepalen je getal; een drukcalculator verfijnt het.`, HOWTO.pressure, "Waarom zo?");
      add("advies", "Wat deze band goed doet", TIRE_KIND[kind] + (tl ? " Tubeless voegt daar lagere druk en zelfdichtende kleine lekken aan toe." : ""), tl ? HOWTO.tubeless : null, "Tubeless onderhouden");
      if (c.part === "tire_rear") add("onderhoud", "Achterband slijt sneller", "Een achterband slijt ongeveer twee keer zo snel als de voorband. Kijk naar een afgeplat loopvlak of de slijtage-indicatoren.");
      if ((st.age_days || 0) > 730) add("onderhoud", "Leeftijd", "Rubber verhardt met de jaren, ook zonder km. Na zo'n drie jaar neemt de grip merkbaar af.");
      const better = wetShare > .25 && kind === "race" ? "Je rijdt deze band vaak nat: een allround- of vierseizoenenband past beter bij jouw ritten. Meer lekbescherming en grip, langer mee."
        : wetShare < .08 && kind === "duurzaam" ? "Je rijdt deze band bijna altijd droog: een raceband of allroundband rijdt merkbaar sneller, met genoeg levensduur voor jouw gebruik."
        : past.length && past[0].km > km * 1.3 && st.status !== "ok" ? "Je vorige band ging duidelijk langer mee. Bij gelijk gebruik is hetzelfde type een veilige keuze."
        : "Het huidige type past bij hoe je deze fiets gebruikt.";
      add("advies", "Bij vervangen", `${prevLine} ${better}${w ? ` Blijf bij ${w} mm of ga een maat breder als frame en velg het toelaten: comfortabeler en niet trager.` : ""}`.trim());
      break; }
    case "brake_pads": {
      const discB = lookOf(b).brakes === "disc";
      add("onderhoud", "Dikte controleren", `Natte ritten slijten blokken 2 à 3 keer sneller.${wet ? ` ${fmtNum(wet)} km was nat.` : ""}`, discB ? HOWTO.padsDisc : HOWTO.padsRim);
      if (discB) add("advies", "Bij vervangen", `${prevLine} ${wetShare > .2 ? "Veel nat: metalen (sintered) blokken gaan langer mee in regen en vuil." : "Organische (resin) blokken remmen zachter en stiller, maar slijten sneller; metalen gaan langer mee."} Kijk na welke blokken je schijven toelaten.`.trim());
      break; }
    case "chainrings": add("onderhoud", "Lange levensduur", "Bladen gaan lang mee. Vervang bij haaientanden of als een nieuwe ketting overslaat."); break;
    case "crankset":
      if (/vermogen|power/.test(name) || pw) add("onderhoud", "Nulkalibratie", "Temperatuur verschuift de meting; een zero offset voor de rit houdt je wattages eerlijk.", HOWTO.zero);
      if (pw) add("advies", "Jouw vermogen op deze fiets", `Gemiddeld ${pw} W over ${st.rides || 0} ritten.`);
      break;
    case "pedals": add("onderhoud", "Lagers en speling", "Kijk elk seizoen of de pedalen speling hebben of stroef draaien."); break;
    case "cleats": add("onderhoud", "Plaatjes", "Ze slijten vooral door te wandelen. Vervang als in- of uitklikken anders aanvoelt of de speling verandert."); break;
    case "wheel_front": case "wheel_rear": {
      add("onderhoud", "Rond en strak", "Laat spaakspanning en slingering nakijken na zo'n 2000 km of na een harde klap.");
      const L = lookOf(b);
      if (c.part === "wheel_front" && L.wheel_front === "deep") add("advies", "Zijwind", "Een hoge voorvelg vangt wind. Bij rukwinden kies je voor stabiliteit beter een lagere voorvelg.");
      if (c.part === "wheel_rear" && indoor > .8) add("advies", "Vooral binnen", "Op een trainer met directe aandrijving draait het achterwiel niet mee: het slijt dan alleen buiten.");
      break; }
    case "saddle": add("advies", "Positie", "Zadelhoogte en -stand bepalen vermogen en comfort. Bij drukplekken of kniepijn loont een bikefit."); break;
    case "cockpit": case "armpads":
      add("onderhoud", indoor > .5 ? "Zweet" : "Grip", indoor > .5 ? "Binnen druppelt zweet op stuur en kussens. Was de kussens en veeg het stuur af; zweet tast bouten en lint aan." : "Vervang stuurlint of kussens als ze glad of hard worden.");
      break;
    case "frame": if (indoor > .5) add("onderhoud", "Zweet op het frame", "Op de trainer valt zweet op balhoofd en bovenbuis. Een zweetnet of handdoek voorkomt corrosie van bouten en lagers."); break;
    case "trainer": add("onderhoud", "Kalibreren", "Een spindown houdt de wattages van je trainer betrouwbaar.", HOWTO.spindown); break;
    case "shifting": add("onderhoud", "Schakelen", /di2|etap|axs|elektr/.test(name) ? "Houd de batterij geladen en laat de firmware bijwerken." : "Kijk kabels en buitenkabels jaarlijks na; uitgerekte kabels geven traag schakelen."); break;
  }
  return tips.slice(0, 5);
}
