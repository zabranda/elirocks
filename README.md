# Elirocks – trénink na přijímačky (JPZ 2027)

Živá stránka: https://zabranda.github.io/elirocks/

Repositář: [zabranda/elirocks](https://github.com/zabranda/elirocks) (dříve `zabranda/jpz-trenink`; stará adresa GitHub Pages už vrací 404).

Offline kopie: rozbalte složku a otevřete `index.html` (musí zůstat vedle `images/`, `trenink/`, `vysvetleni/` a `pasti/`). Návod pro Elenu a rodiče je v `CTI-ME.txt`. Formát osobního tréninku a e-mailu s výsledky: `TRENINK-FORMAT.md`.

Zdroj úloh: Cermat (CZVV), pouze pro soukromé procvičování.

Studijní materiály (Pasti z matematiky, Tahák vzorců; soubor `pasti/pasti-tahak.js`): zdroj [prijimackynaskolu.cz/pasti-a-tahaky](https://www.prijimackynaskolu.cz/pasti-a-tahaky), autor původních materiálů zdenekmach ([prijimacky-cermat](https://github.com/zdenekmach/prijimacky-cermat)), web Patrick Zandl a Hlídač státu, licence [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.cs) – pouze osobní nekomerční použití; obsah převzat beze změny významu, upraveno jen zobrazení (MathML, tabulky).

Rýsování v aplikaci (od verze 1.6.0): u konstrukčních úloh lze rýsovat přímo na obrázku ze zadání (iPad – prst nebo Apple Pencil; tužka, pravítko s měřením v cm, kružítko, body s písmeny, guma, zpět/znovu, celá obrazovka) nebo zvolit „Rýsuji na papíře“. Nákresy se ukládají v prohlížeči (localStorage `elirocks-draw-v1`) a po přihlášení do Supabase (tabulka `drawings` + privátní bucket `drawings`); rodič je hodnotí vedle oficiálního klíče Cermatu. Formáty: `TRENINK-FORMAT.md` §8.
