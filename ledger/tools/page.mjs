/* Turns dist/the-ledger.jsx into dist/index.html, a page that runs on its own.
   Needs esbuild for the JSX: npm install --no-save esbuild */
import { readFileSync, writeFileSync } from "node:fs";
import { transformSync } from "esbuild";
const at = f => new URL("../"+f, import.meta.url);
const jsx = readFileSync(at("dist/the-ledger.jsx"), "utf8").replace(/^import React from "react";\n/, "").replace(/^export default /m, "");
const { code } = transformSync(jsx, { loader:"jsx", target:"safari15" });
const lib = "https://cdnjs.cloudflare.com/ajax/libs/";
const safe = s => s.replace(/<\/script/gi, "<\\/script");
writeFileSync(at("dist/index.html"), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>The Ledger</title>
<meta name="claude:search" content="A football universe simulator. 192 nations play a 64-team World Cup every year from 1900. Economies, academies, coaches and players rise and fall, with a full archive of every tournament. The player can take charge of a nation, or fast-forward history. Dark, gold-on-black almanac look.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>:root{color-scheme:dark}*{-webkit-text-size-adjust:100%}html,body{margin:0;background:#12100d;color:#efe6d3}button,select,input{touch-action:manipulation}input{font-size:16px!important}#root:empty::before{content:"opening the ledger…";display:block;padding:40vh 0;text-align:center;font-family:Georgia,serif;color:#a08e72}</style>
</head><body><div id="root"></div>
<script src="${lib}react/18.3.1/umd/react.production.min.js"></script>
<script src="${lib}react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script>
${safe(readFileSync(at("web/storage.js"), "utf8"))}</script>
<script>
{
${safe(code)}
ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));
}
</script></body></html>
`);
console.log("dist/index.html");
