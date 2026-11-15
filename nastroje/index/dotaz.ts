// Ladění: pošle jeden dotaz celou cestou odpovědi jako stránka (dělení na části, hledání, odpověď, ověření) proti ostrému
// indexu a vypíše výsledek. Nic neukládá, ani do feedu. Text se bere tak, jak je zadaný, bez AI úpravy.
// Použití: npx tsx nastroje/index/dotaz.ts "Jaké akce připravují Příšovice do konce roku?"
import { vytvorCloudflareAi } from '../../src/lib/ai/cloudflare';
import { odpovedetPoCastech } from '../../src/lib/odpovedi/casti';
import { vytvorIndexCloudflare } from '../../src/lib/odpovedi/cloudflare';
import { PRAH_PODOBNOSTI } from '../../src/lib/odpovedi/hledani';
import { pripojitCloudflare } from './cloudflare';

const dotazy = process.argv.slice(2);
if (!dotazy.length) throw new Error('Zadejte dotaz: npx tsx nastroje/index/dotaz.ts "text dotazu"');

const { env, ukoncit } = await pripojitCloudflare();
try {
  const zakladniAi = vytvorCloudflareAi(env.AI);
  // UCHO_LADIT=1 vypíše i surové výstupy modelu (rozdělení, odpověď, ověření), aby bylo vidět, kde odpověď selhala.
  const ai: typeof zakladniAi = process.env.UCHO_LADIT
    ? {
        ...zakladniAi,
        async generovat(zpravy, moznosti) {
          const vystup = await zakladniAi.generovat(zpravy, moznosti);
          console.log(`--- model:\n${vystup}`);
          return vystup;
        },
      }
    : zakladniAi;
  const index = vytvorIndexCloudflare(env.DB, env.VECTORIZE);
  for (const dotaz of dotazy) {
    console.log(`\n===== ${dotaz}`);
    const nalezene = new Set<string>();
    let casti: string[] = [];
    const zacatek = Date.now();
    const vysledek = await odpovedetPoCastech(dotaz, {
      ai,
      index,
      prahPodobnosti: PRAH_PODOBNOSTI,
      naHledani: (useky) => useky.forEach((u) => nalezene.add(u.dokument.url)),
    }, (udalost) => {
      if (udalost.udalost === 'casti') casti = udalost.casti;
    });
    console.log(`Části: ${casti.join(' | ')}`);
    console.log(`Výsledek: ${vysledek.vysledek}${'duvod' in vysledek ? ` (${String(vysledek.duvod)})` : ''}, ${Date.now() - zacatek} ms`);
    console.log(`Hledání našlo zdroje:\n  ${[...nalezene].join('\n  ')}`);
    if (vysledek.vysledek === 'odpoved') {
      const odpoved = vysledek.odpoved;
      // Dotaz na jednu věc nemá části, věty jsou rovnou v odpovědi.
      if (!odpoved.casti?.length) for (const veta of odpoved.vety) console.log(`  [${veta.zdroj}] ${veta.text}`);
      for (const cast of odpoved.casti ?? []) {
        console.log(`\n? ${cast.otazka}`);
        for (const veta of cast.vety) console.log(`  [${veta.zdroj}] ${veta.text}`);
      }
      if (odpoved.nezodpovezeno?.length) console.log(`\nNezodpovězeno: ${odpoved.nezodpovezeno.join(' | ')}`);
      console.log('\nZdroje:');
      for (const z of odpoved.zdroje) console.log(`  [${z.cislo}] ${z.nazev} (${z.datum}) ${z.url}\n      „${z.uryvek.slice(0, 200)}“`);
    }
  }
} finally {
  await ukoncit();
}
