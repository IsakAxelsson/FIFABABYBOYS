/* Lagens helhetsbetyg (OVR) i FC27, som laghjulet räknar om till stjärnor. Bara herrlag.
   Källa: cmtracker.net/en/teams (FC27-databasen från 16 december 2026, hämtat 2026-12-25). Betygen ändras när EA uppdaterar trupperna.
   Varje rad: betyg, sedan lagen. Testet laghjul.test.js kollar att varje lag i opponent-teams.js finns med en gång. */
(function(root){
 'use strict';
 const CLUBS={
  86:'PSG',85:'Real Madrid|Barcelona|Arsenal',84:'Bayern München|Manchester City',83:'Liverpool',
  82:'Inter|Atletico Madrid',81:'Roma|Dortmund|Tottenham|Manchester United|Chelsea',80:'Milan|Napoli|Juventus',
  79:'Atalanta|Leipzig|Bournemouth|Brentford|Brighton|Villarreal|Real Betis|Athletic Bilbao|Fenerbahçe|Galatasaray|Porto|Benfica|Leverkusen|Nottingham Forest|Newcastle|Aston Villa',
  78:'Crystal Palace|Como|Real Sociedad|Sunderland|Stuttgart|Leeds|Everton',
  77:'Lazio|Hoffenheim|Rayo Vallecano|Celta Vigo|Olympiakos|PSV|Ajax|Sporting Lissabon|Fulham|Monaco|Lyon',
  76:'Frankfurt|Osasuna|Valencia|Trabzonspor|Beşiktaş|Marseille|Bologna|Ipswich|Rennes|Lille|Lens|Freiburg',
  75:'Paris FC|Fiorentina|Augsburg|Hull City|Braga|Panathinaikos|Getafe|Coventry|Sevilla|Espanyol|AEK Aten|Feyenoord|Deportivo La Coruña|Club Brugge|Mainz|Nice|Torino|Mönchengladbach',
  74:'Sassuolo|Levante|Union Berlin|Alavés|PAOK|Slavia Prag|Celtic|Strasbourg|Udinese|Werder Bremen|Köln|Hamburger SV',
  73:'Monza|Genoa|Viktoria Plzeň|Union Saint-Gilloise|AZ Alkmaar|Cagliari|Toulouse|Elche|Racing Santander|Brest|Venezia|Rangers|Parma|Schalke 04',
  72:'Ludogorets|Frosinone|Shakhtar Donetsk|Dynamo Kiev|NEC Nijmegen|Twente|Angers|Bodø/Glimt|FC Köpenhamn|Genk|Málaga|Lecce|Anderlecht|Lorient|Dinamo Zagreb|Auxerre',
  71:'Çorum|Başakşehir|Ferencváros|Le Mans|Le Havre|Midtjylland|Young Boys|Lech Poznań|Gent|Viking|Sparta Prag',
  70:'Famalicão|Arouca|Mechelen|Konyaspor|APOEL|Paderborn|Utrecht|Vitória Guimarães|Sint-Truiden|Elversberg|Servette|Universitatea Craiova|Widzew Łódź|Troyes|AGF|Omonia Nicosia|LASK|Standard Liège|Red Bull Salzburg|Hearts',
  69:'Raków Częstochowa|Qarabağ|Kasımpaşa|Gençlerbirliği|Lugano|Estoril|Groningen|Legia Warszawa|Nordsjælland|Basel|Samsunspor|Rio Ave|Estrela da Amadora|Górnik Zabrze|Hajduk Split|Rapid Wien|Leicester',
  68:'Amedspor|Casa Pia|Alanyaspor|Académico de Viseu|GAIS|Korona Kielce|Gaziantep|Sion|Universitatea Cluj|Cracovia|Pogoń Szczecin|Jagiellonia Białystok|GKS Katowice|Rizespor|Kocaelispor|Göztepe|FCSB|Dinamo București|Go Ahead Eagles|Leuven|Heerenveen|Moreirense|Nacional|Gil Vicente|Randers|Santa Clara|Brann|St. Gallen|Erzurumspor|Alverca|Hammarby|Charleroi|Fortuna Sittard|Molde|Malmö FF|Rapid București|Rosenborg|Brøndby|Antwerp|Sturm Graz|Hibernian',
  67:'La Louvière|Sirius|Motor Lublin|Radomiak Radom|Beveren|Sparta Rotterdam|Kortrijk|Zulte Waregem|Excelsior|PEC Zwolle|Marítimo|Lausanne|Cercle Brugge|Wisła Płock|Viborg|Luzern|Häcken|Djurgården|Elfsborg|Westerlo|IFK Göteborg|OB Odense|Austria Wien|Aberdeen',
  66:'Sarpsborg 08|Mjällby|Piast Gliwice|UTA Arad|Argeș Pitești|Willem II|Wisła Kraków|Thun|Sønderjyske|Vålerenga|ADO Den Haag|Cambuur|AIK|Tromsø|Lillestrøm|Dundee United|Motherwell|Lommel',
  65:'KFUM Oslo|Eyüpspor|CFR Cluj|Grazer AK|Corvinul Hunedoara|Wolfsberger AC|Brommapojkarna|Śląsk Wrocław|Botoșani|Farul Constanța|Oțelul Galați|Telstar|HJK Helsingfors|WSG Tirol|Altach|Fredrikstad|Hartberg|Sandefjord|HamKam|Ried|Grasshoppers|Silkeborg',
  64:'Degerfors|Kristiansund|Sepsi OSK|Västerås SK|Petrolul Ploiești|St Mirren|Lyngby|Start|Horsens|Kalmar FF|Zürich|Austria Lustenau|Halmstad|Shamrock Rovers|Dundee FC|Kilmarnock|Falkirk',
  63:"Voluntari|St Johnstone|Aalesund|Örgryte|St Patrick's Athletic",62:'Csíkszereda|Bohemians|Vaduz',61:'Shelbourne|Derry City',
  59:'Drogheda|Waterford|Sligo Rovers',58:'Galway United|Dundalk',
 };
 const NATIONS={
  86:'Spanien',85:'Frankrike|England',84:'Portugal',83:'Brasilien|Tyskland',82:'Nederländerna|Argentina|Italien',81:'Belgien',80:'Kroatien',
  79:'Marocko|Uruguay|Turkiet|Norge',78:'Sverige|Danmark',77:'Colombia|Japan|USA|Mexiko|Ukraina|Schweiz|Grekland|Österrike',
  76:'Skottland|Polen|Tjeckien',75:'DR Kongo|Ghana|Paraguay|Wales|Sydkorea',74:'Egypten|Ungern|Irland',73:'Rumänien',
  72:'Nordirland|Kamerun|Venezuela|Chile|Saudiarabien',71:'Peru|Island|Finland',69:'Qatar|Indonesien|Australien',68:'Nya Zeeland',63:'Vietnam|Indien',
 };
 const flat=t=>Object.entries(t).flatMap(([ovr,names])=>names.split('|').map(name=>[name,Number(ovr)]));
 root.BB_OVR=new Map([...flat(CLUBS),...flat(NATIONS)]);
})(window);
