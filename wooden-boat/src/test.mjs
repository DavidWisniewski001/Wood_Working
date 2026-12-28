import * as M from "./model.mjs";
let bad=0; const ok=(name,got,want,tol)=>{const p=Math.abs(got-want)<=tol; if(!p)bad++; console.log(p?"ok  ":"FAIL",name,got.toFixed(4),"book/expected",want)};
ok("p70 split halves 3/4",M.frame({n:2,R:6}).t,.75,1e-9);
ok("p70 four layers 1/8 thinner than stock",M.STOCK-M.frame({n:4,R:6}).total,.125,1e-9);
ok("p90-93 board length 4 ft 7 1/4",M.LENGTH/8,55.25,.07);
ok("p91 plank width 4 7/16",M.planks({n:17,G:75.5,th:.9375,x:176}).w5,4.4375,1/32);
ok("p93 18 in is 2 1/4 on board",M.planks({n:17,G:75.5,th:.9375,x:176}).from4,2.25,1e-9);
ok("p93 rule: least 4-in width near 4t",M.planks({n:17,G:75.5,th:.9375,x:176}).lo,4,.26);
ok("p140 crown at 10 ft",M.beam({W:120,C:5}).h,5,1e-9);
ok("check: 5 ft beam",M.beam({W:60,C:5}).h,1.25,.02);
const need=M.spar({D:6,t:1.125}).need; ok("p212 1/5 rule at corners, own algebra",M.spar({D:6,t:need}).share,.2,1e-9);
console.log("   needed stave for 6 in:",need.toFixed(3),"| book caption 1.125 gives corner share",M.spar({D:6,t:1.125}).share.toFixed(4));
ok("p221 100 lb at 1 in",M.tiller({T:100,L:1}).F,100,1e-9); ok("p221 1 lb at 100 in",M.tiller({T:100,L:100}).F,1,1e-9);
// numeric check of hollow spar
{const D=6,t=1.125,s=D-2*t;let A=0,I=0,h=.01;for(let y=-3;y<3;y+=h)for(let z=-3;z<3;z+=h){const a=y+h/2,b=z+h/2;if(a*a+b*b<=9&&!(Math.abs(a)<s/2&&Math.abs(b)<s/2)){A+=h*h;I+=b*b*h*h}}
const m=M.spar({D,t});ok("area by counting",100*(1-A/(Math.PI*9)),m.saved,.1);ok("stiffness by counting",100*I/(Math.PI*81*16/64),m.kept,.1)}
// range ends
const R={frame:[[1,2,4],[4,24]],planks:[[14,24],[60,90],[.75,1.5],[0,442.5]],beam:[[24,132],[1,9],[0,1]],spar:[[4,8],[.5,2.5]],tiller:[[50,200],[1,100],[0,1]]};
const K={frame:["n","R"],planks:["n","G","th","x"],beam:["W","C","own"],spar:["D","t"],tiller:["T","L","two"]};
for(const f in R){const go=(i,o)=>{if(i===K[f].length){for(const[k,v]of Object.entries(M[f](o)))if(typeof v==="number"&&!isFinite(v)){bad++;console.log("FAIL",f,o,k,v)}return}for(const v of R[f][i])go(i+1,{...o,[K[f][i]]:v})};go(0,{})}
console.log(bad?bad+" failed":"all passed");process.exit(bad?1:0);
