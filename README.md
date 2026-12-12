# Ordejakt

Sortera bokstäverna till rätt ord. Tre nivåer med 4, 5 och 6 bokstäver, bild och uppläst ord – för åk 1–3.

![Ordejakt](public/kort.png)

**Spela:** https://ordejakt.skolappar.org · **På Skolappar:** [skolappar.org/app/ordejakt](https://www.skolappar.org/app/ordejakt) · öppen källkod (MIT)

## Om appen

Ordejakt är ett lugnt ordspel för den som just börjat läsa. Ett ord i taget: en bild visas, bokstäverna ligger blandade på en rad och barnet trycker dem i rätt ordning tills ordet står i rutorna.

Alla ord kan lyssnas på (uppläst svenska), så den som inte knäckt läskoden än kan spela på hörsel och bild. Fel ordning kostar ingenting: bokstäverna går tillbaka och barnet får försöka igen. En stjärna delas ut när ordet blir rätt på första försöket – inte för att straffa, utan för att visa sitt eget flyt.

Nivå 1 har fyra bokstäver, nivå 2 fem och nivå 3 sex. Åtta ord per nivå, ingen timer, inget som tar slut. Fungerar med fingret på iPad och i mobil, allt ryms på skärmen utan att man behöver scrolla.

## Läroplanen

Ordejakt följer Lgr22 och tränar det här centrala innehållet:

- **Svenska, åk 1–3 – Läsa och skriva:** Gemensam och enskild läsning. Sambandet mellan ljud och bokstav. Strategier för att avkoda, förstå och tolka ord, begrepp och texter. (SV.1-3.1.1)
- **Svenska, åk 1–3 – Läsa och skriva:** Att återge delar av innehållet i olika texter samt resonera om budskap i texterna och jämföra med egna erfarenheter. (SV.1-3.1.2)

## Om Skolappar

Ordejakt är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Ordejakt körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Filer

```
public/index.html      startskärm, spelplan, overlay
public/app.js          ordbank + motor (ren kod) + UI  – verify.mjs läser kärnan
public/styles.css
public/ljud/           77 mp3 + lines.js (text -> fil) + rosten.js (spelare)
public/bild/           Twemoji-SVG + bord/kudde/tacke.svg (egna) + bilder.js (emoji -> fil)
public/kort.png        kortbild 1200x900 (nivå 2)
verify.mjs             node verify.mjs  -> 0 fel
tools/genljud.mjs      bygger om mp3 + lines.js (kräver SHIPHOLM_API_KEY)
tools/genbild.mjs      hämtar Twemoji-SVG + bilder.js
tools/playtest.mjs     spelar appen i headless Chromium via CDP
Dockerfile             nginx:1.27-alpine, port 8080
deploy/nginx.conf
```

## Kommandon

```
node verify.mjs
python3 -m http.server 8123 --directory public     # lokal förhandskontroll
node tools/playtest.mjs http://127.0.0.1:8123/ --shot /tmp/niva2.png
node tools/genljud.mjs                             # Shipholms röst omni
node tools/genbild.mjs                             # Twemoji 15.0.3 (CC-BY 4.0)
```

Logiken ligger i ett markerat block i `public/app.js` (`KÄRNA … SLUT PÅ KÄRNAN`)
och exporteras till `window.__ordejakt` för test. `verify.mjs` kör blocket i Node
utan DOM och prövar ordbank, blandning, klickmappning och hela rundor med felsvar.

Bilderna i `public/bild/` är Twemoji (Twitter/X), CC-BY 4.0 – se
`public/bild/LICENSE.md`; bord, kudde och täcke är egna bilder i samma stil.

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
