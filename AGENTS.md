# Příšovické ucho

Ucho přijímá hlasové podněty a dotazy občanů. Odpověď z veřejného zdroje dokládá citací, jinak dotaz převezme správce. Před prací otevři [STAV.md](STAV.md) a zkontroluj pracovní strom.

## Rozhodnutí, která platí při každé změně

- Rozsah MVP a produktová rozhodnutí ověř v [PRD](docs/PRD.md) a v [projektových podkladech](docs/projektove-pokyny-a-rozhodnuti.md). Před prací otevři část podkladů k dané úloze. Obsahují i schválené výjimky a rozhodnutí k úlohám.
- Při práci se zdroji, indexem, tématy nebo ukázkami čti v podkladech oddíly „Rozhodnutí“ k dané oblasti a její dokumentaci. Odpověď čerpá výhradně z doložených úryvků. Minimalizuj osobní údaje. V MVP se audio neukládá.
- Při zásahu do vazby na web čti [oblasti a web](docs/oblasti-a-web.md) a oddíl „Soulad s webem Nezávislých“. Zdroje ve vedlejším WEB_Prisovice jsou odsud jen ke čtení. Ucho má vlastní Worker pro /ucho. Nasazení vyžaduje výslovný pokyn a patří do správného projektu.
- Před změnou architektury otevři v podkladech „Zásady pro kód“. Rozšíření MVP vyžaduje souhlas uživatele.

## Ověření

- Po změně ukázek nebo obnově indexu spusť z kořene `npx tsx nastroje/index/kontrola-ukazek.ts` s dostupnými závislostmi. Očekává se úspěšný výsledek, čekající dotaz má zůstat bez zdroje. Před ostrým spuštěním rozliš místní test a práci s reálnými daty.
- Pro lokální start čti [README](README.md). Při potřebě zkušebního přístupu z telefonu otevři „Zkouška z telefonu přes domácí síť“ v [podkladech](docs/projektove-pokyny-a-rozhodnuti.md).
- Při změně příkazu, cesty nebo odpovědnosti oprav dotčený pokyn ve stejné změně a ověř ho. Výsledek a další krok zapiš do [STAV.md](STAV.md).
