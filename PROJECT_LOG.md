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
