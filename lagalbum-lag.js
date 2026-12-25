/* Lagalbumets sidor (Marlin 2026-12-24). Samma lag som i opponent-teams.js; testet lagalbum.test.js kollar att inget saknas.
   Ordningen styr rutorna i ikoner/matchstall.png: kommer det nya lag måste bilden byggas om. Sist i bilden ligger lag som saknas i FC27 (EXTRA i matchstall.js). */
(function(root){
 'use strict';
 const PAGES=[
 ['England','Arsenal|Aston Villa|Bournemouth|Brentford|Brighton|Chelsea|Coventry|Crystal Palace|Everton|Fulham|Hull City|Ipswich|Leeds|Leicester|Liverpool|Manchester City|Manchester United|Newcastle|Nottingham Forest|Sunderland|Tottenham'],
 ['Spanien','Alavés|Athletic Bilbao|Atletico Madrid|Barcelona|Celta Vigo|Deportivo La Coruña|Elche|Espanyol|Getafe|Levante|Málaga|Osasuna|Racing Santander|Rayo Vallecano|Real Betis|Real Madrid|Real Sociedad|Sevilla|Valencia|Villarreal'],
 ['Italien','Atalanta|Bologna|Cagliari|Como|Fiorentina|Frosinone|Genoa|Inter|Juventus|Lazio|Lecce|Milan|Monza|Napoli|Parma|Roma|Sassuolo|Torino|Udinese|Venezia'],
 ['Tyskland','Augsburg|Bayern München|Dortmund|Elversberg|Frankfurt|Freiburg|Hamburger SV|Hoffenheim|Köln|Leipzig|Leverkusen|Mainz|Mönchengladbach|Paderborn|Schalke 04|Stuttgart|Union Berlin|Werder Bremen'],
 ['Frankrike','Angers|Auxerre|Brest|Le Havre|Le Mans|Lens|Lille|Lorient|Lyon|Marseille|Monaco|Nice|Paris FC|PSG|Rennes|Strasbourg|Toulouse|Troyes'],
 ['Sverige','AIK|Brommapojkarna|Degerfors|Djurgården|Elfsborg|GAIS|Halmstad|Hammarby|Häcken|IFK Göteborg|Kalmar FF|Malmö FF|Mjällby|Sirius|Västerås SK|Örgryte'],
 ['Norge','Aalesund|Bodø/Glimt|Brann|Fredrikstad|HamKam|KFUM Oslo|Kristiansund|Lillestrøm|Molde|Rosenborg|Sandefjord|Sarpsborg 08|Start|Tromsø|Viking|Vålerenga'],
 ['Danmark','AGF|Brøndby|FC Köpenhamn|Horsens|Lyngby|Midtjylland|Nordsjælland|OB Odense|Randers|Silkeborg|Sønderjyske|Viborg'],
 ['Portugal','Académico de Viseu|Alverca|Arouca|Benfica|Braga|Casa Pia|Estoril|Estrela da Amadora|Famalicão|Gil Vicente|Marítimo|Moreirense|Nacional|Porto|Rio Ave|Santa Clara|Sporting Lissabon|Vitória Guimarães'],
 ['Nederländerna','ADO Den Haag|Ajax|AZ Alkmaar|Cambuur|Excelsior|Feyenoord|Fortuna Sittard|Go Ahead Eagles|Groningen|Heerenveen|NEC Nijmegen|PEC Zwolle|PSV|Sparta Rotterdam|Telstar|Twente|Utrecht|Willem II'],
 ['Belgien','Anderlecht|Antwerp|Beveren|Cercle Brugge|Charleroi|Club Brugge|Genk|Gent|Kortrijk|La Louvière|Leuven|Lommel|Mechelen|Sint-Truiden|Standard Liège|Union Saint-Gilloise|Westerlo|Zulte Waregem'],
 ['Skottland','Aberdeen|Celtic|Dundee FC|Dundee United|Falkirk|Hearts|Hibernian|Kilmarnock|Motherwell|Rangers|St Johnstone|St Mirren'],
 ['Irland',"Bohemians|Derry City|Drogheda|Dundalk|Galway United|Shamrock Rovers|Shelbourne|Sligo Rovers|St Patrick's Athletic|Waterford"],
 ['Turkiet','Alanyaspor|Amedspor|Başakşehir|Beşiktaş|Çorum|Erzurumspor|Eyüpspor|Fenerbahçe|Galatasaray|Gaziantep|Gençlerbirliği|Göztepe|Kasımpaşa|Kocaelispor|Konyaspor|Rizespor|Samsunspor|Trabzonspor'],
 ['Österrike','Altach|Austria Lustenau|Austria Wien|Grazer AK|Hartberg|LASK|Rapid Wien|Red Bull Salzburg|Ried|Sturm Graz|Wolfsberger AC|WSG Tirol'],
 ['Schweiz','Basel|Grasshoppers|Lausanne|Lugano|Luzern|Servette|Sion|St. Gallen|Thun|Vaduz|Young Boys|Zürich'],
 ['Polen','Arka Gdynia|Cracovia|GKS Katowice|Górnik Zabrze|Jagiellonia Białystok|Korona Kielce|Lech Poznań|Legia Warszawa|Motor Lublin|Piast Gliwice|Pogoń Szczecin|Polonia Warszawa|Radomiak Radom|Raków Częstochowa|Śląsk Wrocław|Widzew Łódź|Wisła Kraków|Wisła Płock'],
 ['Rumänien','Argeș Pitești|Botoșani|CFR Cluj|Corvinul Hunedoara|Csíkszereda|Dinamo București|Farul Constanța|FCSB|Oțelul Galați|Petrolul Ploiești|Rapid București|Sepsi OSK|Universitatea Cluj|Universitatea Craiova|UTA Arad|Voluntari'],
 ['Övriga Europa','AEK Aten|Olympiakos|Panathinaikos|PAOK|Slavia Prag|Sparta Prag|Viktoria Plzeň|Dinamo Zagreb|Hajduk Split|Dynamo Kiev|Shakhtar Donetsk|APOEL|Omonia Nicosia|Ferencváros|HJK Helsingfors|Ludogorets|Qarabağ|Sabah|Slovan Bratislava|Röda Stjärnan'],
 ['Landslag','Argentina|Australien|Belgien|Brasilien|Chile|Colombia|Danmark|DR Kongo|Egypten|England|Finland|Frankrike|Ghana|Grekland|Indien|Indonesien|Irland|Island|Italien|Japan|Kamerun|Kroatien|Marocko|Mexiko|Nederländerna|Nordirland|Norge|Nya Zeeland|Paraguay|Peru|Polen|Portugal|Qatar|Rumänien|Saudiarabien|Schweiz|Skottland|Spanien|Sverige|Sydkorea|Tjeckien|Turkiet|Tyskland|Ukraina|Ungern|Uruguay|USA|Venezuela|Vietnam|Wales|Österrike'],
 ];
 root.BB_ALBUM_PAGES=PAGES.map(([name,list])=>({name,teams:list.split('|').map(name=>({name}))}));
})(window);
