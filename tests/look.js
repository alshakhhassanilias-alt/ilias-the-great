const { chromium } = require('playwright'); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto('http://localhost:8765/index.html'); await sleep(300);
 const out = await p.evaluate(() => { const T = window.__wwTest(); const sents = T.allSents(); const words = sents.slice(0, 400).flatMap(x => x.de.split(/\s+/)).map(w => w.replace(/^[^A-Za-zÄÖÜäöüß]+|[^A-Za-zÄÖÜäöüß]+$/g, '')).filter(Boolean);
   const uniq = [...new Set(words)]; const miss = uniq.filter(w => !T.lookupWord(w));
   const sample = ['Ich', 'wohne', 'seit', 'einem', 'Jahr', 'Wohnungen', 'gekauft', 'neuen', 'fährt', 'ging', 'Hunden', 'meinem', 'arbeitet', 'schönes', 'Kindern', 'gegessen'].map(w => (T.lookupWord(w) || { text: w + ' → (Claude)' }).text);
   return { total: uniq.length, found: uniq.length - miss.length, missSample: miss.slice(0, 40).join(', '), sample }; });
 console.log(`words in first 400 course sentences: ${out.total}, found locally: ${out.found} (${Math.round(out.found / out.total * 100)}%)`); console.log('not found (Claude answers these):', out.missSample); console.log(out.sample.join('\n')); await b.close(); })();
