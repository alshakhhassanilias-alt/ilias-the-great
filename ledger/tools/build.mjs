/* Glues src/ back into one file you can paste into a Claude artifact. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const src = f => readFileSync(new URL("../src/"+f, import.meta.url), "utf8")
  .replace(/^import [\s\S]*? from "[^"]+";\n/gm, "")
  .replace(/^export \{[\s\S]*?\};\n/gm, "").trim();
const out = 'import React from "react";\n\n' + ["data.js","rng.js","people.js","match.js","federation.js","history.js","tournament.js","migrate.js","persistence.js","App.jsx"].map(src).join("\n\n") + "\n";
mkdirSync(new URL("../dist/", import.meta.url), { recursive:true });
writeFileSync(new URL("../dist/the-ledger.jsx", import.meta.url), out);
console.log("dist/the-ledger.jsx", (out.length/1024).toFixed(0)+" KB");
