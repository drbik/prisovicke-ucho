import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { precistKarty } from '../nastroje/index/karty';
import { jeRizeniSoukromeOsoby } from '../nastroje/index/nastaveni';
import { odstranitOpakovane, slozitStranu, spojitRadky } from '../nastroje/index/pdf';
import { odkazyPodkladu, precistPodklad, precistTlampac } from '../nastroje/index/nezavisli';
import { jeCitelnyObrazek, jeCitelnyOcr, textOcr, textWordu } from '../nastroje/index/prevod';
import { precistRobots } from '../nastroje/index/sit';
import { castiUvodu, ocistitPlakat, precistUvod } from '../nastroje/index/uvod';
import { formatPrilohy, souborPrilohy } from '../nastroje/index/spolecne';
import { DELKA_USEKU, PREKRYV, prekryv, rozdelitNaMisto, rozdelitNaUseky } from '../nastroje/index/useky';
import { datumZdroje } from '../src/lib/odpovedi/zdroje';
import { precistDeskuEobec } from '../nastroje/index/eobec';
import { naIsoDatum, precistSitemapu, rozebratClanek, typSitemapy } from '../nastroje/index/wordpress';

const CLANEK = `<html><body><nav>Menu Úvod Kontakty</nav>
<article id="post-20383" class="art-post post-20383 post type-post category-aktuality">
  <div class="art-postmetadataheader"><h1 class="art-postheader entry-title">Vlaková&nbsp;výluka</h1>
  <span class="entry-date updated" title="12:50">07.10.2026</span></div>
  <div class="art-postcontent clearfix">
    <p>Od 3.10 &#8211; 27.11 je výluka.<br />Autobusy staví na sídlišti.</p>
    <ul><li>první bod</li><li>druhý bod</li></ul>
    <table><tr><td>Po</td><td>7.00 – 11.00</td></tr></table>
    <p><a href="/wp-content/uploads/2026/10/vyluka.pdf">Jízdní řád</a> <a href="https://prisovice.cz/wp-content/uploads/2026/10/vyluka.pdf#page=2">znovu</a></p>
    <script>alert(1)</script>
  </div>
</article>
<footer>Starosta Ing. František Drbohlav</footer></body></html>`;

describe('stránky webu obce (8.4)', () => {
  it('vezme jen obsah článku, bez menu, skriptů a patičky', () => {
    const clanek = rozebratClanek(CLANEK, 'https://prisovice.cz/2026/10/vlakova-vyluka/');
    expect(clanek).toMatchObject({ nazev: 'Vlaková výluka', datum: '2026-10-07', kategorie: ['aktuality'] });
    expect(clanek?.text).toBe('Od 3.10 – 27.11 je výluka.\nAutobusy staví na sídlišti.\n\n- první bod\n\n- druhý bod\n\nPo | 7.00 – 11.00\n\nJízdní řád znovu');
    expect(clanek?.text).not.toContain('Drbohlav');
    expect(clanek?.text).not.toContain('alert');
    expect(clanek?.dokumenty).toEqual([{ url: 'https://prisovice.cz/wp-content/uploads/2026/10/vyluka.pdf', text: 'Jízdní řád' }]);
  });

  it('najde obrázky v obsahu v plné velikosti (OCR pozvánek, 13. 11. 2026)', () => {
    const html = `<article id="post-1" class="art-post"><h1 class="entry-title">Jarmark</h1><div class="art-postcontent">
      <a href="https://prisovice.cz/wp-content/uploads/2026/11/jarmark.jpg"><img src="https://prisovice.cz/wp-content/uploads/2026/11/jarmark-267x400.jpg"></a>
      <img src="/wp-content/uploads/2026/11/pozvanka-710x1065.png?ver=2">
      <img src="https://prisovice.cz/wp-content/uploads/2026/11/jarmark-768x1152.jpg">
    </div></article>`;
    expect(rozebratClanek(html, 'https://prisovice.cz/2026/11/jarmark/')?.obrazky).toEqual([
      'https://prisovice.cz/wp-content/uploads/2026/11/jarmark.jpg',
      'https://prisovice.cz/wp-content/uploads/2026/11/pozvanka.png',
    ]);
    expect(rozebratClanek(CLANEK, 'https://prisovice.cz/2026/10/vlakova-vyluka/')?.obrazky).toEqual([]);
  });

  it('přečte starou úřední desku na e-obec.cz (14. 11. 2026)', () => {
    const html = `<div class="block_deska">
<div class="nadpis_sekce"><a href="urednideska.php?soubor=1946" title="Kliknutím"><img alt="Typ souboru" src="acrobat.gif" /></a>&nbsp;<a href="urednideska.php?soubor=1946" onclick="x">Zápis ze&nbsp;schůze rady obce konané dne 10.01.2024</a></div>
<div class="text_uredni_deska">Vyvěšení: <strong>17.&nbsp;01.&nbsp;2024</strong> &nbsp; &nbsp;  Sejmutí: <strong>1.&nbsp;02.&nbsp;2024</strong></div>
</div>
<div class="mezera"></div>`;
    expect(precistDeskuEobec(html)).toEqual([{ id: '1946', nazev: 'Zápis ze schůze rady obce konané dne 10.01.2024', vyveseno: '2024-01-17', sejmuto: '2024-02-01' }]);
    expect(precistDeskuEobec('<p>prázdná deska</p>')).toEqual([]);
  });

  it('přečte sitemapu a její druh', () => {
    const xml = '<urlset><url><loc>https://prisovice.cz/a/?x=1&amp;y=2</loc><lastmod>2026-01-02T10:00:00+01:00</lastmod></url><url><loc>https://prisovice.cz/b/</loc></url></urlset>';
    expect(precistSitemapu(xml).adresy).toEqual([
      { url: 'https://prisovice.cz/a/?x=1&y=2', lastmod: '2026-01-02T10:00:00+01:00' },
      { url: 'https://prisovice.cz/b/', lastmod: null },
    ]);
    expect(typSitemapy('https://prisovice.cz/wp-sitemap-posts-urednideska-1.xml')).toBe('uredni-deska');
    expect(typSitemapy('https://prisovice.cz/wp-sitemap-taxonomies-category-1.xml')).toBeNull();
    expect(naIsoDatum('Publikováno 7.1.2026')).toBe('2026-01-07');
  });

  it('robots.txt: zakázaná cesta, povolená výjimka a ostatní povolené', () => {
    const jePovoleno = precistRobots('User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\n');
    expect(jePovoleno('https://prisovice.cz/wp-admin/edit.php')).toBe(false);
    expect(jePovoleno('https://prisovice.cz/wp-admin/admin-ajax.php')).toBe(true);
    expect(jePovoleno('https://prisovice.cz/aktuality/')).toBe(true);
  });

  it('pozná řízení soukromých osob na úřední desce', () => {
    expect(jeRizeniSoukromeOsoby('Dražební vyhláška č.j. 120 EX 242', ['ostatni-dokumenty'])).toBe(true);
    expect(jeRizeniSoukromeOsoby('Dělení pozemků parc. č. 488/1', ['stavebni-urad'])).toBe(true);
    expect(jeRizeniSoukromeOsoby('Veřejná vyhláška – povolení stavby Záhumení vodovod a kanalizace', ['ostatni-dokumenty'])).toBe(false);
    expect(jeRizeniSoukromeOsoby('Zápis č. 14/2025 ze schůze rady obce', ['zapisy-ro'])).toBe(false);
  });
});

describe('karty webu Nezávislých (8.4)', () => {
  it('vezme text karty bez dokumentů a navigace', () => {
    const html = `<article id="dostupne-bydleni" class="story-card" data-story-card data-project="dostupne-bydleni"><div class="story-card__body">
      <p class="story-card__eyebrow">15 bytů</p><h2 class="story-card__title">Patnáct dostupných bytů</h2>
      <p class="project-fact"><span>Příprava a plán</span><strong>2026–2027</strong></p>
      <p class="story-card__detail">Stavět chceme v roce 2027.</p>
      <section class="project-documents"><h3>Dokumenty k projektu</h3></section>
      <a class="direction" href="#x">Co připravujeme</a></div></article>`;
    expect(precistKarty(html)).toEqual([{
      slug: 'dostupne-bydleni',
      nazev: 'Patnáct dostupných bytů',
      text: '15 bytů\n\nPatnáct dostupných bytů\n\nPříprava a plán 2026–2027\n\nStavět chceme v roce 2027.',
    }]);
  });
});

describe('PDF (8.4)', () => {
  it('spojí slovo rozdělené na konci řádku jen před malým písmenem', () => {
    expect(spojitRadky(['Rada obce schva-', 'luje rozpočet', 'Česko-', 'Slovensko'])).toBe('Rada obce schvaluje rozpočet\nČesko-\nSlovensko');
  });

  it('odstraní záhlaví a zápatí, která se opakují na většině stran, obsah nechá', () => {
    const obsah = ['', 'Rada schvaluje program.', 'Rada bere na vědomí kontrolu.', 'Rada souhlasí s pronájmem.'];
    const strana = (n: number, konec: string) => ({
      strana: n,
      text: `Obec Příšovice\nZápis ze dne 04.09.2025\nStrana ${n} (celkem 3)\n\n${obsah[n]}\n${konec}\nwww.prisovice.cz | ${n}`,
    });
    const vysledek = odstranitOpakovane([strana(1, 'Usnesení přijato.'), strana(2, 'Usnesení přijato.'), strana(3, 'Podpis starosty')]);
    expect(vysledek.map((s) => s.text)).toEqual([
      'Rada schvaluje program.\nUsnesení přijato.',
      'Rada bere na vědomí kontrolu.\nUsnesení přijato.',
      'Rada souhlasí s pronájmem.\nPodpis starosty',
    ]);
  });

  // Ceník Sokolovny (12. 11. 2026): bez oddělení sloupců vypadala kauce jako cena energie.
  it('velkou mezeru mezi sloupci tabulky zapíše jako svislou čáru, mezery mezi slovy nechá', () => {
    const polozka = (str: string, x: number, y: number, width: number) => ({ str, transform: [11, 0, 0, 11, x, y], width, height: 11 });
    const text = slozitStranu([
      polozka('Ceny pronájmu', 96.7, 336.7, 63.3),
      polozka(' ', 160, 336.7, 180),
      polozka('Vratná kauce', 344.6, 336.7, 54.8),
      polozka('o Celá sokolovna', 120, 320.6, 79.5),
      polozka('4.000 Kč + energie', 238.3, 320.6, 82.1),
      polozka('8.000 Kč', 380, 320.6, 37.9),
      polozka('Rada obce', 70, 300, 46),
      polozka('schvaluje', 119, 300, 44),
    ]);
    // Poslední řádek je níž, takže začne nový odstavec (prázdný řádek).
    expect(text.split('\n').filter(Boolean)).toEqual([
      'Ceny pronájmu | Vratná kauce',
      'o Celá sokolovna | 4.000 Kč + energie | 8.000 Kč',
      'Rada obce schvaluje',
    ]);
  });
});

describe('úseky (8.4)', () => {
  const veta = (n: number) => `Toto je věta číslo ${n}, která popisuje usnesení rady obce o pronájmu sokolovny a o vratné kauci.`;
  const odstavec = (od: number, pocet: number) => Array.from({ length: pocet }, (_, i) => veta(od + i)).join(' ');

  it('krátký text je jeden úsek a strana zůstane u úseku', () => {
    expect(rozdelitNaUseky([{ strana: 3, text: 'Krátký text.' }])).toEqual([{ strana: 3, text: 'Krátký text.' }]);
  });

  it('dlouhý text rozdělí na konci věty, s překryvem a nejvýš na délku úseku', () => {
    const text = [odstavec(1, 8), odstavec(9, 8), odstavec(17, 8)].join('\n\n');
    const useky = rozdelitNaUseky([{ strana: null, text }]);
    expect(useky.length).toBeGreaterThan(1);
    for (const u of useky) {
      expect(u.text.length).toBeLessThanOrEqual(DELKA_USEKU + 200);
      expect(u.text.trimEnd()).toMatch(/[.!?]$/);
    }
    for (let i = 1; i < useky.length; i += 1) {
      expect(useky[i].text.startsWith(prekryv(useky[i - 1].text, PREKRYV))).toBe(true);
    }
    // Žádná věta se neztratí.
    for (let n = 1; n <= 24; n += 1) expect(useky.some((u) => u.text.includes(veta(n)))).toBe(true);
  });

  it('úseky nepřekročí stranu PDF', () => {
    const useky = rozdelitNaUseky([{ strana: 1, text: odstavec(1, 3) }, { strana: 2, text: odstavec(4, 3) }]);
    expect(useky.map((u) => u.strana)).toEqual([1, 2]);
  });

  it('dělí po větách, ne za zkratkou', () => {
    expect(rozdelitNaMisto('Stavba čp. 145 ve výši 21.000,- Kč. Další věta je delší než místo.', 40)).toEqual([
      'Stavba čp. 145 ve výši 21.000,- Kč.',
      'Další věta je delší než místo.',
    ]);
  });
});

describe('rozšíření indexu o Word, ODT a OCR (10. 11. 2026)', () => {
  it('stahuje jen PDF, Word a ODT', () => {
    expect(formatPrilohy('https://prisovice.cz/wp-content/uploads/2026/03/vyhlaska.PDF')).toBe('pdf');
    expect(formatPrilohy('https://prisovice.cz/wp-content/uploads/2026/03/vyhlaska.docx')).toBe('word');
    expect(formatPrilohy('https://prisovice.cz/wp-content/uploads/2026/03/zprava.doc')).toBe('word');
    expect(formatPrilohy('https://prisovice.cz/wp-content/uploads/2026/01/opatreni.odt')).toBe('word');
    expect(formatPrilohy('https://prisovice.cz/wp-content/uploads/2026/01/rozpocet.xlsx')).toBeNull();
    expect(formatPrilohy('https://prisovice.cz/wp-content/uploads/2026/01/archiv.zip')).toBeNull();
    expect(souborPrilohy('https://prisovice.cz/a/opatreni.ODT').split(path.sep)).toEqual(['word', expect.stringMatching(/^[0-9a-f]{40}\.odt$/)]);
    expect(souborPrilohy('https://prisovice.cz/a/vyhlaska.pdf').split(path.sep)).toEqual(['pdf', expect.stringMatching(/^[0-9a-f]{40}\.pdf$/)]);
  });

  it('text z Wordu: odstavce, tabulky a Enter uprostřed věty', () => {
    const surovy = [
      '\ufeffObecně závazná vyhláška',
      '(dále jen "zákon',
      'o odpadech")',
      '',
      '\tOdsazený odstavec.',
      'Druh\tCena\t\tPoznámka',
      'Papír\t22,2\tsběrné místo',
      'Konec\u000btextu.',
    ].join('\r\n');
    expect(textWordu(surovy)).toBe([
      'Obecně závazná vyhláška',
      '(dále jen "zákon o odpadech")',
      'Odsazený odstavec.',
      'Druh | Cena | Poznámka\nPapír | 22,2 | sběrné místo',
      // Ruční zalomení řádku uprostřed věty se spojí stejně jako Enter.
      'Konec textu.',
    ].join('\n\n'));
  });

  it('text z OCR: řádky a slova rozdělená na konci řádku', () => {
    expect(textOcr('Provozní řád rekre-\r\nační oblasti\n\n  Malý   Písečák  ')).toBe('Provozní řád rekreační oblasti\nMalý Písečák');
  });

  it('nečitelný text z OCR (výkres, razítko) do indexu nejde', () => {
    const odstavec = 'Provozní řád rekreační oblasti Malý a Velký Písečák upravuje pravidla pobytu návštěvníků v areálu. '
      + 'Koupání je na vlastní nebezpečí a psi do vody nesmějí. Parkovat se smí jen na vyhrazených místech u vstupu. '
      + 'Stanovat lze pouze v kempu po dohodě se správcem tábořiště, oheň se rozdělává jen na určených místech.';
    expect(jeCitelnyOcr(odstavec)).toBe(true);
    // Úřední text s čísly parcel: slov z písmen je méně než polovina, přesto je čitelný.
    const parcely = `${'Stavební úřad oznamuje zahájení řízení vlastníkům sousedních pozemků parcel '.repeat(4)}${'110/55, 110/63, 110/64, '.repeat(20)}`;
    expect(jeCitelnyOcr(parcely)).toBe(true);
    expect(jeCitelnyOcr('472/70 1:500 A3 PS-01 2,40 ±0,000 S1 S2 Ing. 12.3.2025 M 1:200 X Y')).toBe(false);
    expect(jeCitelnyOcr('Starosta obce razítko podpis')).toBe(false);
  });

  it('pozná čitelnou pozvánku z obrázku a odmítne útržky z mapy (13. 11. 2026)', () => {
    const pozvanka = 'ADVENTNÍ KONCERT\nSBORU\nMl//űospd\nSOBOTA\n05.12.2026\nod 18 hodin\nSOKOLOVNA čp. 145\nv Příšovicích\nS podporou\nobce Příšovice\nVýtěžek bude věnován\nna charitativní účel.';
    expect(jeCitelnyObrazek(pozvanka)).toBe(true);
    expect(jeCitelnyOcr(pozvanka)).toBe(false);
    expect(jeCitelnyObrazek('J/hSko /rsko T/ /099 4ô/7Sk Je?C/ Qav /J?/7Ský očítk /Jany přisovkci ///Qž99 pinč inský p. Qpvř S/7ô” /tao Vice')).toBe(false);
    expect(jeCitelnyObrazek('NEALKO TEPLÝ SVAŘÁK MOŠT')).toBe(false);
  });
});

describe('Tlampač a podklady webu Nezávislých (10. 11. 2026)', () => {
  const TLAMPAC = `<main><section><h2 id="rok-2026">2026</h2>
    <article id="prispevek-ustavujici-zasedani-2026" data-tlampac-post><time datetime="2026-11-06">6. listopadu 2026</time>
      <h3>Kdo vede Příšovice po ustavujícím zasedání</h3>
      <div class="tlampac__text"><p>Starostou zvolili Františka Drbohlava.</p> <p>Zastupitelstvo má 15 členů.</p></div></article>
    <article id="prispevek-bez-data" data-tlampac-post><h3>Bez data</h3><div class="tlampac__text"><p>Text.</p></div></article>
  </section></main>`;

  it('příspěvek Tlampače má kotvu, datum, název a odstavce, příspěvek bez data se vynechá', () => {
    expect(precistTlampac(TLAMPAC)).toEqual([{
      id: 'prispevek-ustavujici-zasedani-2026',
      nazev: 'Kdo vede Příšovice po ustavujícím zasedání',
      datum: '2026-11-06',
      text: 'Starostou zvolili Františka Drbohlava.\n\nZastupitelstvo má 15 členů.',
    }]);
  });

  it('z rozcestníku bere jen tematické soubory, ne rozcestník, vse.md, novinky ani cizí weby', () => {
    const rozcestnik = `<a href="/podklady/index.md">Rozcestník</a><a href="/podklady/novinky.md">Novinky</a>
      <a href="/podklady/finance.md">Hospodaření</a><a href="https://nezavisli-prisovice.cz/podklady/volby-2026.md#vysledky">Volby</a>
      <a href="/podklady/vse.md">Vše</a><a href="https://example.com/podklady/cizi.md">Cizí</a><a href="/tlampac">Tlampač</a><a href="/podklady/finance.md">Znovu</a>`;
    expect(odkazyPodkladu(rozcestnik, 'https://nezavisli-prisovice.cz/podklady/')).toEqual([
      'https://nezavisli-prisovice.cz/podklady/finance.md',
      'https://nezavisli-prisovice.cz/podklady/volby-2026.md',
    ]);
  });

  it('Markdown podkladu převede na prostý text s tabulkami po řádcích', () => {
    const md = [
      '\ufeff# Hospodaření obce Příšovice',
      '',
      'Obec má **IČO 00263125**. Zdroj: [Monitor Státní pokladny](https://monitor.statnipokladna.gov.cz/).',
      '',
      '## Investice po letech',
      '',
      '| Rok | Kapitálové výdaje | Výdaje celkem |',
      '| --- | ---: | ---: |',
      '| 2024 | 39 653 600 | 70 690 368 |',
      '',
      '- [Úřední deska](https://prisovice.cz/obecni-urad-prisovice/uredni-deska/)',
    ].join('\r\n');
    expect(precistPodklad(md)).toEqual({
      nazev: 'Hospodaření obce Příšovice',
      text: [
        'Obec má IČO 00263125. Zdroj: Monitor Státní pokladny.',
        '',
        'Investice po letech',
        '',
        'Rok | Kapitálové výdaje | Výdaje celkem',
        '2024 | 39 653 600 | 70 690 368',
        '',
        '- Úřední deska',
      ].join('\n'),
    });
    expect(precistPodklad('Text bez nadpisu')).toBeNull();
  });

  it('podklady ukazují stav webu k datu stažení, příspěvek Tlampače datum zveřejnění', () => {
    const zaklad = { id: 'a', url: 'https://nezavisli-prisovice.cz/podklady/finance.md', nazev: 'Podklady: Hospodaření obce', web: 'nezavisli-prisovice.cz', typ: 'stranka', zverejneno: null, zmeneno: null, mesicNahrani: null, otisk: 'x', stazeno: '2026-11-10T21:00:00.000Z', nadrazenyUrl: null } as const;
    expect(datumZdroje(zaklad)).toBe('stav webu k 10. 11. 2026');
    expect(datumZdroje({ ...zaklad, typ: 'aktualita', zverejneno: '2026-11-06' })).toBe('zveřejněno 6. 11. 2026');
    expect(datumZdroje({ ...zaklad, web: 'prisovice.cz' })).toBe('staženo 10. 11. 2026');
  });
});

describe('hlavní stránka obce jako zdroj pozvánek (15. 11. 2026)', () => {
  const karta = (id: number, url: string, nazev: string | null) => `<div class="swiper-slide"><div class="sp-pcp-post pcp-item-${id}" data-id="${id}">
    <div class="sp-pcp-post-thumb-area"><a class="sp-pcp-thumb" aria-label="feature_image" href="${url}"><img src="x-250x375.jpg" alt=""></a></div>
    ${nazev ? `<h2 class="sp-pcp-title"><a href="${url}">${nazev}</a></h2>` : ''}</div></div>`;
  const JARMARK = 'https://prisovice.cz/2026/11/jarmark/';
  const STROM = 'https://prisovice.cz/2026/11/strom/';
  const BESEDA = 'https://prisovice.cz/2026/10/beseda/';
  const HTML = `<html><body>
    <div id="pcp_wrapper-1" class="sp-pcp-section sp-pcp-container pcp-carousel-wrapper">${karta(1, JARMARK, null)}${karta(2, STROM, null)}</div>
    <h1><span>Obecní úřad informuje:</span></h1>
    <div id="pcp_wrapper-2" class="sp-pcp-section sp-pcp-container pcp-carousel-wrapper">${karta(1, JARMARK, 'Vánoční jarmark v&nbsp;Příšovicích')}${karta(2, STROM, 'Rozsvícení stromku')}${karta(3, BESEDA, 'Beseda s&nbsp;autorkou')}</div>
    <h1>Novinky na úřední desce:</h1>
    <div id="pcp_wrapper-3" class="sp-pcp-section sp-pcp-container sp-pcp-timeline-section">${karta(4, 'https://prisovice.cz/urednideska/zapis/', 'Zápis z jednání')}</div>
    <h1>Fotogalerie z akcí:</h1>
    <div id="pcp_wrapper-4" class="sp-pcp-section sp-pcp-container pcp-carousel-wrapper">${karta(5, 'https://prisovice.cz/2024/02/masopust/', 'Masopust')}</div>
  </body></html>`;

  it('plakáty bez nadpisu jsou pozvánky, blok „Obecní úřad informuje“ oznámení, úřední deska a galerie se nebere', () => {
    const uvod = precistUvod(HTML, 'https://prisovice.cz/');
    expect(uvod.pozvanky).toEqual([{ url: JARMARK, nazev: null }, { url: STROM, nazev: null }]);
    // Pozvánky se v oznámeních neopakují.
    expect(uvod.oznameni).toEqual([{ url: BESEDA, nazev: 'Beseda s autorkou' }]);
  });

  it('stránka bez bloku s plakáty nebo oznámeními vrátí prázdné seznamy', () => {
    expect(precistUvod('<html><body><p>Nic</p></body></html>', 'https://prisovice.cz/')).toEqual({ pozvanky: [], oznameni: [] });
  });

  it('každá pozvánka je samostatná část s větou o akci, datem stažení a plakátem, oznámení jsou poslední část', () => {
    const casti = castiUvodu(
      '2026-11-15T10:00:00.000Z',
      [
        { nazev: 'Vánoční jarmark', url: JARMARK, zverejneno: '2026-11-12', plakat: 'VÁNOČNÍ\nJARMARK\nSOBOTA 21. A NEDĚLE 22.\nLISTOPADU 2026' },
        { nazev: 'Rozsvícení stromku', url: STROM, zverejneno: '2026-11-12', plakat: null },
      ],
      [{ nazev: 'Nové vedení obce', url: BESEDA, zverejneno: '2026-11-06', plakat: null }],
    );
    expect(casti).toHaveLength(3);
    expect(casti[0].text).toBe([
      'Kulturní a společenské akce, které se v Příšovicích chystají do konce roku 2026: pozvánka na akci, kterou obec vystavuje na hlavní stránce webu prisovice.cz (stav k 15. 11. 2026).',
      // Nadpis a text plakátu jsou jedna souvislá věta, aby citace přes jejich hranici šla najít v úseku.
      'Vánoční jarmark: VÁNOČNÍ JARMARK SOBOTA 21. A NEDĚLE 22. LISTOPADU 2026',
    ].join('\n'));
    // Bez textu plakátu zůstane jen název, bez „null“ a bez dvojtečky.
    expect(casti[1].text.split('\n')[1]).toBe('Rozsvícení stromku');
    // Název akce je v hlavičce úseků části, aby ho viděl i model, který ověřuje větu s citací z plakátu.
    expect(casti[0].nazev).toBe('Akce v Příšovicích: pozvánka na akci „Vánoční jarmark“ z hlavní stránky prisovice.cz (část textu rozpoznaná z obrázku)');
    expect(casti[2].nazev).toBeUndefined();
    expect(casti[2].text).toBe('Obecní úřad informuje: další nejnovější oznámení obce na hlavní stránce webu prisovice.cz (stav k 15. 11. 2026).\n- Nové vedení obce (zveřejněno 6. 11. 2026)');
  });

  it('bez oznámení má dokument jen pozvánky, bez pozvánek jen oznámení', () => {
    const polozka = { nazev: 'Jarmark', url: JARMARK, zverejneno: null, plakat: null };
    const jenPozvanky = castiUvodu('2026-11-15T10:00:00.000Z', [polozka], []);
    expect(jenPozvanky).toHaveLength(1);
    expect(jenPozvanky[0].text).not.toContain('Obecní úřad informuje');
    expect(jenPozvanky[0].text).toContain('Jarmark');
    const jenOznameni = castiUvodu('2026-11-15T10:00:00.000Z', [], [polozka]);
    expect(jenOznameni).toHaveLength(1);
    expect(jenOznameni[0].text).toContain('Obecní úřad informuje');
    expect(castiUvodu('2026-11-15T10:00:00.000Z', [], [])).toEqual([]);
  });

  it('část s vlastním názvem ho předá úsekům, část bez názvu nic nepřidá', () => {
    const useky = rozdelitNaUseky([
      { strana: null, nazev: 'Pozvánka A', text: 'Krátký text pozvánky.' },
      { strana: null, text: 'Druhá část bez názvu.' },
    ]);
    expect(useky).toEqual([
      { strana: null, text: 'Krátký text pozvánky.', nazev: 'Pozvánka A' },
      { strana: null, text: 'Druhá část bez názvu.' },
    ]);
  });
});

describe('čištění textu plakátu z OCR (15. 11. 2026)', () => {
  it('zahodí rozbitá slova, čitelný text, čísla a časy nechá', () => {
    expect(ocistitPlakat("ADVENTNÍ KONCERT SBORU Ml//űospd 'Pósněĺ, 000 SOBOTA 05.12.2026 od 18 hodin SOKOLOVNA čp. 145 v Příšovicích"))
      .toBe('ADVENTNÍ KONCERT SBORU SOBOTA 05.12.2026 od 18 hodin SOKOLOVNA čp. 145 v Příšovicích');
    expect(ocistitPlakat('v pátek 27. 11.2026\nOD 17:00 HODIN 7Öšit vnůžeW občeľstwcní, Zahraje na harmoniku Ondřej Zlevor'))
      .toBe('v pátek 27. 11.2026 OD 17:00 HODIN Zahraje na harmoniku Ondřej Zlevor');
    expect(ocistitPlakat('Vstup: 150 Kč * děti zdarma (do 15 let) – www.prisovice.cz')).toBe('Vstup: 150 Kč * děti zdarma (do 15 let) – www.prisovice.cz');
  });
});
