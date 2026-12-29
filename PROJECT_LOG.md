# FIFABABYBOYS – projektlogg

## 2026-12-16
Utvecklingsgren: feature/commentators-news-v2. Före denna logg var grenen identisk med main (d4213b061fa6b45f29581991d3178ae6a36506f9). Inga funktionella ändringar verifierade ännu.

## Inför fredag 18 december
- [x] (testad lokalt) Kommentatorerna 2.0: 500 korta, varierade, situationsanpassade repliker; förbered utbytbar kommentarsgenerator för framtida AI.
- [x] (testad lokalt, ej mot Supabase) Breaking News även under pågående match.
- [x] (testad lokalt, ej mot Supabase) Felsök och testa kvarvarande nyheter i kön, särskilt slumpmässiga triggers.
- [x] (testad lokalt) Publikt arkiv för tidigare visade nyheter.

Ingen AI-integration, inga nya abonnemang. Undvik onödiga tekniska risker.

## Arbetsmetod
Läs små relevanta kodavsnitt. Spara varje del i separata commits. Uppdatera denna logg med ändrade filer, testresultat, kvarstående problem och nästa steg. Markera inte tester som godkända om de inte körts. Behåll main oförändrad tills ändringarna granskats och testats.

Nästa steg: kartlägg befintlig kommentatorslogik och skapa situationsindelad kommentarsbank.

## 2026-12-16 – Claude
Ändrade filer: index.html, breaking-news-bridge.js, api/news-event.js, api/news-event-rules.js, api/news-archive.js.
Nya filer: commentator-engine.js, commentator-lines.js, tests/news-rules.test.js. Ingen SQL-ändring krävs.

Orsaker till nyheter som fastnade:
- Bara en nyhet fick visas per avslutad match. Slumpnyheter och milstolpar lottades mot varandra, och en milstolpe som förlorade lottningen kom aldrig tillbaka.
- "Mål i rad" var avstängd i koden. Nu sparas målordningen i match.goalLog.
- Gammal inloggningstoken användes efter förnyelse, så enstaka händelser gav 401 och tappades.
- "Första mål för kvällen" krävde att ingen annan hade gjort mål i tidigare matcher.

Kommentarer: nytt urval utan upprepning per spelkväll. Inga nya repliker skrivna; egna läggs i commentator-lines.js.

Test: node --test tests/news-rules.test.js (9 godkända) samt simulerad spelkväll i webbläsare med låtsasdatabas.
Kvar: testa på Vercel-förhandsvisning. Motståndarmål registreras först efter matchen, så kvittering/ledning kan inte kommenteras live.

## 2026-12-16 – Kommentatorerna 2.0
commentator-bank.js: 510 nya korta repliker för de påhittade figurerna Pixel-Holmgren och Pixel-Glenn, uppdelade per figur, händelse och spelare, plus 20 dialoger. Äldre rader används som reserv. Raderna om verkliga karriärer (Atalanta, Premier League m.m.) används inte längre, eftersom figurerna inte är verkliga personer.
Beslut: ingen knapp för motståndarmål. Inga arkiverade artiklar döljs.
Test: node --test tests/*.test.js (13 godkända) och simulerad spelkväll.

## 2026-12-16 – Lösenord på nyhetsarkivet
api/news-archive.js kräver BREAKING_NEWS_PASSWORD. Undantag: ?live=1 ger bara nyheter som avslöjats de senaste 5 minuterna, så att Breaking News når alla skärmar. Ändrade även breaking-news-bridge.js och news-archive.html. Ingen databasändring.
Test: 16 godkända samt simulerad spelkväll med admin och besökare.

## 2026-12-16 – Målfiranden på alla skärmar
index.html: om Realtime är nere kontrolleras senaste händelsens id varannan sekund. Tidigare hämtades data var 30:e sekund, men firanden äldre än 15 sekunder visas inte och kunde därför missas.
Test utan Realtime: firandet syntes på besökarens skärm efter cirka 1 sekund (tidigare inte alls).

## 2026-12-16 – 16 nya nyhetstriggar
assist_to, all_score, team_goals_match, team_goals_evening, final_start, match_win, match_loss, win_streak, loss_streak, match_blank, goal_drought, tournament_win, tournament_loss, evening_babyboy, derby_ifk, derby_hacken. Menyn är uppdelad i fyra grupper.
Nytt fält match.assistLog (vem som assisterade varje mål) sparas bredvid match.goalLog. Befintlig statistik ändras inte. Ingen SQL-ändring.
Test: alla 34 alternativ från knapptryck till nyhet och genom formulärets inskick, 5 negativa fall, 17 enhetstester.

## 2026-12-16 – Finputsning av utseendet
polish.css (ny, laddas sist): derbybannern delas i två rader på mobil, större mål- och assistknappar, diskretare minusknappar, jämn meny, fast rubrikrad på undersidor, luft mellan knappar och läsbara tabeller. Bara utseende. Ta bort <link>-raden i index.html för att återställa.

## 2026-12-16 – Göteborgsbakgrund och hyllning av Kvällens Babyboy
goteborg.webp och logo.webp är samma bilder som redan låg inbäddade i index.html. Bakgrunden visas på alla undersidor och i nyhetsarkivet. Priser har en stor hyllning (renderAwards); uträkningen av vinnaren är oförändrad. Historikens innehåll och uppbyggnad är orörda.

## 2026-12-16 – Ny logga
logo.webp är nu ett klubbmärke med Älvsborgsbron, fotboll och tre stjärnor i spelarnas färger. Används på startsidan och i nyhetsarkivet. Den gamla loggan finns i Git-historiken.

## 2026-12-17 – Fler målfiranden
Fyra nya bilder var för Jonatan, August och Isak (firanden/, celebrations.js). Alla bilder visas en gång i slumpad ordning innan någon upprepas. De hämtas i förväg, och en originalbild visas om en fil saknas.

Duofiranden: listan DUOS i celebrations.js. mal/assist = bara åt det hållet, par = åt båda hållen. Visas varannan gång när en bild passar.

## 2026-12-17 – Rörliga porträtt (förberett)
portraits.js: en grundbild och korta gester (2–5 s) var 10–90:e sekund, i egen takt för varje spelare. Tomma listor eller saknade bilder ger det gamla porträttet. Alla tre är inlagda (portratt/), genomskinlig bakgrund, inrättade så att kroppen ligger still.

## 2026-12-17 – Neonstil, egna ikoner och effekter
- `neon.css`: neonramar i spelarfärg, guldram för kommentatorerna, cyan för övriga rutor, glansiga knappar, samma stil på undersidorna. Historikens innehåll och ordning är orörda.
- `ui-extras.js` + `ikoner/` (23 pixelikoner): byter emojis mot ikoner i visningen, aldrig i sparad data. Inte i inskrivna nyheter eller pratbubblor. Saknas en bild visas emojin.
- Krona till ensam ledare i kvällens poängliga, blixt i kortet efter målfirandet, tydlig fyllning på rött kort, puls på LIVE under match.
- Återställa: ta bort raderna för `neon.css` och `ui-extras.js` i `index.html`.
- Rättning samma dag: Historikens kort var för smala för tabellen på dator (Poäng/Rött hamnade utanför). Korten är nu minst 350 px. Kontrollerat i 21 skärmbredder, 320–1920 px, på fem undersidor.
- Ny logga `logo-retro.webp` (pixelstil, spelarna framför en retrosol) på startsidan och i nyhetsarkivet. Gamla `logo.webp` ligger kvar.

## 2026-12-20 – AI-karaktärerna, steg 1 (utan röst)
Nya filer: `ai-scenes.js` (scenmotor + krokar), `ai-lines.js` (exempelrepliker med riktig statistik), `ai-scenes.css`, `ai/` (83 webp-bilder från Marlins ChatGPT-paket), `tests/ai-lines.test.js`.
Ändrat: `index.html` (tre rader före breaking-news-bridge), `breaking-news-bridge.js` (tidningen väntar tills en scen är klar).
- Olof Pund-intervju när var 3:e match under kvällen sparas (matchens lirare = flest poäng, lika = slump). 3 frågor + 3 svar.
- Presskonferens när en match skapas med fas Sextondels-/Åttondels-/Kvarts-/Semifinal. Scen A/B/C slumpas, hela bilden byts när någon pratar.
- Studion när en match skapas med fas Final: Pixel-Wenström + 2 slumpade experter.
- Curva Babyboys när en turnering avslutas första gången: 3 av 5 värdar, FaceTime-samtal till slumpad spelare med en av 20 bakgrunder.
- Ballon d'Baby-galan vid årets första spelkväll (gäller året innan, HIST + nya kvällar). Priser visar alla års vinnare och kan spela upp galan. Delat pris vid lika.
- Ramsor som text vid 25 % av målen (samma utfall på alla skärmar, räknas fram ur händelsens id).
- Megafonknappen i verktygsraden sparar `bb-ai-muted` i webbläsaren; `window.bbVoicesMuted()` och händelsen `bb-mute-change` används av rösterna i steg 3.
- Scenerna skickas som `state.lastLiveEvent` (kind `aiScene`), så alla skärmar visar samma repliker. Hoppa över hos admin stänger scenen på alla skärmar (kind `aiSceneSkip`). De senaste 30 scenernas text sparas i `state.aiLog` (minne för steg 2).
- Inställningar har förhandsvisningsknappar för varje scen (bara lokalt, sparas inte).
- Utan röst: varje replik visas 2,6–9,5 s beroende på längd, munnen växlar stängd/öppen under tiden. Nästa-knapp och piltangent hoppar fram.
Test: `node --test tests/*.test.js` (21 godkända). Hela kvällen simulerad i webbläsare med låtsasdatabas: gruppspel, sextondel (presskonf), kvartsfinal (presskonf + Olof efter match 3), final (studio), turneringsavslut (podd), ny kväll 2027 (gala 2026, bara en gång). Besökarskärm: scen + hoppa över via delad händelse. Mobil 390 px kontrollerad.
Ej klart: AI-nyheterna "Från redaktionens AI" (behöver en ny kolumn i babyboys_news). Inte testat mot riktiga Supabase eller på Vercel.
Stäng av: ta bort de tre ai-raderna i index.html.

## 2026-12-20 – AI-nyheter "Från redaktionens AI"
Databas (Marlins ok): ny kolumn `babyboys_news.source` ('redaktionen' som standard, eller 'ai'), se `sql/ai-news-source.sql`. 15 AI-nyheter inlagda, AVSTÄNGDA (is_active=false) tills koden är live.
Bilderna ligger på sidan (`ai/news/*.webp`, gjorda av befintliga figurbilder, spelarnas utseende orört). `image_path` = `site:ai/news/<namn>.webp`; news-event, news-reveal och news-archive pekar då direkt på filen i stället för Storage.
`source` skickas med till tidningen och arkivet, som visar märket 🤖 FRÅN REDAKTIONENS AI. Nyhetsredaktionen godtar `site:`-bilder och nollställer inte source vid redigering.
Test: tidningen med AI-märke i webbläsare (låtsat arkivsvar), 21 enhetstester, syntaxkontroll av api/.

## 2026-12-20 – Menyknapp Ballon d'Baby
Marlins önskan: menyknappen Turneringar (visade bara Historik för besökare) heter nu Ballon d'Baby och öppnar en egen gala-sida med varje års pristagare och hela årsstatistiken (mål, assist, poäng, rött). Priser har en knapp dit. Admin startar ny turnering via Ny match när förra turneringen är avslutad (öppnar turneringsrutan direkt), samt som förut via Spelkväll.

## 2026-12-20 – Placering
Intervjun: spelarnas byster flyttade nedåt så att kroppen går ut i bildkanten (bottom -9 %, Olof -4 %). Studion: alla tre mindre (17 % bredd) och placerade i stolarna bakom bordet.

## 2026-12-20 – AI-karaktärer steg 2: Claude skriver replikerna live
- Ny server-funktion `api/ai-scene.js` (endast admin). Läser karaktärsprofiler från den privata tabellen `babyboys_ai_profiles` (RLS utan policies, bara service-nyckeln), minne från `state.aiLog` och senaste nyhetsrubrikerna, och låter `claude-opus-5-5` (effort low, strukturerad JSON, prompt caching, server-side fallbacks) skriva om mallens repliker i karaktär. Samma talare och ordning som mallen, så bilder/munrörelser fungerar som förut.
- `ANTHROPIC_API_KEY` finns bara i Vercel. `package.json` lägger till `@anthropic-ai/sdk`, `vercel.json` ger funktionen 60 s.
- Klienten (`ai-scenes.js`): admin hämtar live-repliker (max 35 s, laddningsruta) innan scenen sänds till alla skärmar; vid fel/timeout/slut på krediter används mallen. Förhandsvisningen i Inställningar har en ruta "Låt Claude skriva replikerna live" och sparar inget.

- Förhandsversioner behöver egen `SUPABASE_SECRET_KEY` (Preview, alla grenar) i Vercel; den gamla var låst till en annan gren.

## 2026-12-20 – Steg 3: röster (ElevenLabs)
- `api/ai-voice.js` (admin): `design` skapar påhittade röster via Voice Design (id sparas i privata `babyboys_ai_profiles` key `voices`), `tts` läser upp en scen till mp3 i Storage-bucketen `babyboys-voices` (publik läsning, rensas efter 2 h, arkiveras aldrig).
- Klienten spelar upp rösten och låter bubblan ligga kvar tills repliken är slut. Megafonen stänger av. Knappen "Skapa rösterna" under Inställningar.

## 2026-12-23 – Röster före Breaking News
- Innan tidningen visas säger Niklas eller Glenn en av tio repliker (`news-intro-lines.js`). Nyhetens id avgör vilken, så att alla skärmar säger samma, och aldrig samma två gånger i rad.
- Admin spelar in dem en gång under Inställningar (`news_intro_make` i `api/ai-voice.js`). Filerna ligger kvar i `babyboys-voices/ai-nyheter/`; servern vägrar spela in en replik som redan finns. Byt replik genom att ge den en ny key.
- Megafonen av, ljud som saknas eller blockeras: tidningen visas direkt som förut. Pågående målkommentar får prata klart först (högst 20 s).

## 2026-12-24 – Storbild, ny mobilvy och Nintendotext
Nya filer: `arena.js`, `arena.css`, `typsnitt/` (Press Start 2P, SIL OFL), `tests/arena.test.js`.
- Storbild på datorn under match (minst 1000 px bred): tidigare möten med vilket lag vi var, stora siffror, mållista, Avsluta match. "Visa knappar" tar fram den vanliga vyn för den matchen.
- Ny mobilvy (`DEFAULT_LOOK` i arena.js). Gamla utseendet väljs under Mer eller Inställningar, per telefon (`bb-mobil-look`).
- Ångra bygger på `match.acts` (knapptrycken i ordning, även rött kort). Ångrat mål behåller passningen i tio sekunder.
- "Vem passar vem" i Statistik är dold tills admin slår på den (`state.showPasses`).
- Återställa: ta bort raderna för arena.js och arena.css i index.html.
Test: `node --test tests/*.test.js` (47 godkända) och en simulerad spelkväll med telefon, dator och besökare mot en låtsasdatabas.

## 2026-12-24 – Claude (efter Marlins test av nya mobilvyn)
- Testläget sparas i en egen tabell, `babyboys_test_state` (sql/test-state.sql, måste köras innan sidan publiceras). Mobil och dator läser samma testmatch. Läget avgörs när sidan laddas, och `save()` vägrar blanda testdata och riktig statistik. AI, röster och nyheter anropas aldrig i testläge. "Avsluta testläge" gäller alla enheter; ett test äldre än 12 timmar börjar om.
- Mobilen: hela matchen på en skärm. Tidigare matchers rutor visas bara på datorn (Marlin), kommentatorerna får platsen. På låga skärmar ligger Ångra och Avsluta match bredvid varandra.
- Ångra mål tar även bort assisten till målet.
- Statistik: alla matcher (vinst/oavgjort/förlust) och Rekordboken, räknade i `BB_ARENA.games/records`. Två halvlekar som sparats var för sig räknas som en match.
- Storbilden: admin har mål, assist och Ångra direkt i bilden.
- Inställningar: korten för att spela in/lyssna på ramsor och röster före Breaking News är borttagna (Marlin). Alla 21 ramsor och 10 röster är inspelade och spelas som vanligt. Ska en ny rad spelas in måste kortet tas tillbaka ur git-historiken. Säkerhetskopia (export och import) visas bara för inloggad admin.
- Testläget (rättning): Marlin såg inte om det var på i mobilen. Orsak: enheten var inte inloggad, och meddelandet "Logga in som admin först" låg bakom flikmenyn. Utloggade ser nu Logga in i stället för Starta testläge. Testläget startar aldrig av sig självt. Meddelanden ligger ovanför menyn, gula raden är större och Inställningar visar PÅ/AV. `viewport-fit=cover` + `--top` håller innehållet under klockan när sidan öppnas från hemskärmen.
- Ljud spelas bara på datorn (Marlin): `IS_PHONE` i ai-scenes.js gör mobilen tyst och döljer megafonen där. Mobilen beställer fortfarande kommentatorsrösterna när målet trycks in där. I testläge görs inga nya röster, eftersom de kostar.
- Lagförslagen följer turneringen (Marlin): VM ger bara landslag, Champions League bara klubblag, både för eget lag och motståndare. Landslagen ligger i `BB_NATIONAL_TEAMS` i opponent-teams.js. Lag som skrivs in för hand följer turneringen de skrevs in i.
- pokaler.js + pokaler.css (Marlin 2026-12-24): prisskåp under Priser, Vägen till pokalen, spelarkort överst i Statistik och historik med en rad per kväll. Pokalerna (`ikoner/pokal-cl.png`, `pokal-vm.png`) är egna pixelteckningar; CL-pokalen är ritad efter Marlins foto. Gamla vinster läses ur namnen i `HIST` (🏆).
- Vägen till pokalen visas bara på datorn när en slutspelsmatch avslutas. Den stängs med krysset, Escape eller när nästa match startar. Den ligger alltid under Breaking News och scenerna (z-index 95).
- Prisskåpet visar lagets stjärnor (`ikoner/stjarna.png`) och skyttekung, assistkung och poängkung. För vinster före 23 oktober 2026 läses stjärnorna ur `HIST`-namnet, och kungarna gäller hela kvällen eftersom matcherna inte sparades då.
- Spelarkorten: figurerna kommer upp direkt ur namnbandet, utan mellanrum (Marlin).

## 2026-12-24 – Startsida, VS-skärm, lagalbum och hemligt år (Marlins önskemål)
- hem.js + hem.css: när ingen spelkväll är igång visar Hem dagar sedan sist, senaste babyboyen, senaste pokalen och senaste nyheten. När en kväll startas visas originalsidan. Nyhetsarkivet har lösenord, så själva nyheten visas bara för inloggad admin (`/api/news-archive?latest=1`, admin krävs); andra ser en länk till arkivet.
- VS-skärmen (avstängd i den versionen, görs om, se nedan).
- lagalbum.js + lagalbum-lag.js + lagalbum.css: en ruta per lag i laglistan, tänds vid första vinsten. Räknas ur matcherna, sparar inget. Läggs ett lag till i opponent-teams.js måste det också in i lagalbum-lag.js (testet säger till). Tröjfärgerna är förenklade.
- Statistik visar inte ett års siffror förrän galan för året har visats (`bbGalaRevealed`). Gäller varje år. Årslistan fylls på automatiskt.

## 2026-12-24 – VS-skärmen i lagens riktiga färger (Marlins önskemål)
- VS-skärmen visas i fyra sekunder på datorn när en match startar. Klick eller Escape stänger. Breaking News väntar tills den är klar.
- matchstall.js ritar motståndarna och albumets tröjor. `ikoner/matchstall.png` har en ruta (38 x 55) per lag i samma ordning som lagalbum-lag.js: översta raden är bakgrundens två färger, ärm och krage, resten tröjans framsida. `ikoner/spelare/1-32.webp` är påhittade spelare från ChatGPT med tröjan i markörfärger. Läggs fler till ska `LOOKS` i matchstall.js få en bokstav per spelare.
- Ställen är förenklade efter hemmaställen på Wikipedia/Wikimedia Commons (CC BY-SA, källan står i albumet). Där mönsterbilden inte gått att hämta används lagets grundfärger och vanliga mönster.
- Tre av 32 spelare slumpas inför varje match. Landslagens blandning står i `NATIONS` i matchstall.js.
- Egna lag utanför listan får ett neutralt ställ.
- Isak, Jonatan och August har slumpade matchposer: `ai/pos/<namn>-<nr>.webp`, antal per person i `MATCH_POSES` i hem.js. Den som saknar poser får sin vanliga bild.

## 2026-12-25 – Lagalbumet: mötta lag och klick (Marlins önskemål)
- Tre lägen: guld = slaget, blått = mött men inte slaget, mörk siluett = aldrig mött. Klick på ett mött lag visar alla matcher: vilket lag de var, datum, fas, resultat, mål och assist per person. Räknas ur matcherna, sparar inget.

## 2026-12-25 – Egna inlogg och Min karaktär (Marlins önskemål)
- August och Jonatan loggar in med mejl. Admin skapar inloggen under Inställningar och får ett tillfälligt lösenord att lämna över; servern släpper inte in någon förrän det är bytt. Glömt lösenord: admin trycker på samma knapp igen.
- konto.js sköter inloggningen i webbläsaren (även nyhetsarkivet), api/konto.js kontona, api/_konto.js vem som är inloggad. Rättigheter per person står i `RIGHTS` i api/_konto.js och kontrolleras med `can()`.
- Vem kontot tillhör ligger i Supabase `app_metadata.babyboys_player`. Inga nya tabeller. `state.admin` gäller bara admin, `role` gäller alla inloggade.
- "Håll mig inloggad" är förvalt på mobilen men inte på datorn. Då sparas inloggningen i localStorage.
- Nyhetsredaktionen och arkivet öppnas av inlogget. Det gamla gemensamma lösenordet fungerar tills vidare också (`BREAKING_NEWS_PASSWORD`).
- Min karaktär: tillägg sparas som egna rader i `babyboys_ai_profiles` med nyckeln `eget:<namn>:<tid>`. De kan bara läggas till, visas bara för den som skrev dem och skickas till AI:n som citat (`ownFacts` i api/ai-scene.js), högst 3000 tecken per person.

## 2026-12-25 – Derbyt i sidans nya stil (Marlins önskemål)
- derby.js + derby.css ersätter den gamla derbykoden i index.html (och dess tre inbäddade banners). Resultaten ligger kvar i `state.derbyMatches` i samma form och räknas aldrig in i statistiken. Första derbyt (2026-10-23, 2-1) står i koden.
- Överst visas senaste derbyt i VS-skärmens stil: vinnaren jublar med konfetti, förloraren står i regnet. Figurerna i matchtröjor ligger i `ai/derby/<namn>-<1-4>.webp` (Marlins ChatGPT-bilder), valda i `POSES_FOR`. Klubbmärkena (`ikoner/derby-*.png`) är utklippta ur den gamla bannern.
- Skryträtten tas av den som vinner och behålls vid oavgjort.
- Resultat läggs in med målknappar som i Avsluta match, bara av admin. `addDerby` anropas av breaking-news-bridge.js som förut.

## 2026-12-25 – Automatiska säkerhetskopior (Marlins önskemål)
- `sql/backups.sql` (måste köras innan sidan publiceras): databasen kopierar själv hela statistiken till `babyboys_backups` när en spelkväll avslutas, och hur det såg ut precis innan en kväll eller minst två matcher försvinner. Ett fel i kopieringen stoppar aldrig en vanlig sparning.
- Prisutdelning och annat som sparas inom 12 timmar kommer med i kvällens kopia, men bara om siffrorna är oförändrade.
- De 20 senaste kvällarna sparas (högst 3 kopior per kväll) och de 20 senaste övriga kopiorna. Ingen kommer åt dem från sidan.
- Inget av det här syns på sidan (Marlin). Vill Marlin ha tillbaka en kopia gör Claude det i databasen med `select public.bb_restore_backup(<id>)`. Den går inte under en pågående spelkväll och sparar alltid först hur det ser ut just nu. Allt i `babyboys_state` byts, även titlar och AI-minnen.
- Den 1:a varje månad sparar `.github/workflows/manadskopia.yml` en kopia utanför databasen, under Actions på GitHub, i 90 dagar.
- Inställningar har kvar en knapp för admin: Ladda ner säkerhetskopia. Filen får datum, tid och antal matcher i namnet. Inläsning av fil är borttagen.

## 2026-12-25 – Året, återblicken efter galan (Marlins önskemål)
- aret.js + aret.css: en återblick per år i stil med Spotify Wrapped, upp till 17 bilder. Räknas ur det som redan är sparat (`BB_ARET.recap`), utan AI och utan att spara något. Bilder utan underlag hoppas över, så 2025 blir kortare.
- Låst tills galan för året har visats (`bbGalaRevealed`). Startas från Ballon d'Baby-sidan eller från rutan som kommer när galan är slut (`BB_ARET.invite`). Spelas bara upp på den skärm där man trycker.
- Visas galan i förväg räknas inga senare kvällar samma år, precis som på galan.
- Matcher, motståndare och passningar räknas bara från de datum då de började sparas; det står på bilderna.
- Årets roligaste nyhet kräver inloggning, som nyhetsarkivet. Sex slumpade nyheter, valet sparas inte.
- Spelartyperna: sex typer i `TYPES`/`TYPE_TEXT`, de tre får alltid var sin.

## 2026-12-25 – Laghjulet (Marlins önskemål)
- laghjul.js + laghjul.css: knappen "Slumpa lag med laghjulet" i rutan Turnering. Man måste välja Champions League (klubblag) eller VM (landslag) först, sedan stjärnnivå och om bara lag ni inte har varit ska vara med. När hjulet stannar fylls turnering, lag och stjärnnivå i. Inget sparas förrän turneringen startas.
- Laget lottas först bland alla som passar valen, så att chansen är lika stor. Hjulet visar sedan högst 12 av dem.
- lag-styrka.js: lagens helhetsbetyg i FC27 från cmtracker.net (databasen 16 december 2026). Arka Gdynia, Polonia Warszawa, Röda Stjärnan, Sabah och Slovan Bratislava saknas där och är inte med i hjulet.
- `STARS` i laghjul.js räknar om betyg till stjärnor. 3,5 och uppåt stämmer med lagen Marlin har skrivit in från spelet och med EA:s lista. Gränserna under 3,5 är en gissning. Marlin ville lägga ut hjulet ändå och kollar tio lag i spelet senare.
- "Stars" på cmtracker och listan på fifagamenews.com är INTE stjärnorna från lagvalet i spelet (de säger emot EA), så använd dem inte.

## 2026-12-25 – Ballon d'Baby-sidan, Inställningar, Historik och Våra lag (Marlins önskemål)
- Ballon d'Baby (`galaSection` i ai-scenes.js): alla tre på scenen med sina priser. Före galan är de skuggor och inget om vinnarna finns i sidan. Efter galan ligger vinnarna bakom knappen "Visa vinnarna", så att den som missade galan kan se den först.
- Inställningar: `renderSettings` i index.html bygger grupper, och `settingCard(grupp, rubrik, ...innehåll)` lägger till en ruta (används av arena.js och ai-scenes.js). `settingSwitch` är reglaget PÅ/AV. Besökare ser bara det de kan använda, plus kostnadsvakten.
- Historik: tröjor vid lagen, och mål, assist och röda kort när man trycker på en match.
- Lagalbum: fliken Våra lag (`ownTeams` i lagalbum.js) med facit per eget lag. Pokaler från kvällar före 23 oktober 2026 är med, men inte matcherna.

## 2026-12-25 – Testa scenerna i testläget (Marlins önskemål)
- I testläget finns rutan "Testa scenerna" i Inställningar (`testScenes` i ai-scenes.js): intervjun, presskonferensen, studion, podden efter vinst och förlust, galan och ramsan. Replikerna är de färdiga i ai-lines.js, så AI och röster anropas aldrig. Spelas bara på skärmen där man trycker och sparas inte.
- Underlaget är en slumpad gammal match. Galan har alltid påhittade siffror.
- "Hemlig scen" visas bara för admin och säger inte vad den är. Avslöja den inte i text som August och Jonatan kan läsa.

## 2026-12-25 – Matchställ för Volendam och Nantes (Marlins bilder)
- De var grå för att de inte finns i FC27 och därför saknas i laglistan. Nu har de egna ställ sist i ikoner/matchstall.png (`EXTRA` i matchstall.js, två rutor var: tröja och ärm). De föreslås inte som motståndare och räknas inte i albumet.
- Örgryte, Fortuna Sittard, Beveren, Cracovia och Argeș Pitești är också ritade efter Marlins foton (`ARMS` pekar ut ärmrutan). De andra 155 lagen som hade förenklade tröjor har nu ställen från Wikipedia.
- Byggs bilden om från början: först matchstall.py, sedan foton.py (projektmappen, designforslag/vs/). Testet i lagalbum.test.js säger till om en gammal pokal har ett lag utan ställ.

## 2026-12-27 – Ligan i laghjulet (Marlins önskemål)
- När hjulet stannar på en klubb visas ligan (`LEAGUES` i laghjul.js) och landet under namnet, så att laget går att hitta i FC27. Landslag har ingen liga. Klubbar utan egen liga i spelet står under Rest of World.
- Inter, Milan och Atalanta heter något annat i spelet; det står också på kortet (`GAME_NAME`). Leicester ligger i EFL League One.

## 2026-12-27 – Podden hyllar turneringens spelare (Marlins önskemål)
- Podden tar i åtta avsnitt av tio upp flest mål, flest assist och turneringens spelare (flest poäng), delat vid lika. Annars pratar värdarna fritt som förut (`podcast` och `podcastFacts` i ai-lines.js).
- Formen: har någon ökat sin andel av lagets poäng, mål eller assist med minst 15 procentenheter sedan förra turneringen tas det oftast upp (`formUp`). Turneringar med färre än tre matcher hoppas över (`previousTour` i ai-scenes.js).
- Jämför bara turneringar, aldrig hela året: det kan avslöja galans vinnare.

## 2026-12-27 – Karaktärerna avslöjar inga nyheter (Marlins önskemål)
- Scenerna får bara nyheter som redan har visats (`shownNews` i api/ai-scene.js, tabellen `babyboys_news_shown`), de 12 senast visade, med hela texten och inte bara rubriken. Förut kom de senast inlagda med, även hemliga.
- Nyheter från de senaste två minuterna hoppas över: de kan vara framlottade men vänta på att scenen ska ta slut.
- Glenns och Niklas målkommentarer får fortfarande inga nyheter (kostnaden).

## 2026-12-27 – August och Jonatan kan testa scenerna (Marlins önskemål)
- Inloggad som August eller Jonatan finns rutan "Testläge" i Inställningar med intervjun, presskonferensen, studion, podden och ramsan (`canTest` i ai-scenes.js). De behöver inte starta något testläge, får inga nya rättigheter i databasen och inget sparas. AI och röster anropas aldrig.
- Galan och "Hemlig scen" visas bara för admin. Rutan nämner dem inte för August och Jonatan.

## 2026-12-27 – Varierade samtal i scenerna (Marlins önskemål)
- scen-amnen.js: `past` letar upp alla sparade möten med motståndaren (via BB_ARENA, så felstavningar räknas rätt) och tidigare finaler. Studion och presskonferensen får dem som underlag. Studion går alltid igenom dem när de finns och är därför 11–13 repliker i stället för 9.
- `plan` lottar ämnen till intervjun, presskonferensen och podden. De fem senaste valen hoppas över (`state.sceneTopics`). En spelares vanligaste käpphäst (Jonatans roll, Isaks fjäsk, Augusts kaptensbindel) får vara med ungefär var femte gång, i högst en replik. Studion har kvar sina vinklar (`STUDIO_ANGLES`).
- Studion ska låta som ett samtal, inte som uppläst statistik. `notable` i ai-lines.js släpper bara fram en spelarsiffra när någon har betydligt mer, någon står helt utan eller det är väldigt jämnt. `STUDIO_TAL` i api/ai-scene.js ger AI:n samma regler.
- `BREDD_TEXT` i api/ai-scene.js säger att planen går före utkastets ämnen. Personligheterna i databasen är oförändrade.
- Fraser ska inte återkomma. De färdiga replikerna i ai-lines.js är många fler, frågor och svar som hör ihop lottas som par, och `rnd` minns i webbläsaren vad som nyss har använts. `wornPhrases` i api/ai-scene.js letar upp fraser som redan har sagts i minst två sparade scener (namn räknas som samma ord) och förbjuder AI:n att använda dem. `FRASER` och `STAT_WAYS` styr resten.
- Personligheten går före variationen: ämnet och orden växlar, aldrig vem personen är. Varje poddvärd har egna repliker i varje del av avsnittet (`HOST` och `HOST_PAIR` i ai-lines.js), `PODD_TAL` beskriver deras röster för AI:n, och `TRAITS` i scen-amnen.js lottar vad varje värd och expert särskilt visar. Podden slutar alltid med hejdå till spelaren och tack till lyssnarna.
- `PERSON` i api/ai-scene.js gäller alla figurer i alla scentyper, även Glenn, Niklas, Zidane och befordringsmötet: profilen ska användas fullt ut. Figurernas egna uttryck får komma tillbaka ibland.
- Skriv aldrig exempelrepliker i AI:ns instruktioner: de blir stående fraser. Skriv principen i stället.

## 2026-12-27 – Svagheter inför nästa spelkväll (Marlins önskemål)
- Nätstrul: ett mål som inte kunde sparas ligger kvar och sparas igen var tredje sekund, med en gul rad tills det är klart. En misslyckad läsning låser inte längre sidan (`setUnsaved`, `loadCloud` i index.html).
- "Nästa", "Hoppa över" och stängda nyheter följs åt mellan mobil och dator (samspel.js, Supabase Realtime broadcast, inget sparas). Reserv: admin skickar en händelse via databasen. Icke-admins mobiler styr aldrig andra skärmar.
- Slutspelets regler ligger i slutspel.js: första mötet i CL avgör inget, VM har inga returer. Vid lika i en avgörande slutspelsmatch frågar "Avsluta match" vem som vann på straffar (`pens` på matchen).
- Glenn och Niklas får veta att motståndarnas mål är okända under matchen och nämner aldrig ställningen.
- Har alla tre 0 poäng tar Olof en slumpad spelare som minst dålig.
- "Korrigera spelkväll" under pågående kväll har knappen Klar i stället för Lås, så att kvällen inte avslutas.

## 2026-12-27 – En nyhet i taget (Marlins önskemål)
- `plan` i api/news-event-rules.js ger högst en nyhet per händelse (mål, rött kort, matchstart, matchslut, turnering, kväll, derby). De andra väntar tills samma sak händer på nytt; `justHappened` jämför med läget före det senaste knapptrycket (`acts`).
- Undantag: milstolpar genom tiderna (`ONCE`) händer bara en gång. Alla nyheter för en milstolpe visas på en gång, även mitt i en match, och då visas ingen annan nyhet.
- Assisten frågar inte längre efter nyheter själv. Den räknas ihop med målet efter, annars kunde ett mål ge två nyheter.
- Slumpnyheter visas efter en match bara när ingen annan nyhet passade.
- Vid matchstart går final och fredagsmys före nyheter om att en ny match startar.

## 2026-12-27 – Pokallyftet (Marlins önskemål)
- När finalens resultat sparas och ni har vunnit, även på straffar, skakar sidans egen champagneflaska, växer, poppar och täcker skärmen. När champagnen rinner av firar Isak, Jonatan och August med CL- eller VM-pokalen tills någon trycker på krysset. Podden kommer som vanligt när turneringen avslutas.
- pokallyft.js: varje skärm ser i statistiken att finalen är nyvunnen (`follow`), så ingen händelse skickas och inget sparas. Finaler som redan var vunna när sidan öppnades firas inte. Ordningen lottas med matchens id som frö och blir därför lika på alla skärmar. Krysset följs åt via samspel.js.
- Skylten visar lagets stjärnor från turneringen (`t.stars`). Saknas de visas ingen stjärnrad.
- Olof och Breaking News väntar tills firandet är stängt. "Vägen till pokalen" visas inte efter en vunnen final, eftersom pokallyftet tar dess plats.
- "Testa scenerna" har två knappar, en per pokal. De spelas bara på den skärmen och kostar inget.
- Bilderna ligger i ai/lyft/ och klipps med klipp.py i projektmappen pokallyft. Varje firande har två bilder som växlar.

## 2026-12-27 – Glenn och Niklas utan ramar, med munnar som rör sig (Marlins önskemål)
- Marlins nya bilder: `ai/kommentator-{niklas,glenn}-{stangd,oppen}.webp`. De ersätter de runda porträtten i kommentatorsrutan, vid Kvällens Babyboy och på derbysidan.
- kommentatorer.js styr munnarna: med röst följer de ljudet (även före Breaking News), utan röst rör de sig ungefär så länge som repliken tar att läsa. Medan rutan visar "…" är de stängda.
- kommentatorer.css ställer figurerna på rutans nederkant. Storleken styrs av kolumnbredden (`--face` i arena.css för mobilen).

## 2026-12-27 – Nya repliker till Glenn och Niklas (Marlins önskemål)
- `commentator-bank-claude.js` har en ny omgång: reservreplikerna vid mål och kort (när AI:n är av, för långsam eller slut på budget) och allt som aldrig är AI (hälsningar, avspark, slutsignal, turneringens början och slut). Raderna från 21 december hade aldrig hörts på en spelkväll och ligger kvar, utom elva svaga.
- Filen kan nu också ha `players` (rader för en viss spelare), `dialog`, `goalRush` och `welcome` (hälsningen när sidan öppnas, ersätter `V8_WELCOMES`). `addClaudeExtras` i ai-scenes.js lägger in dem.
- Filen är offentlig: ta aldrig med något ur spelarnas egna karaktärsbeskrivningar. Aldrig ställningen i matchen.

## 2026-12-27 – Derbysnack i podden (Marlins önskemål)
- Pixel-Hanäs, och bara han, tar upp senaste resultatet från derbyt (`state.derbyMatches`) med den som rings upp. Ingen annan figur börjar prata om derbyt (`BREDD_TEXT` i api/ai-scene.js).
- Ett nytt resultat tas alltid upp första gången Hanäs är med, sedan i ungefär vart fjärde avsnitt med honom. `state.sceneTopics.derby` minns vilket derby som har tagits upp. Kod: `derbyTalk`, `derbyFacts`, `DERBY_ASK` och `DERBY_REPLY` i ai-lines.js.

## 2026-12-27 – 20 nya firanden i pokallyftet (Marlins önskemål)
- `RARE` i pokallyft.js är de 16 spexiga (1 % var, `RARE_CHANCE`) och `EGGS` de fyra hemliga (0,5 % var, `EGG_CHANCE`), varje gång ett nytt firande lottas i `order`. Annars kommer något av de nio vanliga. Lottningen har matchens id som frö, så alla skärmar visar samma.
- De hemliga visar upptakten en gång och stannar sedan på skämtet. Flygvärdinnan är egna bilder som koden låter gå förbi (`walk`).
- Namnet i hennes pratbubbla får aldrig stå i koden, som är öppen. Det ligger under nyckeln `lyft_name` i babyboys_ai_profiles och lämnas bara till inloggade (`action:'lyft_name'` i api/konto.js). Utan inloggning visas repliken utan namn.
- Bilderna hämtas tre firanden i förväg i stället för alla på en gång. hatt-bilderna är nya: hela kepsen syns och pokalen är rättvänd i båda.
- "Hemliga firanden" i "Testa scenerna" syns bara för admin. Bilderna klipps med klipp-nya.py i projektmappen pokalfiranden.

## 2026-12-27 – Sällsynta händelser (Marlins önskemål)
- paskagg.js: streakern (1 match av 100, när resultatet är sparat, matchens id som frö så att alla skärmar visar samma), gåsen som lånar en siffra (1 av 100 gånger Statistik öppnas, högst varannan månad per skärm) och pizzabagaren som svarar i podden (1 av 25). Allt är hemligt för August och Jonatan, så det finns inga testknappar.
- Gåsen ändrar aldrig statistiken, bara vad som syns. Inget tar emot klick. Streakern väntar tills scener, nyheter och rutor är stängda, och uteblir om nästa match har startat.
- Pizzabagarens repliker är färdigskrivna och läggs till i `sendScene`, efter AI:n och minnet.
- Vakternas vrål innehåller ett namn. Det får aldrig stå i koden, som är öppen. Det ligger under `agg_rop` i babyboys_ai_profiles och lämnas bara till inloggade (`/api/konto`).
- Bilderna klipps med klipp.py och klipp-spring.py i projektmappen hemliga-handelser. `FRAMES` är antalet bilder per rörelse.

## 2026-12-28 – Niklas i brun tweed (Marlins önskemål)
- Niklas har brun fiskbensmönstrad kavaj och grön slips, så att han och Glenn inte är likadant klädda. Bara `ai/kommentator-niklas-*.webp` är ändrade. Ansikte och mun är samma som förut.

## 2026-12-27 – Ramsorna: 15 % och alla hörs (Marlins önskemål)
- En ramsa spelas vid 15 % av målen (`CHANT_CHANCE` i ai-scenes.js, förut 25 %). Med 75–150 mål blir det ungefär 11–23 per kväll.
- Ingen ramsa kommer igen förrän skyttens alla andra har hörts. Ohörda går först, sedan den som var längst sedan (`nextChant` i ai-lines.js). `state.chantsHeard` minns ordningen även till nästa kväll.
- Den som registrerar målet drar ramsan och skickar den som `chant` i målhändelsen.
- Nya ramsor ska få nya nycklar (nästa nummer i listan). Då räknas de som ohörda och den gamla inspelningen spelas inte med ny text.

## 2026-12-28 – Fånga streakern (Marlins önskemål)
- Streakern finns bara på datorn och springer tills någon fångar honom. Håll inne musknappen på honom: han sprattlar tills vakterna är framme och bär ut honom. Släpper man innan dess rymmer han.
- Hela sidan på datorn är låst tills han är fångad (Marlins beslut). Mobilen påverkas inte, så mål går alltid att mata in där. Att ladda om sidan tar bort honom.
- Vakterna är för långsamma för att hinna ikapp honom. Först när någon håller fast honom kommer de fram.
- Vakternas rop och streakerns fniss spelas in en gång var av admin i Inställningar ("Hemliga ljud") och ligger under `agg_ljud` och `agg_fniss`, `agg_fniss2`, `agg_fniss3` (de tre fnissen turas om) i babyboys_ai_profiles, eftersom ropet säger ett namn. En sparad inspelning görs aldrig om, och kortet försvinner när båda finns.
- Han springer ut själv, och sidan låses upp direkt, när nästa match startar från mobilen eller när en scen eller nyhet öppnas.
- Bilderna klipps med klipp-fanga.py i projektmappen hemliga-handelser.

## 2026-12-28 – Mål från både mobilen och datorn (Marlins önskemål)
- Admin kan vara inloggad på båda skärmarna och mata in om vartannat. Förut sparades hela statistiken rakt av, så en skärm som låg efter kunde skriva över den andras mål.
- Varje sparning får ett nummer (`rev`) och går bara igenom om databasen fortfarande har det nummer som skärmen såg senast. Annars hämtas det nya och ändringarna läggs ihop (`merge` i sammanfoga.js, `writeState` i index.html). Mål, assist och kort räknas ihop.
- `revs` är de senaste 200 numren. Försvinner svaret på en sparning ser skärmen där om den gick fram, så att målet inte räknas två gånger.
- Rutor som står öppna medan den andra skärmen går vidare (Avsluta match, Ny match, turnering) sparar inget (`stillFits`).
- Röst och AI beställs bara av skärmen där knappen trycktes (`foreignEventId`).
- En flik med den gamla koden kan fortfarande skriva över. Ladda om alla admin-skärmar efter publicering.

## 2026-12-28 – Spärr mot dubbeltryck (Marlins önskemål)
- Samma knapp (mål eller assist) för samma spelare räknas en gång per 5 sekunder (`DOUBLE_MS` i sammanfoga.js, förut 3 sekunder), på mobilen och datorn tillsammans. Assist följt av mål och andra spelare går direkt.
- `m.times` minns när varje knapp trycktes. Hinner båda skärmarna trycka innan de har sett varandra stryker `dropDoubles` det ena trycket när ändringarna läggs ihop. Det bygger på att klockorna går ungefär lika.
- Ångra och korrigering tar bort spärren, så att det går att trycka om direkt. Röda kort ingår inte (de kräver att man håller in knappen).

## 2026-12-28 – Egna målljud (Marlins önskemål)
- Mitt konto > Målljud: var och en spelar in eller laddar upp upp till tre ljud på 1–5 sekunder till sin egen figur, och väljer hur ofta de spelas (100–10 %, slumpmässigt eller aldrig). Kod: malljud.js och api/_malljud.js, som anropas genom api/konto.js (Vercel har ett tak på antalet API-filer).
- Allt görs om till wav (mono, 24 kHz) i webbläsaren, så att det går att spela överallt, och blir lika starkt för alla.
- Filerna ligger i den privata mappen `babyboys-malljud` i Supabase (sql/malljud.sql). Vilka de är och hur ofta de spelas står i babyboys_ai_profiles under `malljud:<namn>`. Bara admins skärmar får allas ljud. Övriga får en tillfällig länk med målet.
- Den som registrerar målet lottar ljudet och skickar det som `sound` i målhändelsen. Det startar när målfirandet visas. Sedan kommer ramsan och Glenn och Niklas, och sist nyheten, som nu också väntar ut ramsan (högst 30 sekunder).
- Hörs bara på datorn, och megafonen stänger av det. Kostar inget.

## 2026-12-28 – Nog med målljud (Marlins önskemål)
- När någons målljud har spelats 30 gånger under en spelkväll (`LIMIT` i malljud.js, alla hans ljud ihop) får de andra två nog, och ljudet är tyst till nästa spelkväll. `state.goalSounds` räknar per kväll och minns de senaste hoten.
- malljud-nog.js spelar scenen på datorn efter det trettionde ljudet: 4 delar med 6 bilder var, i tre versioner. 20 hot (`HOT`) och färdiga svar, ingen AI. Målet får ingen ramsa, och nyheten väntar tills scenen är slut.
- malljud-effekter.js räknar fram ljudeffekterna i webbläsaren, utan filer och utan kostnad. Megafonen stänger av dem.
- Bilderna ligger i ai/nog/ och klipps med klipp.py i projektmappen malljud. Admin kan provspela med "Nog med målljud" i "Testa scenerna".

## 2026-12-28 – Introlåtar till studion och podden (Marlins önskemål)
- "Direktsändning" (ljud/intro-studio.mp3) spelas när finalstudion laddar och "Soffgroove" (ljud/intro-podd.mp3) när podden laddar. Egna melodier, gjorda med gor-latar.py i projektmappen introlatar. Kostar inget.
- Kod: introlatar.js och `introSong` i ai-scenes.js. Skärmen där scenen beställs säger till de andra med `{kind:'intro'}` via samspel.js. Hörs bara på datorn, en gång per scen, och megafonen stänger av den.
- Låten sänks när Glenn, Niklas eller kören låter, väntar ut pokallyftet och andra scener, och tystnar om scenen stängs. "Testa scenerna" spelar den också.

## 2026-12-28 – Inloggen borta från Inställningar (Marlins önskemål)
- August och Jonatan har skapat sina inlogg, så rutan är borttagen från Inställningar. Har någon glömt sitt lösenord ligger samma funktion under Mitt konto för admin (`forgottenForm` i konto.js).

## 2026-12-28 – Presskonferensen en gång per dubbelmöte (Marlins önskemål)
- I Champions League kommer presskonferensen en gång per dubbelmöte. Lotten avgör om det blir före första matchen eller före returen (`pressBefore` i slutspel.js). VM har en match per omgång och är som förut, liksom studion före finalen.

## 2026-12-29 – Titlarna syns på startsidan och i mobilen (Marlins önskemål)
- Titlarna (lagkapten, assisterande lagkapten och så vidare) stod bara på matchkorten i datorn. Nu finns "Vem är vad?" på startsidan med titlarna och Augusts senaste beslut (`lastDecision` i hem.js), och mobilens matchkort visar titeln under namnet.
