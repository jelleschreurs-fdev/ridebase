/**
 * Duiding bij de cijfers: wat het is, wat het nu betekent, wat je kan doen en waar je op let.
 * Beoordeling tegenover je eigen normaal; algemene richtwaarden alleen waar er geen eigen basis is.
 * Dit zijn trainingsadviezen, geen medisch advies: bij klachten of twijfel beslist een arts.
 *
 * insight(id, ctx) geeft { id, titel, kort, nu, doen, wat, opletten } of null als er niets te duiden valt.
 */
const nl = (v, d = 0) => Number(v).toLocaleString('nl-BE', { maximumFractionDigits: d, minimumFractionDigits: d })

/* ---------- eigen normaal uit een reeks ---------- */

/** Gemiddelde en spreiding van de vorige waarden (zonder de laatste). Pas vanaf 7 waarden een normaal. */
export function ownNormal (series, min = 7) {
  const v = (series || []).slice(0, -1).filter(x => x != null && isFinite(x))
  if (v.length < min) return null
  const m = v.reduce((a, b) => a + b, 0) / v.length
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)
  return { mean: m, sd, n: v.length }
}

/** Aantal laatste dagen op rij waarop test(waarde) klopt. */
export function streak (series, test) {
  let n = 0
  for (const x of [...(series || [])].reverse()) { if (x == null) continue; if (!test(x)) break; n++ }
  return n
}

/* ---------- vaste teksten per cijfer ---------- */

const INFO = {
  hrv: {
    titel: 'HRV',
    wat: 'HRV staat voor hartslagvariabiliteit. Je hart klopt niet als een metronoom: de tijd tussen twee slagen verschilt telkens een beetje. Je horloge meet dat tijdens je slaap. Hoe meer variatie tegenover wat voor jou normaal is, hoe beter je lichaam meestal uitgerust is. Het getal zelf vergelijk je niet met anderen, alleen met jezelf.',
    opletten: 'Eén lage nacht zegt weinig: alcohol, laat eten, stress, warmte of een korte nacht drukken de HRV. Let op als ze drie nachten of meer onder je normaal blijft, zeker samen met een hogere rusthartslag of als je je ziek voelt. Dan eerst herstellen.',
  },
  rhr: {
    titel: 'Rusthartslag',
    wat: 'Je laagste hartslag in rust, gemeten tijdens de nacht. Hier is lager beter: ze daalt langzaam als je conditie beter wordt. Dag op dag schommelt ze een paar slagen.',
    opletten: 'Meerdere dagen 5 slagen of meer boven je normaal wijst vaak op vermoeidheid, een beginnende verkoudheid, warmte, alcohol of te weinig slaap. Voel je je ziek of heb je koorts: niet intensief trainen.',
  },
  sleep: {
    titel: 'Slaapscore',
    wat: 'Een score van 0 tot 100 die Garmin berekent uit de duur van je slaap, de diepe en REM-slaap en hoe onrustig je sliep. 80 of meer is uitstekend, 60 tot 79 goed, onder 60 matig.',
    opletten: 'Het is een schatting van je horloge, geen meting in een slaaplabo. Kijk vooral naar de trend over een week. Een strakke harde training laat op de dag kan je slaap verstoren.',
  },
  bb: {
    titel: 'Body Battery',
    wat: 'Body Battery is een schatting van Garmin van hoeveel energie je hebt, van 0 (leeg) tot 100 (vol), zoals de batterij van een gsm. Slaap en rust laden ze op, training, stress en ziekte laten ze leeglopen. Hier zie je de hoogste stand van de dag, dus hoe goed je na de nacht bent opgeladen.',
    opletten: 'Ook dit is een schatting. Stress op het werk en ziekte laten de batterij net zo goed leeglopen als training. Wordt ze dagen na elkaar niet meer dan half vol, dan heb je meer rust nodig.',
  },
  load_ratio: {
    titel: 'Verhouding van je belasting',
    wat: 'Dit getal vergelijkt je training van de laatste 7 dagen met een gewone week van de laatste 4 weken. 1,0 betekent: deze week was even zwaar als gewoonlijk. 1,2 betekent: 20% zwaarder. Tussen 0,8 en 1,3 bouw je rustig en veilig op.',
    opletten: 'Het is een vuistregel, geen harde grens; de wetenschap is er verdeeld over. Snel opbouwen (boven 1,3) is niet verboden, maar verhoogt de kans op overbelasting, zeker als je herstel tegelijk slechter wordt. Kijk dus samen met je HRV en rusthartslag.',
  },
  load_acute: {
    titel: 'Belasting laatste 7 dagen',
    wat: 'Garmin geeft elke training punten voor hoe zwaar ze was voor je lichaam, op basis van je hartslag en hoe lang je bezig was. Dit getal telt de punten van de laatste 7 dagen op. Een uur rustig fietsen levert weinig punten op, een korte maar harde intervaltraining veel.',
    opletten: 'Het getal op zich vergelijk je niet met anderen. Wat telt is de verhouding met je eigen gewone week (zie de meter eronder) en of je herstel volgt.',
  },
  speed: {
    titel: 'Snelheid',
    wat: 'Je gemiddelde snelheid terwijl je in beweging was, vergeleken met je vorige ritten van ongeveer dezelfde afstand.',
    opletten: 'Wind, hoogtemeters, groepsrijden en het parcours wegen zwaarder dan je vorm. Vergelijk daarom vooral ritten op hetzelfde parcours of indoor.',
  },
  pace: {
    titel: 'Tempo',
    wat: 'Hoeveel tijd je gemiddeld nodig had per kilometer, vergeleken met je vorige loopsessies van ongeveer dezelfde afstand. Lager is sneller.',
    opletten: 'Warmte, heuvels en vermoeidheid maken je trager zonder dat je conditie daalt. De hartslag erbij vertelt of het je meer moeite kostte.',
  },
  hr: {
    titel: 'Gemiddelde hartslag',
    wat: 'Hoe hard je hart gemiddeld werkte tijdens deze sessie, vergeleken met je vorige sessies van ongeveer dezelfde afstand. Lager bij hetzelfde tempo betekent meestal betere conditie.',
    opletten: 'Warmte, te weinig drinken, koffie, slecht slapen of een beginnende ziekte duwen je hartslag omhoog. Een hogere hartslag bij een trager tempo is een signaal om rustiger te doen.',
  },
  cad_bike: {
    titel: 'Trapfrequentie',
    wat: 'Hoeveel keer per minuut je pedalen rondgaan. Veel wielrenners rijden op het vlakke tussen 80 en 95 omwentelingen per minuut.',
    opletten: 'Er is geen juiste waarde voor iedereen. Heel laag (onder 70) op het vlakke belast je knieën en spieren meer; schakel dan lichter. Bergop en in de tijdrit is een lagere frequentie normaal.',
  },
  cad_run: {
    titel: 'Pasfrequentie',
    wat: 'Hoeveel stappen je per minuut zet. Veel lopers zitten tussen 160 en 180 stappen per minuut; sneller lopen geeft vanzelf een hogere frequentie.',
    opletten: 'Forceer geen getal. Een iets hogere frequentie met kortere passen kan de schok op knieën en schenen verminderen, maar verander het geleidelijk.',
  },
  stride: {
    titel: 'Paslengte',
    wat: 'De gemiddelde afstand per stap. Ze hangt af van je tempo, je lengte en het terrein.',
    opletten: 'Een plots kortere paslengte bij hetzelfde tempo kan op vermoeidheid wijzen. Bewust grote passen nemen (ver voor je lichaam landen) verhoogt de belasting op je benen.',
  },
  power: {
    titel: 'Gemiddeld vermogen',
    wat: 'Hoeveel watt je gemiddeld op de pedalen zette, gemeten door je vermogensmeter of de trainer. Vermogen hangt niet af van wind of helling en is daarom de eerlijkste maat voor je inspanning.',
    opletten: 'Stilstaan en freewheelen trekken het gemiddelde naar beneden. Vergelijk ritten met dezelfde soort inspanning. Indoor en buiten kunnen enkele procenten verschillen door de meter.',
  },
  elev: {
    titel: 'Hoogtemeters',
    wat: 'Hoeveel meter je in totaal klom. Meer hoogtemeters maken een rit zwaarder bij dezelfde afstand.',
    opletten: 'Indoor of op een trainer is het een berekende waarde. De barometer van een horloge kan bij weersveranderingen enkele meters afwijken.',
  },
  efficiency: {
    titel: 'Afstand per hartslag',
    wat: 'Hoeveel meter je aflegt per hartslag, vergeleken met je vorige sessies van ongeveer dezelfde afstand. Meer meter per hartslag betekent: hetzelfde werk kost je minder moeite.',
    opletten: 'Wind, warmte en hoogtemeters wegen mee. Kijk naar de trend over enkele weken, niet naar één sessie.',
  },
  zones: {
    titel: 'Tijd per hartslagzone',
    wat: 'Hoeveel procent van de sessie je hartslag in elke zone zat. Zone 1 en 2: rustig, je kan nog praten; dit bouwt je basis. Zone 3: stevig tempo. Zone 4 en 5: zwaar en kort, dit traint je snelheid maar vraagt herstel.',
    opletten: 'Je zones komen uit Garmin en kloppen alleen als je maximale hartslag of lactaatdrempel goed ingesteld is. De meeste trainers raden aan om ongeveer 80% van je trainingstijd rustig te trainen.',
  },
  wear: {
    titel: 'Slijtage',
    wat: 'Hoeveel kilometer dit onderdeel al gereden heeft tegenover de grens die je zelf instelde. De balk loopt vol naarmate de grens nadert.',
    opletten: 'Kilometers zijn een richtlijn. Regen, modder en onderhoud bepalen hoe snel iets slijt. Een versleten ketting slijt ook je cassette en kettingbladen; meet ze daarom geregeld met een kettingmeter.',
  },
}

export const insightIds = Object.keys(INFO)

/* ---------- wat betekent het nu, wat kan je doen ---------- */

function judge (id, c) {
  switch (id) {
    case 'hrv': {
      if (c.v == null) return null
      let lo = c.lo, hi = c.hi, bron = 'je bereik volgens Garmin'
      if (!lo || !hi) {
        const n = ownNormal(c.series)
        if (!n) return { kort: 'Nog geen eigen normaal', nu: 'Er zijn nog te weinig nachten om je eigen normaal te bepalen (minstens 7).', doen: 'Draag je horloge elke nacht; daarna vergelijkt Ridebase met jezelf.' }
        lo = Math.round(n.mean - n.sd); hi = Math.round(n.mean + n.sd); bron = `je gemiddelde van ${n.n} nachten`
      }
      const below = streak(c.series, x => x < lo)
      if (c.v < lo) return {
        tone: 'w', kort: below >= 3 ? `${below} nachten onder je normaal: herstel eerst` : 'Vandaag rustiger of korter',
        nu: `${c.v} ms ligt onder jouw normaal van ${lo} tot ${hi} ms (${bron}).${below >= 3 ? ` Dat is al ${below} nachten op rij.` : ''}`,
        doen: below >= 3 ? 'Plan een paar rustige dagen: alleen zone 1 en 2, of rust. Slaap meer en beperk alcohol. Voel je je ziek, train dan niet.' : 'Kies vandaag een rustige of kortere training. Zware intervallen kunnen wachten tot je HRV terug in je bereik zit.',
      }
      if (c.v > hi) return { tone: 'b', kort: 'Goed hersteld', nu: `${c.v} ms ligt boven jouw normaal van ${lo} tot ${hi} ms.`, doen: 'Meestal een teken van goed herstel: een zware training kan. Voel je je toch moe of ziek, luister dan naar dat gevoel.' }
      return { tone: 'ok', kort: 'Train zoals gepland', nu: `${c.v} ms ligt binnen jouw normaal van ${lo} tot ${hi} ms. Je lichaam is normaal hersteld.`, doen: 'Je kan trainen zoals gepland, ook een zwaardere training als die op je plan staat.' }
    }
    case 'rhr': {
      if (c.v == null) return null
      const avg = c.avg ?? ownNormal(c.series)?.mean
      if (avg == null) return { kort: 'Nog geen eigen normaal', nu: 'Er zijn nog te weinig nachten om je normale rusthartslag te bepalen.', doen: 'Draag je horloge elke nacht.' }
      const d = c.v - avg, up = streak(c.series, x => x >= avg + 5)
      if (d >= 5) return { tone: 'w', kort: up >= 2 ? `${up} dagen duidelijk hoger: rust` : 'Duidelijk hoger: rustig aan', nu: `${c.v} bpm is ${Math.round(d)} slagen boven je normaal van ${Math.round(avg)} bpm.`, doen: 'Train vandaag rustig of neem rust. Drink voldoende en slaap goed. Blijft ze hoog of voel je je ziek, dan niet trainen.' }
      if (d >= 3) return { tone: 'w', kort: 'Iets hoger: let op je herstel', nu: `${c.v} bpm is ${Math.round(d)} slagen boven je normaal van ${Math.round(avg)} bpm.`, doen: 'Nog geen reden om je plan om te gooien. Kijk of je HRV en slaap ook minder zijn; dan rustiger.' }
      return { tone: 'ok', kort: '', nu: `${c.v} bpm ligt dicht bij je normaal van ${Math.round(avg)} bpm. Een verschil van een paar slagen is gewone schommeling.`, doen: 'Je kan trainen zoals gepland. Je rusthartslag geeft vandaag geen teken van vermoeidheid.' }
    }
    case 'sleep': {
      if (c.v == null) return null
      const n = ownNormal(c.series)
      const rel = n ? ` Je gemiddelde is ${Math.round(n.mean)}.` : ''
      if (c.v < 60) return { tone: 'w', kort: 'Matige nacht: houd het licht', nu: `Slaapscore ${c.v}: matig.${rel}`, doen: 'Houd de training vandaag licht en ga vroeger slapen. Vermijd laat op de avond nog zwaar te trainen.' }
      if (c.v < 80) return { tone: 'ok', kort: '', nu: `Slaapscore ${c.v}: goed.${rel}`, doen: 'Je sliep goed genoeg om normaal te trainen. Wil je beter scoren, ga dan iets vroeger slapen of beperk schermen voor het slapengaan.' }
      return { tone: 'ok', kort: 'Klaar voor een zware training', nu: `Slaapscore ${c.v}: uitstekend.${rel}`, doen: 'Goede dag voor een zwaardere training, als de rest ook meezit.' }
    }
    case 'bb': {
      if (c.v == null) return null
      const low = streak(c.series, x => x < 50)
      if (c.v < 50) return { tone: 'w', kort: low >= 3 ? `${low} dagen half leeg: meer rust` : 'Weinig opgeladen: rustig aan', nu: `Je Body Battery kwam vannacht maar tot ${c.v}.${low >= 3 ? ` Al ${low} dagen onder 50.` : ''}`, doen: 'Kies een lichte training of rust, en plan een vroege nacht.' }
      return { tone: 'ok', kort: '', nu: `Je Body Battery kwam vannacht tot ${c.v}: meer dan half vol.`, doen: 'Je bent voldoende opgeladen om te trainen zoals gepland.' }
    }
    case 'load_ratio': {
      if (c.v == null) return null
      const r = nl(c.v, 2)
      if (c.v < 0.8) return { tone: 'b', kort: 'Lichter dan gewoonlijk', nu: `${r}: deze week minder dan je gewone week.`, doen: 'Prima als rustweek of na ziekte. Blijft het weken zo, dan daalt je conditie langzaam.' }
      if (c.v <= 1.3) return { tone: 'ok', kort: 'Geleidelijke opbouw', nu: `${r}: in balans met je gewone week.`, doen: 'Ga zo door. Wil je opbouwen, verhoog dan per week met ongeveer 10%.' }
      if (c.v <= 1.5) return { tone: 'w', kort: 'Snelle opbouw: herstel in het oog', nu: `${r}: deze week duidelijk zwaarder dan gewoonlijk.`, doen: 'Plan de komende dagen minstens één rustige dag en let op je HRV en rusthartslag.' }
      return { tone: 'w', kort: 'Te snel opgebouwd: rustdagen inlassen', nu: `${r}: deze week veel zwaarder dan je gewone week.`, doen: 'Las twee rustige dagen in voor je weer zwaar traint. De kans op overbelasting is nu groter.' }
    }
    case 'load_acute':
      return c.v == null ? null : { kort: '', nu: `${c.v} punten belasting in 7 dagen.`, doen: 'Kijk naar de tegel "Tegenover 4 weken": die vergelijkt deze week met je gewone week.' }
    case 'speed': case 'pace': case 'hr': {
      if (!c.s) return { kort: '', nu: 'Nog geen vergelijkbare sessies om mee te vergelijken.', doen: 'Vanaf twee sessies met ongeveer dezelfde afstand zie je hier je evolutie.' }
      const [txt, tone] = c.s
      const doenMap = {
        speed: { ok: 'Sneller dan gewoonlijk: kijk of je hartslag gelijk bleef, dan ben je echt fitter.', w: 'Trager dan gewoonlijk: wind of parcours? Zo niet, kijk dan naar je herstel.', b: 'Zoals gewoonlijk.' },
        pace: { ok: 'Sneller dan gewoonlijk: kijk of je hartslag gelijk bleef, dan ben je echt fitter.', w: 'Trager dan gewoonlijk: warmte, heuvels of vermoeidheid? Een rustigere week kan helpen.', b: 'Zoals gewoonlijk.' },
        hr: { ok: 'Lagere hartslag dan gewoonlijk: bij hetzelfde tempo een teken van betere conditie.', w: 'Hogere hartslag dan gewoonlijk: warm, moe of niet genoeg gedronken? Doe de volgende training rustig.', b: 'Zoals gewoonlijk.' },
      }
      const same = txt === 'Zoals gewoonlijk'
      const t = id === 'hr' ? txt.replace(/^(\d+) /, '$1 slagen ') : txt
      return { tone, kort: '', nu: same ? 'Zoals gewoonlijk, vergeleken met je vorige sessies met ongeveer dezelfde afstand.' : `${t} dan je vorige sessies met ongeveer dezelfde afstand.`, doen: doenMap[id][tone] || doenMap[id].b }
    }
    case 'cad_bike': {
      if (c.v == null) return null
      if (c.v < 70) return { tone: 'w', kort: 'Laag: schakel lichter', nu: `${c.v} omwentelingen per minuut is laag voor een gewone rit.`, doen: 'Schakel lichter en trap sneller rond; dat spaart je knieën en spieren. Bergop of in een tijdrit is laag wel normaal.' }
      return { tone: 'ok', kort: '', nu: `${c.v} omwentelingen per minuut: een gangbare trapfrequentie.`, doen: 'Je hoeft niets te veranderen. Draai je bergop veel trager, schakel dan iets lichter.' }
    }
    case 'cad_run': {
      if (c.v == null) return null
      if (c.v < 155) return { tone: 'b', kort: 'Eerder laag', nu: `${c.v} stappen per minuut ligt aan de lage kant.`, doen: 'Probeer geleidelijk iets kortere, snellere passen (5% meer per keer). Bij rustig lopen is een lagere frequentie normaal.' }
      return { tone: 'ok', kort: '', nu: `${c.v} stappen per minuut: een gangbare pasfrequentie.`, doen: 'Je hoeft niets te veranderen.' }
    }
    case 'efficiency': return c.text ? { kort: '', nu: c.text, doen: 'Volg de trend over enkele weken; één sessie zegt weinig.' } : null
    case 'zones': {
      const z = c.zones || []; if (!z.length) return null
      const pct = i => z.find(x => x.i === i)?.pct || 0
      const easy = pct(0) + pct(1), hard = pct(3) + pct(4)
      if (hard >= 30) return { tone: 'w', kort: 'Intensief: plan herstel', nu: `${hard}% van de tijd in zone 4 en 5.`, doen: 'Een zware sessie: plan morgen een rustige dag of rust.' }
      if (easy >= 70) return { tone: 'ok', kort: 'Rustige duurtraining', nu: `${easy}% van de tijd in zone 1 en 2.`, doen: 'Goed voor je basisconditie. Zo hoort het grootste deel van je trainingen eruit te zien.' }
      return { tone: 'b', kort: 'Gemengde intensiteit', nu: `${easy}% rustig (zone 1–2), ${pct(2)}% stevig (zone 3), ${hard}% zwaar (zone 4–5).`, doen: 'Prima af en toe. Veel ritten in zone 3 vermoeien zonder veel extra winst: maak rustig echt rustig en zwaar echt zwaar.' }
    }
    case 'wear': {
      if (!c.info) return null
      const p = Math.round(c.info.pct * 100)
      if (c.info.pct >= 1) return { tone: 'w', kort: 'Vervangen', nu: `${p}% van je grens bereikt.`, doen: 'Vervang dit onderdeel. Wacht je te lang, dan slijten andere onderdelen mee.' }
      if (c.info.pct >= 0.85) return { tone: 'w', kort: 'Bijna op: plan vervanging', nu: `${p}% van je grens bereikt.`, doen: 'Bestel alvast een nieuw onderdeel en controleer het bij je volgende onderhoud.' }
      return { tone: 'ok', kort: '', nu: `${p}% van de grens die je instelde.`, doen: 'Dit onderdeel heeft nog marge. Je hoeft nu niets te doen.' }
    }
    default: return { kort: '', nu: '', doen: '' }
  }
}

export function insight (id, ctx = {}) {
  const info = INFO[id]
  if (!info) return null
  const j = judge(id, ctx)
  if (!j) return null
  return { id, titel: info.titel, wat: info.wat, opletten: info.opletten, tone: j.tone || 'n', kort: j.kort || '', nu: j.nu || '', doen: j.doen || '' }
}

// Algemene status voor een tegel, gelijk voor elk cijfer: de kleur zegt het, het woord past overal.
// ok = groen, b/mid = blauw (neutraal), w/bad/hot = oranje.
export function statusWord (tone) {
  if (tone === 'ok' || tone === 'good') return 'Goed'
  if (tone === 'w' || tone === 'bad' || tone === 'hot') return 'Let op'
  return 'Normaal'
}
