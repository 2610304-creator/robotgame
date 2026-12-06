
// ---------- model editor: tap a piece of the preview robot, then move / turn / resize / recolour / hide it; saved per robot ----------
const EDV={on:false,z:1,y:0,x:0};
const MED=(()=>{
 const KEY='ruinModelEdit',D2R=PI/180;
 let DB={};try{DB=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){DB={}}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}};
 const BK={hips:'골반',waist:'허리',chest:'가슴',neck:'목',head:'머리',sh:'윗팔',el:'팔뚝',hand:'손',th:'허벅지',kn:'정강이',ft:'발'};
 const PN={nose:'앞범퍼',floorF:'앞 바닥',cabin:'지붕',rearWin:'뒷유리',floorM:'가운데 바닥',hood:'보닛',fender:'펜더',wheelF:'앞바퀴',door:'차문',window:'창문',quarter:'뒷옆판',trunk:'트렁크',floorR:'뒤 바닥',wheelR:'뒷바퀴',tail:'후미'};
 const PL=['nose','floorF','cabin','rearWin','floorM'],SIDE=['hood','fender','wheelF','door','window','quarter','trunk','floorR','wheelR','tail'];
 const side=x=>x>.02?'왼쪽 ':x<-.02?'오른쪽 ':'';
 // bone table of one hero: key -> group, group -> key
 function bones(H){if(H._edB)return H._edB;const k2o={},o2k=new Map();
  for(const [k,v] of Object.entries(H.bn)){if(!v)continue;if(v.isObject3D){k2o[k]=v;o2k.set(v,k)}else for(const s of[1,-1])if(v[s]&&v[s].isObject3D){k2o[k+s]=v[s];o2k.set(v[s],k+s)}}
  const pg=new Map();H.parts.forEach((p,i)=>{if(p.g)pg.set(p.g,i)});return H._edB={k2o,o2k,pg}}
 // stable id of a mesh: "<bone>:<child path>" or "P<part>:<child path>"
 function meshId(H,o){const B=bones(H),path=[];let c=o;
  while(c&&c!==H.root){if(B.pg.has(c))return'P'+B.pg.get(c)+':'+path.reverse().join('/');if(B.o2k.has(c))return B.o2k.get(c)+':'+path.reverse().join('/');
   const par=c.parent;if(!par)return null;path.push(par.children.indexOf(c));c=par}return null}
 function resolve(H,id){const B=bones(H);let base;const m=/^P(\d+)$/.exec(id);if(m){const p=H.parts[+m[1]];return p?{part:p}:null}
  const [a,pth]=id.split(':');if(a[0]==='P'){const p=H.parts[+a.slice(1)];base=p&&p.g}else base=B.k2o[a];if(!base)return null;
  let o=base;if(pth)for(const n of pth.split('/')){o=o.children[+n];if(!o)return null}return{obj:o}}
 const mats=o=>Array.isArray(o.material)?o.material:[o.material];
 // write one record onto the model (always from the remembered original, so it can be applied again and again)
 function apply(H,id,r){const t=resolve(H,id);if(!t)return;r=r||{};
  const dp=r.p||[0,0,0],dr=r.r||[0,0,0],ds=r.s||[1,1,1],dq=new Q4().setFromEuler(new THREE.Euler(dr[0]*D2R,dr[1]*D2R,dr[2]*D2R));
  if(t.part){const p=t.part,b=p._ed0||(p._ed0={p:p.pR.clone(),q:p.qR.clone(),s:p.sR.clone()});
   p.pR.copy(b.p).add(new V3(...dp));p.qR.copy(b.q).multiply(dq);p.sR.copy(b.s).multiply(new V3(...ds));return}
  const o=t.obj,u=o.userData,b=u.ed0||(u.ed0={p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),v:o.visible});
  if(r.p||r.r||r.s||u.edT){u.edT=1;o.position.copy(b.p).add(new V3(...dp));o.quaternion.copy(b.q).multiply(dq);o.scale.copy(b.s).multiply(new V3(...ds))}
  if(o.isMesh){if(r.c){if(!u.edM){u.edM=o.material;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()}for(const m of mats(o))if(m.color)m.color.set(r.c)}
   else if(u.edM){o.material=u.edM;delete u.edM}}
  const hid=r.h!==undefined?!!r.h:!!u.h0;
  if(id[0]==='P'){const L=H._edRH||(H._edRH=new Set());if(hid)L.add(o);else L.delete(o);o.visible=b.v}else o.visible=hid?false:b.v}
 function applyAll(type){const F=ALL[type];if(!F)return;const H=F.H,E=DB[type]||{};for(const id of Object.keys(E))apply(H,id,E[id])}
 // built-in shape: edits that were made in this editor and then fixed into the game (the new "original").
 // hides on car-panel meshes (seats, windscreen) are robot-mode only: the car always keeps them
 const BAKE={"speed":{"P7":{"p":[-1.804402088928498,0.31550729400942124,-0.015114665901853286]},"P17":{"p":[1.804402088928498,0.31550729400942124,-0.015114665901853286]},"P2":{"p":[-0.012364454995197782,0.3207889198614289,0.14176155016898973]},"P21":{"p":[0,1.4,0]},"P11":{"p":[0,1.4,0]},"P11:2":{"h":1},"P21:2":{"h":1},"P21:1":{"h":1},"P11:1":{"h":1},"P21:0":{"h":1},"P11:0":{"h":1},"head:0/0/11":{"r":[162.41132834768,55.202152123099964,-115.34606063801283],"h":1},"head:0/0/7":{"r":[162.41132834768,-55.202152123099964,115.34606063801283],"h":1},"neck:1/0":{"p":[0,-0.14,0]},"sh1:1/3":{"p":[0,-0.020000000000000004,0]},"sh-1:1/3":{"p":[0,-0.020000000000000004,0]},"head:0/0/6":{"p":[0,-0.17,0]},"head:0/0/14":{"p":[0,-0.17,0]},"head:0/0/9":{"p":[0,-0.17,0]},"head:0/0/5":{"p":[0,-0.17,0]},"head:0/0/8":{"p":[0,-0.17,0]},"head:0/0/4":{"p":[0,-0.17,0]},"head:0/0/13":{"p":[0,-0.17,0]},"head:0/0/0":{"p":[0,-0.17,0]},"head:0/0/3":{"p":[0,-0.17,0]},"head:0/0/12":{"p":[0,-0.17,0]},"head:0/0/2":{"p":[0,-0.17,0]},"head:0/0/1":{"p":[0,-0.17,0]},"head:0/0/10":{"p":[0,-0.17,0]},"neck:1/1":{"p":[0,0.75,0],"h":1},"chest:3/0":{"p":[0.03652788556728215,0.023415613126799073,-0.2439414329800842]},"P0":{"r":[21,0,0],"p":[-0.017160416860338756,0.005808872815733057,-0.1736269268540518]},"P3":{"r":[157,0,0],"p":[0.010984409949371887,0.4238391938318786,-0.032324711585198784]},"hips:3/1":{"p":[1.272897452767852,-0.01444661001847436,0.4091162332790086],"h":1},"hips:3/0":{"p":[-0.021978172603036583,0.07930284029763524,0.03938173451917937],"s":[0.99,0.99,0.99]},"P4":{"p":[0.15749654250686618,-0.3453307794959506,2.988020496552653]},"P4:0":{"h":1},"waist:1/1":{"p":[0.5738130472916927,-0.1330019914955387,0.48237417259734894],"h":1},"P4:2":{"h":1},"P4:1":{"h":1},"P4:3":{"h":1},"P4:7":{"h":1},"P4:8":{"h":1},"P4:11":{"h":1},"P4:12":{"h":1},"P4:5":{"h":1},"P4:6":{"h":1},"P4:10":{"h":1},"hand1:2/0":{"s":[0.61,1,1]},"hand-1:2/0":{"s":[0.61,1,1]},"P23":{"p":[0.008623529031990707,0.038477305165357745,-0.00511329138234462]},"P13":{"p":[-0.008623529031990707,0.038477305165357745,-0.00511329138234462]},"P20":{"p":[0.008623529031990707,0.038477305165357745,-0.00511329138234462]},"P10":{"p":[-0.008623529031990707,0.038477305165357745,-0.00511329138234462]}}};
 for(const [t,E] of Object.entries(BAKE)){const F=ALL[t];if(!F)continue;const H=F.H;
  for(const [id,r] of Object.entries(E))try{apply(H,id,r);const x=resolve(H,id);
   if(x.part){const p=x.part;p._ed0={p:p.pR.clone(),q:p.qR.clone(),s:p.sR.clone()}}
   else{const o=x.obj,u=o.userData;u.ed0.p.copy(o.position);u.ed0.q.copy(o.quaternion);u.ed0.s.copy(o.scale);delete u.edT;if(r.h)u.h0=1}}catch(e){}}
 // saved edits that are exactly what got baked in are dropped once, so they are not applied twice
 try{if(localStorage.getItem('ruinModelBake')!=='2'){for(const [t,E] of Object.entries(BAKE)){const D=DB[t];if(!D)continue;
for(const id of Object.keys(E))if(D[id]&&JSON.stringify(D[id])===JSON.stringify(E[id]))delete D[id];if(!Object.keys(D).length)delete DB[t]}
  save();localStorage.setItem('ruinModelBake','2')}}catch(e){}
 for(const t of Object.keys(DB))try{applyAll(t)}catch(e){}
 // mirror twin: same path under the other side's bone, or a sibling / part sitting at -x
 function twin(H,id){const B=bones(H),[a,pth]=id.split(':');
  if(/^P\d+$/.test(a)&&pth!==undefined){const j=twin(H,a);return j?j+':'+pth:null}
  const sm=/^(.*?)(-?1)$/.exec(a);if(sm&&B.k2o[sm[1]+(sm[2]==='1'?-1:1)]){const t=sm[1]+(sm[2]==='1'?-1:1)+':'+pth;return resolve(H,t)?t:null}
  const near=(u,v)=>Math.abs(u.x+v.x)<.03&&Math.abs(u.y-v.y)<.03&&Math.abs(u.z-v.z)<.03;
  if(/^P\d+$/.test(id)){const i=+id.slice(1),p=H.parts[i],b=p._ed0?p._ed0.p:p.pR;if(Math.abs(b.x)<.02)return null;
   const bk=B.o2k.get(p.bone)||'',ob=/-?1$/.test(bk)?B.k2o[bk.replace(/-?1$/,m=>m==='1'?'-1':'1')]:p.bone;
   const j=H.parts.findIndex((q,k)=>k!==i&&q.bone===ob&&near(q._ed0?q._ed0.p:q.pR,b));return j>=0?'P'+j:null}
  const t=resolve(H,id);if(!t||!t.obj)return null;const o=t.obj,b=o.userData.ed0?o.userData.ed0.p:o.position;if(Math.abs(b.x)<.02||!o.parent)return null;
  const tw=o.parent.children.find(c=>c!==o&&c.isMesh===o.isMesh&&(!o.isMesh||c.geometry.type===o.geometry.type)&&near(c.userData.ed0?c.userData.ed0.p:c.position,b));return tw?meshId(H,tw):null}
 const mirror=r=>{const m=JSON.parse(JSON.stringify(r));if(m.p)m.p[0]=-m.p[0];if(m.r){m.r[1]=-m.r[1];m.r[2]=-m.r[2]}return m};
 // ---- UI ----
 const st=document.createElement('style');st.textContent=`
#mEdit .eh{font-size:13px;opacity:.8;margin:2px 0 8px}#mEdit .esel{font:900 16px 'Noto Sans KR',sans-serif;color:#ffcf3f;margin:6px 0 2px;min-height:22px}
#mEdit .tabs{display:flex;gap:6px;margin:8px 0}#mEdit .tabs button{flex:1;font:800 14px 'Noto Sans KR',sans-serif;padding:9px 0;border-radius:10px;border:2px solid #ffffff40;background:#ffffff12;color:#fff}
#mEdit .tabs button.on{border-color:#7fe0ff;color:#7fe0ff;background:#7fe0ff22}
#mEdit .sl span{width:58px}#mEdit .sl em{width:52px}#mEdit .row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#mEdit .row button,#mEdit .row label{flex:1;font:800 13px 'Noto Sans KR',sans-serif;padding:9px 6px;border-radius:10px;border:2px solid #ffffff40;background:#ffffff12;color:#fff;display:flex;align-items:center;justify-content:center;gap:6px;min-width:90px}
#mEdit .row button.on{border-color:#ffcf3f;color:#ffcf3f;background:#ffcf3f22}#mEdit input[type=color]{width:34px;height:24px;border:0;background:none;padding:0}
#edTools{position:fixed;right:calc(env(safe-area-inset-right,0px) + 8px);top:50%;transform:translateY(-50%);z-index:25;display:none;flex-direction:column;gap:6px}
body.edOn #edTools{display:flex}#edTools button{font:900 14px 'Noto Sans KR',sans-serif;color:#fff;background:#000b;border:2px solid #ffffff55;border-radius:12px;padding:10px 12px;min-width:58px}
#edTools button.on{border-color:#ffcf3f;color:#ffcf3f;background:#3a2e08d0}
#mEdit.mm.side{width:min(340px,38vw)}
@media (max-height:540px){#mEdit .mhead h2{font-size:18px}#mEdit .eh{font-size:11px;margin:0 0 4px}#mEdit .esel{font-size:13px;margin:2px 0}#mEdit .row{margin:4px 0;gap:4px}
#mEdit .row button,#mEdit .row label,#mEdit .tabs button{font-size:11px;padding:5px 4px;min-width:60px;border-width:1.5px}#mEdit .tabs{margin:4px 0}#mEdit .sl{font-size:12px;margin:0}#mEdit .sl input{height:22px}#mEdit .sg{margin:6px 0 2px}
#edTools button{font-size:12px;padding:7px 9px;min-width:50px}}
#mEdit .dis{opacity:.35;pointer-events:none}#mEdit textarea{width:100%;height:70px;box-sizing:border-box;background:#0008;color:#fff;border:1px solid #fff4;border-radius:8px;font:11px monospace}`;
 document.head.appendChild(st);
 const pane=document.createElement('div');pane.className='mm side hide';pane.id='mEdit';
 const sl=(k,a,lbl,mn,mx,stp)=>`<label class="sl"><span>${lbl}</span><input type="range" min="${mn}" max="${mx}" step="${stp}" data-e="${k}" data-a="${a}"><em></em></label>`;
 pane.innerHTML=`<div class="mhead"><button class="back" id="edBack">‹ 뒤로</button><h2>모델 편집</h2></div>
<div class="eh">로봇을 눌러 부품을 고르고, 오른쪽 손 도구로 끌어서 바로 옮기거나 돌리세요. 두 손가락(마우스 오른쪽)으로 화면 이동, 벌리기(휠)로 확대. 자동 저장돼요.</div>
<div class="esel" id="edSel">선택 없음</div>
<div class="row"><button id="edMir" class="on">양쪽 같이</button><button id="edMul">여러 개 선택</button><button id="edTf">변신 보기</button></div>
<div id="edBody" class="dis">
<div class="tabs"><button data-t="p" class="on">이동</button><button data-t="r">회전</button><button data-t="s">크기</button></div>
<div data-g="p">${sl('p',0,'좌우',-1.5,1.5,.01)}${sl('p',1,'위아래',-1.5,1.5,.01)}${sl('p',2,'앞뒤',-1.5,1.5,.01)}</div>
<div data-g="r" style="display:none">${sl('r',0,'X축',-180,180,1)}${sl('r',1,'Y축',-180,180,1)}${sl('r',2,'Z축',-180,180,1)}</div>
<div data-g="s" style="display:none">${sl('u',0,'전체',.2,3,.01)}${sl('s',0,'가로',.2,3,.01)}${sl('s',1,'세로',.2,3,.01)}${sl('s',2,'두께',.2,3,.01)}</div>
<div class="row"><label>색 <input type="color" id="edCol"></label><button id="edColR">원래 색</button><button id="edHide">숨기기</button></div>
<div class="row"><button id="edReset">선택 되돌리기</button><button id="edNone">선택 해제</button></div>
</div>
<div class="sg">화면</div>${sl('z',0,'확대',.15,2,.01).replace('data-e="z"','id="edZ" data-e="z"')}${sl('y',0,'높이',-4,4,.05).replace('data-e="y"','id="edY" data-e="y"')}
<div class="sg">전체</div>
<div class="row"><button id="edAllR">이 로봇 전부 되돌리기</button></div>
<div class="row"><button id="edExp">내보내기 (복사)</button><button id="edImp">불러오기</button></div>
<textarea id="edTxt" placeholder="내보낸 코드를 여기에 붙여넣고 불러오기를 누르세요" style="display:none"></textarea>`;
 const ms=$('mSet');ms.parentNode.insertBefore(pane,ms);
 const tb=document.createElement('button');tb.className='mb wide tfp';tb.id='toEdit';tb.textContent='모델 직접 수정';$('tfPrev').after(tb);
 const tools=document.createElement('div');tools.id='edTools';
 tools.innerHTML='<button data-k="cam" class="on">시점 돌리기</button><button data-k="pan">화면 이동</button><button data-k="mv">부품 이동</button><button data-k="rot">부품 회전</button><button data-k="scl">부품 크기</button><button id="edMul2">여러 개</button>';
 document.body.appendChild(tools);let tool='cam';
 tools.querySelectorAll('[data-k]').forEach(b=>b.addEventListener('click',()=>{tool=b.dataset.k;tools.querySelectorAll('[data-k]').forEach(c=>c.classList.toggle('on',c===b))}));
 let H=null,type=null,mir=true,multi=false;const q=s=>pane.querySelector(s);
 // selection: items {id (what moves: a car panel or a mesh), meshId (the tapped mesh: colour / hide), mesh, box}
 let S=[];const prim=()=>S[S.length-1]||null;
 const E_=()=>DB[type]||(DB[type]={});
 const recOf=id=>{const E=E_();return E[id]||(E[id]={})};
 function cleanId(id){const E=DB[type];if(!E)return;const r=E[id];if(!r)return;
  const z=(a,v)=>!a||a.every(x=>Math.abs(x-v)<1e-4);if(z(r.p,0))delete r.p;if(z(r.r,0))delete r.r;if(z(r.s,1))delete r.s;if(!r.c)delete r.c;if(r.h===undefined||r.h===null)delete r.h;if(!Object.keys(r).length)delete E[id]}
 function put(id){cleanId(id);const E=E_(),r=E[id];apply(H,id,r);const t=mir?twin(H,id):null;if(t){if(r)E[t]=mirror(r);else delete E[t];apply(H,t,E[t])}}
 // the selected items, minus ones that are already the mirror twin of an earlier one (so a move is never doubled)
 function targets(key){const out=[],seen=new Set();for(const it of S){const id=it[key];if(!id||seen.has(id))continue;seen.add(id);if(mir){const t=twin(H,id);if(t)seen.add(t)}out.push(id)}return out}
 function edit(key,f){for(const id of targets(key)){f(recOf(id),id);put(id)}save();sync()}
 function sync(){const P=prim(),r=P&&(DB[type]||{})[P.id]||{};
  pane.querySelectorAll('input[data-e]').forEach(i=>{const k=i.dataset.e,a=+i.dataset.a;let v;
   if(k==='z')v=EDV.z;else if(k==='y')v=EDV.y;else if(k==='u')v=r.s?(r.s[0]+r.s[1]+r.s[2])/3:1;else v=r[k]?r[k][a]:(k==='s'?1:0);
   i.value=v;i.nextElementSibling.textContent=k==='r'?Math.round(v)+'°':k==='s'||k==='u'||k==='z'?Math.round(v*100)+'%':(+v).toFixed(2)});
  const rm=P&&P.meshId&&(DB[type]||{})[P.meshId]||{};
  const hd=rm.h!==undefined?!!rm.h:!!(P&&P.mesh&&P.mesh.userData.h0);q('#edHide').classList.toggle('on',hd);q('#edHide').textContent=hd?'보이기':'숨기기';q('#edMir').classList.toggle('on',mir);
  q('#edMul').classList.toggle('on',multi);tools.querySelector('#edMul2').classList.toggle('on',multi);
  const pm=P&&P.mesh;q('#edCol').value='#'+(rm.c?new THREE.Color(rm.c):pm&&mats(pm)[0].color?mats(pm)[0].color:new THREE.Color(0xffffff)).getHexString();
  q('#edBody').classList.toggle('dis',!S.length);name()}
 // sliders: the first-picked value is shown; a change is added (or multiplied) onto every selected piece
 pane.querySelectorAll('input[data-e]').forEach(i=>i.addEventListener('input',()=>{const k=i.dataset.e,a=+i.dataset.a,v=+i.value;
  if(k==='z'){EDV.z=v;sync();return}if(k==='y'){EDV.y=v;sync();return}const P=prim();if(!P)return;const r0=recOf(P.id);
  if(k==='u'){const o=r0.s?(r0.s[0]+r0.s[1]+r0.s[2])/3:1,f=v/o;edit('id',r=>{r.s=(r.s||[1,1,1]).map(x=>x*f)})}
  else if(k==='s'){const o=r0.s?r0.s[a]:1,f=v/o;edit('id',r=>{(r.s||(r.s=[1,1,1]))[a]*=f})}
  else{const o=r0[k]?r0[k][a]:0,d=v-o;edit('id',r=>{(r[k]||(r[k]=[0,0,0]))[a]+=d})}}));
 pane.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{pane.querySelectorAll('.tabs button').forEach(c=>c.classList.toggle('on',c===b));
  pane.querySelectorAll('[data-g]').forEach(g=>g.style.display=g.dataset.g===b.dataset.t?'':'none')}));
 q('#edCol').addEventListener('input',e=>edit('meshId',r=>{r.c=e.target.value}));
 q('#edColR').addEventListener('click',()=>edit('meshId',r=>{delete r.c}));
 q('#edHide').addEventListener('click',()=>{const P=prim();if(!P)return;const rm=(DB[type]||{})[P.meshId]||{};const on=!(rm.h!==undefined?rm.h:P.mesh.userData.h0);edit('meshId',r=>{r.h=on?1:0})});
 q('#edMir').addEventListener('click',()=>{mir=!mir;sync()});
 const togMul=()=>{multi=!multi;if(!multi&&S.length>1)setSel(S.slice(-1));sync()};q('#edMul').addEventListener('click',togMul);tools.querySelector('#edMul2').addEventListener('click',togMul);
 q('#edNone').addEventListener('click',()=>setSel([]));
 q('#edReset').addEventListener('click',()=>{const E=E_();for(const it of S)for(const id of[it.id,it.meshId])if(id){const t=twin(H,id);for(const x of[id,mir?t:null])if(x){delete E[x];apply(H,x,{})}}save();sync()});
 q('#edAllR').addEventListener('click',()=>{if(!confirm('이 로봇에서 바꾼 걸 전부 되돌릴까요?'))return;const E=DB[type]||{};for(const id of Object.keys(E))apply(H,id,{});delete DB[type];save();sync()});
 q('#edExp').addEventListener('click',()=>{const s=JSON.stringify({[type]:DB[type]||{}});const ta=q('#edTxt');ta.style.display='';ta.value=s;ta.select();
  try{navigator.clipboard.writeText(s).then(()=>banner2('복사했어요'),()=>{})}catch(e){}});
 q('#edImp').addEventListener('click',()=>{const ta=q('#edTxt');if(ta.style.display==='none'||!ta.value.trim()){ta.style.display='';ta.value='';ta.focus();return}
  try{const o=JSON.parse(ta.value);for(const [t,E] of Object.entries(o)){if(!ALL[t])continue;const old=DB[t]||{};for(const id of Object.keys(old))apply(ALL[t].H,id,{});DB[t]=E;applyAll(t)}save();ta.value='';ta.style.display='none';sync();banner2('불러왔어요')}catch(e){banner2('코드가 올바르지 않아요')}});
 function banner2(t){const s=q('#edSel');s.textContent=t;setTimeout(()=>{if(s.textContent===t)name()},1200)}
 function label(id){if(!id)return'선택 없음';const B=bones(H),m=/^P(\d+)/.exec(id);
  if(m){const i=+m[1],p=H.parts[i];let n=null;if(H.parts.length===25){n=i<5?PL[i]:SIDE[(i-5)%10]}const x=(p._ed0?p._ed0.p:p.pR).x;return'차 부품 · '+side(x)+(n?PN[n]:'#'+i)}
  const a=id.split(':')[0],bm=/^(.*?)(-?1)?$/.exec(a),t=resolve(H,id);const x=t&&t.obj?(t.obj.userData.ed0?t.obj.userData.ed0.p.x:t.obj.position.x):0;
  return(bm[2]?(bm[2]==='1'?'왼쪽 ':'오른쪽 '):side(x))+(BK[bm[1]]||bm[1])+' 부품'}
 function name(){const P=prim();q('#edSel').textContent=!P?'선택 없음':(S.length>1?S.length+'개 선택 · ':'')+label(P.id)+(mir&&twin(H,P.id)?' (양쪽 같이)':'')}
 function item(mesh){const B=bones(H),meshId_=meshId(H,mesh);let c=mesh,pi=-1;while(c&&c!==H.root){if(B.pg.has(c)){pi=B.pg.get(c);break}c=c.parent}
  let id=meshId_;if(pi>=0){const p=H.parts[pi];if(p.ride)pi=H.parts.indexOf(p.ride);id='P'+pi}return{id,meshId:meshId_,mesh}}
 function setSel(list){for(const it of S)if(it.box)scene.remove(it.box);S=list;
  for(const it of S){const t=resolve(H,it.id);if(!t)continue;const tg=t.part?t.part.g:t.obj;const b=new THREE.BoxHelper(tg,0x7fe0ff);b.material.depthTest=false;b.renderOrder=999;b.userData.tg=tg;scene.add(b);it.box=b}
  sync()}
 function pickAt(x,y,add){const mesh=hitAt(x,y);if(!mesh){if(!add)setSel([]);return}const it=item(mesh);
  if(add){const k=S.findIndex(o=>o.id===it.id);if(k>=0)setSel(S.filter((_,j)=>j!==k));else setSel([...S.map(o=>({id:o.id,meshId:o.meshId,mesh:o.mesh})),it])}else setSel([it])}
 const ray=new THREE.Raycaster(),nv=new THREE.Vector2();
 function shown(o){for(let c=o;c;c=c.parent)if(!c.visible)return false;return true}
 function hitAt(x,y){const rc=renderer.domElement.getBoundingClientRect();nv.set((x-rc.left)/rc.width*2-1,-(y-rc.top)/rc.height*2+1);ray.setFromCamera(nv,camera);
  H.root.updateMatrixWorld(true);const hit=ray.intersectObject(H.root,true).find(h=>h.object.isMesh&&!h.object.isSkinnedMesh&&shown(h.object)&&!(h.object.material&&h.object.material.transparent&&h.object.material.opacity<.15));
  let o=hit?hit.object:null;while(o&&o.userData.det&&o.parent)o=o.parent;return o}
 // ---- hand manipulation: drag on the view moves / turns / resizes the selected pieces in screen space ----
 const _m=new THREE.Matrix4(),_q=new Q4(),_q2=new Q4(),_v=new V3(),_v2=new V3(),_s=new V3(),_e=new THREE.Euler();
 function frame(id){const t=resolve(H,id);if(!t)return null;apply(H,id,(DB[type]||{})[id]);
  if(t.part){const p=t.part;return{mw:p.bone.matrixWorld,q:p.qR,b:p._ed0.q}}const o=t.obj;if(!o.parent)return null;return{mw:o.parent.matrixWorld,q:o.quaternion,b:o.userData.ed0.q}}
 const pxWorld=()=>camDist*2*Math.tan(camera.fov*D2R/2)/Math.max(1,innerHeight);
 function camAxes(){const r=new V3(1,0,0).applyQuaternion(camera.quaternion),u=new V3(0,1,0).applyQuaternion(camera.quaternion),f=new V3(0,0,-1).applyQuaternion(camera.quaternion);return{r,u,f}}
 function manip(dx,dy){if(!S.length)return;const A=camAxes(),k=pxWorld();H.root.updateMatrixWorld(true);
  if(tool==='mv'){const D=A.r.clone().multiplyScalar(dx*k).addScaledVector(A.u,-dy*k);
   edit('id',(r,id)=>{const F=frame(id);if(!F)return;_m.copy(F.mw).invert();_v.set(0,0,0).applyMatrix4(_m);_v2.copy(D).applyMatrix4(_m).sub(_v);const p=r.p||(r.p=[0,0,0]);p[0]+=_v2.x;p[1]+=_v2.y;p[2]+=_v2.z})}
  else if(tool==='rot'){const Rw=new Q4().setFromAxisAngle(A.u,dx*.012).multiply(new Q4().setFromAxisAngle(A.r,dy*.012));
   edit('id',(r,id)=>{const F=frame(id);if(!F)return;F.mw.decompose(_v,_q,_s);const Rl=_q.clone().invert().multiply(Rw).multiply(_q);
    const qn=Rl.multiply(F.q.clone());const dq=F.b.clone().invert().multiply(qn);_e.setFromQuaternion(dq,'XYZ');r.r=[_e.x/D2R,_e.y/D2R,_e.z/D2R]})}
  else if(tool==='scl'){const f=Math.exp((dx-dy)*.006);edit('id',r=>{r.s=(r.s||[1,1,1]).map(x=>clamp(x*f,.05,8))})}}
 // ---- pointers: one finger = the chosen tool (tap = pick), two fingers = pan + pinch zoom; mouse right / middle = pan, wheel = zoom ----
 const PT=new Map();let g=null;
 const skip=e=>!EDV.on||!e.target||!e.target.closest||e.target.closest('.mm')||e.target.closest('#edTools')||!e.target.closest('#start,canvas');
 function pan(dx,dy){const k=pxWorld();EDV.x-=dx*k;EDV.y=clamp(EDV.y+dy*k,-4,4);sync()}
 document.addEventListener('pointerdown',e=>{if(skip(e))return;e.stopPropagation();e.preventDefault();PT.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(PT.size===1)g={x:e.clientX,y:e.clientY,t:performance.now(),moved:false,btn:e.button,add:e.shiftKey||e.ctrlKey||e.metaKey||multi};else g=null},true);
 window.addEventListener('pointermove',e=>{if(!EDV.on)return;const o=PT.get(e.pointerId);if(!o)return;e.stopPropagation();
  if(PT.size>=2){const [a,b]=[...PT.values()];const d0=Math.hypot(a.x-b.x,a.y-b.y),mx0=(a.x+b.x)/2,my0=(a.y+b.y)/2;o.x=e.clientX;o.y=e.clientY;
   const d1=Math.hypot(a.x-b.x,a.y-b.y),mx1=(a.x+b.x)/2,my1=(a.y+b.y)/2;if(d0>10&&d1>10)EDV.z=clamp(EDV.z*d0/d1,.15,2);pan(mx1-mx0,my1-my0);return}
  const dx=e.clientX-o.x,dy=e.clientY-o.y;o.x=e.clientX;o.y=e.clientY;if(!g)return;
  if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<7)return;if(!g.moved){g.moved=true}
  const t=g.btn===2||g.btn===1?'pan':tool;
  if(t==='pan')pan(dx,dy);else if(t==='cam'||!S.length){camYaw-=dx*.0065*SET.sens*.016;camPitch=clamp(camPitch+dy*.0045*SET.sens*.016,-1.1,1.3)}else manip(dx,dy)},true);
 const up=e=>{if(!PT.has(e.pointerId))return;PT.delete(e.pointerId);if(g&&!g.moved&&g.btn===0&&performance.now()-g.t<600)pickAt(e.clientX,e.clientY,g.add);if(!PT.size)g=null};
 window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',e=>{PT.delete(e.pointerId);g=null},true);
 document.addEventListener('contextmenu',e=>{if(!skip(e))e.preventDefault()},true);
 document.addEventListener('wheel',e=>{if(skip(e))return;e.preventDefault();EDV.z=clamp(EDV.z*Math.exp(e.deltaY*.0012),.15,2);sync()},{capture:true,passive:false});
 q('#edTf').addEventListener('click',()=>{if(!PREV||Math.abs(PREV.P.K-(PREV.P.mode==='robot'?1:0))>.02)return;toggleTf(PREV);q('#edTf').textContent=PREV.P.mode==='car'?'로봇으로 변신':'변신 보기'});
 function open(){initAudio();EDV.on=true;EDV.x=0;type=pick;H=ALL[pick].H;showM('mEdit');document.body.classList.add('edOn');setSel([]);q('#edTf').textContent='변신 보기'}
 function close(){EDV.on=false;EDV.x=0;document.body.classList.remove('edOn');setSel([]);showM('mRobot')}
 tb.addEventListener('click',open);q('#edBack').addEventListener('click',close);
 function viewOff(){if(!EDV.on){if(camera.view&&camera.view.enabled){camera.clearViewOffset()}return}
  const W=innerWidth,Hh=innerHeight,r=pane.getBoundingClientRect(),edge=r.width>0&&r.right<W*.8?r.right:0,tr=tools.getBoundingClientRect(),te=tr.width>0?W-tr.left:0,sh=(edge-te)/2;
  if(!camera.view||!camera.view.enabled||Math.abs(camera.view.offsetX+sh)>.5||camera.view.fullWidth!==W||camera.view.fullHeight!==Hh)camera.setViewOffset(W,Hh,-sh,0,W,Hh)}
 const _rhF=Object.values(ALL);
 return{tick(){viewOff();for(const F of _rhF){const L=F.H._edRH;if(L&&L.size){const v=F.P.K<.5;for(const o of L)o.visible=v}}for(const it of S)if(it.box)it.box.setFromObject(it.box.userData.tg)},apply,applyAll,DB}})();
