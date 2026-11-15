// Hlavní stránka prisovice.cz jako zdroj pozvánek na akce (15. 11. 2026, hlášení Tomáše: ucho na dotaz o kulturních
// a společenských akcích do konce roku odpovědělo zavádějícími zdroji, ačkoli pozvánky visí na hlavní stránce).
// Pozvánky jsou aktuality, které mají jen nadpis a obrázek plakátu. Obecný dotaz „jaké akce“ je mezi tisíci úseky
// nenašel. Hlavní stránka je proto dokument, který pozvánky spojí s tím, že jde o akce obce.
import { ceskeDatum } from '../../src/lib/odpovedi/zdroje';
import { cistyText, rozebratHtml } from './html';
import type { CastDokumentu } from './useky';

export interface PolozkaUvodu {
  url: string;
  // Plakáty nadpis nemají, oznámení ano.
  nazev: string | null;
}

export interface ObsahUvodu {
  // Plakáty nahoře na stránce: obrázky bez nadpisu, každý odkazuje na aktualitu s pozvánkou.
  pozvanky: PolozkaUvodu[];
  // Blok „Obecní úřad informuje“: nejnovější aktuality s nadpisem.
  oznameni: PolozkaUvodu[];
}

const BLOK_OZNAMENI = /Obecní úřad informuje/i;

// Šablona webu obce skládá bloky z karuselů WordPressu (.sp-pcp-container). Plakáty poznáme podle toho, že karty nemají
// nadpis. Oznámení jsou první blok s nadpisy za nadpisem „Obecní úřad informuje“. Další bloky (úřední deska, fotogalerie)
// se nebírají: úřední deska má vlastní zdroj a fotogalerie jsou jen obrázky.
export function precistUvod(html: string, adresa: string): ObsahUvodu {
  const koren = rozebratHtml(html);
  const obsah: ObsahUvodu = { pozvanky: [], oznameni: [] };
  let nadpis = '';
  for (const prvek of koren.querySelectorAll('h1, .sp-pcp-container')) {
    if (prvek.rawTagName?.toLowerCase() === 'h1') {
      nadpis = cistyText(prvek);
      continue;
    }
    const polozky: PolozkaUvodu[] = [];
    for (const karta of prvek.querySelectorAll('.sp-pcp-post')) {
      const odkaz = karta.querySelector('.sp-pcp-title a') ?? karta.querySelector('a.sp-pcp-thumb') ?? karta.querySelector('a[href]');
      let url: URL;
      try {
        url = new URL(odkaz?.getAttribute('href') ?? '', adresa);
      } catch {
        continue;
      }
      url.hash = '';
      if (polozky.some((p) => p.url === url.href)) continue;
      polozky.push({ url: url.href, nazev: cistyText(karta.querySelector('.sp-pcp-title')) || null });
    }
    if (!polozky.length) continue;
    if (polozky.every((p) => p.nazev === null)) {
      if (!obsah.pozvanky.length) obsah.pozvanky = polozky;
    } else if (BLOK_OZNAMENI.test(nadpis) && !obsah.oznameni.length) {
      obsah.oznameni = polozky;
    }
  }
  // Co visí mezi plakáty, se v oznámeních neopakuje.
  obsah.oznameni = obsah.oznameni.filter((o) => !obsah.pozvanky.some((p) => p.url === o.url));
  return obsah;
}

export interface PolozkaTextuUvodu {
  nazev: string;
  url: string;
  // Datum zveřejnění aktuality (RRRR-MM-DD).
  zverejneno: string | null;
  // Text plakátu rozpoznaný OCR, když ho aktualita má.
  plakat: string | null;
}

// Plakát čte OCR a z ozdob a písma s efekty dělá slova jako „Ml//űospd“ nebo „občeľstwcní“. Model je jinak opisuje do odpovědi
// („koncert sboru Ml//űospd“). Slovo se zahodí, když má písmeno mimo češtinu a základní latinku, zvláštní znak nebo velké písmeno
// uprostřed malých. Čitelné slovo tím zmizet nemůže, a když OCR přečte něco jen napůl, zůstane víc, než by bylo třeba.
const CESKE_SLOVO = /^[\p{N}A-Za-záčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ.,:;!?()'"„“‚‘’–—+*%€&#°•·…-]+$/u;
const VELKE_UPROSTRED = /\p{Ll}\p{Lu}/u;

export function ocistitPlakat(text: string) {
  return text
    .split(/\s+/)
    // „000“ je typicky OCR kruhů a ozdob. Ověření ho jinak bere za jméno sboru („koncert sboru 000“).
    .filter((slovo) => slovo && !/^0{2,}$/.test(slovo) && CESKE_SLOVO.test(slovo) && !VELKE_UPROSTRED.test(slovo))
    .join(' ');
}

// Dokument „Hlavní stránka“ se dělí na části a každá část na úseky zvlášť. Pozvánka je vlastní část, aby se plakáty
// nesypaly do jednoho úseku a model nedostal jen některé z nich (první zkouška: rozsvícení stromku 27. 11. chybělo).
// Každá má na začátku větu, že jde o pozvánku na akci, protože plakát sám slovo „akce“ ani „kulturní“ nemá.
// Datum stažení je v textu kvůli modelu: podle něj pozná, které pozvánky už minuly.
// Pozvánky jsou plakáty z horního bloku a oznámení, která plakát mají (beseda, divadlo). Ostatní oznámení jsou seznam nadpisů.
export function castiUvodu(stazeno: string, pozvanky: PolozkaTextuUvodu[], oznameni: PolozkaTextuUvodu[]): CastDokumentu[] {
  const datum = ceskeDatum(stazeno);
  const rok = stazeno.slice(0, 4);
  // Znění úvodu a hlavičky se ladilo na podobnost s dotazy občanů (kosinus bge-m3): „Jaké akce připravují Příšovice do konce roku?“
  // měl s původním zněním 0,55, jako šum v indexu, a s tímto 0,60. Plakát sám slova „akce“ ani „kulturní“ nemá.
  const radek =(p: PolozkaTextuUvodu) => p.nazev + (p.zverejneno ? ` (zveřejněno ${ceskeDatum(p.zverejneno)})` : '');
  // Nadpis a text plakátu jsou jedna souvislá věta bez popisku mezi nimi. Model v citaci popisek vynechává, citace se pak
  // nenajde v úseku jako souvislý text a ověření celou odpověď zahodí (první zkouška, citace-neni-v-useku).
  // Hlavička úseku nese název akce: ověření vidí jen hlavičku a citaci, a plakát jméno akce často nemá („My Gospel“ je logo,
  // které OCR nepřečte). Bez názvu v hlavičce ověření větu „koncert sboru My Gospel“ s citací z plakátu zamítalo.
  const casti: CastDokumentu[] = pozvanky.map((p) => {
    const plakat = p.plakat ? ocistitPlakat(p.plakat) : '';
    return {
      strana: null,
      nazev: `Akce v Příšovicích: pozvánka na akci „${p.nazev}“ z hlavní stránky prisovice.cz (část textu rozpoznaná z obrázku)`,
      text: [
        `Kulturní a společenské akce, které se v Příšovicích chystají do konce roku ${rok}: pozvánka na akci, kterou obec vystavuje na hlavní stránce webu prisovice.cz (stav k ${datum}).`,
        plakat ? `${p.nazev}: ${plakat}` : p.nazev,
      ].join('\n'),
    };
  });
  if (oznameni.length) {
    casti.push({
      strana: null,
      text: [
        `Obecní úřad informuje: další nejnovější oznámení obce na hlavní stránce webu prisovice.cz (stav k ${datum}).`,
        ...oznameni.map((p) => `- ${radek(p)}`),
      ].join('\n'),
    });
  }
  return casti;
}
