// ---------- 仲間と対戦 (no login: the whole group lives inside the shared link) ----------
function myKey(){let k=lsGet('ea_me','');if(!k){k=Math.random().toString(36).slice(2,8);lsSet('ea_me',k);}return k;}
const SEASON_EPOCH=Date.UTC(2026,11,20,15,0,0),SEASON_LEN=14*864e5;
function seasonNow(){return Math.max(1,Math.floor((Date.now()-SEASON_EPOCH)/SEASON_LEN)+1);}
function seasonLeft(n){return Math.max(0,Math.ceil((SEASON_EPOCH+n*SEASON_LEN-Date.now())/864e5));}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function groups(){return lsGet('ea_groups',{});}
function saveGroup(g){const a=groups();a[g.i]=g;lsSet('ea_groups',a);}

// link codec: JSON -> UTF-8 -> deflate (when the browser has it) -> base32 [0-9a-v]
const B32='0123456789abcdefghijklmnopqrstuv';
function b32enc(bytes){let out='',bits=0,val=0;for(const b of bytes){val=(val<<8)|b;bits+=8;while(bits>=5){out+=B32[(val>>>(bits-5))&31];bits-=5;}val&=(1<<bits)-1;}if(bits>0)out+=B32[(val<<(5-bits))&31];return out;}
function b32dec(s){const out=[];let bits=0,val=0;for(const ch of s){const v=B32.indexOf(ch);if(v<0)throw new Error('bad');val=(val<<5)|v;bits+=5;if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8;}val&=(1<<bits)-1;}return new Uint8Array(out);}
async function zip(bytes,dir){const S2=dir==='c'?CompressionStream:DecompressionStream;const s=new Blob([bytes]).stream().pipeThrough(new S2('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer());}
// compact binary format (v2): ~45 chars per member
const B62='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const B62L=[0,2,3,5,6,7];
function b62enc(bytes){let out='';for(let i=0;i<bytes.length;i+=5){const n=Math.min(5,bytes.length-i);let v=0;for(let k=0;k<n;k++)v=v*256+bytes[i+k];let s='';for(let k=0;k<B62L[n];k++){s=B62[v%62]+s;v=Math.floor(v/62);}out+=s;}return out;}
function b62dec(str){const out=[];const LEN={2:1,3:2,5:3,6:4,7:5};for(let i=0;i<str.length;i+=7){const c=str.slice(i,i+7);const n=LEN[c.length];if(!n)throw new Error('bad');let v=0;for(const ch of c){const d=B62.indexOf(ch);if(d<0)throw new Error('bad');v=v*62+d;}const b=[];for(let k=0;k<n;k++){b.unshift(v%256);v=Math.floor(v/256);}out.push(...b);}return new Uint8Array(out);}
function Wr(){const a=[];let acc=0,bits=0;return {bits(v,n){for(let k=n-1;k>=0;k--){acc=(acc<<1)|((v>>>k)&1);bits++;if(bits===8){a.push(acc);acc=0;bits=0;}}},flush(){if(bits){a.push(acc<<(8-bits));acc=0;bits=0;}},u8(v){this.flush();a.push(v&255);},u16(v){this.u8(v>>8);this.u8(v);},u24(v){this.u8(v>>16);this.u16(v&65535);},str(s){s=[...String(s||'')].slice(0,16).join('');this.u8(s.length);for(let i=0;i<s.length;i++)this.u16(s.charCodeAt(i));},asc(s){this.u8(s.length);for(const ch of s)this.u8(ch.charCodeAt(0));},out(){this.flush();return new Uint8Array(a);}};}
function Rd(b){let p=0,acc=0,bits=0;return {bits(n){let v=0;for(let k=0;k<n;k++){if(!bits){acc=b[p++];bits=8;}v=(v<<1)|((acc>>(bits-1))&1);bits--;}return v;},align(){bits=0;},u8(){this.align();if(p>=b.length)throw new Error('eof');return b[p++];},u16(){return this.u8()*256+this.u8();},u24(){return this.u8()*65536+this.u16();},str(){const n=this.u8();let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(this.u16());return s;},asc(){const n=this.u8();let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(this.u8());return s;}};}
const T0=Date.UTC(2026,11,20,15,0,0);
function dayIdx(d){return d?Math.round((Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8))-Date.UTC(2026,11,21))/864e5)+1:0;}
function idxDay(n){if(!n)return '';const t=new Date(Date.UTC(2026,11,21)+(n-1)*864e5);return t.getUTCFullYear()+String(t.getUTCMonth()+1).padStart(2,'0')+String(t.getUTCDate()).padStart(2,'0');}
function wCreature(w,c){w.bits(BKEYS.indexOf(BASES[c.base].hy?BASES[c.base].hy[0]:c.base),3);w.bits(c.evos.length,3);for(let k=0;k<5;k++){const e=c.evos[k],x=e&&EVO[e]&&EVO[e].fb?EVO[e].fb:e;w.bits(k<c.evos.length?TAG_IDS.indexOf(x):0,4);}w.bits(DKEYS.indexOf(c.dir),3);w.bits(Math.max(0,EKEYS.indexOf(c.env)),3);w.bits(c.mut>=0?c.mut:7,3);w.bits(c.god||0,2);w.bits(c.awk?1:0,1);w.bits(Math.min(10,c.bond||0),4);w.bits(c.pers>=0?c.pers:7,3);w.flush();}
function rCreature(r,ver){const base=BKEYS[r.bits(3)],n=r.bits(3),ev=[];for(let k=0;k<5;k++){const t=r.bits(4);if(k<n)ev.push(TAG_IDS[t]);}const dir=DKEYS[r.bits(3)],env=EKEYS[r.bits(3)],m=r.bits(3),god=ver>=3?r.bits(2):r.bits(1),awk=ver>=3?!!r.bits(1):false,bond=r.bits(4),pr=r.bits(3);r.align();
  return encodeCreature({base,evos:ev,dir,env,mut:m===7?-1:m,god,awk,bond,pers:pr===7?-1:pr,name:'',player:''});}
async function packGroup(g){
  const w=Wr();w.u8(3);w.asc(g.i);w.str(g.n);
  const h=(g.h||[]).slice(0,5);w.u8(h.length);h.forEach(c=>{w.u8(c[0]);w.str(c[1]);w.str(c[2]);w.u8(Math.min(255,c[3]));w.u8(Math.min(255,c[4]));});
  const es=Object.values(g.e);w.u8(es.length);
  es.forEach(x=>{w.asc(x.k);wCreature(w,decodeCreature(x.c));w.u8(x.s);w.u8(x.rw||0);w.u16(Math.min(65535,Math.round(x.rd||0)));w.u16(dayIdx(x.rl));w.u16(Math.floor(Math.max(0,(x.u-T0)/1000)/65536));w.u16(Math.floor(Math.max(0,(x.u-T0)/1000))%65536);w.str(x.p);w.str(x.m||'');});
  return 'g-b'+b62enc(w.out());
}
async function unpackGroup(s){
  const tag=s[0];
  if(tag==='b'){const r=Rd(b62dec(s.slice(1)));const ver=r.u8();if(ver!==2&&ver!==3)throw new Error('ver');const o={i:r.asc().replace(/[^a-z0-9]/g,'').slice(0,10),n:r.str().slice(0,16)||'なかま',e:{},h:[]};
    const nh=r.u8();for(let k=0;k<nh;k++)o.h.push([r.u8(),r.str(),r.str(),r.u8(),r.u8()]);
    const ne=r.u8();for(let k=0;k<ne;k++){const x={k:r.asc(),c:rCreature(r,ver),s:r.u8(),rw:r.u8(),rd:r.u16(),rl:idxDay(r.u16()),u:T0+(r.u16()*65536+r.u16())*1000,p:r.str().slice(0,12),m:r.str().slice(0,16)};if(x.k&&decodeCreature(x.c))o.e[x.k]=x;}
    return o;}
  let bytes=b32dec(s.slice(1));if(tag==='z')bytes=await zip(bytes,'d');
  const o=JSON.parse(new TextDecoder().decode(bytes));const e={};
  (o.e||[]).forEach(a=>{if(a&&a[0]&&decodeCreature(a[1]))e[a[0]]={k:a[0],c:a[1],p:String(a[2]||'').slice(0,12),m:String(a[3]||'').slice(0,16),s:+a[4]||1,rw:+a[5]||0,rd:+a[6]||0,rl:a[7]||'',u:+a[8]||0};});
  return {i:String(o.i||'').replace(/[^a-z0-9]/g,'').slice(0,10),n:String(o.n||'なかま').slice(0,16),e,h:Array.isArray(o.h)?o.h.slice(0,20):[]};
}
function mergeGroup(a,b){
  const g={i:a.i,n:a.n||b.n,e:Object.assign({},a.e),h:(a.h||[]).slice()};if(a.o||b.o)g.o=1;
  const newer=(x,y)=>Math.floor(x.u/1000)>Math.floor(y.u/1000)||(Math.floor(x.u/1000)===Math.floor(y.u/1000)&&((x.rw||0)>(y.rw||0)||((x.rw||0)===(y.rw||0)&&(x.rd||0)>(y.rd||0))));
  Object.values(b.e).forEach(x=>{if(!g.e[x.k]||newer(x,g.e[x.k]))g.e[x.k]=x;});
  (b.h||[]).forEach(c=>{if(!g.h.some(d=>d[0]===c[0]))g.h.push(c);});g.h.sort((p,q)=>q[0]-p[0]);return g;
}
async function groupURL(g){return PAGE_URL+'#'+(await packGroup(g));}

// season roll-over: remember last season's winner, move my own entry forward
function rollSeason(g){
  const n=seasonNow();const past=[...new Set(Object.values(g.e).map(x=>x.s).filter(s=>s<n))];
  past.forEach(s=>{if(g.h.some(c=>c[0]===s))return;const R=teamRanking(Object.values(g.e).filter(x=>x.s===s).map(x=>({key:x.k,player:x.p,monster:monName(x),code:x.c,s:x.s,x:x.x||''})).sort((p,q)=>p.key<q.key?-1:1));if(R.length)g.h.push([s,R[0].x.player,R[0].x.monster,R[0].w,R.length]);});
  g.h.sort((p,q)=>q[0]-p[0]);
  const me=g.e[myKey()];if(me&&me.s<n){me.s=n;me.u=Date.now();}
  return g;
}
function monName(x){if(x.m)return x.m;const c=decodeCreature(x.c);return c?creatureName(c.base,c.evos,c.mut,c.god):'？';}
function members(g){return Object.values(g.e).filter(x=>x.s===seasonNow()).map(x=>({key:x.k,player:x.p,monster:monName(x),code:x.c,s:x.s,x:x.x||'',uid:x.uid||''})).sort((p,q)=>p.key<q.key?-1:1);}
function teamRanking(ms){
  const L=ms.map(x=>({x,c:decodeCreature(x.code),w:0,l:0,hp:0}));
  const ov=chalOverrides(ms);
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)ENV5.forEach(env=>{
    const o=ov[[L[i].x.key,L[j].x.key].sort().join('|')+'|'+env];
    if(o){const wi=o.win===L[i].x.key?i:j,lo=wi===i?j:i;L[wi].w++;L[lo].l++;L[wi].hp+=0.5;return;}
    const a=L[i].c,b=L[j].c,res=simulate(withHome(buildStats(a.base,a.evos,a.mut,a.god,a.bond,a.pers,a.awk),a),withHome(buildStats(b.base,b.evos,b.mut,b.god,b.bond,b.pers,b.awk),b),env,hashStr(L[i].x.code+'|'+L[j].x.code+'|'+env),a.dir,b.dir);
    const wi=res.winner===0?i:j,lo=res.winner===0?j:i;L[wi].w++;L[lo].l++;L[i].hp+=res.final[0];L[j].hp+=res.final[1];});
  return L.sort((p,q)=>q.w-p.w||q.hp-p.hp);
}

function showTeamMenu(){
  if(!playerName())return askPlayer(showTeamMenu);
  const gs=Object.values(groups());
  render(`<div class="panel"><h2>仲間と対戦</h2><p class="note">みんなの生物が総当たりで戦い、ランキングが出る。ログイン不要。プレーヤー：<b>${esc(playerName())}</b> <button class="mini" onclick="askPlayer(showTeamMenu)">変更</button></p>
  <button class="btn main big2" onclick="showJoinPage()">グループに参加する<small>仲間からグループ番号を聞いた人</small></button>
  <button class="btn big2" onclick="showCreatePage()">グループを作る<small>自分が呼びかけ役になる人</small></button>
  ${gs.length?`<h2>参加しているグループ</h2>${gs.map(g=>`<button class="btn" onclick="showTeam('${g.i}')">${esc(g.n)}（${members(g).length}人${g.o?'・オンライン':''}）</button>`).join('')}`:''}
  <button class="btn" onclick="showArena()">対戦ページへもどる</button></div>`);tabBar('team');
}
function showJoinPage(){
  render(`<div class="panel"><h2>グループに参加する</h2>
  <div class="todo"><b class="todoh">グループ番号を入れる</b><small class="note" style="display:block">仲間から聞いた3桁の数字</small>
  <input id="gno" maxlength="12" inputmode="numeric" autocapitalize="off" autocomplete="off" placeholder="例：123" style="width:100%;font-size:22px;letter-spacing:.1em;margin-top:6px"><button class="btn main" onclick="joinByNumber()">参加する</button><p class="note" id="gnost"></p></div>
  <p class="note">番号がなく、リンクだけ届いた場合は下から。</p>${pasteFold()}
  <button class="btn" onclick="showTeamMenu()">戻る</button></div>`);
}
function showCreatePage(){
  render(`<div class="panel"><h2>グループを作る</h2>
  <div class="todo"><b class="todoh">グループ名を決める</b><input id="tn" maxlength="16" placeholder="例：第七実験区" style="width:100%;margin-top:6px">
  <button class="btn main" onclick="createOnlineGroup()">作る<small style="display:block;font-size:12px;font-weight:400">オンライン・グループ番号で参加できる（おすすめ）</small></button><p class="note" id="onst"></p></div>
  <details class="fold"><summary>通信なしで作る（リンク方式）</summary><p class="note">みんなの記録をリンクの中に入れて運ぶ方式。出場のたびにリンクを送り合う必要がある。少人数向け。</p><button class="btn" onclick="createGroup()">リンク方式で作る</button></details>
  <button class="btn" onclick="showTeamMenu()">戻る</button></div>`);
}
async function deleteGroup(id,btn){
  const g=groups()[id];if(!g)return showTeamMenu();
  if(btn.dataset.ok!=='1'){btn.dataset.ok='1';btn.textContent='本当に削除する？（もう一度押す）';setTimeout(()=>{if(btn.isConnected){btn.dataset.ok='';btn.textContent='このグループを削除';}},4000);return;}
  if(g.o){try{const t=await fbToken();await fetch(FS_URL+'/groups/'+id+'/e/'+t.uid,{method:'DELETE',headers:{'Authorization':'Bearer '+t.id}});}catch(e){}}
  const a=groups();delete a[id];lsSet('ea_groups',a);showTeamMenu();
}
function createGroup(){const n=($('#tn').value||'').trim().slice(0,16);if(!n){$('#tn').placeholder='グループ名を入れてね';return;}
  const g={i:Math.random().toString(36).slice(2,9),n,e:{},h:[]};saveGroup(g);showTeam(g.i,'できた！ 生物を出場させてから、リンクを仲間に送ろう');}
async function openGroupLink(s){
  let inc;try{inc=await unpackGroup(s);}catch(e){render(`<div class="panel"><h2>リンクを読み取れませんでした</h2><p class="note">リンクが途中で切れているかもしれない。もう一度コピーしてもらってね。</p><button class="btn main" onclick="showTitle()">ホームへ</button></div>`);return;}
  if(!inc.i)return showTitle();
  const cur=groups()[inc.i];const g=cur?mergeGroup(cur,inc):inc;saveGroup(g);
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  S.fromLink=true;
  if(!playerName())return askPlayer(()=>showTeam(g.i));
  showTeam(g.i,cur?'リンクの最新の記録を取り込んだ':`「${g.n}」へようこそ！ 図鑑から出場する生物を選ぼう`);
}
function showTeam(id,msg,synced){
  let g=groups()[id];if(!g)return showTeamMenu();g=rollSeason(g);dayPut(g);saveGroup(g);
  const ms=members(g),me=myKey(),mine=ms.find(x=>x.key===me),R=teamRanking(ms),top=R[0],sn=seasonNow();
  S.team={id,name:g.n,members:ms,season:sn,week:weekNow()};
  if(!mine&&!loadSpecs().length){lsSet('ea_pendg',id);
    render(`<div class="panel firstg"><h2 class="gname">${esc(g.n)}</h2><p class="sline">参加${R.length}人${top?`・いまの1位：${esc(top.x.p||'')}`:''}</p>
    <div class="newfind">ようこそ！ 仲間と対戦するには、まず自分の生物を1体育てよう</div>
    <div class="todo"><b class="todoh">はじめての人へ（3ステップ）</b>
    <div class="st now"><span>1</span><div><b>生物を1体育てる（約4分）</b><small>下のボタンを押して、出てくる選択肢から好きなものを選ぶだけ</small></div></div>
    <div class="st"><span>2</span><div><b>育ったら「この子で「${esc(g.n)}」に出場する」を押す</b><small>育成が終わった画面にボタンが出る</small></div></div>
    <div class="st"><span>3</span><div><b>あとは自動で順位が決まる</b><small>ほかの仲間の生物と総当たりで戦う</small></div></div></div>
    <button class="btn main big2" onclick="newRun()">最初の1体を育てる</button></div>`);return;}
  const raid=raidBlock(g,mine).replace('<h2>今週のレイドボス</h2>','');
  const myR=mine?R.findIndex(e=>e.x.key===me):-1,myE=myR>=0?R[myR]:null;if(synced||!g.o)wkRank(g,myR,R.length);
  render(`<div class="panel" id="teampanel">${S.fromLink?'<button class="btn hometop" onclick="showTitle()">ホームへ<small>自分の生物を育てる・図鑑を見る・遊び方</small></button>':''}
  <div class="ghead"><h2 class="gname">${esc(g.n)}</h2><p class="sline">シーズン${sn}・残り${seasonLeft(sn)}日・参加${R.length}人<small>2週間ごとに順位をリセットし、1位を殿堂入りとして記録</small></p>
  ${g.o?`<div class="gsync"><span class="note" id="syncst">${synced?'最新の順位を表示中':'最新の記録を読み込み中…'}</span><button class="mini" onclick="showTeam('${id}')">更新</button></div>`:''}</div>
  ${msg?`<div class="newfind">${esc(msg)}</div>`:''}
  ${mine?`<div class="mycard"><div class="dsv">${myE?creatureSVG(myE.c.base,myE.c.evos,{mut:myE.c.mut,god:myE.c.god,bond:myE.c.bond,awk:myE.c.awk,skin:myE.c.skin,pers:myE.c.pers}):''}</div><div class="who"><small>あなたの出場</small><b>${myE?esc(myE.x.monster)+stBadge(myE.c):''}</b><span>${myE?`<em>${myR+1}位</em>　${myE.w}勝${myE.l}敗`:''}</span></div><button class="mini" onclick="pickForTeam()">変える</button></div>`
  :`<div class="todo"><b class="todoh">まずはここから</b><div class="st now"><span>1</span><div><b>出場する生物を選ぶ</b><small>図鑑の中から1体。あとで変えられる</small></div></div><button class="btn main" onclick="pickForTeam()">図鑑から出場する生物を選ぶ</button></div>`}
  ${todayBlock(g,ms,mine)}
  ${draftBlock(g,ms,mine)}
  ${teamBlock(g,ms,mine)}
  <section class="gsec"><h2>個人ランキング</h2>
  <div class="rank-t">${R.map((e,i)=>`<div class="rk ${e.x.key===me?'me':''}" role="button" tabindex="0" onclick="showMember('${e.x.key}')" onkeydown="if(event.key==='Enter'&&event.target===this)this.click()"><span class="no n${i+1}">${i+1}</span><div class="dsv">${creatureSVG(e.c.base,e.c.evos,{mut:e.c.mut,god:e.c.god,bond:e.c.bond,awk:e.c.awk,skin:e.c.skin,pers:e.c.pers})}</div><div class="who"><b>${esc(e.x.player)}</b><small>${esc(e.x.monster)}${stBadge(e.c)}</small></div><span class="wl">${e.w}勝<small>${e.l}敗</small></span>${g.o&&mine&&e.x.key!==me?`<button class="mini chal" onclick="event.stopPropagation();showChallenge('${e.x.key}')">挑戦</button>`:'<span></span>'}</div>`).join('')||'<p class="note">まだ誰も出場していない。</p>'}</div>
  <p class="note">全員と5つの環境で総当たり。勝ち数で順位が決まる。生物をタップすると、能力や特性を見られる。${g.o&&mine&&R.length>1?'<b>「挑戦」</b>で自分で戦うと、その相手・その環境の成績を上書きできる（同じ相手に1日5回まで）。':''}</p>
  ${g.h.length?`<details class="fold"><summary>歴代チャンピオン（${g.h.length}）</summary><div class="champs">${g.h.map(c=>`<div><span>S${c[0]}</span><b>${esc(c[1])}</b><small>${esc(c[2])}（${c[3]}勝／${c[4]}人）</small></div>`).join('')}</div></details>`:''}</section>
  <section class="gsec"><h2>今週のレイドボス</h2>${raid}</section>
  ${g.o?`<section class="gsec">${socialBlock(g,mine,synced).replace('<h2>掲示板</h2>','<h2>掲示板</h2>').replace('<h2>生物の交換</h2>','</section><section class="gsec"><h2>生物の交換</h2>')}</section>`:''}
  <section class="gsec"><h2>仲間を招待</h2>
  ${g.o?`<div class="gno">グループ番号<b>${esc(g.i)}</b></div><p class="note">仲間は「仲間と対戦」→「グループ番号で参加」にこの番号を入れるだけ。出場やレイドの記録は自動でみんなに届く。</p>
  <button class="btn" onclick="copyGroup(this)">番号と参加用リンクをコピー</button><textarea id="copybox" hidden readonly></textarea>`
  :`<p class="note">出場やレイドのあとは、最新のリンクを仲間に送り直す。仲間から届いたリンクを開くと順位がまとまる。</p><button class="btn ${mine?'main':''}" onclick="copyGroup(this)">最新のリンクをコピー</button><textarea id="copybox" hidden readonly></textarea>`}
  ${pasteFold()}</section>
  <section class="gsec gfoot"><button class="btn" onclick="showTitle()">ホームへ</button>
  <button class="btn danger" onclick="deleteGroup('${id}',this)">このグループを削除</button><p class="note">${g.o?'この端末からグループを消し、ランキングから自分の出場を取り消す。':'この端末からグループを消す。'}番号やリンクがあれば、また参加できる。</p></section></div>`);tabBar('team');
  if(g.o&&!synced)syncOnline(id).then(()=>{if(S.team&&S.team.id===id&&$('#teampanel'))showTeam(id,msg,true);}).catch(e=>{const s=$('#syncst');if(s)s.textContent=onlineErr(e);});
}
async function copyGroup(btn){const g=groups()[S.team.id];if(g.o)return copyText(`しんか研究所「${g.n}」で一緒に対戦しよう！\nグループ番号：${g.i}\n（ゲームの「仲間と対戦」→「グループに参加する」で番号を入れるだけ。リンクから開いてもOK）\n${PAGE_URL}#o-${g.i}`,btn);const url=await groupURL(g);copyText(`しんか研究所「${g.n}」のランキング（${members(g).length}人参加中）\n${url}`,btn);}
function pasteFold(){return `<details class="fold"><summary>届いたリンクを貼り付ける</summary><p class="note">LINEで届いたリンクを長押し→コピーして、ここに貼り付ける。ホーム画面のアイコンから遊んでいる人は、この方法で開くと記録が混ざらない。</p><textarea id="pl" style="height:70px" placeholder="https://…#g-…"></textarea><button class="btn main" onclick="pasteLink()">このリンクを開く</button><p class="note" id="plr"></p></details>`;}
function pasteLink(){const t=($('#pl').value||'').trim(),m=t.match(/#([crgmo]-[^\s]+)/);if(!m){$('#plr').textContent='リンクが見つからない。届いたリンクを最初から最後まで貼り付けてね。';return;}
  if(location.hash==='#'+m[1])route();else location.hash=m[1];}
function pickForTeam(){const id=S.team.id;S.pick={sort:true,title:'仲間との対戦に出場させる生物を選ぶ（強い順）',label:'この子で出場',back:()=>showTeam(id),fn:i=>{S.pick=null;joinGroup(id,i);}};showZukan('mine');}
function entryCode(sp){return encodeCreature({win:sp.win,base:sp.base,evos:sp.evos,dir:sp.dir,env:sp.env,mut:sp.mut,god:sp.god,awk:sp.awk,bond:sp.bond,pers:sp.pers});}
function putEntry(g,sp){return g.e[myKey()]=Object.assign({},g.e[myKey()]||{},{k:myKey(),c:entryCode(sp),p:playerName(),m:specName(sp).slice(0,16),s:seasonNow(),u:Date.now()});}
function joinGroup(id,i){
  const sp=loadSpecs()[i];const g=groups()[id];if(!sp||!g)return showTeamMenu();
  putEntry(g,sp);
  saveGroup(g);addDiary(sp.k,g.n+'で仲間との対戦に出場した');
  showTeam(id,g.o?'出場した！ 記録は自動でみんなに届く':'出場した！「最新のリンクをコピー」で仲間に送ってね');
}
// ランキングの生物をタップしたときの詳しい情報
function showMember(key){
  const t=S.team,R=teamRanking(t.members),i=R.findIndex(e=>e.x.key===key);if(i<0)return;
  const e=R[i],c=e.c,s=withHome(buildStats(c.base,c.evos,c.mut,c.god,c.bond,c.pers,c.awk),c),rar=rarityOf(c.evos,c.mut,c.god),me=myKey(),mine=t.members.some(x=>x.key===me),g=groups()[t.id],P=PERS[c.pers],D=DIRECTIVES[c.dir]||DIRECTIVES.first,syn=synOf(c.evos),close="this.closest('.tree-ov').remove();";
  document.querySelectorAll('.tree-ov').forEach(o=>o.remove());
  const ov=document.createElement('div');ov.className='tree-ov member';ov.setAttribute('role','dialog');ov.onclick=ev=>{if(ev.target===ov)ov.remove();};
  ov.innerHTML=`<div class="panel"><div class="mhead"><h2>${esc(e.x.monster)}</h2><button class="mini" onclick="${close}">閉じる</button></div>
  <p class="lead">${esc(e.x.player)}の生物　${i+1}位　${e.w}勝${e.l}敗</p>
  <div class="csv">${creatureSVG(c.base,c.evos,{mut:c.mut,god:c.god,bond:c.bond,awk:c.awk,skin:c.skin,pers:c.pers})}</div>
  <p class="mbadge"><span class="rar r${rar}">${rar}</span>${stBadge(c)}</p>
  <div class="stats">${statRows(s)}</div>
  <dl class="facts"><div><dt>種族</dt><dd>${BASES[c.base].name}</dd></div><div><dt>属性</dt><dd>${elemsOf(c.evos).map(x=>EL_NAME[x]).join('、')||'なし'}</dd></div><div><dt>作戦</dt><dd>${D.name}（${DIR_GN[DIR_G[c.dir]||'atk']}）</dd></div><div><dt>必殺</dt><dd>${esc(s.ab.n)}<small>${AB_KIND[s.ab.k]||''}</small></dd></div>${P?`<div><dt>性格</dt><dd>${P.n}<small>${P.d}</small></dd></div>`:''}<div><dt>愛着度</dt><dd>Lv${c.bond||0}</dd></div>${c.home&&ENVS[c.home]?`<div><dt>得意な土地</dt><dd>${ENVS[c.home].name}<small>能力+10%</small></dd></div>`:''}</dl>
  <h3>進化と特性</h3><ol class="mevo">${c.evos.map((id,k)=>{const v=EVO[id],m=k===c.mut;return `<li><b>${m?'変異・':''}${v.name}</b>${m?'<small>効果も弱点も1.5倍</small>':''}<span class="p">${v.plus}</span><span class="m">${v.minus}</span></li>`;}).join('')}</ol>
  ${syn.length?`<h3>組み合わせボーナス</h3><ul class="mevo">${syn.map(x=>`<li><b>${x.n}</b><span class="p">${x.d}</span></li>`).join('')}</ul>`:''}
  ${mine&&key!==me?`${g&&g.o?`<button class="btn main" onclick="${close}showChallenge('${key}')">この生物に挑戦する</button>`:''}<button class="btn" onclick="${close}watchTeam('${key}')">自分との対戦を見る</button>`:''}
  <button class="btn" onclick="${close}">閉じる</button></div>`;
  document.body.appendChild(ov);}
function watchTeam(key){
  const t=S.team,me=t.members.find(x=>x.key===myKey()),op=t.members.find(x=>x.key===key);if(!me||!op)return;
  const env=ENV5[hashStr(me.key+op.key)%5];
  const[p,q]=t.members.indexOf(me)<t.members.indexOf(op)?[me,op]:[op,me];
  const a=decodeCreature(p.code),b=decodeCreature(q.code);b.env=env;
  startReplay(a,b,hashStr(p.code+'|'+q.code+'|'+env),{teamBack:t.id,an:p.player,bn:q.player});
}

// ---------- raid boss (weekly, per group; damage travels in the link too) ----------
function raidTarget(n){return 1500*Math.max(3,n);}
function raidBlock(g,mine){
  const w=weekNow(),b=raidBoss(w),es=Object.values(g.e).filter(x=>x.rw===w),tot=Math.round(es.reduce((s,x)=>s+(x.rd||0),0)),T=raidTarget(members(g).length),beat=tot>=T;
  const meR=g.e[myKey()];const tried=meR&&meR.rw===w&&meR.rl===todayStr();
  if(beat&&meR&&meR.rw===w){const tl=lsGet('ea_titles',[]);const nm=b.name+'討伐者';if(!tl.includes(nm)){tl.push(nm);lsSet('ea_titles',tl);}}
  const top=es.slice().sort((p,q)=>q.rd-p.rd).slice(0,5);
  return `<h2>今週のレイドボス</h2><div class="raid ${beat?'beat':''}"><div class="csv sm">${creatureSVG(b.base,b.evos,{god:true})}</div><div class="rinfo"><b>${esc(b.name)}</b><small>${ENVS[b.env].name}に出現／残り${Math.max(0,Math.ceil((RAID_EPOCH+w*7*864e5-Date.now())/864e5))}日</small>
  <div class="bar boss"><i style="width:${Math.min(100,tot/T*100)}%"></i></div><small>${beat?'討伐達成！ 参加者全員に称号':'みんなの合計'} ${tot}／${T}</small></div></div>
  ${top.length?`<div class="champs">${top.map((x,i)=>`<div><span>${i+1}</span><b>${esc(x.p)}</b><small>${Math.round(x.rd)}ダメージ</small></div>`).join('')}</div>`:''}
  ${mine?`<button class="btn ${tried||beat?'':'main'}" ${tried||beat?'disabled':''} onclick="raidAttack()">${beat?'討伐済み':tried?'今日は挑戦済み（また明日）':'レイドに挑む（1日1回・30秒）'}</button>`:'<p class="note">出場するとレイドに挑める。</p>'}`;
}
function raidAttack(){
  const t=S.team,me=t.members.find(x=>x.key===myKey());if(!me)return;
  const a=decodeCreature(me.code),b=raidBoss(weekNow());
  S.run={seed:1,rng:mulberry32(1),base:a.base,evos:a.evos,mut:a.mut,god:a.god,awk:a.awk,bond:a.bond,pers:a.pers,step:STEPS.length-1,log:[],fromSpec:true,replay:false,raid:{id:t.id,week:weekNow(),name:b.name},myName:me.monster};
  S.run.cur={env:b.env,opp:b,boss:true,chal:true,raidBoss:true,oName:b.name};
  startBattle(a.dir,hashStr(myKey()+todayStr()+weekNow()));
}
function showRaidResult(res){
  const r=S.run,dmg=Math.round(res.st[0].dealt),g=groups()[r.raid.id];
  if(g&&g.e[myKey()]){const e=g.e[myKey()];if(!(e.rw===r.raid.week&&e.rl===todayStr())){e.rd=(e.rw===r.raid.week?e.rd||0:0)+dmg;e.rw=r.raid.week;e.rl=todayStr();e.u=Date.now();saveGroup(g);
    const sp=loadSpecs().find(s=>specName(s)===r.myName||s.custom===r.myName);if(sp){addDiary(sp.k,`レイドボス${r.raid.name}に${dmg}ダメージ`);addAff(sp.k,'battle');if(res.awaken[0]&&res.final[0]>0)specUpgrade(sp.k);}}}
  render(`<div class="panel res"><div class="big win">${dmg}ダメージ！</div><p class="note">${esc(r.raid.name)}に与えたダメージを記録した。${g&&g.o?'グループ画面に戻ると、仲間の画面にも自動で反映される。':'リンクを送り直すと、仲間の画面にも反映される。'}</p><button class="btn main" onclick="showTeam('${r.raid.id}','レイドの記録を追加した。最新のリンクを送ってね')">グループに戻る</button></div>`);
}

// ---------- online groups (Firebase REST: the link carries only the group id) ----------
const FB={key:'AIzaSyAyhwDrpuDHyPrdJXFBpMg4TKkeaRzWPlI',proj:'shinka-feba6'};
const FS_URL='https://firestore.googleapis.com/v1/projects/'+FB.proj+'/databases/(default)/documents';
async function fbToken(){
  let t=lsGet('ea_fb',null);if(t&&t.exp>Date.now()+60000)return t;
  const keep=(id,rt,uid,ex)=>{t={id,rt,uid,exp:Date.now()+(+ex||3600)*1000};lsSet('ea_fb',t);return t;};
  if(t&&t.rt){try{const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(t.rt)});
    if(r.ok){const j=await r.json();return keep(j.id_token,j.refresh_token,j.user_id,j.expires_in);}}catch(e){}}
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"returnSecureToken":true}'});
  if(!r.ok)throw new Error('auth'+r.status);const j=await r.json();return keep(j.idToken,j.refreshToken,j.localId,j.expiresIn);
}
async function fsReq(path,opt){opt=opt||{};const t=await fbToken();
  const r=await fetch(FS_URL+path,Object.assign({},opt,{headers:{'Authorization':'Bearer '+t.id,'Content-Type':'application/json'}}));
  if(r.status===404)return null;if(!r.ok)throw new Error('fs'+r.status);return r.json();}
function toFs(o){const f={};Object.entries(o).forEach(([k,v])=>{if(v==null)return;f[k]=typeof v==='number'?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):{stringValue:String(v)};});return {fields:f};}
function fromFs(d){const o={};Object.entries((d&&d.fields)||{}).forEach(([k,v])=>{o[k]='integerValue' in v?+v.integerValue:'doubleValue' in v?+v.doubleValue:v.stringValue;});return o;}
function onlineErr(e){return /auth400/.test(String(e))?'オンライン機能の準備ができていない（Firebaseの匿名ログインが無効かもしれない）':'通信できなかった。電波を確かめてもう一度試してね。claude.ai版ではオンライン機能が使えないことがある';}
async function createOnlineGroup(){const n=($('#tn').value||'').trim().slice(0,16);if(!n){$('#tn').placeholder='グループ名を入れてね';return;}
  const st=$('#onst');if(st)st.textContent='作成中…';
  let i=null;
  for(let t=0;t<25&&!i;t++){const c=String(Math.floor(Math.random()*1000)).padStart(3,'0');
    try{await fsReq('/groups?documentId='+c,{method:'POST',body:JSON.stringify(toFs({n,c:Date.now()}))});i=c;}catch(e){if(!/fs409/.test(String(e))){if(st)st.textContent=onlineErr(e);return;}}}
  if(!i){if(st)st.textContent='空いている番号が見つからなかった。少し時間をおいてもう一度試してね。';return;}
  saveGroup({i,n,e:{},h:[],o:1});showTeam(i,'できた！ 生物を出場させてから、参加用リンクを仲間に送ろう（送るのは1回だけ）');}
async function joinByNumber(){const v=($('#gno').value||'').toLowerCase().replace(/[^a-z0-9]/g,'');if(v.length<3){$('#gnost').textContent='番号は3桁の数字（例：123）。もう一度確かめてね。';return;}$('#gnost').textContent='さがしています…';openOnline(v,true);}
async function openOnline(s,byNum){
  const id=String(s||'').replace(/[^a-z0-9]/g,'').slice(0,10);
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  if(!byNum)S.fromLink=true;
  const fail=m=>render(`<div class="panel"><button class="btn hometop" onclick="showTitle()">ホームへ</button><h2>グループを開けませんでした</h2><p class="note">${esc(m)}</p></div>`);
  let d;try{d=await fsReq('/groups/'+id);}catch(e){return fail(onlineErr(e));}
  if(!d)return fail(byNum?'その番号のグループが見つからない。番号を確かめてね（リンクだけで作ったグループは番号では参加できない）。':'グループが見つからない。リンクが途中で切れていないか確かめてね。');
  const cur=groups()[id];if(!cur)saveGroup({i:id,n:String(fromFs(d).n||'なかま').slice(0,16),e:{},h:[],o:1});else if(!cur.o){cur.o=1;saveGroup(cur);}
  if(!playerName())return askPlayer(()=>showTeam(id));
  showTeam(id,cur?'':`「${groups()[id].n}」へようこそ！ 図鑑から出場する生物を選ぼう`);
}
async function syncOnline(id){
  let g=groups()[id];if(!g||!g.o)return;
  const j=await fsReq('/groups/'+id+'/e?pageSize=300');const b={e:{},h:[]};let mineRemote=null;const uid=lsGet('ea_fb',{}).uid;
  ((j&&j.documents)||[]).forEach(d=>{const x=fromFs(d);if(!x.k||!decodeCreature(x.c))return;x.p=String(x.p||'').slice(0,12);x.m=String(x.m||'').slice(0,16);x.s=+x.s||1;x.u=+x.u||0;x.rw=+x.rw||0;x.rd=+x.rd||0;x.rl=x.rl||'';x.x=String(x.x||'').slice(0,8000);
    x.uid=d.name.split('/').pop();if(d.name.endsWith('/'+uid))mineRemote=x;if(!b.e[x.k]||x.u>b.e[x.k].u)b.e[x.k]=x;});
  g=mergeGroup(g,b);g.o=1;g=rollSeason(g);saveGroup(g);
  try{await syncSocial(id);}catch(e){}
  const me=g.e[myKey()];
  if(me&&(!mineRemote||mineRemote.u<me.u||mineRemote.k!==me.k)){const t=await fbToken();await fsReq('/groups/'+id+'/e/'+t.uid,{method:'PATCH',body:JSON.stringify(toFs({k:me.k,c:me.c,p:me.p,m:me.m||'',s:me.s,u:me.u,rw:me.rw||0,rd:Math.round(me.rd||0),rl:me.rl||'',x:me.x||''}))});}
}

// ---------- manual challenge (online groups): result overrides that pair+environment ----------
function chalMax(){return 5+labLv('arena');}
function chalHash(a,b){return hashStr(a+'|'+b).toString(36);}
function chalParse(x){return String(x||'').split(';').map(r=>r.split('~')).filter(p=>p.length===6).map(([k,env,w,h,s,ts])=>({k,env,w:w==='1',h,s:+s,ts:parseInt(ts,36)||0}));}
function chalOverrides(ms){const ov={};
  ms.forEach(m=>chalParse(m.x).forEach(r=>{const op=ms.find(z=>z.key===r.k);if(!op||r.s!==m.s||r.h!==chalHash(m.code,op.code)||!ENV5.includes(r.env))return;
    const id=[m.key,op.key].sort().join('|')+'|'+r.env;if(!ov[id]||ov[id].ts<r.ts)ov[id]={ts:r.ts,win:r.w?m.key:op.key};}));
  return ov;}
function chalLeft(gid,ok){const c=lsGet('ea_chal',{});return chalMax()-((c.d===todayStr()&&c.c&&c.c[gid+'|'+ok])||0);}
function chalUse(gid,ok){let c=lsGet('ea_chal',{});if(c.d!==todayStr())c={d:todayStr(),c:{}};c.c[gid+'|'+ok]=(c.c[gid+'|'+ok]||0)+1;lsSet('ea_chal',c);}
function showChallenge(ok,sel){
  const t=S.team,g=groups()[t.id],me=t.members.find(x=>x.key===myKey()),op=t.members.find(x=>x.key===ok);if(!me||!op)return showTeam(t.id);
  sel=sel||{env:ENV5[0],manual:true};S.chal=sel;
  const a=decodeCreature(me.code),b=decodeCreature(op.code),left=chalLeft(t.id,ok),ov=chalOverrides(t.members);
  const envRes=env=>{const o=ov[[me.key,op.key].sort().join('|')+'|'+env];if(o)return (o.win===me.key?'勝ち':'負け')+'（挑戦）';
    const[p,q]=t.members.indexOf(me)<t.members.indexOf(op)?[me,op]:[op,me];const pa=decodeCreature(p.code),qb=decodeCreature(q.code);
    const r=simulate(withHome(buildStats(pa.base,pa.evos,pa.mut,pa.god,pa.bond,pa.pers,pa.awk),pa),withHome(buildStats(qb.base,qb.evos,qb.mut,qb.god,qb.bond,qb.pers,qb.awk),qb),env,hashStr(p.code+'|'+q.code+'|'+env),pa.dir,qb.dir);
    return ((r.winner===0)===(p===me)?'勝ち':'負け')+'（オート）';};
  render(`<div class="panel"><h2>${esc(op.player)}に挑戦</h2>
  <div class="vs"><div><div class="csv sm">${creatureSVG(a.base,a.evos,{mut:a.mut,god:a.god,bond:a.bond,awk:a.awk,skin:a.skin,pers:a.pers})}</div><b>${esc(me.monster)}</b></div><div class="vst">VS</div><div><div class="csv sm">${creatureSVG(b.base,b.evos,{cls:'flip',mut:b.mut,god:b.god,bond:b.bond,awk:b.awk,skin:b.skin,pers:b.pers})}</div><b>${esc(op.monster)}</b></div></div>
  <p class="note">選んだ環境での勝敗が、この相手との成績として上書きされる。今日の残り：<b>${left}/${chalMax()}回</b></p>
  <h3>1. 環境を選ぶ</h3><div class="envpick">${ENV5.map(e=>`<button class="btn ${sel.env===e?'main':''}" onclick="showChallenge('${ok}',{env:'${e}',manual:${sel.manual}})">${ENVS[e].name}<small>今の成績：${envRes(e)}</small></button>`).join('')}</div>
  <h3>2. 戦い方を選ぶ</h3><div class="row"><button class="btn ${sel.manual?'main':''}" onclick="showChallenge('${ok}',{env:'${sel.env}',manual:true})">手動（コマンド）</button><button class="btn ${sel.manual?'':'main'}" onclick="showChallenge('${ok}',{env:'${sel.env}',manual:false})">オート</button></div>
  <p class="note">${sel.manual?'自分の番ごとに「攻撃・防御・必殺技」と作戦を選ぶ。途中でオートやスキップにも切り替えられる。':'今までどおり自動で戦う。'}</p>
  <button class="btn main" ${left>0?'':'disabled'} onclick="chalGo('${ok}')">${left>0?'挑戦する':'今日の挑戦はおしまい'}</button>
  <button class="btn" onclick="showTeam('${t.id}')">グループに戻る</button></div>`);
}
function mbBegin(a,b,A,B,env,manual,myName,oName,x){
  const seed=(Math.random()*4294967296)>>>0,ctl={manual:!!manual},gen=simGen(A,B,env,seed,a.dir,b.dir,ctl);
  S.run={teamBack:x.teamBack,seed,rng:mulberry32(seed),base:a.base,evos:a.evos,mut:a.mut,god:a.god,awk:a.awk,bond:a.bond,pers:a.pers,skin:a.skin,step:STEPS.length-1,log:[],replay:true,myName};
  const c=S.run.cur={env,opp:b,oName,A,B,res:{max:[A.hp,B.hp],units:[A.split?2:1,B.split?2:1],events:[]}};
  S.mb=Object.assign({gen,ctl,n:0,from:0,dir:a.dir||'',done:false},x);
  render(`<div class="arena env-${env}">${arenaScene(env)}<div class="top"><span class="clock">0.0秒</span><span>${ENVS[env].name}</span><button class="mini" onclick="toggleSound()" id="snd">${SND.on?'音あり':'音なし'}</button><button class="mini" onclick="toggleSpeed()" id="spd">${S.speed}倍速</button><button class="mini" onclick="mbSkip()">スキップ</button></div>
  <div class="side s1"><div class="hpw"><b>${esc(oName)}</b><div class="hp" id="hp1"></div><div class="spb"><i id="sp1"></i></div></div><div class="fsv" id="f1">${creatureSVG(b.base,b.evos,{cls:'flip',mut:b.mut,god:b.god,bond:b.bond,awk:b.awk,skin:b.skin,pers:b.pers,faces:true})}</div></div>
  <div class="mid" id="msg"></div>
  <div class="side s0"><div class="fsv" id="f0">${creatureSVG(a.base,a.evos,{mut:a.mut,god:a.god,bond:a.bond,awk:a.awk,skin:a.skin,pers:a.pers,faces:true})}</div><div class="hpw"><b>${esc(myName)}</b><div class="hp" id="hp0"></div><div class="spb"><i id="sp0"></i></div></div></div>
  <div class="mcmd" id="mcmd"></div><div class="flash" id="flash"></div></div>`);
  drawHP([[A.hp],[B.hp]].map((h,i)=>Array(c.res.units[i]).fill(h[0]*(c.res.units[i]>1?0.55:1)*(i||A.hpr==null?1:A.hpr))));
  mbStep(null);
}
function chalGo(ok){
  sndInit();const t=S.team,me=t.members.find(x=>x.key===myKey()),op=t.members.find(x=>x.key===ok),sel=S.chal;if(!me||!op||chalLeft(t.id,ok)<=0)return;
  chalUse(t.id,ok);
  const a=decodeCreature(me.code),b=decodeCreature(op.code);b.env=sel.env;
  const A=withHome(buildStats(a.base,a.evos,a.mut,a.god,a.bond,a.pers,a.awk),a),B=withHome(buildStats(b.base,b.evos,b.mut,b.god,b.bond,b.pers,b.awk),b);
  mbBegin(a,b,A,B,sel.env,!!sel.manual,me.monster,op.monster,{teamBack:t.id,ok,op,me,sel});
}
function mbStep(cmd){
  const M=S.mb;if(!M||M.done)return;const c=S.run.cur;
  const r=M.gen.next(cmd);let ev,info=null;
  if(r.done){M.done=true;M.res=r.value;ev=r.value.events;c.res=r.value;}else{info=r.value;ev=info.ev;c.res.max=info.max;c.res.units=info.units;}
  const seg=ev.slice(M.n);M.n=ev.length;const from=M.from;M.from=seg.length?seg[seg.length-1].t:from;
  const box=$('#mcmd');if(box)box.innerHTML='';
  play({events:seg,max:c.res.max,units:c.res.units,dur:M.from},{from,wait:r.done?900:120,done:()=>r.done?(S.mb.onEnd||chalEnd)():mbPanel(info)});
}
function mbPanel(info){
  const M=S.mb,box=$('#mcmd');if(!box)return;const c=S.run.cur,ab=c.A.ab,full=info.sp>=100;M.dir=info.dir||M.dir;
  box.innerHTML=`${intentHTML(info,c)}<div class="mrow"><button class="btn main" onclick="mbCmd('atk')">攻撃</button><button class="btn" onclick="mbCmd('def')">防御<small>受けるダメージ半分</small></button><button class="btn spb2 ${full?'ready':''}" ${full?'':'disabled'} onclick="mbCmd('sp')">必殺技<small>${esc(ab.n)}${full?'':'（'+Math.floor(info.sp)+'%）'}</small></button></div>
  <div class="mrow2"><label>作戦 <select id="mdir"><option value="" ${M.dir?'':'selected'}>ふつう</option>${Object.entries(DIRECTIVES).map(([k,d])=>`<option value="${k}" ${k===M.dir?'selected':''}>${d.name}（${DIR_GN[DIR_G[k]]}）</option>`).join('')}</select></label><button class="mini" onclick="mbAuto()">オートにする</button></div>
  <p class="mdesc" id="mdd">${esc((DIRECTIVES[M.dir]||{}).desc||'作戦を選ぶと、次の行動から効果が変わる')}</p>`;
  const sl=$('#mdir');if(sl)sl.onchange=()=>{$('#mdd').textContent=sl.value?DIRECTIVES[sl.value].desc:'特別な効果なし';};
}
function intentHTML(info,c){ // 相手の次の行動の予告
  const ab=c.B.ab,e=info.est||{},f=info.fc||[],nm=esc(ab.n),one=k=>k==='sp'?`<b class="isp">必殺「${nm}」</b>${e.s!=null?` 約${e.s}ダメージ`:`（${AB_KIND[ab.k]||''}）`}`:`<b>攻撃</b> 約${e.n}ダメージ`;
  const od=DIR_G[S.run.cur.opp.dir],my=DIR_G[S.mb.dir],ad=od&&my?(DIR_WIN[my]===od?1:DIR_WIN[od]===my?-1:0):0;
  const may=!f.includes('sp')&&(info.fcA||[]).includes('sp');
  return `<div class="intent ${f.includes('sp')?'dng':''}"><small>相手の次の行動</small>${f.length?f.map(one).join('<i>→</i>'):'相手が動く前に、もう一度あなたの番が来る'}${may?`<small class="may">攻撃を当てると、必殺「${nm}」が早まるかも</small>`:''}${od?`<small class="${ad>0?'may':''}">相手の作戦：${DIRECTIVES[S.run.cur.opp.dir].name}（${DIR_GN[od]}）${ad>0?'・こちらが有利':ad<0?'・こちらが不利':''}</small>`:''}</div>`;}
function mbCmd(k){const sl=$('#mdir');const dir=sl?sl.value:null;S.mb.dir=dir||S.mb.dir;mbStep({k,dir});}
function mbAuto(){const M=S.mb;M.ctl.manual=false;mbStep(null);}
function mbSkip(){const M=S.mb;if(!M)return;if(PB)PB.skip=true;if(M.done)return;M.ctl.manual=false;
  const r=M.gen.next(null);M.done=true;M.res=r.value;S.run.cur.res=r.value;const box=$('#mcmd');if(box)box.innerHTML='';setTimeout(S.mb.onEnd||chalEnd,60);}
function chalEnd(){
  const M=S.mb;if(!M||M.ended)return;M.ended=true;const t=S.team,g=groups()[t.id];const win=M.res.winner===0;
  const e=g&&g.e[myKey()];
  if(e){const rs=chalParse(e.x).filter(r=>!(r.k===M.ok&&r.env===M.sel.env)&&r.s===e.s);
    rs.push({k:M.ok,env:M.sel.env,w:win,h:chalHash(M.me.code,M.op.code),s:e.s,ts:Math.floor(Date.now()/1000)});
    e.x=withTeam(rs.map(r=>[r.k,r.env,r.w?1:0,r.h,r.s,r.ts.toString(36)].join('~')).join(';'),segsOf(e.x).join(';'));e.u=Date.now();saveGroup(g);}
  if(win&&M.sel.manual){cntAdd('mwin');reqAdd('mwin');}
  if(win)postMsg(t.id,`${M.me.monster}が${M.op.player}の${M.op.monster}に勝利！（${ENVS[M.sel.env].name}）`,'').catch(()=>{});
  const left=chalLeft(t.id,M.ok);
  render(`<div class="panel res"><div class="big ${win?'win':'lose'}">${win?'勝利！':'敗北…'}</div>
  <p class="note">${esc(M.op.player)}との「${ENVS[M.sel.env].name}」の成績を<b>${win?'勝ち':'負け'}</b>で上書きした。今日の残り挑戦：${left}/${chalMax()}回</p>
  ${left>0?`<button class="btn main" onclick="showChallenge('${M.ok}',S.chal)">もう一度挑戦する</button>`:''}
  <button class="btn ${left>0?'':'main'}" onclick="showTeam('${t.id}')">グループに戻る（ランキングに反映）</button></div>`);
}

// ---------- 掲示板・スタンプ／生物の交換（オンライングループ） ----------
const STAMPS=['👏','🔥','😭','🎉','💪','🙏','😆','👀'];
async function syncSocial(id){
  const m=await fsReq('/groups/'+id+'/m?pageSize=30&orderBy=u%20desc');
  const t=await fsReq('/groups/'+id+'/t?pageSize=100');
  S.board=S.board||{};S.board[id]=((m&&m.documents)||[]).map(d=>Object.assign(fromFs(d),{id:d.name.split('/').pop()}));
  S.trades=S.trades||{};S.trades[id]=((t&&t.documents)||[]).map(d=>Object.assign(fromFs(d),{id:d.name.split('/').pop()}));
  const uid=lsGet('ea_fb',{}).uid;
  for(const x of S.trades[id])if(x.f===uid&&x.st==='done'){tradeReceive(x.bc,x.bs,x.tp,'交換で'+x.tp+'からやって来た');removeSpec(x.fs);x.st='fin';
    await fsReq('/groups/'+id+'/t/'+x.id,{method:'PATCH',body:JSON.stringify(toFs(tradeDoc(x)))}).catch(()=>{});toast('交換成立！',`${x.tp}との交換で新しい仲間が来た`);}
}
function tradeDoc(x){return {f:x.f,fp:x.fp,fk:x.fk,fc:x.fc,fs:x.fs,to:x.to,tp:x.tp,st:x.st,bc:x.bc||'',bs:x.bs||'',u:x.u};}
async function postMsg(id,text,stamp){const t=await fbToken();await fsReq('/groups/'+id+'/m',{method:'POST',body:JSON.stringify(toFs({a:t.uid,p:playerName().slice(0,12),t:String(text||'').slice(0,60),s:stamp||'',u:Date.now()}))});}
async function sendMsg(id,stamp){const el=$('#bmsg'),txt=stamp?'':(el&&el.value||'').trim();if(!stamp&&!txt)return;
  try{await postMsg(id,txt,stamp);if(el)el.value='';showTeam(id);}catch(e){toast('送れなかった',onlineErr(e));}}
function socialBlock(g,mine,synced){
  const id=g.i,uid=lsGet('ea_fb',{}).uid,B=(S.board&&S.board[id])||[],T=(S.trades&&S.trades[id])||[];
  const ago=u=>{const m=Math.floor((Date.now()-u)/6e4);return m<1?'今':m<60?m+'分前':m<1440?Math.floor(m/60)+'時間前':Math.floor(m/1440)+'日前';};
  const toMe=T.filter(x=>x.to===uid&&x.st==='open'),mineT=T.filter(x=>x.f===uid&&(x.st==='open'||x.st==='no'));
  const cv=c=>{const d=decodeCreature(c);return d?creatureSVG(d.base,d.evos,{mut:d.mut,god:d.god,awk:d.awk,skin:d.skin,pers:d.pers}):'';};
  const cn=c=>{const d=decodeCreature(c);return d?(d.name||creatureName(d.base,d.evos,d.mut,d.god)):'';};
  return `<h2>掲示板</h2><div class="board">${B.length?B.slice(0,15).map(x=>`<div class="bm ${x.a===uid?'me':''}"><b>${esc(x.p)}</b>${x.s?`<span class="stp">${esc(x.s)}</span>`:''}${x.t?`<span>${esc(x.t)}</span>`:''}<small>${ago(x.u)}</small></div>`).join(''):`<p class="note">${synced?'まだ書き込みがない。最初のひとことを送ろう！':'読み込み中…'}</p>`}</div>
  <div class="stamps">${STAMPS.map(s=>`<button onclick="sendMsg('${id}','${s}')">${s}</button>`).join('')}</div>
  <div class="bform"><input id="bmsg" maxlength="40" placeholder="ひとこと（40文字まで）"><button class="mini buy" onclick="sendMsg('${id}')">送る</button></div>
  <h2>生物の交換</h2>
  ${toMe.map(x=>`<div class="trade"><div class="dsv">${cv(x.fc)}</div><div><b>${esc(x.fp)}から交換の申し込み</b><small>${esc(cn(x.fc))}</small><div class="row"><button class="mini buy" onclick="tradeAcceptPick('${id}','${x.id}')">自分の子を選んで交換</button><button class="mini" onclick="tradeDecline('${id}','${x.id}')">断る</button></div></div></div>`).join('')}
  ${mineT.map(x=>`<div class="trade"><div class="dsv">${cv(x.fc)}</div><div><b>${esc(x.tp)}に申し込み中</b><small>${x.st==='no'?'断られた':'返事を待っている'}</small><button class="mini" onclick="tradeCancel('${id}','${x.id}')">${x.st==='no'?'閉じる':'取り消す'}</button></div></div>`).join('')}
  ${mine&&members(g).length>1?`<button class="btn" onclick="tradeStart('${id}')">交換を申し込む</button>`:''}
  <p class="note">お互いの生物を1体ずつ入れ替える。相手が承諾すると、次にこの画面を開いたときに届く。</p>`;
}
function tradeStart(id){const g=groups()[id],ms=members(g).filter(m=>m.key!==myKey()&&m.uid);
  render(`<div class="panel"><h2>誰と交換する？</h2>${ms.map(m=>`<button class="btn" onclick="tradePick('${id}','${m.uid}','${esc(m.player).replace(/'/g,'')}')">${esc(m.player)}<small style="display:block;font-size:12px">${esc(m.monster)}</small></button>`).join('')||'<p class="note">交換できる相手がまだいない。</p>'}<button class="btn" onclick="showTeam('${id}')">戻る</button></div>`);}
function tradePick(id,to,tp){S.pick={sort:true,title:tp+'に渡す生物を選ぶ',label:'この子を出す',back:()=>showTeam(id),fn:async i=>{S.pick=null;const sp=loadSpecs()[i];if(!sp)return;
  try{const t=await fbToken();await fsReq('/groups/'+id+'/t',{method:'POST',body:JSON.stringify(toFs({f:t.uid,fp:playerName().slice(0,12),fk:myKey(),fc:specCode(sp),fs:sp.k,to,tp,st:'open',bc:'',bs:'',u:Date.now()}))});toast('申し込んだ',tp+'の返事を待とう');}catch(e){toast('申し込めなかった',onlineErr(e));}showTeam(id);}};showZukan('mine');}
function specCode(sp){return encodeCreature({win:sp.win,base:sp.base,evos:sp.evos,dir:sp.dir,env:sp.env,mut:sp.mut,god:sp.god,awk:sp.awk,bond:sp.bond,pers:sp.pers,skin:sp.skin,name:sp.custom||''});}
function tradeAcceptPick(id,tid){const x=((S.trades||{})[id]||[]).find(z=>z.id===tid);if(!x)return;
  S.pick={sort:true,title:x.fp+'に渡す生物を選ぶ',label:'この子と交換',back:()=>showTeam(id),fn:async i=>{S.pick=null;const sp=loadSpecs()[i];if(!sp)return;
    const y=Object.assign({},x,{st:'done',bc:specCode(sp),bs:sp.k});
    try{await fsReq('/groups/'+id+'/t/'+tid,{method:'PATCH',body:JSON.stringify(toFs(tradeDoc(y)))});removeSpec(sp.k);tradeReceive(x.fc,x.fs,x.fp,'交換で'+x.fp+'からやって来た');toast('交換成立！',x.fp+'の子が仲間になった');}catch(e){toast('交換できなかった',onlineErr(e));}showTeam(id);}};showZukan('mine');}
async function tradeDecline(id,tid){const x=((S.trades||{})[id]||[]).find(z=>z.id===tid);if(!x)return;try{await fsReq('/groups/'+id+'/t/'+tid,{method:'PATCH',body:JSON.stringify(toFs(tradeDoc(Object.assign({},x,{st:'no'}))))});}catch(e){}showTeam(id);}
async function tradeCancel(id,tid){try{const t=await fbToken();await fetch(FS_URL+'/groups/'+id+'/t/'+tid,{method:'DELETE',headers:{'Authorization':'Bearer '+t.id}});}catch(e){}showTeam(id);}
function removeSpec(k){const a=lsGet('ea_spec',[]);const i=a.findIndex(s=>s.k===k);if(i>=0){a.splice(i,1);lsSet('ea_spec',a);}}
function tradeReceive(code,k,from,note){const d=decodeCreature(code);if(!d)return;const a=lsGet('ea_spec',[]);if(a.some(s=>s.k===k))k=k+'x';
  a.unshift({k:k||Date.now().toString(36),base:d.base,evos:d.evos,mut:d.mut,env:d.env,dir:d.dir,custom:d.name||'',fav:false,win:true,god:d.god,awk:d.awk,pers:d.pers>=0?d.pers:0,skin:d.skin,aff:d.bond?BOND_T[d.bond-1]:5,date:todayStr(),diary:[{d:todayStr(),t:note}]});lsSet('ea_spec',a);}
