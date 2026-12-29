import {readFileSync as R,writeFileSync as W} from "node:fs"; import {ISO_CSS} from "./vendor/anatomy/iso-kit.mjs"; import {S} from "./src/strings.mjs";
process.chdir(new URL(".",import.meta.url).pathname);
// Joins src/ and the figure kit into one self-contained index.html. Run: node build.mjs
const ns=(name,file,pre="")=>{const src=(file.includes("\n")?file:R(file,"utf8")).replace(/^import .*$/gm,"");const names=[...src.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]);return `const ${name} = (() => {\n${pre}${src.replace(/^export /gm,"")}\nreturn { ${names.join(", ")} };\n})();\n`};
// keep only the figure styles the page uses
const iso=ISO_CSS.slice(ISO_CSS.indexOf(".iso-svg{"),ISO_CSS.indexOf(".tb-body{"));
const kit=R("vendor/anatomy/iso-kit.mjs","utf8"),noCss=kit.slice(0,kit.indexOf("export const ISO_CSS"));
const js="/* Figure kit: Anatomy, MIT License.\n"+R("vendor/anatomy/LICENSE","utf8")+"*/\n"+ns("k",noCss)+ns("G","vendor/anatomy/lathe.mjs","const { cameraOf, iso, pathOf } = k;\n")+ns("Model","src/model.mjs")+ns("Hulls","src/hulls.mjs","const { curve } = Model;\n")+ns("Figs","src/figs.mjs","const M = Model, H = Hulls;\n")+R("src/strings.mjs","utf8").replace("export const S","const S")+R("src/ui.js","utf8");
let h=R("src/page.html","utf8");
h=h.replace("/*ISO*/",()=>iso).replace(/\{\{(\w+(?:\.\w+)*)\}\}/g,(_,p)=>p.split(".").reduce((o,q)=>o[q],S)).replace("/*JS*/",()=>js.replace(/<\/script/g,"<\\/script"));
W("index.html",h);console.log(h.length);
