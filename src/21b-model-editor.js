
// ---------- model editor: tap a piece of the preview robot, then move / turn / resize / recolour / hide it; saved per robot ----------
const EDV={on:false,z:1,y:0};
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
  o.visible=r.h?false:b.v}
 function applyAll(type){const F=ALL[type];if(!F)return;const H=F.H,E=DB[type]||{};for(const id of Object.keys(E))apply(H,id,E[id])}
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
#mEdit .dis{opacity:.35;pointer-events:none}#mEdit textarea{width:100%;height:70px;box-sizing:border-box;background:#0008;color:#fff;border:1px solid #fff4;border-radius:8px;font:11px monospace}`;
 document.head.appendChild(st);
 const pane=document.createElement('div');pane.className='mm side hide';pane.id='mEdit';
 const sl=(k,a,lbl,mn,mx,stp)=>`<label class="sl"><span>${lbl}</span><input type="range" min="${mn}" max="${mx}" step="${stp}" data-e="${k}" data-a="${a}"><em></em></label>`;
 pane.innerHTML=`<div class="mhead"><button class="back" id="edBack">‹ 뒤로</button><h2>모델 편집</h2></div>
<div class="eh">오른쪽 로봇을 눌러서 고칠 부품을 고르세요. 끌면 화면이 돌아갑니다. 바꾼 건 자동 저장돼요.</div>
<div class="esel" id="edSel">선택 없음</div>
<div class="row"><button id="edMir" class="on">양쪽 같이</button><button id="edTf">변신 보기</button></div>
<div id="edBody" class="dis">
<div class="tabs"><button data-t="p" class="on">이동</button><button data-t="r">회전</button><button data-t="s">크기</button></div>
<div data-g="p">${sl('p',0,'좌우',-1.5,1.5,.01)}${sl('p',1,'위아래',-1.5,1.5,.01)}${sl('p',2,'앞뒤',-1.5,1.5,.01)}</div>
<div data-g="r" style="display:none">${sl('r',0,'X축',-180,180,1)}${sl('r',1,'Y축',-180,180,1)}${sl('r',2,'Z축',-180,180,1)}</div>
<div data-g="s" style="display:none">${sl('u',0,'전체',.2,3,.01)}${sl('s',0,'가로',.2,3,.01)}${sl('s',1,'세로',.2,3,.01)}${sl('s',2,'두께',.2,3,.01)}</div>
<div class="row"><label>색 <input type="color" id="edCol"></label><button id="edColR">원래 색</button><button id="edHide">숨기기</button></div>
<div class="row"><button id="edReset">이 부품 되돌리기</button></div>
</div>
<div class="sg">화면</div>${sl('z',0,'확대',.25,1.4,.01).replace('data-e="z"','id="edZ" data-e="z"')}${sl('y',0,'높이',-3,3,.05).replace('data-e="y"','id="edY" data-e="y"')}
<div class="sg">전체</div>
<div class="row"><button id="edAllR">이 로봇 전부 되돌리기</button></div>
<div class="row"><button id="edExp">내보내기 (복사)</button><button id="edImp">불러오기</button></div>
<textarea id="edTxt" placeholder="내보낸 코드를 여기에 붙여넣고 불러오기를 누르세요" style="display:none"></textarea>`;
 const ms=$('mSet');ms.parentNode.insertBefore(pane,ms);
 const tb=document.createElement('button');tb.className='mb wide tfp';tb.id='toEdit';tb.textContent='모델 직접 수정';$('tfPrev').after(tb);
 let H=null,type=null,cur=null,curT=null,box=null,mir=true;const q=s=>pane.querySelector(s);
 const rec=()=>{const E=DB[type]||(DB[type]={});return E[cur]||(E[cur]={})};
 const clean=()=>{const E=DB[type];if(!E||!cur)return;const r=E[cur];if(!r)return;
  const z=(a,v)=>!a||a.every(x=>Math.abs(x-v)<1e-4);if(z(r.p,0))delete r.p;if(z(r.r,0))delete r.r;if(z(r.s,1))delete r.s;if(!r.c)delete r.c;if(!r.h)delete r.h;if(!Object.keys(r).length)delete E[cur]};
 function push(){clean();const r=(DB[type]||{})[cur];apply(H,cur,r);
  if(mir&&curT){const E=DB[type]||(DB[type]={});if(r)E[curT]=mirror(r);else delete E[curT];apply(H,curT,E[curT])}
  save();sync()}
 function sync(){const r=cur&&(DB[type]||{})[cur]||{};
  pane.querySelectorAll('input[data-e]').forEach(i=>{const k=i.dataset.e,a=+i.dataset.a;let v;
   if(k==='z')v=EDV.z;else if(k==='y')v=EDV.y;else if(k==='u')v=r.s?(r.s[0]+r.s[1]+r.s[2])/3:1;else v=r[k]?r[k][a]:(k==='s'?1:0);
   i.value=v;i.nextElementSibling.textContent=k==='r'?Math.round(v)+'°':k==='s'||k==='u'||k==='z'?Math.round(v*100)+'%':(+v).toFixed(2)});
  q('#edHide').classList.toggle('on',!!r.h);q('#edHide').textContent=r.h?'보이기':'숨기기';q('#edMir').classList.toggle('on',mir);
  const t=cur&&resolve(H,cur),o=t&&(t.obj||null),pm=o&&o.isMesh?o:sel.mesh;
  q('#edCol').value='#'+(r.c?new THREE.Color(r.c):pm&&mats(pm)[0].color?mats(pm)[0].color:new THREE.Color(0xffffff)).getHexString()}
 pane.querySelectorAll('input[data-e]').forEach(i=>i.addEventListener('input',()=>{const k=i.dataset.e,a=+i.dataset.a,v=+i.value;
  if(k==='z'){EDV.z=v;sync();return}if(k==='y'){EDV.y=v;sync();return}if(!cur)return;const r=rec();
  if(k==='u'){const o=r.s?(r.s[0]+r.s[1]+r.s[2])/3:1,f=v/o;r.s=(r.s||[1,1,1]).map(x=>x*f)}else{(r[k]||(r[k]=k==='s'?[1,1,1]:[0,0,0]))[a]=v}push()}));
 pane.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{pane.querySelectorAll('.tabs button').forEach(c=>c.classList.toggle('on',c===b));
  pane.querySelectorAll('[data-g]').forEach(g=>g.style.display=g.dataset.g===b.dataset.t?'':'none')}));
 // colour / hide live on the tapped mesh itself, moves on the whole car panel when the mesh belongs to one
 const sel={mesh:null,meshId:null};
 function withMesh(f){if(!sel.meshId)return;const keep=cur,keepT=curT;cur=sel.meshId;curT=mir?twin(H,cur):null;f(rec());push();cur=keep;curT=keepT;sync()}
 q('#edCol').addEventListener('input',e=>withMesh(r=>{r.c=e.target.value}));
 q('#edColR').addEventListener('click',()=>withMesh(r=>{delete r.c}));
 q('#edHide').addEventListener('click',()=>withMesh(r=>{r.h=r.h?0:1}));
 q('#edMir').addEventListener('click',()=>{mir=!mir;select(sel.mesh)});
 q('#edReset').addEventListener('click',()=>{if(!cur)return;const E=DB[type]||{};for(const id of[cur,curT,sel.meshId,mir&&sel.meshId?twin(H,sel.meshId):null])if(id){delete E[id];apply(H,id,{})}save();sync()});
 q('#edAllR').addEventListener('click',()=>{if(!confirm('이 로봇에서 바꾼 걸 전부 되돌릴까요?'))return;const E=DB[type]||{};for(const id of Object.keys(E))apply(H,id,{});delete DB[type];save();sync()});
 q('#edExp').addEventListener('click',()=>{const s=JSON.stringify({[type]:DB[type]||{}});const ta=q('#edTxt');ta.style.display='';ta.value=s;ta.select();
  try{navigator.clipboard.writeText(s).then(()=>banner2('복사했어요'),()=>{})}catch(e){}});
 q('#edImp').addEventListener('click',()=>{const ta=q('#edTxt');if(ta.style.display==='none'||!ta.value.trim()){ta.style.display='';ta.value='';ta.focus();return}
  try{const o=JSON.parse(ta.value);for(const [t,E] of Object.entries(o)){if(!ALL[t])continue;const old=DB[t]||{};for(const id of Object.keys(old))apply(ALL[t].H,id,{});DB[t]=E;applyAll(t)}save();ta.value='';ta.style.display='none';sync();banner2('불러왔어요')}catch(e){banner2('코드가 올바르지 않아요')}});
 function banner2(t){const s=q('#edSel'),o=s.textContent;s.textContent=t;setTimeout(()=>{if(s.textContent===t)name()},1200)}
 function label(id){if(!id)return'선택 없음';const B=bones(H),m=/^P(\d+)/.exec(id);
  if(m){const i=+m[1],p=H.parts[i];let n=null;if(H.parts.length===25){n=i<5?PL[i]:SIDE[(i-5)%10]}const x=(p._ed0?p._ed0.p:p.pR).x;return'차 부품 · '+side(x)+(n?PN[n]:'#'+i)}
  const a=id.split(':')[0],bm=/^(.*?)(-?1)?$/.exec(a),o=B.k2o[a],t=resolve(H,id);const x=t&&t.obj?(t.obj.userData.ed0?t.obj.userData.ed0.p.x:t.obj.position.x):0;
  return(bm[2]?(bm[2]==='1'?'왼쪽 ':'오른쪽 '):side(x))+(BK[bm[1]]||bm[1])+' 부품'}
 function name(){q('#edSel').textContent=label(cur)+(curT&&mir?' (양쪽 같이)':'')}
 function select(mesh){sel.mesh=mesh;sel.meshId=mesh?meshId(H,mesh):null;cur=null;curT=null;
  if(mesh){const B=bones(H);let c=mesh,pi=-1;while(c&&c!==H.root){if(B.pg.has(c)){pi=B.pg.get(c);break}c=c.parent}
   if(pi>=0){let p=H.parts[pi];if(p.ride)pi=H.parts.indexOf(p.ride);cur='P'+pi}else cur=sel.meshId;curT=mir&&cur?twin(H,cur):null}
  if(box){scene.remove(box);box=null}
  if(cur){const t=resolve(H,cur),tg=t.part?t.part.g:t.obj;box=new THREE.BoxHelper(tg,0x7fe0ff);box.material.depthTest=false;box.renderOrder=999;box.userData.tg=tg;scene.add(box)}
  q('#edBody').classList.toggle('dis',!cur);name();sync()}
 const ray=new THREE.Raycaster(),nv=new THREE.Vector2();
 function shown(o){for(let c=o;c;c=c.parent)if(!c.visible)return false;return true}
 function tap(x,y){const rc=renderer.domElement.getBoundingClientRect();nv.set((x-rc.left)/rc.width*2-1,-(y-rc.top)/rc.height*2+1);ray.setFromCamera(nv,camera);
  H.root.updateMatrixWorld(true);const hit=ray.intersectObject(H.root,true).find(h=>h.object.isMesh&&!h.object.isSkinnedMesh&&shown(h.object)&&!(h.object.material&&h.object.material.transparent&&h.object.material.opacity<.15));
  select(hit?hit.object:null)}
 {let d=null;const s=$('start');s.addEventListener('pointerdown',e=>{if(!EDV.on||e.target.closest('.mm'))return;d={x:e.clientX,y:e.clientY,t:performance.now()}});
  s.addEventListener('pointerup',e=>{if(!EDV.on||!d)return;const m=Math.hypot(e.clientX-d.x,e.clientY-d.y);if(m<8&&performance.now()-d.t<600)tap(e.clientX,e.clientY);d=null})}
 q('#edTf').addEventListener('click',()=>{if(!PREV||Math.abs(PREV.P.K-(PREV.P.mode==='robot'?1:0))>.02)return;toggleTf(PREV);q('#edTf').textContent=PREV.P.mode==='car'?'로봇으로 변신':'변신 보기'});
 function open(){initAudio();EDV.on=true;type=pick;H=ALL[pick].H;showM('mEdit');select(null);q('#edTf').textContent='변신 보기'}
 function close(){EDV.on=false;select(null);showM('mRobot')}
 tb.addEventListener('click',open);q('#edBack').addEventListener('click',close);
 return{tick(){if(box){box.setFromObject(box.userData.tg)}},apply,applyAll,DB}})();
