
// ---------- breeding ----------
function breedUsed(){const o=lsGet('ea_breedn',{});if(o.d===todayStr())return o.n||0;return lsGet('ea_breed','')===todayStr()?1:0;}
function breedLimit(){return 1+labLv('breed');}
function breedOdds(A,B){const pw=(specPow(A)+specPow(B))/2,q=Math.min(1,Math.max(0,(pw-360)/160)),gl=labLv('gene');
  return {q,dom:Math.min(0.9,0.1+0.7*q+0.1*gl),mut:Math.min(0.5,0.1+0.15*q+0.05*gl),hyb:hybridOf(A.base,B.base)?0.35:0};}
function showBreed(sel){
  const a=loadSpecs();sel=sel||[];
  const left=breedLimit()-breedUsed(),done=left<=0;
  const od=sel.length===2?breedOdds(a[sel[0]],a[sel[1]]):null;
  render(`<div class="panel"><h2>交配</h2><p class="note">親を2体選ぶと子が生まれる。親の進化を2つずつ受け継ぎ、もう1つは新しい性質。<b>強い親どうしほど、強い子が生まれやすい</b>。別の種族どうしなら、まれに<b>ハーフ</b>が生まれる。今日の残り：<b>${Math.max(0,left)}/${breedLimit()}回</b></p>
  ${done?'<p class="env-note" style="--c:#f472b6">今日の交配はおしまい。また明日。</p>':''}
  ${od?`<div class="odds"><b>この2体の交配</b><span>親の強さ ${'★'.repeat(1+Math.round(od.q*4))}${'☆'.repeat(4-Math.round(od.q*4))}</span><span>優性遺伝（何通りかの中から一番強い子が生まれる）${Math.round(od.dom*100)}%</span><span>突然変異 ${Math.round(od.mut*100)}%</span><span>血統（生まれつきの愛着度）Lv${Math.round(od.q*4)}</span>${a[sel[0]].god&&a[sel[1]].god?`<span>神の血 ${Math.round((0.1+0.2*od.q)*100)}%</span>`:''}${BASES[a[sel[0]].base].hy&&BASES[a[sel[1]].base].hy&&!BASES[a[sel[0]].base].ph&&!BASES[a[sel[1]].base].ph?`<span>幻の種族 ${3+2*labLv('gene')}%</span>`:''}${od.hyb?`<span>ハーフ誕生（${esc(BASES[hybridOf(a[sel[0]].base,a[sel[1]].base)].name)}）${Math.round(od.hyb*100)}%</span>`:''}</div>`:''}
  <p class="note">戦闘力が高い順に並んでいる。</p><div class="specs">${a.map((sp,i)=>[sp,i,specPow(sp)]).sort((p,q)=>q[2]-p[2]).map(([sp,i])=>`<div class="spec pick ${sel.includes(i)?'picked':''}" onclick="${done?'':`breedPick(${i},[${sel}])`}"><div class="dsv">${creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,lim:sp.lim,awk:sp.awk,skin:sp.skin,pers:sp.pers})}</div><div><b>${esc(specName(sp))}</b><span class="note">${BASES[sp.base].hy?'ハーフ・':''}戦闘力${specPow(sp)}</span><div class="chips">${chips(sp.evos)}</div></div></div>`).join('')}</div>
  <button class="btn main" ${sel.length===2&&!done&&a.length<SPEC_MAX?'':'disabled'} onclick="doBreed(${sel[0]},${sel[1]})">${a.length>=SPEC_MAX?'図鑑がいっぱい':'この2体で交配する'}</button>
  <button class="btn" onclick="showSpecs()">図鑑へ戻る</button></div>`);
}
function breedPick(i,sel){const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else{sel.push(i);if(sel.length>2)sel.shift();}showBreed(sel);}
function doBreed(i,j){
  const a=loadSpecs(),A=a[i],B=a[j];if(!A||!B||breedUsed()>=breedLimit())return;
  const od=breedOdds(A,B),R=Math.random;
  const pick=(arr,n)=>{const c=arr.slice();const o=[];while(o.length<n&&c.length)o.push(c.splice(Math.floor(Math.random()*c.length),1)[0]);return o;};
  const mk1=()=>{let ev2=[...pick(A.evos,2).map(e=>[e,'a']),...pick(B.evos,2).map(e=>[e,'b'])];
    const seen=new Set();ev2=ev2.filter(([e])=>e!=='split'||(!seen.has(e)&&seen.add(e)));
    const pool=TAG_IDS.filter(t=>!(t==='split'&&ev2.some(([e])=>e==='split')));
    while(ev2.length<5)ev2.push([TRAITS.filter(t=>!(t==='split'&&ev2.some(([e])=>e==='split')))[Math.floor(Math.random()*(TRAITS.length-1))]||'speed','n']);
    // 属性は基本1つ。2属性の親どうしなら10%で3つ、別属性の親なら10%で2つまで残る
    const ea=elemsOf(A.evos),eb=elemsOf(B.evos),cap=(ea.length>=2&&eb.length>=2&&R()<0.1)?3:(ea.join()!==eb.join()&&R()<0.1)?2:1;
    const keep=[];ev2=ev2.map(([e,w])=>{if(!ELEMS.includes(e))return [e,w];if(keep.includes(e)||keep.length<cap){if(!keep.includes(e))keep.push(e);return [e,w];}return [TRAITS[Math.floor(R()*TRAITS.length)],'n'];});
    return ev2;};
  // 優性遺伝: strong parents roll several children and keep the strongest
  const tries=R()<od.dom?2+Math.round(od.q*4+labLv('gene')):1;let ev2=null,bp=-1;
  for(let t=0;t<tries;t++){const c=mk1(),p=powerOf(buildStats(A.base,c.map(v=>v[0]),-1,0,0,null,0));if(p>bp){bp=p;ev2=c;}}
  const gA=tries>1,gB=false;
  const evos=ev2.map(v=>v[0]),src=ev2.map(v=>v[1]).join('');
  const snap=P=>({k:P.k,n:specName(P),env:P.env,base:P.base,evos:P.evos,mut:P.mut,god:P.god,awk:P.awk,skin:P.skin,pers:P.pers,ps:(P.ps||[]).map(q=>({k:q.k,n:q.n,base:q.base,evos:q.evos,mut:q.mut,god:q.god,awk:q.awk,skin:q.skin,pers:q.pers}))});
  const mut=Math.random()<od.mut?4:-1;
  const hy=hybridOf(A.base,B.base),isH=hy&&R()<od.hyb;
  const bothH=BASES[A.base].hy&&BASES[B.base].hy&&!BASES[A.base].ph&&!BASES[B.base].ph,isP=bothH&&R()<0.03+0.02*labLv('gene');
  const base=isP?PHANTOMS[Math.floor(R()*PHANTOMS.length)].id:isH?hy:(Math.random()<.5?A.base:B.base);
  const gd=((A.god&&B.god&&R()<0.1+0.2*od.q)||(R()<0.03*od.q))?1:false;
  const blv=Math.round(od.q*4),aff0=blv?BOND_T[blv-1]:5;
  const child={k:Date.now().toString(36),base,evos,mut,env:A.env,dir:A.dir,custom:'',fav:false,win:false,god:gd,pers:Math.floor(Math.random()*PERS.length),aff:aff0,gen:Math.max(A.gen||1,B.gen||1)+1,parents:specName(A)+'×'+specName(B),pk:[A.k,B.k],ps:[snap(A),snap(B)],src,date:todayStr(),diary:[{d:todayStr(),t:`${specName(A)}と${specName(B)}の子として誕生`}]};
  const raw=lsGet('ea_spec',[]);raw.unshift(child);lsSet('ea_spec',raw);
  const bu=breedUsed()+1;lsSet('ea_breedn',{d:todayStr(),n:bu});if(bu>=breedLimit())lsSet('ea_breed',todayStr());cntAdd('breed');reqAdd('breed');
  if(isP){const pl=lsGet('ea_phm',[]);if(!pl.includes(base)){pl.push(base);lsSet('ea_phm',pl);}}
  if(isH){const hl=lsGet('ea_hyb',[]);if(!hl.includes(base)){hl.push(base);lsSet('ea_hyb',hl);}}
  addDiary(A.k,specName(child)+'が生まれた');addDiary(B.k,specName(child)+'が生まれた');
  const dex=loadDex();const found=[];dexIds(base,evos,mut,null,false,false).forEach(id=>{if(!dex[id]){found.push(id);dex[id]={c:0,w:0,base,evos,mut};}dex[id].c++;});saveDex(dex);setTimeout(checkAch,4200);
  const ov=document.createElement('div');ov.className='ovl special';ov.style.setProperty('--c','#f9a8d4');
  ov.innerHTML=`<div class="ring"></div><div class="osv old egg"><svg viewBox="0 0 200 200"><ellipse cx="100" cy="110" rx="52" ry="66" fill="#fdf2f8" stroke="#f9a8d4" stroke-width="4"/><path d="M60 100 q20 12 40 0 t40 0" stroke="#f9a8d4" stroke-width="4" fill="none"/></svg></div><div class="osv new">${creatureSVG(base,evos,{mut,god:gd,mood:'happy'})}</div>
  <div class="otxt"><small>${isP?'幻の種族、誕生――！':isH?'ハーフ誕生！':'誕生'}</small><b>${esc(specName(child))}</b><span>${gA||gB?'優性遺伝！ ':''}${blv?'血統：愛着度Lv'+blv+' ':''}${gd?'神の血を継いだ！ ':''}${mut>=0?'突然変異！ ':''}性格：${PERS[child.pers].n}${found.length?`／図鑑に新登録 ${found.length}種`:''}</span></div><div class="tap">タップで続ける</div>`;
  document.body.appendChild(ov);try{navigator.vibrate&&navigator.vibrate([20,40,20,40,80]);}catch(_){}
  setTimeout(()=>ov.onclick=()=>{ov.remove();showCare(0,'はじめまして！');},1000);
}

// ---------- raid boss (weekly, per team) ----------
var RAID_EPOCH=Date.UTC(2026,11,20,15,0,0);
var RAID_NAMES=['巨獣ギガントス','深淵のリヴァイア','雷帝ヴォルグ','氷姫ニヴル','炎王イグナ','月喰いルナリス'];
function weekNow(){return Math.max(1,Math.floor((Date.now()-RAID_EPOCH)/(7*864e5))+1);}
function raidBoss(w){const rg=mulberry32(w*977+13);const env=ENV5[w%5];const o=genOpponent(rg,5,[],false,env);o.mut=-1;o.god=true;o.env=env;o.dir='endure';o.name=RAID_NAMES[w%RAID_NAMES.length];return o;}
// ---------- sound (WebAudio, off-able) ----------
var SND={ctx:null,on:lsGet('ea_sound',true)};
function sndInit(){if(!SND.on)return;try{SND.ctx=SND.ctx||new (window.AudioContext||window.webkitAudioContext)();SND.ctx.resume&&SND.ctx.resume();}catch(e){SND.ctx=null;}}
function beep(f,d,type,v,force){if(!SND.on||!SND.ctx)return;try{const c=SND.ctx,now=c.currentTime;if(!force&&now-(SND.lastBeep||0)<0.18)return;SND.lastBeep=now;const o=c.createOscillator(),g=c.createGain();o.type=(type==='sine'||type==='triangle')?type:'sine';o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(Math.max(60,f*.8),now+d);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(v||.04,now+.015);g.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(g).connect(outNode());o.start(now);o.stop(now+d+.02);}catch(e){}}
function chime(notes,gap,v){notes.forEach((f,k)=>setTimeout(()=>beep(f,.4,'sine',v||.035,true),k*(gap||110)));}
function toggleSound(){SND.on=!SND.on;lsSet('ea_sound',SND.on);if(SND.on)sndInit();const b=$('#snd');if(b)b.textContent=SND.on?'音あり':'音なし';}

// ---------- 研究所：研究ポイント（累計=ランク用、使った分は ea_spent に記録。ランクは下がらない） ----------
function pts(){return Math.max(0,xp()-lsGet('ea_spent',0));}
function spend(n){if(pts()<n)return false;lsSet('ea_spent',lsGet('ea_spent',0)+n);return true;}
function cntAdd(k){const c=lsGet('ea_cnt',{});c[k]=(c[k]||0)+1;lsSet('ea_cnt',c);}
const LAB=[
  {id:'breed',n:'交配ラボ',d:'交配できる回数が1日+1回',cost:[150,400]},
  {id:'gene',n:'遺伝子研究室',d:'交配で強い子が生まれやすい（優性遺伝+10%・突然変異+5%）',cost:[120,300,600]},
  {id:'obs',n:'進化観測装置',d:'育成中の「選び直し」が+1回',cost:[150,400]},
  {id:'care',n:'飼育室',d:'お世話で上がる愛着度が+50%',cost:[100,300]},
  {id:'arena',n:'訓練場',d:'同じ相手への手動挑戦が1日+1回',cost:[120,350]}];
function labLv(id){return (lsGet('ea_lab',{})[id])||0;}
function buyRecHint(id){const H=lsGet('ea_rh',{}),lv=H[id]||0,c=[60,120][lv];if(c==null)return;if(!spend(c))return toast('研究ポイントが足りない',`あと${c-pts()}ポイント`);H[id]=lv+1;lsSet('ea_rh',H);showLab('rec');}
function buyLab(id){const L=LAB.find(x=>x.id===id),lv=labLv(id);if(!L||lv>=L.cost.length)return;if(!spend(L.cost[lv]))return toast('研究ポイントが足りない',`あと${L.cost[lv]-pts()}ポイント`);
  const o=lsGet('ea_lab',{});o[id]=lv+1;lsSet('ea_lab',o);toast(L.n+' Lv'+(lv+1),L.d);showLab('lab');}
const SHOP_SKINS=[{id:'ocean',n:'海色',body:'#38bdf8',p:120},{id:'sakura',n:'桜色',body:'#fda4af',p:120},{id:'mint',n:'ミント',body:'#86efac',p:120},{id:'flame',n:'炎色',body:'#fb923c',p:150},{id:'shadow',n:'影色',body:'#475569',p:180},{id:'amethyst',n:'紫水晶',body:'#c4b5fd',p:200,glow:true}];
SHOP_SKINS.forEach(z=>SKINS.push({id:z.id,n:z.n,cat:'shop',body:z.body,glow:z.glow}));
const BGS=[{id:'',n:'いつもの研究所',p:0},{id:'deep',n:'深海',p:100},{id:'stars',n:'星空',p:100},{id:'sunset',n:'夕焼け',p:120},{id:'forest',n:'森の研究所',p:120},{id:'aurora',n:'オーロラ',p:200}];
function owned(){return lsGet('ea_shop',[]);}
function buyItem(id,p,tab){if(owned().includes(id))return;if(!spend(p))return toast('研究ポイントが足りない',`あと${p-pts()}ポイント`);lsSet('ea_shop',[...owned(),id]);toast('手に入れた！',tab==='bg'?'背景はこの画面で切り替えられる':'お世話の画面で着せ替えできる');if(tab==='bg')setBg(id.slice(3));else showLab(tab);}
function setBg(id){lsSet('ea_bg',id);applyBg();showLab('bg');}
function applyBg(){try{document.body.dataset.bg=lsGet('ea_bg','')||'';}catch(e){}}
const COLL=[
  {id:'h1',n:'はじめてのハーフ',d:'ハーフを1種類誕生させる',f:()=>lsGet('ea_hyb',[]).length,need:1,pt:50},
  {id:'h5',n:'ハーフ研究家',d:'ハーフを5種類誕生させる',f:()=>lsGet('ea_hyb',[]).length,need:5,pt:150,title:'ハーフ研究家'},
  {id:'h10',n:'ハーフ博士',d:'ハーフ全10種類を誕生させる',f:()=>lsGet('ea_hyb',[]).length,need:10,pt:500,title:'ハーフ博士'},
  {id:'g5',n:'五神の研究',d:'5種族すべてで神格化させる',f:()=>new Set(loadSpecs().filter(s=>s.god&&!BASES[s.base].hy).map(s=>s.base)).size,need:5,pt:300,title:'五神の研究者'},
  {id:'u1',n:'超越の瞬間',d:'超・神化した生物を持つ',f:()=>loadSpecs().filter(s=>s.god===2).length,need:1,pt:200,title:'超越者'},
  {id:'b10',n:'交配の達人',d:'交配を10回する',f:()=>lsGet('ea_cnt',{}).breed||0,need:10,pt:120,title:'交配の達人'},
  {id:'g3',n:'三代目',d:'第3世代の生物を誕生させる',f:()=>Math.max(0,...loadSpecs().map(s=>s.gen||1)),need:3,pt:100},
  {id:'m10',n:'不屈の挑戦者',d:'ランキング戦の手動挑戦で10勝する',f:()=>lsGet('ea_cnt',{}).mwin||0,need:10,pt:150,title:'不屈の挑戦者'}];
function collReady(){const got=lsGet('ea_coll',[]);return COLL.filter(c=>!got.includes(c.id)&&c.f()>=c.need);}
function claimColl(id){const c=COLL.find(x=>x.id===id),got=lsGet('ea_coll',[]);if(!c||got.includes(id)||c.f()<c.need)return;
  lsSet('ea_coll',[...got,id]);lsSet('ea_xp',xp()+c.pt);if(c.title){const tl=lsGet('ea_titles',[]);if(!tl.includes(c.title)){tl.push(c.title);lsSet('ea_titles',tl);}}
  toast('コレクション達成！',`研究ポイント+${c.pt}${c.title?'・称号「'+c.title+'」':''}`);showLab('coll');}
function showLab(tab){
  tab=tab||'req';const P=pts(),got=lsGet('ea_coll',[]),own=owned(),bg=lsGet('ea_bg','');
  const tabs=[['req','依頼'+(reqReady().length?`（${reqReady().length}）`:'')],['lab','設備'],['coll','コレクション'+(collReady().length?`（${collReady().length}）`:'')],['rec','秘伝レシピ'],['skin','着せ替え'],['bg','背景']];
  let body='';
  if(tab==='req')body=reqBody();
  if(tab==='lab')body=LAB.map(L=>{const lv=labLv(L.id),mx=L.cost.length,c=L.cost[lv];return `<div class="labc"><div><b>${L.n}</b> <span class="lv">Lv${lv}/${mx}</span><small>${L.d}</small></div>${lv<mx?`<button class="mini ${P>=c?'buy':''}" onclick="buyLab('${L.id}')">${c}pt</button>`:'<span class="lv">最大</span>'}</div>`;}).join('');
  if(tab==='coll')body=COLL.map(c=>{const v=Math.min(c.f(),c.need),ok=got.includes(c.id);return `<div class="labc ${ok?'done':''}"><div><b>${ok?'✔ ':''}${c.n}</b><small>${c.d}／報酬：${c.pt}pt${c.title?'・称号「'+c.title+'」':''}</small><div class="bar"><i style="width:${v/c.need*100}%"></i></div><small>${v}／${c.need}</small></div>${!ok&&v>=c.need?`<button class="mini buy" onclick="claimColl('${c.id}')">受け取る</button>`:''}</div>`;}).join('');
  if(tab==='rec'){const got=lsGet('ea_rec',[]),H=lsGet('ea_rh',{});body=`<p class="note">決まった<b>種族</b>で、最初の3回の進化を<b>決まった順番</b>で選ぶと、姿が大きく変わる秘伝の形態になる（HP・攻撃・防御+6%）。研究ポイントでヒントを買える。発見 ${got.length}／${RECIPES.length}</p><div class="recg">${RECIPES.map(rc=>{const ok=got.includes(rc.id),lv=ok?3:(H[rc.id]||0),cost=[60,120][lv];
    return `<div class="reci ${ok?'ok':''}" style="--c:${rc.c}"><div class="dsv ${ok?'':'sil'}">${creatureSVG(rc.b,rc.ev,{})}</div><b>${ok?rc.name:'？？？'}</b><small>種族：${BASES[rc.b].name}</small><small>${rc.ev.map((e,i)=>i<lv?'第'+(i+1)+'：'+EVO[e].name:'第'+(i+1)+'：？').join('<br>')}</small>${!ok&&lv<2?`<button class="mini ${P>=cost?'buy':''}" onclick="buyRecHint('${rc.id}')">ヒント ${cost}pt</button>`:''}</div>`;}).join('')}</div>`;}
  if(tab==='skin')body=`<p class="note">買った色は、図鑑の生物の「お世話」画面で着せ替えできる。</p><div class="shopg">${SHOP_SKINS.map(z=>`<div class="shopi"><div class="dsv">${creatureSVG('slime',[],{skin:z.id})}</div><b>${z.n}</b>${own.includes(z.id)?'<small>持っている</small>':`<button class="mini ${P>=z.p?'buy':''}" onclick="buyItem('${z.id}',${z.p},'skin')">${z.p}pt</button>`}</div>`).join('')}</div>`;
  if(tab==='bg')body=`<p class="note">買った背景は、ゲーム全体の背景になる。</p><div class="shopg">${BGS.map(b=>{const has=!b.p||own.includes('bg_'+b.id);return `<div class="shopi"><div class="bgprev" data-bg="${b.id}"></div><b>${b.n}</b>${has?(bg===b.id?'<small>使用中</small>':`<button class="mini" onclick="setBg('${b.id}')">使う</button>`):`<button class="mini ${P>=b.p?'buy':''}" onclick="buyItem('bg_${b.id}',${b.p},'bg')">${b.p}pt</button>`}</div>`;}).join('')}</div>`;
  render(`<div class="panel"><h2>研究所</h2><div class="ptbox">使える研究ポイント<b>${P}</b><small>使っても研究ランクは下がらない</small></div>
  <div class="tabs">${tabs.map(([k,n])=>`<button class="${k===tab?'on':''}" onclick="showLab('${k}')">${n}</button>`).join('')}</div>${body}</div>`);tabBar('lab');
}
applyBg();

// ===================== ストーリー「日ノ本しんか録」 =====================
const REGIONS=[
 {id:'hokkaido',n:'北海道',env:'glacier',el:'ice',base:'shell',boss:'氷海ノ大鯨',places:['石狩','十勝','知床','釧路','大雪','函館'],
  w:'氷海の大聖堂',intro:'凍った海から、氷の尖塔が空へ突き出す最北の聖堂。主「氷海ノ大鯨」は海を離れ、雲の上を泳ぎながら悪夢にうなされている。その涙が流氷となって降りそそぐ。鎮めなければ、北の海は春を忘れてしまう。',
  clear:'大鯨は静かに目を閉じ、流氷はゆっくりとほどけていった。去り際、主の声が響く。「人の子よ……まだ我らを覚えていたか」'},
 {id:'tohoku',n:'東北',env:'forest',el:'regen',base:'puff',boss:'奥羽ノ森翁',places:['奥羽','陸奥','出羽','蔵王','磐梯','八甲田'],
  w:'翠の大回廊',intro:'苔むした岩のアーチをくぐると、世界のはてまで続くような緑の谷が開ける。森の主「奥羽ノ森翁」は山より大きな体を起こし、忘れられた怒りで谷の入口を閉ざそうとしていた。',
  clear:'森翁は枝をおろし、山道に光が差した。「実りを分け合った日々を、お前たちはもう一度思い出せるか」'},
 {id:'kanto',n:'関東',env:'storm',el:'eye',base:'draco',boss:'武蔵ノ雷皇',places:['武蔵','相模','秩父','房総','日光','筑波'],
  w:'雷雲の天空都市',intro:'雷雲の上に、輪の形をした都が浮かんでいる。人の灯りが最も多い地だ。主「武蔵ノ雷皇」は都を見下ろし、灯りの数ほど増えた人の「無関心」に怒っている。',
  clear:'雷雲が割れ、夜空に星が戻った。雷皇は言う。「灯りの下にいても、空を見上げる者がいるなら……まだ間に合う」'},
 {id:'chubu',n:'中部',env:'volcano',el:'crystal',base:'draco',boss:'富士ノ岩竜',places:['富士','信濃','飛騨','越後','木曽','立山'],
  w:'白峰の城塞',intro:'巨大な青い星を背に、白い城塞が峰の上まで積み重なる。日ノ本の背骨と呼ばれる地だ。霊峰の主「富士ノ岩竜」は、眠りの中で峰を揺らし、自分の居場所を探していた。',
  clear:'揺れが収まり、雲の上に白い頂が見えた。「我を見上げ、手を合わせる者がいる限り、この背骨は折れぬ」'},
 {id:'kinki',n:'近畿',env:'forest',el:'light',base:'puff',boss:'熊野ノ八咫光',places:['吉野','熊野','比叡','大和','浪速','伊勢'],
  w:'祈りの大神殿',intro:'雲まで届く白い柱と、金の飾り。青い旗のもと、大勢の人が大階段の前で祈っている。だが道を照らす主「熊野ノ八咫光」は光を失い、集まった人々を迷わせている。',
  clear:'三本足の光が、再び森の道を示した。「迷うのは悪いことではない。道を探すのをやめることが、闇なのだ」'},
 {id:'chugoku',n:'中国',env:'forest',el:'poison',base:'draco',boss:'出雲ノ夜大蛇',places:['出雲','吉備','大山','石見','隠岐','周防'],
  w:'夜桜の社',intro:'夜の湖に、灯をともした社の塔と桜が映る。神々が集うはずのこの地に、誰も来なくなって久しい。孤独に呑まれた主「出雲ノ夜大蛇」は、八つの首で夜を広げ続けている。',
  clear:'大蛇の首が一つ、また一つと垂れ、夜明けが来た。「……待っていたのだ。誰かが会いに来るのを」'},
 {id:'shikoku',n:'四国',env:'abyss',el:'regen',base:'slime',boss:'四万十ノ翠亀',places:['土佐','阿波','讃岐','伊予','石鎚','四万十'],
  w:'大滝の水都',intro:'大きな滝にはさまれた、白い橋と帆船の都。主「四万十ノ翠亀」は濁っていく水を嘆き、甲羅に閉じこもって、滝の流れそのものを止めようとしている。',
  clear:'翠亀が首を伸ばすと、川は再び海へ向かって歌いはじめた。「流れは人と同じ。止まれば濁り、動けば澄む」'},
 {id:'kyushu',n:'九州・沖縄',env:'volcano',el:'fire',base:'beast',boss:'阿蘇ノ炎獅子',places:['阿蘇','霧島','桜島','高千穂','琉球','屋久島'],
  w:'炎の大円環',intro:'火の山のふところに築かれた、石の大円環。かがり火に照らされた人々が見上げる先で、主「阿蘇ノ炎獅子」が吠え続けている。それは怒りではなく、誰にも届かなかった警告の叫びだった。',
  clear:'炎獅子の咆哮が静まり、火山は穏やかな煙だけを吐いた。「よく来た。南の果てまで、お前の歩みは届いた」'}];
const TAKAMA={id:'takama',n:'高天原',env:'moon',base:'draco',boss:'禍ツ大神',
  w:'天の階',intro:'八つの地に主が戻ったとき、雲の上へ続く白い大階段が現れた。その先が、神々の都「高天原」。巨大な星を背にした玉座で待っていたのは「禍ツ大神（まがつおおかみ）」。人が積み重ねてきた「どうせ誰かがやる」という諦めの塊だった。主たちを眠らせた本当の原因は、これだ。',
  clear:'禍ツ大神が崩れたあと、そこに一柱の小さな神が残った。それは君が育てた生物の姿をしていた。\n「主たちが眠ったのは、人が神に頼りきり、自分で土地を守ることをやめたからだ。だから新しい神は、人と並んで歩く神でなければならない」\nこうして日ノ本に、人と共に歩む最初の神、大御神が生まれた。君はその相棒として、これからも研究を続けていく。'};
const PROLOGUE='空に大きな星が浮かぶ国、日ノ本。かつてこの国の神殿や天空の都には、土地を守る巨大な神「主（ぬし）」がいた。主の力の源は、人が土地に向ける想い。祈りや感謝、そこで生きる暮らしそのものだった。\nけれど人は便利さの中で土地を顧みなくなり、主たちは力を失って長い眠りについた。主のいない土地では地脈が乱れ、火山が鳴り、森は霧に沈み、季節外れの嵐が吹き荒れている。\n眠りの中で、主の力は小さな欠片となり、各地で生き物の姿をとって生まれ落ちた。それが「しんか生物」。欠片は自分の力だけでは神へ還れない。人と心を通わせ（愛着度）、土地の力を取り込んで（進化・属性）、初めて神に至る。\n君は、しんか研究所の研究者。主を眠らせたのが人ならば、起こせるのもまた人だけだ。';
const REG_BY_ENV={glacier:['hokkaido','tohoku'],forest:['kinki','chugoku'],storm:['kanto'],volcano:['kyushu','chubu'],abyss:['shikoku']};
const GOD_T={fire:'炎皇',ice:'水命',regen:'森主',crystal:'岩王',eye:'星皇',light:'天照',poison:'月詠'};
function regionOf(sp){const c=REG_BY_ENV[sp.env]||REGIONS.map(r=>r.id);const id=c[hashStr(String(sp.k||''))%c.length];return REGIONS.find(r=>r.id===id);}
function placeOf(sp){const R=regionOf(sp);return R.places[hashStr(String(sp.k||'')+'p')%R.places.length];}
function godTitle(sp){return GOD_T[elemsOf(sp.evos)[0]]||'守神';}
function storyState(){return lsGet('ea_story',{c:[],g:{}});}
// ---- 限定の進化（ストーリーの報酬。研究では出ない） ----
const LIM_EVOS=[
 {id:'mamoribi',name:'守り火',n:'守',c:'#fb923c',pre:'守火',fb:'regen',plus:'HP+10・回復+3',minus:'速度−1',fx:(s,k)=>{s.hp+=10*k;s.reg+=3*k;s.spd-=1*k;}},
 {id:'ryuhyo',name:'流氷の牙',n:'氷牙',c:'#bae6fd',pre:'流氷',fb:'claw',plus:'攻撃+3・会心率+5%',minus:'HP−5',fx:(s,k)=>{s.atk+=3*k;s.crit+=0.05*k;s.hp-=5*k;}},
 {id:'kodama',name:'木霊の声',n:'木霊',c:'#86efac',pre:'木霊',fb:'camo',plus:'回避+8%・回復+2',minus:'攻撃−1',fx:(s,k)=>{s.eva+=0.08*k;s.reg+=2*k;s.atk-=1*k;}},
 {id:'raiun',name:'雷雲の翼',n:'雷翼',c:'#67e8f9',pre:'雷雲',fb:'wing',plus:'速度+2・貫通率+15%',minus:'防御−2',fx:(s,k)=>{s.spd+=2*k;s.pierce+=0.15*k;s.def-=2*k;}},
 {id:'reiho',name:'霊峰の鎧',n:'霊峰',c:'#e2e8f0',pre:'霊峰',fb:'armor',plus:'防御+7・HP+10',minus:'速度−2',fx:(s,k)=>{s.def+=7*k;s.hp+=10*k;s.spd-=2*k;}},
 {id:'yata',name:'八咫の導き',n:'八咫',c:'#fde68a',pre:'八咫',fb:'speed',plus:'命中+12%・特殊ゲージ+5',minus:'HP−5',fx:(s,k)=>{s.acc+=0.12*k;s.spGain+=5*k;s.hp-=5*k;}},
 {id:'yatsukubi',name:'八つ首',n:'八首',c:'#a78bfa',pre:'八首',fb:'sonic',plus:'攻撃+2・通常攻撃が範囲攻撃に',minus:'防御−2',fx:(s,k)=>{s.atk+=2*k;s.sonic=true;s.def-=2*k;}},
 {id:'seiryu',name:'清流の衣',n:'清流',c:'#7dd3fc',pre:'清流',fb:'camo',plus:'回復+4・氷河で減速しない',minus:'攻撃−1',fx:(s,k)=>{s.reg+=4*k;s.iceRes=true;s.atk-=1*k;}},
 {id:'kazan',name:'火山の心臓',n:'火心',c:'#f97316',pre:'火山',fb:'horn',plus:'攻撃+5',minus:'HP−10',fx:(s,k)=>{s.atk+=5*k;s.hp-=10*k;}},
 {id:'ryumyaku',name:'龍脈',n:'龍脈',c:'#fcd34d',pre:'龍脈',fb:'horn',plus:'HP・攻撃・防御+5%',minus:'なし',fx:(s,k)=>{s.hp*=1+0.05*k;s.atk*=1+0.05*k;s.def*=1+0.05*k;}},
 {id:'sango',name:'珊瑚の盾',n:'珊瑚',c:'#fda4af',pre:'珊瑚',fb:'armor',plus:'防御+3・受けたダメージの12%を反射',minus:'速度−1',fx:(s,k)=>{s.def+=3*k;s.reflect+=0.12*k;s.spd-=1*k;}},
 {id:'kojo',name:'古城の血',n:'古城',c:'#be123c',pre:'古城',fb:'armor',plus:'HP+25',minus:'速度−1',fx:(s,k)=>{s.hp+=25*k;s.spd-=1*k;}},
 {id:'savanna',name:'サバンナの脚',n:'草原',c:'#facc15',pre:'草原',fb:'speed',plus:'速度+3・会心率+5%',minus:'HP−8',fx:(s,k)=>{s.spd+=3*k;s.crit+=0.05*k;s.hp-=8*k;}},
 {id:'kyokoku',name:'峡谷の岩肌',n:'峡谷',c:'#c2410c',pre:'峡谷',fb:'armor',plus:'防御+6・受けたダメージの8%を反射',minus:'速度−2',fx:(s,k)=>{s.def+=6*k;s.reflect+=0.08*k;s.spd-=2*k;}},
 {id:'yokuja',name:'翼蛇の鱗',n:'翼蛇',c:'#34d399',pre:'翼蛇',fb:'wing',plus:'回避+10%・命中で毒',minus:'防御−1',fx:(s,k)=>{s.eva+=0.10*k;s.poison+=0.5*k;s.def-=1*k;}},
 {id:'gekko',name:'月光の衣',n:'月光',c:'#ddd6fe',pre:'月光',fb:'camo',plus:'回避+8%・回復+3',minus:'攻撃−1',fx:(s,k)=>{s.eva+=0.08*k;s.reg+=3*k;s.atk-=1*k;}},
 {id:'sekisa',name:'赤砂の爪',n:'赤砂',c:'#ef4444',pre:'赤砂',fb:'claw',plus:'攻撃+4・会心率+6%',minus:'防御−2',fx:(s,k)=>{s.atk+=4*k;s.crit+=0.06*k;s.def-=2*k;}},
 {id:'daisekihan',name:'大赤斑',n:'赤斑',c:'#fb7185',pre:'嵐渦',fb:'armor',plus:'HP+30・防御+3',minus:'速度−2',fx:(s,k)=>{s.hp+=30*k;s.def+=3*k;s.spd-=2*k;}},
 {id:'wa',name:'環の守り',n:'星環',c:'#e9d5ff',pre:'星環',fb:'armor',plus:'防御+5・受けたダメージの10%を反射',minus:'速度−1',fx:(s,k)=>{s.def+=5*k;s.reflect+=0.10*k;s.spd-=1*k;}},
 {id:'taiyo',name:'太陽核',n:'陽核',c:'#fde047',pre:'陽核',fb:'thunder',plus:'攻撃+5・特殊ゲージ+5',minus:'回復−2',fx:(s,k)=>{s.atk+=5*k;s.spGain+=5*k;s.reg-=2*k;}}];
LIM_EVOS.forEach(e=>{TAGS[e.id]={n:e.n,c:e.c,pre:e.pre};const v={id:e.id,name:e.name,tag:e.id,load:2,plus:e.plus,minus:e.minus,fx:e.fx,lim:true,fb:e.fb};EVOS.push(v);EVO[e.id]=v;TAG_IDS.push(e.id);});
function unlockedEvos(){return lsGet('ea_unl',[]).filter(id=>EVO[id]);}
// ---- 章（第一部 日ノ本／第二部 世界／第三部 宇宙） ----
const PRO_CH={id:'prologue',part:'jp',n:'序章',env:'forest',el:null,base:'slime',boss:'はぐれた欠片',evos:['regen'],g:0,bd:0,m:0.55,
  intro:PROLOGUE+'\n\n研究所の裏にある岩の門の先で、まだ形の定まらない欠片が暴れている。最初の研究として、鎮めてみよう。',
  clear:'欠片は小さな火になって、君の手のひらで静かに揺れた。これが、主たちを起こす旅の始まりだった。',reward:{evo:'mamoribi'}};
const JP_EVO={hokkaido:'ryuhyo',tohoku:'kodama',kanto:'raiun',chubu:'reiho',kinki:'yata',chugoku:'yatsukubi',shikoku:'seiryu',kyushu:'kazan'};
const JP_M=[0.55,0.78,1.31,0.68,0.81,1.28,0.96,1.13];
REGIONS.forEach((r,i)=>{r.part='jp';r.region=true;r.m=JP_M[i];r.g=i>=4?1:0;r.bd=i;r.reward={evo:JP_EVO[r.id]};});
const GIFTS={
  kanto:{base:'draco',evos:['eye','raiun','thunder','wing','speed'],god:1,name:'仔雷皇',env:'storm'},
  chugoku:{base:'draco',evos:['poison','yatsukubi','claw','horn','speed'],god:1,name:'若き夜大蛇',env:'forest'},
  takama:{base:'puff',evos:['light','eye','wing','speed','yata'],god:1,name:'大御神の使い',env:'storm'},
  europe:{base:'draco',evos:['poison','kojo','horn','armor','claw'],god:1,name:'古竜の仔',env:'forest'},
  wend:{base:'puff',evos:['light','poison','wing','camo','ryumyaku'],god:1,name:'極光の守り子',env:'glacier'},
  jupiter:{base:'slime',evos:['eye','daisekihan','regen','armor','wa'],god:1,name:'星屑の子',env:'storm'},
  send:{base:'draco',evos:['eye','light','poison','taiyo','wing'],god:1,name:'創世の星神',env:'storm'}};
REGIONS[2].reward.char='kanto';REGIONS[5].reward.char='chugoku';
TAKAMA.part='jp';TAKAMA.m=0.57;TAKAMA.g=2;TAKAMA.bd=8;TAKAMA.evos=['light','poison','eye','thunder','wing'];TAKAMA.reward={char:'takama'};TAKAMA.title='大御神の相棒';
const WORLD_INTRO='大御神が生まれた夜、海の向こうからも同じ「眠りの声」が聞こえてきた。主を失ったのは日ノ本だけではなかった。世界の守り神たちもまた、人に忘れられ、荒ぶる夢の中にいる。君と大御神は海を渡る。';
const WORLD=[
 {id:'asia',n:'アジア',env:'storm',el:'light',base:'draco',boss:'天山ノ龍帝',intro:'雲を突く山脈の上で、龍帝が天を裂く光を放っている。大地を流れる龍脈が乱れ、川は向きを失った。',clear:'龍帝はひげを垂れ、笑った。「海の東から来た小さき神よ。龍脈はお前を通っても流れるようだ」',reward:{evo:'ryumyaku'}},
 {id:'oceania',n:'オセアニア',env:'abyss',el:'ice',base:'shell',boss:'珊瑚海ノ大海亀',intro:'色を失った珊瑚の海。大海亀は眠ったまま沈み続け、島々を波で呑もうとしている。',clear:'大海亀が浮かび上がると、海に色が戻った。「忘れられても、海は覚えている。お前の足跡もな」',reward:{evo:'sango'}},
 {id:'europe',n:'ヨーロッパ',env:'forest',el:'poison',base:'draco',boss:'黒き森ノ古竜',intro:'古い森と石の城。古竜は「物語の中だけの存在」にされたことを怒り、森を夜で閉ざしている。',clear:'古竜は城の塔に翼をたたんだ。「語り継ぐ者がいる限り、我らは本当にいる。忘れるな」',reward:{evo:'kojo',char:'europe'}},
 {id:'africa',n:'アフリカ',env:'volcano',el:'fire',base:'beast',boss:'大地溝ノ獅子王',intro:'大地の裂け目から炎が噴き上がる。獅子王は、命が生まれた場所が忘れられていくことに吠えている。',clear:'獅子王の咆哮は、遠くまで響く朝の合図に変わった。「すべての命は、ここから歩き出した。お前も同じだ」',reward:{evo:'savanna'}},
 {id:'namerica',n:'北アメリカ',env:'glacier',el:'crystal',base:'shell',boss:'大峡谷ノ岩巨人',intro:'赤い岩の峡谷で、岩巨人が雪をまとって立ち上がった。削られ続けた大地の痛みが、そのまま怒りになっている。',clear:'岩巨人は再び峡谷の壁に戻った。「急がなくていい。大地は、ゆっくり時間をかけて形を変える」',reward:{evo:'kyokoku'}},
 {id:'samerica',n:'南アメリカ',env:'forest',el:'regen',base:'draco',boss:'密林ノ大翼蛇',intro:'世界で最も大きな森が、少しずつ小さくなっている。大翼蛇は空を覆い、森へ近づく者を拒んでいる。',clear:'大翼蛇は虹色の鱗を一枚、君の生物に落とした。「森は奪うものではなく、借りて返すものだ」',reward:{evo:'yokuja'}}];
const WEND={id:'wend',n:'極光の座',env:'glacier',el:null,base:'puff',boss:'極光ノ双神',evos:['light','poison','wing','camo','ice'],intro:'世界の守り神たちが目を覚ましたとき、極北の空に光と影の双神が現れた。「人と神が並んで歩けるか、最後に確かめさせてもらう」',
  clear:'双神は光と影を重ね、一つの極光になった。「お前たちなら、どこへでも行けるだろう」\n世界の守り神たちは口をそろえて言った。「我らの欠片は、もともと星から降ってきたものだ」',reward:{char:'wend'},title:'世界を結ぶ者'};
const SPACE_INTRO='宇宙属性の生物だけが感じる、遠い呼び声がある。欠片はもともと、星から降ってきたものらしい。その源を確かめるため、君たちは空の向こうへ向かう。';
const SPACE=[
 {id:'moon',n:'月',env:'storm',el:'poison',base:'puff',boss:'月の裏ノ影兎',intro:'地球から決して見えない月の裏側。影兎は、ずっと誰にも見られなかった寂しさを抱えている。',clear:'影兎は初めて地球を見上げた。「……見える側にいるだけが、すべてじゃないんだね」',reward:{evo:'gekko'}},
 {id:'mars',n:'火星',env:'volcano',el:'crystal',base:'beast',boss:'赤き荒野ノ砂竜',intro:'赤い砂の嵐の中、砂竜が眠っている。かつてここにも水と命があったことを、砂竜だけが覚えている。',clear:'砂竜は砂の上に、古い川の跡を描いた。「失ったものを覚えていることが、次の命を守る」',reward:{evo:'sekisa'}},
 {id:'jupiter',n:'木星',env:'storm',el:'eye',base:'draco',boss:'大赤斑ノ嵐神',intro:'地球がいくつも入る巨大な嵐。その目の奥で、嵐神が数百年も回り続けている。',clear:'嵐神の渦がゆるみ、星屑が降った。「止まらぬことは強さだ。だが、たまには立ち止まれ」',reward:{evo:'daisekihan',char:'jupiter'}},
 {id:'saturn',n:'土星',env:'glacier',el:'ice',base:'shell',boss:'環ノ番人',intro:'氷と岩の環を守る番人。環の欠片は、地球へ降った欠片と同じ光を放っている。',clear:'番人は環の欠片を一つ差し出した。「これは、お前たちの星へ旅立った兄弟たちの残り火だ」',reward:{evo:'wa'}},
 {id:'sun',n:'太陽',env:'volcano',el:'fire',base:'beast',boss:'陽核ノ大獅子',intro:'すべての命を照らす星の中心。大獅子は燃え尽きることを恐れず、ただ輝き続けている。',clear:'大獅子は言った。「与え続けることは、失うことではない。お前たちの絆も同じだ」',reward:{evo:'taiyo'}}];
const SEND={id:'send',n:'創世の座',env:'storm',el:null,base:'draco',boss:'始まりの星神',evos:['eye','light','poison','thunder','wing'],
  intro:'星々の向こうに、静かな座があった。そこにいたのは、はるか昔、地球という星を好きになり、自らを砕いて欠片として降らせた「始まりの星神」だった。',
  clear:'星神は穏やかに笑った。「わたしは砕けて、たくさんの命になった。その命が人と出会い、また神になって、ここまで来てくれた」\n「創ることは、ひとりではできない。だから、わたしはお前たちに託したのだ」\n欠片から始まった旅は、こうして星の始まりへとつながった。君の研究は、これからも続いていく。',reward:{char:'send'},title:'星を継ぐ者'};
WORLD.forEach((c,i)=>{c.part='world';c.g=1;c.bd=6;c.m=[0.47,0.47,0.89,1.3,1.13,1.76][i];});WEND.part='world';WEND.g=1;WEND.bd=8;WEND.m=0.57;
SPACE.forEach((c,i)=>{c.part='space';c.g=1;c.bd=8;c.m=[0.91,0.92,0.79,0.56,2][i];});SEND.part='space';SEND.g=1;SEND.bd=4;SEND.m=0.39;
const ABYSS_INTRO='星神のもとから戻ると、足もとの深くから古い鼓動が響いていた。欠片が星から降るより前から、この星の内側には「深きものたち」が眠っていたのだ。';
const ABYSS=[
 {id:'trench',n:'海溝',env:'abyss',el:'ice',base:'shell',boss:'万尋ノ大烏賊',intro:'光の届かない海の底の、さらに深い裂け目。大烏賊は、地上の誰にも知られずに海の底を支えてきた。',clear:'大烏賊は墨のかわりに、青く光る粒を吐いた。「見えない場所で支える者がいる。それを覚えていてくれ」'},
 {id:'magma',n:'地殻の裂け目',env:'volcano',el:'fire',base:'beast',boss:'溶岩ノ巨獣',intro:'大地の下を流れる溶岩の川。巨獣は、星の熱を絶やさないよう、ずっと川を泳ぎ続けている。',clear:'巨獣はひと息つき、溶岩の流れが穏やかになった。「熱は奪うためでなく、命を温めるためにある」'},
 {id:'cave',n:'白き鍾乳洞',env:'glacier',el:'crystal',base:'slime',boss:'鍾乳ノ白蛇',intro:'一滴ずつ、何万年もかけて伸びた石の柱。白蛇は、その時間を壊されることを何よりも恐れている。',clear:'白蛇は石の柱にからまり、静かに目を閉じた。「急がなくていい。一滴ずつで、ここまで来られる」'},
 {id:'roots',n:'根の国',env:'forest',el:'regen',base:'draco',boss:'根の国ノ大樹竜',intro:'地上のすべての森は、地の底で一本の根につながっていた。大樹竜は、その根が枯れはじめたことに苦しんでいる。',clear:'根に光が戻り、地上の森がいっせいにざわめいた。「上と下は、見えないところでつながっている」',reward:{char:'roots'}},
 {id:'core',n:'星の核',env:'storm',el:'eye',base:'puff',boss:'星核ノ守り火',intro:'星の中心で、小さな火が燃えている。それは、星神が砕けたときに最初に落ちた欠片だった。',clear:'守り火は君の生物にそっと触れた。「わたしは最初の欠片。お前たちは、最後でも最新の欠片だ」'}];
const AEND={id:'aend',n:'深淵の座',env:'abyss',el:null,base:'shell',boss:'原初ノ海神',evos:['ice','poison','armor','regen','split'],intro:'すべての深きものたちの奥で、原初の海神が目を開いた。命はもともと海から生まれた。海神はそれを、誰よりも長く見てきた。',
  clear:'海神は大きな波をひとつ起こし、それは静かな凪に変わった。「欠片も、星も、我らも、時の流れの中にいる。その果てを見たければ、行くがいい」',reward:{char:'aend'},title:'深淵を照らす者'};
const TIME_INTRO='海神の言葉に導かれ、君たちは過去と未来が交わる場所へ向かう。そこでは、星の始まりから終わりまでのすべての時間が、同じ場所に流れていた。';
const TIME=[
 {id:'kodai',n:'太古の大地',env:'forest',el:'regen',base:'draco',boss:'原始ノ大竜',intro:'まだ人がいなかった時代。大竜は、自分たちの時代がいつか終わることを知りながら、森を歩いている。',clear:'大竜は空を見上げた。「終わることは怖くない。次の命に場所をゆずるだけだ」'},
 {id:'hyogaki',n:'氷河期',env:'glacier',el:'ice',base:'beast',boss:'氷河期ノ大牙獣',intro:'星全体が氷に覆われた時代。大牙獣は、寒さの中で仲間と身を寄せ合うことで生き延びてきた。',clear:'大牙獣は牙をおさめ、君の生物の隣に座った。「ひとりなら凍える。並べば、少しだけ暖かい」'},
 {id:'mirai',n:'未来の都',env:'storm',el:'light',base:'slime',boss:'光都ノ守護神',intro:'光の塔が並ぶ遠い未来。守護神は、人と生物がまた離ればなれになることを恐れ、都を閉ざしている。',clear:'都の門が開いた。「未来は決まっていない。今日、君たちが並んで歩いたことが、明日をつくる」',reward:{char:'mirai'}},
 {id:'shuen',n:'星の終わり',env:'volcano',el:'fire',base:'puff',boss:'終焉ノ赤色巨星',intro:'はるか未来、太陽は大きくふくらみ、赤く燃え尽きようとしている。赤色巨星は、最後の光を誰に託すか迷っている。',clear:'赤い光は小さな種火になり、君の生物の胸に宿った。「終わりは、次の始まりの火種になる」'},
 {id:'hazama',n:'時の狭間',env:'abyss',el:'poison',base:'shell',boss:'刻喰ライ',intro:'過去でも未来でもない、時間の隙間。刻喰ライは、忘れられた時間を食べ続け、大きくなりすぎてしまった。',clear:'刻喰ライは、食べた時間を少しずつ返していった。「忘れられた時間にも、誰かの大切な一日があった」'}];
const TEND={id:'tend',n:'時の座',env:'storm',el:null,base:'puff',boss:'時ノ大神',evos:['eye','light','poison','sonic','speed'],intro:'すべての時間を見渡す座に、時ノ大神がいた。星神が砕けた日も、君が最初の欠片を鎮めた日も、大神はここから見ていた。',
  clear:'大神は砂時計をひっくり返した。「始まりも終わりも、ひとつの輪の中にある。君の研究も、その輪の一部だ」\n「さあ、戻りなさい。君の研究所には、まだ出会っていない命が待っている」\n星の内側から時の果てまで続いた旅は、こうして輪になって、研究所へ帰ってきた。',reward:{char:'tend'},title:'時を結ぶ者'};
ABYSS.forEach((c,i)=>{c.part='abyss';c.g=1;c.bd=8;c.m=[1.61,1.41,1.52,1.54,0.54][i];});AEND.part='abyss';AEND.g=1;AEND.bd=8;AEND.m=1.64;
TIME.forEach((c,i)=>{c.part='time';c.g=1;c.bd=8;c.m=[1.95,0.75,1.27,2.31,2.15][i];});TEND.part='time';TEND.g=1;TEND.bd=8;TEND.m=0.99;
Object.assign(GIFTS,{roots:{base:'draco',evos:['regen','kodama','yatsukubi','armor','horn'],god:1,name:'根の国の若竜',env:'forest'},
  aend:{base:'shell',evos:['ice','sango','wa','armor','regen'],god:1,name:'深淵の仔',env:'abyss'},
  mirai:{base:'slime',evos:['light','taiyo','thunder','split','speed'],god:1,name:'光都の子',env:'storm'},
  tend:{base:'puff',evos:['eye','light','gekko','sonic','speed'],god:1,name:'時の御子',env:'storm'},
  gaiden:{base:'slime',evos:['light','mamoribi','kodama','ryuhyo','raiun'],god:1,name:'八百万の子',env:'forest'}});
const PARTS=[{id:'jp',n:'第一部　日ノ本編'},{id:'world',n:'第二部　世界編',intro:WORLD_INTRO},{id:'space',n:'第三部　宇宙編',intro:SPACE_INTRO},{id:'abyss',n:'第四部　深淵編',intro:ABYSS_INTRO},{id:'time',n:'第五部　時の果て編',intro:TIME_INTRO}];
// ---- 外伝（鎮めた主たちのその後。強くなった主と再戦） ----
const GAIDEN={
 hokkaido:{i:'流氷の季節、大鯨がまた海の上に現れた。「あれから、北の海はにぎやかになった。だが、わしも少し強くなりすぎてな。相手をしてくれ」',c:'大鯨は満足そうに潮を吹いた。「次の冬も、流氷と一緒に待っている」'},
 tohoku:{i:'森翁が、山のふもとまで下りてきた。「人がまた森を歩くようになった。うれしくて、つい力があふれてしまう」',c:'森翁は君の生物の頭に、木の実をひとつ乗せた。「実りは、分け合うと増えるのだよ」'},
 kanto:{i:'天空都市の空に、雷皇の稲光が走った。「忙しい人々は、空を見上げる暇もない。ならば、目を引くまで光るだけだ」',c:'雷皇は笑い、雷を小さな光に変えて街に散らした。「たまには空を見ろ。そう伝えてくれ」'},
 chubu:{i:'霊峰の岩竜が、山頂から君を呼んだ。「登る者が増えて、山がにぎやかだ。だが、山の厳しさも忘れてほしくない」',c:'岩竜は雲の上で翼を広げた。「敬う心があれば、山はいつでも迎えてくれる」'},
 kinki:{i:'八咫光が、古い道の上で羽を休めていた。「道に迷う者を導くのが役目だが、迷うことも旅のうちだ。試させてもらおう」',c:'八咫光は三本の足で道を指した。「迷ったら、また来い。何度でも道を照らそう」'},
 chugoku:{i:'夜大蛇の八つの首が、そろって君を見た。「縁を結ぶ神々が集まる季節だ。お前との縁が本物か、確かめたい」',c:'八つの首が、順番にうなずいた。「よい縁だ。切れぬよう、大事にしろ」'},
 shikoku:{i:'清流の翠亀が、川の真ん中に浮かんでいた。「川はきれいになった。だが、きれいさを保つほうが難しい」',c:'翠亀は甲羅に君の生物を乗せ、ゆっくり川を下った。「急がず、止まらず。それが流れだ」'},
 kyushu:{i:'炎獅子のたてがみが、南の島々まで照らしている。「火山は眠らない。わしもだ。もう一度、全力で来い」',c:'炎獅子は空に向かって吠え、噴煙が虹色に光った。「熱い心は、南の海よりも遠くまで届く」'}};
const GD_M={hokkaido:1.02,tohoku:1.52,kanto:0.86,chubu:1.36,kinki:0.82,chugoku:2.97,shikoku:1.14,kyushu:2.41};
function gdState(){const st=storyState();return st.gd||[];}
// v3.0 の強さに合わせて、勝ちやすさが前の版と同じになるように計算で求めた倍率
const STORY_M={hokkaido:0.61,tohoku:0.93,kanto:1.12,chubu:1.15,kinki:0.84,chugoku:2.25,shikoku:1.1,kyushu:1.75,takama:0.63,asia:0.74,oceania:0.66,europe:1.2,africa:1.24,namerica:1.74,samerica:1.6,wend:1.01,moon:1.12,mars:1.21,jupiter:1.1,saturn:1.13,sun:1.65,send:0.57,trench:3.08,magma:1.85,cave:1.95,roots:3.05,core:0.93,aend:1.54,kodai:1.56,hyogaki:1.19,mirai:1.2,shuen:2.55,hazama:1.88,tend:1.67};
function ENDS(){return [TAKAMA,WEND,SEND,AEND,TEND];}
function chapters(){return chapters0().map(c=>{if(STORY_M[c.id])c.m=STORY_M[c.id];return c;});}
function chapters0(){return [PRO_CH,...REGIONS,TAKAMA,...WORLD,WEND,...SPACE,SEND,...ABYSS,AEND,...TIME,TEND];}
function chLabel(ch,i){if(ch.id==='prologue')return '序章';if(ENDS().includes(ch))return '終章';const L=chapters().filter(c=>c.part===ch.part&&c.id!=='prologue'&&!ENDS().includes(c));return '第'+(L.indexOf(ch)+1)+'章';}
function chapterOpen(i){const st=storyState(),C=chapters();return i===0||st.c.includes(C[i].id)||st.c.includes(C[i-1].id);}
function storyBoss(ch,i){const o=storyBoss0(ch,i);if(S.gd&&ch.region){o.god=1;o.bond=(ch.bd||0)+3;o.name='真・'+ch.boss;}return o;}
function storyBoss0(ch,i){const tr=['armor','claw','horn','speed','wing','thunder','sonic'];const rg=mulberry32(hashStr(ch.id));
  const evos=ch.evos||[ch.el,...Array.from({length:4},()=>tr[Math.floor(rg()*tr.length)])];
  return {base:ch.base,evos,mut:-1,god:ch.g||0,bond:ch.bd||0,pers:0,dir:'endure',env:ch.env==='moon'?'storm':ch.env,name:(ch.part==='jp'&&ch.region?'荒ぶる':'')+ch.boss};}
function rewardText(ch){const r=ch.reward||{},o=[];if(r.evo)o.push('限定の進化「'+EVO[r.evo].name+'」');if(r.char)o.push('限定キャラ「'+GIFTS[r.char].name+'」');return o.join('・');}
function showStory(){
  const st=storyState(),C=chapters();
  render(`<div class="panel"><h2>しんか録</h2>
  ${PARTS.map(P=>{const idx=C.map((c,i)=>[c,i]).filter(([c])=>c.part===P.id);const anyOpen=idx.some(([c,i])=>chapterOpen(i));
    return `<h3 class="parth">${anyOpen?P.n:'？？？'}</h3>${anyOpen?banner({jp:'takama',world:'asia',space:'saturn',abyss:'trench',time:'tend'}[P.id],{h:150,nocol:1,pal:partner()}):''}${P.intro&&anyOpen?`<p class="story-t">${esc(P.intro)}</p>`:''}<div class="chaps">${idx.map(([ch,i])=>{const open=chapterOpen(i),done=st.c.includes(ch.id),god=st.g[ch.id];
      return `<button class="chap ${done?'done':''}" ${open?`onclick="showChapter(${i})"`:'disabled'}><span>${chLabel(ch,i)}</span><b>${open?ch.n:'？？？'}</b>${open&&ch.w?`<small class="cw">${ch.w}</small>`:''}<small>${!open?'前の章を鎮めると開く':done?(god?'主：'+esc(god):'鎮めた'):'相手：'+ch.boss}</small></button>`;}).join('')}</div>`;}).join('')}</div>`);tabBar('story');
}
function showChapter(i){
  const ch=chapters()[i],st=storyState(),done=st.c.includes(ch.id),b=storyBoss(ch,i),rw=rewardText(ch);
  render(`<div class="panel"><h2>${chLabel(ch,i)===ch.n?'':chLabel(ch,i)+'　'}${ch.n}</h2>
  ${banner(ch.id,{boss:b,pal:partner()},`<b>${esc(ch.w||ch.n)}</b><small>${esc(b.name)}（属性：${elemsOf(b.evos).map(e=>EL_NAME[e]).join('、')||'なし'}）</small>`)}
  <p class="story-t">${esc(ch.intro).replace(/\n/g,'<br>')}</p>${done?`<details class="fold"><summary>鎮めたあとの物語</summary><p class="story-t">${esc(ch.clear).replace(/\n/g,'<br>')}</p></details>`:''}
  ${rw?`<p class="env-note" style="--c:#fbbf24">${done?'獲得済み':'初めて勝つと'}：${rw}</p>`:''}
  ${ch.region&&done&&GAIDEN[ch.id]?`<div class="gaiden"><b>外伝　${esc(ch.n)}の主のその後</b>${gdState().includes(ch.id)?'<span class="gdok">✔ 外伝クリア</span>':''}<p class="story-t">${esc(GAIDEN[ch.id].i)}</p><small>強くなった「真・${esc(ch.boss)}」と再戦。初めて勝つと研究ポイント+120・称号「${esc(ch.n)}の友」。8地方すべての外伝で限定キャラ「八百万の子」</small><button class="btn" onclick="storyPick(${i},true)">外伝に挑む</button></div>`:''}
  ${ch.region?'<p class="note">神格化した生物で勝つと、その子がこの地方の新しい「主」として祀られる。</p>':''}
  <button class="btn main" onclick="storyPick(${i},false)">${done?'もう一度挑む':'挑む'}</button><button class="btn" onclick="showStory()">章の一覧へ</button></div>`);
}
function storyPick(i,gd){S.gd=!!gd;S.pick={sort:true,title:'挑む生物を選ぶ（強い順）',label:'この子で挑む',back:()=>showChapter(i),fn:k=>{S.pick=null;storyMode(i,k);}};showZukan('mine');}
function storyMode(i,k){const ch=chapters()[i],sp=loadSpecs()[k];if(!sp)return showChapter(i);
  render(`<div class="panel"><h2>${esc(specName(sp))}で挑む</h2><p class="note">相手：${esc(storyBoss(ch,i).name)}</p>
  <button class="btn main" onclick="storyFight(${i},${k},true)">手動（コマンド）で戦う<small style="display:block;font-size:12px;font-weight:400">攻撃・防御・必殺技と作戦を自分で選ぶ。途中でオートやスキップもできる</small></button>
  <button class="btn" onclick="storyFight(${i},${k},false)">オートで戦う</button><button class="btn" onclick="showChapter(${i})">やめる</button></div>`);}
function storyFight(i,k,manual){
  sndInit();const ch=chapters()[i],sp=loadSpecs()[k];if(!sp)return showChapter(i);S.scnId=ch.id;const b=storyBoss(ch,i),seed=(Math.random()*4294967296)>>>0,mult=S.gd&&ch.region?GD_M[ch.id]:(ch.m||1);
  if(manual){const A=withHome(buildStats(sp.base,sp.evos,sp.mut,sp.god,sp.bond,sp.pers,sp.awk),sp),B=withHome(buildStats(b.base,b.evos,b.mut,b.god,b.bond,b.pers,b.awk),b);B.hp=Math.round(B.hp*mult);B.atk*=1+(mult-1)/2;
    mbBegin(Object.assign({},sp,{dir:sp.dir||'first'}),b,A,B,b.env,true,specName(sp),b.name,{onEnd:()=>{const M=S.mb;if(M.ended)return;M.ended=true;storyEnd(i,k,M.res.winner===0);}});return;}
  S.run={seed,rng:mulberry32(seed),base:sp.base,evos:sp.evos.slice(),mut:sp.mut,god:sp.god,awk:sp.awk,bond:sp.bond,pers:sp.pers,skin:sp.skin,lim:sp.lim,step:STEPS.length-1,rerolls:0,log:[],replay:true,myName:specName(sp)};
  S.run.cur={env:b.env,opp:b,boss:true,chal:true,storyBoss:mult,oName:b.name};
  S.onEnd=()=>storyEnd(i,k,S.run.cur.res.winner===0);startBattle(sp.dir||'first',seed);
}
function giveGift(id){const G=GIFTS[id];const a=lsGet('ea_spec',[]);const k='gift_'+id;if(a.some(s=>s.k===k))return false;
  a.unshift({k,base:G.base,evos:G.evos.slice(),mut:-1,env:G.env,dir:'first',custom:G.name,fav:true,win:true,god:G.god,awk:false,pers:hashStr(k)%6,aff:BOND_T[2],gift:true,date:todayStr(),diary:[{d:todayStr(),t:'ストーリーの報酬として研究所にやって来た'}]});lsSet('ea_spec',a);return true;}
function storyEnd(i,k,win){
  const ch=chapters()[i],st=storyState(),sp=loadSpecs()[k],first=win&&!st.c.includes(ch.id);let extra='';
  if(S.gd&&ch.region){S.gd=false;let ex='';if(win){reqAdd('story');if(!(st.gd||[]).includes(ch.id)){st.gd=(st.gd||[]).concat(ch.id);lsSet('ea_story',st);lsSet('ea_xp',xp()+120);ex+='研究ポイント+120。';const tl=lsGet('ea_titles',[]),t=ch.n+'の友';if(!tl.includes(t)){tl.push(t);lsSet('ea_titles',tl);}ex+=`称号「${t}」。`;if(st.gd.length>=8&&giveGift('gaiden'))ex+='8地方の外伝をすべてクリア！ 限定キャラ「八百万の子」が研究所に来た。';}}
    return render(`<div class="panel res"><div class="big ${win?'win':'lose'}">${win?'外伝クリア！':'押し返された…'}</div>${win?`<p class="story-t">${esc(GAIDEN[ch.id].c)}</p>${ex?`<p class="env-note" style="--c:#fbbf24">${esc(ex)}</p>`:''}`:'<p class="note">外伝の主は本編より強い。育てた生物を鍛えて、もう一度挑もう。</p>'}<button class="btn main" onclick="showChapter(${i})">章へ戻る</button><button class="btn" onclick="showStory()">章の一覧へ</button></div>`);}
  if(win)reqAdd('story');
  if(win){if(first){st.c.push(ch.id);const pt=ch.part==='jp'?(ch===TAKAMA?300:100):ch.part==='world'?150:ch.part==='space'?200:ch.part==='abyss'?250:300;lsSet('ea_xp',xp()+pt);extra+=`研究ポイント+${pt}。`;
      const tl=lsGet('ea_titles',[]);const t=ch.title||(ch.id==='prologue'?'見習いの鎮め手':ch.n+'を鎮めし者');if(!tl.includes(t)){tl.push(t);lsSet('ea_titles',tl);}extra+=`称号「${t}」。`;
      const r=ch.reward||{};if(r.evo){const u=lsGet('ea_unl',[]);if(!u.includes(r.evo)){u.push(r.evo);lsSet('ea_unl',u);}extra+=`限定の進化「${EVO[r.evo].name}」が研究で選べるようになった。`;}
      if(r.char&&giveGift(r.char))extra+=`限定キャラ「${GIFTS[r.char].name}」が研究所に来た。`;}
    if(ch.region&&sp&&sp.god){st.g[ch.id]=specName(sp);extra+=`${specName(sp)}が${ch.n}の主として祀られた。`;addDiary(sp.k,ch.n+'の主として祀られた');}
    lsSet('ea_story',st);}
  render(`<div class="panel res"><div class="big ${win?'win':'lose'}">${win?'鎮めた！':'押し返された…'}</div>${win?banner(ch.id,{h:200,boss:storyBoss0(ch,i),calm:1,pal:sp}):''}
  ${win?`<p class="story-t">${esc(ch.clear).replace(/\n/g,'<br>')}</p>${extra?`<p class="env-note" style="--c:#fbbf24">${esc(extra)}</p>`:''}`:'<p class="note">育てた生物を強くして、もう一度挑もう。相性の良い属性で挑むと有利。</p>'}
  <button class="btn main" onclick="showStory()">章の一覧へ</button><button class="btn" onclick="showTitle()">ホームへ</button></div>`);
}

// ===================== 幻の種族（ハーフどうしの交配で、ごくまれに） =====================
const PHANTOMS=[{id:'p_kirin',name:'麒麟',hy:['beast','draco'],c:'#fde68a'},{id:'p_houou',name:'鳳凰',hy:['puff','draco'],c:'#fb7185'},{id:'p_mizuchi',name:'蛟',hy:['slime','draco'],c:'#67e8f9'}];
(()=>{const K=Object.keys(BASES),avg=k=>K.reduce((a,b)=>a+BASES[b][k],0)/K.length;PHANTOMS.forEach(p=>{Object.defineProperty(BASES,p.id,{enumerable:false,value:{name:p.name,hp:Math.round(avg('hp')*1.12),atk:Math.round(avg('atk')*1.12*10)/10,def:Math.round(avg('def')*1.12*10)/10,spd:Math.round(avg('spd')*1.12*10)/10,reg:Math.round(avg('reg')*1.12*10)/10,c:p.c,hy:p.hy,ph:true,innate:'幻の種族：二つの種族の固有能力を7割ずつ持つ',role:'あらゆる戦い方'}});HKEYS.push(p.id);});})();
COLL.push({id:'p1',n:'幻を見た者',d:'幻の種族を誕生させる（ハーフどうしの交配で、ごくまれに）',f:()=>lsGet('ea_phm',[]).length,need:1,pt:300,title:'幻を見た者'},
  {id:'p3',n:'幻獣博士',d:'幻の種族を3種すべて誕生させる',f:()=>lsGet('ea_phm',[]).length,need:3,pt:800,title:'幻獣博士'},
  {id:'s8',n:'八つの主',d:'ストーリーで8地方すべてを鎮める',f:()=>storyState().c.filter(c=>REGIONS.some(r=>r.id===c)).length,need:8,pt:300});

// ===================== ログインボーナス =====================
function dayStr(off){const t=new Date(Date.now()+off*864e5);return t.getFullYear()+String(t.getMonth()+1).padStart(2,'0')+String(t.getDate()).padStart(2,'0');}
function checkLogin(){const o=lsGet('ea_login',{}),d=todayStr();if(o.d===d)return;
  const n=o.d===dayStr(-1)?(o.n||0)+1:1,gain=10+5*Math.min(6,n-1);lsSet('ea_login',{d,n});lsSet('ea_xp',xp()+gain);
  let extra='';if(n%7===0&&!owned().includes('nanairo')){lsSet('ea_shop',[...owned(),'nanairo']);extra='・7日連続！限定の色「七彩」';}
  setTimeout(()=>toast(`ログインボーナス ${n}日目`,`研究ポイント+${gain}${extra}`),600);}
SKINS.push({id:'nanairo',n:'七彩',cat:'login',body:'#f0abfc',glow:true});

// ===================== 研究所の依頼（毎日3件） =====================
const REQ_POOL=[
  ...EL_COMMON.map(e=>({id:'el_'+e,t:`${EL_NAME[e]}属性の生物で最終試験に合格`,k:'win_'+e,need:1,pt:40})),
  {id:'win2',t:'最終試験に2回合格する',k:'win',need:2,pt:30},{id:'pow',t:'戦闘力450以上の生物を育てる',k:'pow450',need:1,pt:40},
  {id:'breed',t:'交配を1回する',k:'breed',need:1,pt:25},{id:'care',t:'お世話を3回する',k:'care',need:3,pt:20},
  {id:'mwin',t:'仲間への手動挑戦で1勝する',k:'mwin',need:1,pt:30},{id:'story',t:'ストーリーで荒ぶる主に勝つ',k:'story',need:1,pt:40},{id:'daily',t:'今日の研究で合格する',k:'dailywin',need:1,pt:30}];
function reqToday(){const rg=mulberry32(+todayStr()*13+7),p=REQ_POOL.slice(),o=[];while(o.length<3){o.push(p.splice(Math.floor(rg()*p.length),1)[0]);}return o;}
function reqState(){const o=lsGet('ea_req',{});return o.d===todayStr()?o:{d:todayStr(),p:{},got:[]};}
function reqAdd(k,n){const o=reqState();o.p[k]=(o.p[k]||0)+(n||1);lsSet('ea_req',o);const r=reqToday().find(q=>q.k===k&&!o.got.includes(q.id)&&o.p[k]===q.need);if(r)setTimeout(()=>toast('依頼達成！',r.t+'（研究所で受け取れる）'),1200);}
function reqReady(){const o=reqState();return reqToday().filter(q=>!o.got.includes(q.id)&&(o.p[q.k]||0)>=q.need);}
function claimReq(id){const o=reqState(),q=reqToday().find(x=>x.id===id);if(!q||o.got.includes(id)||(o.p[q.k]||0)<q.need)return;o.got.push(id);lsSet('ea_req',o);lsSet('ea_xp',xp()+q.pt);toast('依頼の報酬',`研究ポイント+${q.pt}`);showLab('req');}
function reqBody(){const o=reqState();return `<p class="note">毎日3件の依頼が届く（日付が変わると入れ替わる）。</p>`+reqToday().map(q=>{const v=Math.min(o.p[q.k]||0,q.need),ok=o.got.includes(q.id);return `<div class="labc ${ok?'done':''}"><div><b>${ok?'✔ ':''}${q.t}</b><small>報酬：${q.pt}pt</small><div class="bar"><i style="width:${v/q.need*100}%"></i></div><small>${v}／${q.need}</small></div>${!ok&&v>=q.need?`<button class="mini buy" onclick="claimReq('${q.id}')">受け取る</button>`:''}</div>`;}).join('');}

// ===================== 限定キャラの勢力図（図鑑で地図の上に表示） =====================
const MAP_JP={hokkaido:'M138 18 L170 14 L182 30 L172 48 L150 50 L136 38Z',tohoku:'M136 56 L152 54 L156 78 L150 98 L136 100 L130 78Z',kanto:'M128 102 L150 100 L152 116 L140 126 L126 120Z',
  chubu:'M104 96 L128 96 L126 122 L112 128 L100 118Z',kinki:'M84 116 L102 116 L108 130 L96 144 L82 136Z',chugoku:'M44 116 L82 112 L84 128 L60 134 L44 130Z',shikoku:'M60 140 L86 140 L88 150 L62 152Z',kyushu:'M28 136 L46 134 L52 156 L40 172 L26 160Z',okinawa:'M14 186 l6 -2 l2 4 l-6 2z'};
const JP_AT={kanto:[140,113],chugoku:[63,124],hokkaido:[158,32],tohoku:[143,78],chubu:[114,110],kinki:[95,130],shikoku:[74,146],kyushu:[39,153]};
const MAP_W={na:'M30 30 L90 24 L104 44 L80 70 L56 76 L34 58Z',sa:'M78 84 L100 86 L106 106 L92 140 L82 138 L76 104Z',eu:'M136 28 L168 24 L172 40 L150 50 L134 44Z',af:'M138 58 L176 56 L184 80 L166 116 L150 112 L140 84Z',
  as:'M172 22 L250 20 L268 44 L240 70 L200 72 L178 48Z',oc:'M236 100 L266 98 L272 116 L248 122 L234 114Z',arctic:'M0 0 L300 0 L300 12 L0 12Z'};
const GIFT_MAP={kanto:{m:'jp',hl:['kanto'],at:[146,100],t:'関東の空'},chugoku:{m:'jp',hl:['chugoku'],at:[56,112],t:'出雲の夜'},takama:{m:'jp',hl:Object.keys(MAP_JP),at:[100,96],t:'日ノ本すべて',sky:1},
  europe:{m:'w',hl:['eu'],at:[118,62],t:'ヨーロッパの古い森'},wend:{m:'w',hl:['arctic','na','eu','as'],at:[215,150],t:'極北の空・世界の果て'},jupiter:{m:'s',hl:['jupiter'],at:[205,64],t:'木星圏'},send:{m:'s',hl:['sun','earth','mars','jupiter','saturn'],at:[150,150],t:'太陽系すべて'}};
function giftMap(sp){const id=String(sp.k).replace('gift_',''),G=GIFT_MAP[id];const cv=creatureSVG(sp.base,sp.evos,{mut:sp.mut,god:sp.god,bond:sp.bond,awk:sp.awk,skin:sp.skin,pers:sp.pers});
  if(!G)return `<div class="dsv">${cv}</div>`;let svg='',W=200,H=200;
  const land=(d,on,k)=>`<path d="${d}" fill="${on?'#fbbf24':'#1f3a2e'}" fill-opacity="${on?.6:1}" stroke="${on?'#fde68a':'#2d5a45'}" stroke-width="${on?3:2}" stroke-linejoin="round" ${on?'class="terr"':''}/>`;
  if(G.m==='jp'){svg=`<rect width="200" height="200" fill="url(#gsea)"/>${G.sky?'<circle cx="100" cy="60" r="70" fill="#fde68a" opacity=".08"/>':''}${Object.entries(MAP_JP).map(([k,d])=>land(d,G.hl.includes(k))).join('')}`;}
  else if(G.m==='w'){W=300;H=160;svg=`<rect width="300" height="160" fill="url(#gsea)"/>${[30,60,90,120].map(y=>`<path d="M0 ${y}H300" stroke="#1e3a5f" stroke-width=".5"/>`).join('')}${Object.entries(MAP_W).map(([k,d])=>k==='arctic'?(G.hl.includes(k)?`<path d="${d}" fill="#a5f3fc" fill-opacity=".35" class="terr"/>`:''):land(d,G.hl.includes(k))).join('')}`;}
  else{W=300;H=160;const P={sun:[40,80,26,'#fde047'],earth:[100,80,6,'#38bdf8'],mars:[140,80,5,'#ef4444'],jupiter:[205,80,16,'#fb923c'],saturn:[262,80,12,'#e9d5ff']};
    svg=`<rect width="300" height="160" fill="#050816"/>${Array.from({length:40},(_,i)=>`<circle cx="${(i*73)%300}" cy="${(i*41)%160}" r="${i%5?0.6:1.1}" fill="#fff" opacity=".7"/>`).join('')}${[60,100,165,222].map(r=>`<ellipse cx="40" cy="80" rx="${r}" ry="${r*0.35}" fill="none" stroke="#334155" stroke-width=".6"/>`).join('')}
    ${Object.entries(P).map(([k,[x,y,r,c]])=>`${G.hl.includes(k)?`<circle cx="${x}" cy="${y}" r="${r+10}" fill="#fbbf24" opacity=".25" class="terr"/>`:''}<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>${k==='saturn'?`<ellipse cx="${x}" cy="${y}" rx="${r+8}" ry="4" fill="none" stroke="#c4b5fd" stroke-width="2"/>`:''}`).join('')}`;}
  return `<div class="gmap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="gsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2545"/><stop offset="1" stop-color="#061224"/></linearGradient></defs>${svg}</svg><span class="gtag">勢力範囲：${G.t}</span><div class="gch" style="width:${G.m==='jp'?28:22}%;left:${G.at[0]/W*100}%;top:${G.at[1]/H*100}%">${cv}</div></div>`;}
