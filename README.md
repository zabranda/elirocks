# Elirocks – trénink na přijímačky (JPZ 2027)

Živá stránka: https://zabranda.github.io/elirocks/

Repositář: [zabranda/elirocks](https://github.com/zabranda/elirocks) (dříve `zabranda/jpz-trenink`; stará adresa GitHub Pages už vrací 404).

Offline kopie: rozbalte složku a otevřete `index.html` (musí zůstat vedle `images/`, `trenink/`, `vysvetleni/` a `pasti/`). Návod pro uchazeče a rodiče je v `CTI-ME.txt`. Formát osobního tréninku a e-mailu s výsledky: `TRENINK-FORMAT.md`.

Zdroj úloh: Cermat (CZVV), pouze pro soukromé procvičování.

Studijní materiály (Pasti z matematiky, Tahák vzorců; soubor `pasti/pasti-tahak.js`): zdroj [prijimackynaskolu.cz/pasti-a-tahaky](https://www.prijimackynaskolu.cz/pasti-a-tahaky), autor původních materiálů zdenekmach ([prijimacky-cermat](https://github.com/zdenekmach/prijimacky-cermat)), web Patrick Zandl a Hlídač státu, licence [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.cs) – pouze osobní nekomerční použití; obsah převzat beze změny významu, upraveno jen zobrazení (MathML, tabulky).

Rýsování v aplikaci (od verze 1.6.0): u konstrukčních úloh lze rýsovat přímo na obrázku ze zadání (iPad – prst nebo Apple Pencil; tužka, pravítko s měřením v cm, kružítko, body s písmeny, guma, zpět/znovu, celá obrazovka) nebo zvolit „Rýsuji na papíře“. Nákresy se ukládají v prohlížeči (localStorage `elirocks-draw-v1`) a po přihlášení do Supabase (tabulka `drawings` + privátní bucket `drawings`); rodič je hodnotí vedle oficiálního klíče Cermatu. Formáty: `TRENINK-FORMAT.md` §8.

Verze 1.7.0: **Snadné body napřed** (výsledky každého dokončeného pokusu a Můj pokrok: ztracené body podle hodnoty = ztracené body × úspěšnost uchazečů pctAll, tlačítko Procvičit, odhad „kdyby získala snadné body“, těžké úlohy „nech na konec“), **💡 Nápověda krok za krokem** (jen mini testy, trénink a prohlížení dokončených výsledků; nikdy v rozdělané diagnostice ani v simulaci; použití se zapisuje do `attempt.hints`) a **📅 Plán do dubna** (stránka Plán, karta Dnes / tento týden na úvodu, přehled v Pro rodiče; JPZ 12. a 13. 4. 2027, přihlášky 1.–22. 2. 2027 podle Cermatu). Podrobnosti: `TRENINK-FORMAT.md` §9.


Verze 1.8.0: **zvýrazněná aktivní záložka** v horním menu (bílé pozadí, tučně, oranžová linka, `aria-current="page"`; na mobilu se menu posouvá vodorovně a aktivní záložka se sama posune do viditelné části) a **🏫 Kam bych se dostal(a)** – po dokončeném celém testu (karta ve Výsledcích a v Mém pokroku) ukáže obory v Praze a Středočeském kraji (výchozí: 4letá gymnázia; volitelně lycea, SOŠ, SOU s maturitou), kam se v 1. kole 2026 dostali uchazeči s podobným součtem ČJ + M, v dojezdu MHD do 30/45/60/75/90 min. Nikdy se neukazuje v rozdělaném testu ani při běžící simulaci. Bydliště (zastávka, poloha nebo adresa zaokrouhlená na ~100 m) se ukládá jen v prohlížeči (localStorage `elirocks-kam-v1`), v repozitáři žádná adresa není. Data: `skoly/skoly-data.js` + `skoly/tt/*.json`.

Data o přijímacím řízení 2026 (body přijatých, poloha a weby škol): [Přijímačky na školu (prijimackynaskolu.cz)](https://www.prijimackynaskolu.cz/pro-novinare), projekt Hlídače státu (Patrick Zandl); zpracování dat CERMAT, MŠMT; licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs). Jízdní doby: [Otevřená data PID](https://pid.cz/o-systemu/opendata/) (ROPID, CC BY), GTFS na čtvrtek 17. 12. 2026, zpracováno na předpočítané nejrychlejší spoje se příjezdem 7:30–8:00 (vlastní reverzní Connection Scan, viz `TRENINK-FORMAT.md` §10).

Verze 1.9.0: **víc uživatelů**. Každý účet má vlastní profil (jméno, oslovení, rod pro české tvary nebo neutrální, cílové školy vybrané ze seznamu škol `skoly/`, volitelně kontakt na rodiče a souhlas s e-mailovými rozbory), vlastní data v Supabase (RLS: pokusy, nákresy, nápovědy, plán v `user_state`, rozbory od Anny, osobní trénink) i vlastní klíče v prohlížeči (`…:<uid>`; stará data se při prvním přihlášení přesunou k majiteli). Nový uživatel = pozvánka od Anny (odkaz, kde si sám nastaví heslo; veřejná registrace je vypnutá), pak úvodní nastavení profilu. Stránky: 📝 Rozbory od Anny, 👤 Profil, Zapomenuté heslo. Sdílený základ (úlohy, vysvětlení, Pasti, Tahák, nápovědy, šablona plánu, data škol) je pro všechny stejný. Podrobnosti: `TRENINK-FORMAT.md` §11.

Verze 1.12.0: **zprávy od Anny na osobním dashboardu**. Po přihlášení je hned nahoře karta s posledními zprávami od Anny (čas Europe/Prague, jednoduchý markdown, zvýraznění nové zprávy podle localStorage, tlačítko do chatu). Bez zpráv se ukáže vzkaz z osobního tréninku nebo pozitivní pozvánka. Před přihlášením se žádný osobní obsah nezobrazuje.

Verze 1.13.0: **denní aktivita**. Po přihlášení dítě na dashboardu vidí souhrn Dnes (úlohy + minuty) a graf posledních 7/14 dní s přepínačem Úlohy / Minuty. Záložka Pro rodiče ukazuje karty Dnes, posledních 7 dní, pravidelnost a průměrnou úspěšnost, graf 14/30 dní a denní rozpis. Aktivní minuty se počítají jen při používání aplikace (pauza při skryté záložce nebo po 2 minutách bez interakce). Denní záznamy se ukládají k účtu přes `user_state` (klíč `activity`) a historické dny se dopočítají z existujících pokusů.
