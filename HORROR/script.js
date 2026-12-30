const $=s=>document.querySelector(s),rnd=n=>Math.random()*n|0,pick=a=>a[rnd(a.length)];
const SK=["Saber","Influência","Observação","Força","Vontade"];
const INV=[{n:"Helena, a Arqueóloga",i:"🧭",hp:6,san:5,s:[3,2,3,2,2]},{n:"Tomás, o Marinheiro",i:"⚓",hp:7,san:5,s:[1,2,2,4,2]},
{n:"Irmã Celeste",i:"🕯️",hp:5,san:7,s:[3,2,2,1,4]},{n:"Víctor, o Repórter",i:"📰",hp:5,san:5,s:[2,4,3,2,2]}];
/* nome, x%, y%, vizinhos */
const LOC=[["Nova York",22,32,[1,2,4]],["Rio",32,70,[0,2,5]],["Londres",44,22,[0,1,3,4]],["Roma",51,36,[2,4,5,6]],["Reykjavik",34,11,[0,2,3]],["Cairo",57,54,[1,3,6]],["Istambul",62,34,[3,5,7]],["Himalaia",72,46,[6,8,9]],["Tóquio",88,30,[7,9]],["Sydney",86,76,[7,8]]];
const P=(d,c="land")=>`<path class="${c}" d="${d}"/>`;
const MAP=P("M0 25H100M0 50H100M0 75H100M20 0V100M40 0V100M60 0V100M80 0V100","grid")+[
"M4 14L14 8 26 12 32 20 27 25 28 32 23 38 24 45 19 43 15 47 17 52 11 44 9 33 5 25Z",
"M22 54L31 55 40 64 37 73 31 80 28 92 25 90 26 76 21 66 20 59Z",
"M30 7L38 6 39 12 33 15 29 11Z",
"M41 17L45 16 46 25 42 27 40 22Z",
"M43 32L48 27 55 24 59 16 66 10 82 8 96 15 93 22 84 26 82 36 78 42 79 55 75 62 70 52 66 58 60 47 66 42 61 39 56 40 54 45 51 37 47 39 42 40Z",
"M43 47L52 45 61 48 66 58 62 62 60 74 55 80 51 70 50 61 43 57Z",
"M86 24L91 27 89 34 85 37 87 30Z",
"M78 70L86 66 93 71 94 80 88 84 80 82Z",
"M10 96L30 93 55 97 80 94 95 98 95 100 10 100Z"].map(d=>P(d)).join("");
const pips=(n,m,c)=>`<span class="pip ${c}">${"●".repeat(Math.max(0,n))}${"○".repeat(Math.max(0,m-n))}</span>`;
const OMEN=["🌑 Lua Negra","☄️ Cometa","🌘 Eclipse","✨ Alinhamento"];
const MYST=[{n:"O Selo Partido",t:"Feche 2 portais.",k:"gates",need:2},{n:"Os Manuscritos Afogados",t:"Entregue 4 pistas em Roma.",k:"clues",need:4,at:3},{n:"O Arauto",t:"Derrote o Arauto no Himalaia.",k:"boss",need:1,at:7}];
const ENC=[["Um livreiro sussurra sobre páginas proibidas.",0,"clue"],["Um funcionário do porto pede um bom argumento.",1,"item"],["Há símbolos riscados atrás de um altar.",2,"clue"],["Uma briga num beco envolve cultistas.",3,"item"],["Um sonho fala com a sua voz.",4,"heal"],["Um médium oferece uma sessão.",4,"clue"],["Um antiquário desconfia de você.",1,"clue"],["Algo se move sob as tábuas do hotel.",2,"item"],
["Um mapa antigo está costurado no forro de um casaco.",2,"clue"],["Um capitão só vende a quem aguenta a bebida dele.",3,"item"],["Um coro canta numa língua que ninguém ensinou.",4,"clue"],["Você reconhece uma cifra num jornal velho.",0,"clue"],["Uma família abriga você por uma noite, se souber pedir.",1,"heal"],["A biblioteca fecha em uma hora.",0,"item"],["Alguém o segue há três ruas.",2,"item"],["A maré traz uma caixa lacrada.",3,"clue"]];
const KEY="abismo-v1";let G=null;
try{G=JSON.parse(localStorage.getItem(KEY))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(G))}catch(e){}};
const say=t=>G.log.unshift(t);
const cur=()=>G.team[G.turn];
const free=()=>[...LOC.keys()].filter(i=>!G.gates.includes(i));

let sel=[];
function menu(){$("#app").innerHTML=`<h1>SINAIS DO ABISMO</h1>${G&&!G.end?'<button id="cont">Continuar partida</button>':""}<div class="card">Algo antigo sonha sob o mar. Resolva <b>3 mistérios</b> antes que a Ruína chegue a zero. Escolha 2 investigadores:</div>`+
INV.map((v,i)=>`<button data-i="${i}" class="card ${sel.includes(i)?"on":""}">${face(i)} <b>${v.n}</b><br><small>❤️${v.hp} 🧠${v.san} · ${SK.map((s,k)=>s+" "+v.s[k]).join(" · ")}</small></button>`).join("")+`<button id="new" ${sel.length===2?"":"disabled"}>Começar investigação</button>`;
if($("#cont"))$("#cont").onclick=draw;
document.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;sel=sel.includes(i)?sel.filter(x=>x!==i):[...sel,i].slice(-2);menu()});
$("#new").onclick=start}
const hero=i=>({id:i,hp:INV[i].hp,san:INV[i].san,at:i%2?2:0,clue:1,item:[0,0,0,0,0]});
function start(){G={team:sel.map(hero),turn:0,used:[],doom:14,omen:0,round:1,gates:[],mons:{},clues:[],solved:0,prog:0,log:[],card:null,end:null};
openGate();openGate();addClue();addClue();say("Dois portais se abriram. A investigação começa.");draw()}
function openGate(){const f=free();if(!f.length)return doom(1);const l=pick(f);G.gates.push(l);if(!G.mons[l])G.mons[l]={hp:2,omen:rnd(4)};say(`Portal em ${LOC[l][0]}!`)}
function addClue(){const l=rnd(10);if(!G.clues.includes(l))G.clues.push(l)}
function doom(n){G.doom-=n;if(G.doom<=0){G.doom=0;G.end="A criatura desperta. O mundo se cala."}}

/* cada sucesso é um 5 ou 6 */
function test(k,mod=0){const h=cur(),n=Math.max(1,INV[h.id].s[k]+h.item[k]+mod+(G.boost||0)),d=[...Array(n)].map(()=>1+rnd(6)),ok=d.filter(v=>v>4).length;G.last={k:SK[k],d};say(`Teste de ${SK[k]}: [${d.join(" ")}] = ${ok} sucesso(s).`);return ok}
function hurt(hp,san){const h=cur();h.hp-=hp;h.san-=san;if(h.hp>0&&h.san>0)return;
say(`${INV[h.id].n} ${h.hp<=0?"morreu":"enlouqueceu"}.`);doom(1);const f=[0,1,2,3].filter(i=>!G.team.some(x=>x.id===i));G.team[G.turn]=hero(pick(f));say("Um novo investigador se junta à causa.")}
function progress(n){const m=MYST[G.solved];G.prog+=n;if(G.prog<m.need)return;say(`Mistério resolvido: ${m.n}!`);G.solved++;G.prog=0;
if(G.solved===3)G.end="Os três mistérios foram resolvidos. A criatura volta a dormir.";else if(MYST[G.solved].k==="boss")G.mons[7]={hp:5,boss:1,omen:-1}}

function act(a){const h=cur();G.used.push(a);
if(a==="rest"){h.hp=Math.min(INV[h.id].hp,h.hp+1);h.san=Math.min(INV[h.id].san,h.san+1);say("Descanso: +1 vida e +1 sanidade.")}
if(a==="buy"){const ok=test(1);if(ok){const k=rnd(5);h.item[k]=Math.min(2,h.item[k]+ok);say(`Equipamento: bônus em ${SK[k]}.`)}else say("Ninguém quis negociar.")}
if(a==="give"){const n=Math.min(h.clue,MYST[G.solved].need-G.prog);h.clue-=n;say(`${n} pista(s) entregue(s).`);progress(n)}
draw()}
function move(l){const h=cur();if(G.used.includes("move")||!LOC[h.at][3].includes(l))return;h.at=l;G.used.push("move");say(`${INV[h.id].n} viaja para ${LOC[l][0]}.`);draw()}

/* encontro no fim do turno: monstro, portal, pista ou cidade */
function encounter(){const h=cur(),l=h.at,m=G.mons[l];
if(m)return card(m.boss?"👁️ O Arauto":"🐙 Criatura do portal",`Teste de Vontade para encarar, depois Força (precisa de ${m.hp} no total).`,()=>{const w=test(4);if(!w)hurt(0,m.boss?2:1);if(cur()!==h)return;const ok=test(3);m.hp-=ok;if(m.hp<=0){delete G.mons[l];say("A criatura é destruída.");if(m.boss)progress(1)}else{say("A criatura resiste.");hurt(m.boss?2:1,0)}});
if(G.gates.includes(l))return card("🌀 Além do portal","Uma cidade impossível. Teste de Saber (2 sucessos fecham o portal).",()=>{if(test(0,h.clue?1:0)>1){G.gates.splice(G.gates.indexOf(l),1);say("Portal fechado!");if(MYST[G.solved].k==="gates")progress(1)}else hurt(0,1)});
if(G.clues.includes(l))return card("🔍 Uma pista","Algo aqui não se encaixa. Teste de Observação.",()=>{if(test(2)){h.clue++;G.clues.splice(G.clues.indexOf(l),1);say("Você ganhou 1 pista.")}else say("A pista escapa.")});
const[t,k,r]=pick(ENC);card("📜 "+LOC[l][0],`${t} Teste de ${SK[k]}.`,()=>{if(test(k)){if(r==="clue"){h.clue++;say("+1 pista.")}else if(r==="item"){h.item[rnd(5)]++;say("Você conseguiu um equipamento.")}else{h.san=Math.min(INV[h.id].san,h.san+2);say("+2 de sanidade.")}}else hurt(k===3?1:0,k===3?0:1)})}
let resolve=null;
function card(title,text,fn){resolve=fn;G.card={title,text};G.last=null;draw()}
function finish(){resolve();G.boost=0;G.card=null;G.used=[];G.turn++;if(G.turn>1){G.turn=0;mythos()}draw()}
function mythos(){if(G.end)return;G.round++;G.omen=(G.omen+1)%4;say(`— Mitos: ${OMEN[G.omen]} —`);G.banner=OMEN[G.omen];
const n=G.gates.filter(l=>G.mons[l]?.omen===G.omen).length;if(n){doom(n);say(`Os portais ressoam: Ruína -${n}.`)}
if(G.round%2===0)openGate();if(Math.random()<.7)addClue();
if(G.round%4===0){if(Math.random()<.5){G.team.forEach(h=>h.san--);G.team.forEach((h,i)=>{if(h.san<=0){G.turn=i;hurt(0,0)}});G.turn=0;say("Manchete: pesadelos coletivos. Todos perdem 1 de sanidade.")}else{doom(1);say("Manchete: o culto celebra. Ruína -1.")}}}

function draw(){if(!G)return menu();save();const h=cur(),m=MYST[Math.min(G.solved,2)],used=a=>G.used.includes(a)||G.used.length>=2;
$("#app").innerHTML=`<h1>SINAIS DO ABISMO</h1><div class="card">☠️ Ruína <b>${G.doom}</b> · Rodada ${G.round}<div class="omens">${OMEN.map((o,i)=>`<span class="${i===G.omen?"now":""}">${o}</span>`).join("")}</div><div class="bar">${[...Array(14)].map((_,i)=>`<i class="${i<G.doom?"f":""}"></i>`).join("")}</div><b>Mistério ${Math.min(G.solved+1,3)}/3: ${m.n}</b> — ${m.t} (${G.prog}/${m.need})</div>
<div id="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${MAP}${LOC.map((a,i)=>a[3].filter(j=>j>i).map(j=>`<line x1="${a[1]}" y1="${a[2]}" x2="${LOC[j][1]}" y2="${LOC[j][2]}"/>`).join("")).join("")}</svg></div>
<div class="row">${G.team.map((t,i)=>`<div class="card ${i===G.turn?"on":""}">${face(t.id)} <b>${INV[t.id].n.split(",")[0]}</b><br>❤️ ${pips(t.hp,INV[t.id].hp,"hp")}<br>🧠 ${pips(t.san,INV[t.id].san,"san")}<br>🔍 ${t.clue}<br><small>${SK.map((s,k)=>s.slice(0,3)+" "+(INV[t.id].s[k]+t.item[k])).join(" ")}</small></div>`).join("")}</div>`+
(G.end?`<div class="card big">${G.end}</div><button id="again">Nova partida</button>`:G.card?`<div class="card on enc">${scene(G.card.title)}<b>${G.card.title}</b><br>${G.card.text}</div><button id="roll">🎲 Rolar os dados</button>`:
`<div class="card">Vez de <b>${INV[h.id].n}</b> em ${LOC[h.at][0]}. Ações: ${G.used.length}/2. Toque numa cidade em verde para viajar.</div><div class="row"><button id="rest">Descansar</button><button id="buy">Buscar equipamento</button><button id="give">Entregar pistas</button><button id="end">Encontro ➜</button></div>`)+(G.last?`<div class="card">Teste de ${G.last.k}<div class="dice">${G.last.d.map(v=>`<b class="${v>4?"ok":""}">${"⚀⚁⚂⚃⚄⚅"[v-1]}</b>`).join("")}</div></div>`:"")+`<div class="card" id="log">${G.log.slice(0,25).join("<br>")}</div><button id="home">Menu</button>`;
LOC.forEach((a,i)=>{const b=document.createElement("button");b.className="loc"+(G.gates.includes(i)?" gate":"")+(!G.card&&!G.end&&!used("move")&&LOC[h.at][3].includes(i)?" go":"");b.style.left=a[1]+"%";b.style.top=a[2]+"%";
b.innerHTML=`${a[0]}<br>${G.gates.includes(i)?"🌀":""}${G.mons[i]?(G.mons[i].boss?"👁️":"🐙"):""}${G.clues.includes(i)?"🔍":""}${G.team.map(t=>t.at===i?INV[t.id].i:"").join("")}`;
b.innerHTML=pieces(i)+a[0];
b.onclick=()=>{if(!G.card&&!G.end&&!used("move"))move(i)};$("#map").appendChild(b)});
if($("#rest")){$("#rest").disabled=used("rest");$("#buy").disabled=used("buy");$("#give").disabled=used("give")||m.k!=="clues"||h.at!==m.at||!h.clue;
["rest","buy","give"].forEach(a=>$("#"+a).onclick=()=>act(a));$("#end").onclick=encounter}
if($("#roll")){if(!resolve){G.card=null;return draw()}$("#roll").onclick=finish}
if($("#again"))$("#again").onclick=()=>{G=null;save();menu()};
$("#home").onclick=menu}
/* ---------- ilustrações ---------- */
const P2=(d,f,x="")=>`<path d="${d}" fill="${f}" ${x}/>`;
/* retratos: cor do fundo, casaco, cabelo, chapéu ou véu */
const FACES=[["#3b5d4a","#7a5a30","#6b2f16",P2("M8 16Q20 2 32 16l5 2H3z","#a88a4c")],["#24506b","#1d2c4a","#2b1c12",P2("M10 13q10-10 20 0z","#e8e4d8")+P2("M13 25q7 12 14 0l-2 9h-10z","#2b1c12")],["#4a3560","#17121f","#17121f",P2("M7 34Q5 4 20 4t13 30l-6-4V13H13v17z","#e8e4d8")],["#6b4a24","#4a4a4a","#8a5a20",P2("M9 13q2-9 11-9t11 9l4 1H5z","#33261a")+P2("M13 19h6v4h-6zM21 19h6v4h-6z","none",'stroke="#111"')]];
const face=i=>{const[bg,coat,hair,top]=FACES[i];return `<svg class="face" viewBox="0 0 40 40"><rect width="40" height="40" fill="${bg}"/>${P2("M10 22Q8 6 20 6t10 16z",hair)+P2("M2 40q2-12 18-12t18 12z",coat)+P2("M13 15q7-6 14 0 1 14-7 17-8-3-7-17z","#d9a985")+P2("M16 21h2v2h-2zM23 21h2v2h-2z","#1a1210")+P2("M17 27q3 2 6 0","none",'stroke="#7a3a30"')+top}</svg>`};
const SKY=c=>`<rect width="200" height="80" fill="${c}"/><circle cx="165" cy="20" r="11" fill="#e8e2c0"/>`;
const CITY=P2("M0 80V52h16V40h14v18h12V30l9-10 9 10v32h14V46h18v14h14V36h12v22h16V48h18v14h14V42h16v38z","#0a1012")+P2("M20 48h4v5h-4zM48 38h5v6h-5zM96 54h4v5h-4zM128 46h4v5h-4zM188 52h4v5h-4z","#f2c24a");
const TENT=["M30 80C20 50 55 55 45 32s-20-10-10-6","M70 80c10-30-18-32 2-52s28 2 14 6","M135 80c-12-32 22-30 6-52s-28-4-12 6","M172 80c10-28-22-36-6-50s22 0 10 6"].map(d=>P2(d,"none",'stroke="#1f5a4a" stroke-width="9" stroke-linecap="round"')).join("");
const EYE=P2("M60 38Q100 8 140 38 100 68 60 38z","#e0b23a")+'<ellipse cx="100" cy="38" rx="6" ry="19" fill="#100804"/>';
const SCENES={"🐙":SKY("#12343a")+TENT+'<g fill="#ff5a3a"><circle cx="92" cy="50" r="4"/><circle cx="112" cy="50" r="4"/></g>',"👁":SKY("#2a0c14")+TENT+EYE,
"🌀":SKY("#1c0a2e")+[34,26,18,10].map((r,i)=>`<ellipse cx="100" cy="40" rx="${r*1.3}" ry="${r}" fill="none" stroke="hsl(${275+i*25} 80% ${45+i*10}%)" stroke-width="4" stroke-dasharray="${r*4} ${r}"/>`).join(""),
"🔍":SKY("#2a2414")+P2("M30 62l60-12 66 10-4 14-62-8-58 10z","#d8c99a")+P2("M45 64l35-6M50 69l28-5M100 56l40 6","none",'stroke="#4a3a20"')+'<circle cx="105" cy="34" r="20" fill="#bfe9e044" stroke="#c59a46" stroke-width="5"/>'+P2("M119 48l24 22","none",'stroke="#c59a46" stroke-width="7"'),
"📜":SKY("#1d3550")+CITY};
const scene=t=>`<svg class="scene" viewBox="0 0 200 80">${SCENES[[...t][0]]||SCENES["📜"]}</svg>`;

const baseDraw=draw;draw=function(){const b=G&&G.banner;if(b)G.banner=null;baseDraw();if(b){const e=document.createElement("div");e.id="ban";e.innerHTML=`<div><svg viewBox="0 0 200 80">${SCENES["👁"]}</svg><p>FASE DE MITOS</p><p>${b}</p></div>`;document.body.append(e);setTimeout(()=>e.remove(),2200)}};
/* ---------- peças do mapa, som e pistas ---------- */
const token=(body,bg,ring)=>`<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${bg}" stroke="${ring}" stroke-width="3"/>${body}</svg>`;
const T_MON=token(P2("M8 30q4-10 6 0 2-22 6-22t6 22q2-10 6 0-12 10-24 0z","#1f7a62")+P2("M16 17h3v4h-3zM22 17h3v4h-3z","#ff5a3a"),"#240b0b","#c8402c");
const T_BOSS=token(P2("M6 20q14-16 28 0-14 16-28 0z","#e0b23a")+'<ellipse cx="20" cy="20" rx="3" ry="8" fill="#100804"/>',"#2a0c14","#ff5a3a");
const T_GATE=token([13,9,5].map((r,i)=>`<circle cx="20" cy="20" r="${r}" fill="none" stroke="hsl(${280+i*20} 85% ${55+i*12}%)" stroke-width="3" stroke-dasharray="${r*4} ${r*2}"/>`).join(""),"#1c0a2e","#c056ff").replace("<svg",'<svg class="spin"');
const T_CLUE=token('<circle cx="18" cy="17" r="8" fill="#bfe9e055" stroke="#ffe27a" stroke-width="3"/>'+P2("M24 23l8 8","none",'stroke="#ffe27a" stroke-width="4"'),"#10303a","#c59a46");
const pieces=i=>`<span class="pcs">${(G.gates.includes(i)?T_GATE:"")+(G.mons[i]?(G.mons[i].boss?T_BOSS:T_MON):"")+(G.clues.includes(i)?T_CLUE:"")+G.team.map((t,n)=>t.at===i?face(t.id).replace('class="face"',`class="face${n===G.turn?" me":""}"`):"").join("")}</span>`;

let AC;function tone(f,t,w="triangle",d=0){try{AC=AC||new AudioContext();const o=AC.createOscillator(),g=AC.createGain(),s=AC.currentTime+d;o.type=w;o.frequency.value=f;g.gain.setValueAtTime(.07,s);g.gain.exponentialRampToValueAtTime(.001,s+t);o.connect(g).connect(AC.destination);o.start(s);o.stop(s+t)}catch(e){}}
const illustrated=draw;draw=function(){const myth=G&&G.banner;illustrated();if(myth){tone(55,2,"sawtooth");tone(58,2,"sawtooth")}
const r=$("#roll");if(!r)return;const go=r.onclick;r.onclick=()=>{for(let i=0;i<5;i++)tone(180+rnd(300),.06,"square",i*.06);go()};
if(cur().clue>0&&!G.boost){const b=document.createElement("button");b.textContent="🔍 Gastar 1 pista: +2 dados";b.onclick=()=>{cur().clue--;G.boost=2;tone(660,.3);draw()};r.after(b)}
else if(G.boost)r.textContent="🎲 Rolar com +2 dados"};
menu();
