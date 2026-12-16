/* Společný (sdílený) trénink pro všechny – offline záloha. Formát viz TRENINK-FORMAT.md.
   Osobní trénink pro konkrétního uživatele je v databázi (training_items / training_explanations, per user_id),
   sdílený pool i v databázi (training_shared_items / training_shared_explanations, ids T-S-… / E-S-…).
   Sem nikdy nedávat obsah psaný pro jednoho konkrétního žáka – soubor je veřejný a načte ho každý. */
window.ELIROCKS_TRENINK = window.ELENA_TRENINK = {
  "updated": "",
  "note": "",
  "items": [],
  "explanations": []
};
