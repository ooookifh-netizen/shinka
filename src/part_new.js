
// ===================== 研究道具（1回目の進化のあと、3つから1つ選ぶ。効果はその研究の間だけ） =====================
const TOOLS=[
 {id:'cap',n:'拡張カプセル',p:'遺伝子負荷を15まで使える',m:'13を超えると、1つにつき最大HP−8%'},
 {id:'venom',n:'毒の濃縮液',p:'攻撃が当たると毒を与える（毒があれば2倍）',m:'回復が半分になる',fx:s=>{s.poison=Math.max(1,s.poison*2);s.reg*=.5;}},
 {id:'shoes',n:'軽石の靴',p:'速度+2',m:'防御−3',fx:s=>{s.spd+=2;s.def-=3;}},
 {id:'shell',n:'厚い甲羅の粉',p:'防御+6',m:'攻撃−4%',fx:s=>{s.def+=6;s.atk*=.96;}},
 {id:'whet',n:'研ぎ石',p:'会心率+25%',m:'最大HP−5%',fx:s=>{s.crit+=.25;s.hp*=.95;}},
 {id:'mirror',n:'鏡のうろこ',p:'受けたダメージの18%をはね返す',m:'攻撃−6%',fx:s=>{s.reflect+=.18;s.atk*=.94;}},
 {id:'incense',n:'必殺のお香',p:'必殺が早くたまる',m:'防御−1',fx:s=>{s.spGain+=12;s.def-=1;}},
 {id:'mist',n:'霧ふき',p:'回避+16%',m:'攻撃−5%',fx:s=>{s.eva+=.16;s.atk*=.95;}},
 {id:'needle',n:'とがった針',p:'防御を40%つらぬく',m:'最大HP−3%',fx:s=>{s.pierce+=.4;s.hp*=.97;}},
 {id:'dew',n:'命のしずく',p:'回復+6',m:'攻撃−5%',fx:s=>{s.reg+=6;s.atk*=.95;}},
 {id:'focus',n:'一点集中の本',p:'攻撃+30%',m:'回避できず、回復もしない',fx:s=>{s.atk*=1.3;s.eva=0;s.camoEva=0;s.reg=0;}},
 {id:'belly',n:'大きな胃ぶくろ',p:'最大HP+25%',m:'速度−1',fx:s=>{s.hp*=1.25;s.spd-=1;}},
 {id:'note',n:'観察ノート',p:'候補の引き直し+3回、特性の指名+1回',m:'能力は変わらない'}];
function toolOf(r){return r&&!r.fromSpec&&r.tool?TOOLS.find(t=>t.id===r.tool)||null:null;}
function toolFx(s,t){if(t&&t.fx&&!s.tl){t.fx(s);s.tl=t.id;s.hp=Math.round(s.hp);s.def=Math.max(0,s.def);s.spd=Math.max(1,s.spd);}return s;}
function needTool(r){return r.step===1&&!r.tool&&(r.today||runsDone()>0);}
function toolBar(r){const t=toolOf(r);return t?`<div class="toolb"><b>${t.n}</b><span>${t.p}／${t.m}</span></div>`:'';}
function showTool(){const r=S.run;if(!r.toolC){const g=r.today?mulberry32(hashStr(r.today+'|tool')):r.rng,a=TOOLS.map(t=>t.id);for(let i=a.length-1;i>0;i--){const j=Math.floor(g()*(i+1));[a[i],a[j]]=[a[j],a[i]];}r.toolC=a.slice(0,3);}
  saveRun('tool');S.toolS=null;const rest=TOOLS.filter(t=>!r.toolC.includes(t.id));
  render(`${progress()}<div class="panel hpad"><h2>研究道具を選ぶ</h2><p class="lead">1つだけ持っていける。効果はこの研究の間だけ続く。</p>
  <div class="tools">${r.toolC.map(id=>toolCard(TOOLS.find(x=>x.id===id))).join('')}</div>
  <p class="note">次の実戦テストの相手は<b>${esc(creatureName(upcoming(r).opp.base,upcoming(r).opp.evos,-1,0))}</b>。土地は<b>${ENVS[r.boss].name}</b>。</p>
  ${r.today?'<p class="note">今日の研究では、全員が同じ条件で挑むため、道具の指定はできない。</p>':`<details class="fold toolf"><summary>研究ポイントでほかの道具を指定する<small>${TOOL_COST}ポイント（いま${pts()}ポイント）</small></summary>${pts()<TOOL_COST?`<p class="note">あと${TOOL_COST-pts()}ポイントで指定できる。</p>`:'<p class="note">ポイントは、下のボタンで決定したときに使う。</p>'}<div class="tools">${rest.map(t=>toolCard(t,pts()<TOOL_COST)).join('')}</div></details>`}
  <button class="mini pauseb" onclick="pauseRun()">中断してホームへ</button></div>`);
  fixBar('<button class="btn main" disabled>道具を選んでください</button>');}
const TOOL_COST=30;
function toolCard(t,off){return `<button class="toolc" data-id="${t.id}" ${off?'disabled':''} onclick="toolSel('${t.id}')"><b>${t.n}</b><span class="tp">${t.p}</span><span class="tm">${t.m}</span></button>`;}
function toolPaid(id){return !S.run.toolC.includes(id);}
function toolSel(id){S.toolS=id;document.querySelectorAll('.toolc').forEach(b=>b.classList.toggle('on',b.dataset.id===id));setBar(`<button class="btn main" onclick="toolTake()">${TOOLS.find(t=>t.id===id).n}を持っていく${toolPaid(id)?`<small>研究ポイントを${TOOL_COST}使う</small>`:''}</button>`);}
function toolTake(){const r=S.run;if(!S.toolS||r.tool)return;if(toolPaid(S.toolS)&&(r.today||!spend(TOOL_COST)))return toast('研究ポイントが足りない','あと'+Math.max(0,TOOL_COST-pts())+'ポイント');r.tool=S.toolS;if(r.tool==='note'){r.rerolls+=3;r.noms=(r.noms==null?1:r.noms)+1;}nextStep();}

// ===================== 図鑑の整理（神格化・超神化・覚醒した生物だけを残す。押したときだけ、一覧を確かめてから消す） =====================
// 消さない理由を返す（消してよければ空文字）
function tidyKeep(sp){
  if(sp.god===2)return '超・神化';if(sp.god)return '神格化';if(sp.awk)return '覚醒';if(sp.fav)return 'お気に入り';
  const same=c=>c&&c.base===sp.base&&c.evos.join()===sp.evos.join()&&(c.god===2?2:c.god?1:0)===(sp.god===2?2:sp.god?1:0),me=myKey();
  for(const g of Object.values(groups())){const e=g.e&&g.e[me];if(!e)continue;if(same(decodeCreature(e.c)))return '出場中';const t=teamOf(e.x);if(t&&t.d.some(same))return 'チーム戦に出場中';}
  if(Object.values(S.trades||{}).some(l=>(l||[]).some(x=>x&&x.fs===sp.k&&x.st==='open')))return '交換の申し込み中';
  return '';}
function showTidy(){const a=loadSpecs();S.tidy=S.tidy||new Set();const K=a.map(tidyKeep),del=a.map((s,i)=>[s,specPow(s)]).filter((x,i)=>!K[i]).sort((p,q)=>q[1]-p[1]),n=del.filter(([s])=>!S.tidy.has(s.k)).length,why={};K.forEach(k=>{if(k)why[k]=(why[k]||0)+1;});
  render(`<div class="panel hpad"><h2>図鑑を整理する</h2><p class="lead"><b>神格化、超・神化、覚醒</b>した生物だけを残し、ほかは手放す。</p>
  <p class="note">残る生物：${Object.entries(why).map(([k,v])=>`${k} ${v}体`).join('、')||'なし'}。お気に入りや出場中の生物は、条件に合わなくても残る。発見の記録も消えない。</p>
  ${del.length?`<h3>手放す生物（${n}体）</h3><p class="note">タップすると残せる。</p><div class="tidy">${del.map(([s,p])=>{const k=S.tidy.has(s.k);return `<button class="tdc ${k?'keep':''}" aria-pressed="${k}" onclick="tidyTap('${s.k}')"><div class="dsv">${creatureSVG(s.base,s.evos,{mut:s.mut,skin:s.skin,pers:s.pers})}</div><b>${esc(specName(s))}</b><small>戦闘力${p}</small><em>${k?'残す':'手放す'}</em></button>`;}).join('')}</div>`:'<p class="lead">手放す生物はいない。</p>'}
  <button class="btn" onclick="S.tidy=null;showZukan('mine')">図鑑へもどる</button></div>`);
  if(del.length)fixBar(`<button class="btn main" ${n?'':'disabled'} onclick="tidyGo(this,${n})">${n?`${n}体をまとめて手放す`:'手放す生物がいない'}</button>`);}
function tidyTap(k){const y=window.scrollY;if(S.tidy.has(k))S.tidy.delete(k);else S.tidy.add(k);showTidy();$('#app').classList.remove('in');window.scrollTo(0,y);}
function tidyGo(b,n){if(!b.dataset.ok){b.dataset.ok=1;b.classList.add('danger');b.innerHTML=`本当に${n}体を手放す？<small>元には戻せない。もう一度押すと決定</small>`;return;}
  const a=loadSpecs(),left=a.filter(s=>tidyKeep(s)||(S.tidy&&S.tidy.has(s.k))),d=a.length-left.length;saveSpecs(left);S.tidy=null;showZukan('mine');toast(d+'体を手放した','残りは'+left.length+'体');}

// ===================== 同じ条件のドラフト戦（週替わりの6体から3体を選ぶ。育てた生物は使わない） =====================
// 配置は出場の記録の x 欄に「R~週~番号,作戦~番号,作戦~番号,作戦」で入れる
let DRC=null;
function draftLands(w){return teamLands(w+500);}
function draftSet(w){if(DRC&&DRC.w===w)return DRC.l;const g=mulberry32(w*104729+71),bs=Object.keys(BASES).filter(k=>!BASES[k].hy),L=[],lands=draftLands(w);let q=0;
  while(L.length<14&&q++<400){const e=[EL_COMMON[Math.floor(g()*EL_COMMON.length)]];let z=0;while(e.length<5&&z++<80){const t=TRAITS[Math.floor(g()*TRAITS.length)];if((t==='split'&&e.includes(t))||loadOf([...e,t])>LOAD_CAP)continue;e.push(t);}
    if(e.length===5)L.push({base:bs[L.length%bs.length],evos:e,mut:-1,god:0,bond:0,pers:-1,awk:false,win:0});}
  const st=L.map(c=>buildStats(c.base,c.evos,-1,0,0,null,0)),D=['first','hold','guard'];
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)lands.forEach((env,k)=>{const r=simulate(st[i],st[j],env,i*97+j*13+k,D[(i+k)%3],D[(j+k*2)%3]);L[r.winner===0?i:j].win++;});
  const mid=(L.length-1)*3/2,o=L.slice().sort((a,b)=>Math.abs(a.win-mid)-Math.abs(b.win-mid)),out=[];
  o.forEach(c=>{if(out.length<6&&out.filter(x=>x.base===c.base).length<2)out.push(c);});
  DRC={w,l:out};return out;}
function draftSeg(x){return String(x||'').split(';').find(s=>/^R~/.test(s)&&s.split('~').length===5)||'';}
function draftOf(x){const p=draftSeg(x).split('~'),w=weekNow();if(p.length!==5||+p[1]!==w)return null;const l=p.slice(2).map(s=>{const [i,d]=s.split(',');return {i:+i,d};});
  return l.every(o=>draftSet(w)[o.i]&&DIRECTIVES[o.d])&&new Set(l.map(o=>o.i)).size===3?l:null;}
function draftDuel(a,b,sa,sb){const w=weekNow(),S6=draftSet(w);return draftLands(w).map((env,k)=>simulate(teamStats(S6[a[k].i]),teamStats(S6[b[k].i]),env,hashStr(sa+'|'+sb+'|'+env),a[k].d,b[k].d).winner===0);}
function draftTable(ms){const L=ms.map(x=>({x,t:draftOf(x.x),w:0,l:0,p:0,vs:{}})).filter(e=>e.t);
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const r=draftDuel(L[i].t,L[j].t,L[i].x.key,L[j].x.key),n=r.filter(Boolean).length,win=n>=2;L[i].p+=n;L[j].p+=3-n;L[win?i:j].w++;L[win?j:i].l++;L[i].vs[L[j].x.key]=r;L[j].vs[L[i].x.key]=r.map(v=>!v);}
  return L.sort((p,q)=>q.w-p.w||q.p-p.p);}
function draftLeft(id){const o=lsGet('ea_draftd',{});return TEAM_EDITS-(o.d===todayStr()&&o.g?o.g[id]||0:0);}
function draftBlock(g,ms,mine){if(!g.o)return '';const me=myKey(),L=draftTable(ms),my=L.find(e=>e.x.key===me),w=weekNow();
  return `<section class="gsec"><h2>ドラフト戦</h2><p class="note">全員が同じ6体から3体を選ぶ。育てた生物の強さは関係ないので、始めたばかりでも対等に戦える。</p>
  <div class="dr6">${draftSet(w).map(c=>`<div class="dsv">${creatureSVG(c.base,c.evos,{})}</div>`).join('')}</div>
  ${L.map((e,i)=>{const r=my&&my.vs[e.x.key];return `<div class="trk ${e===my?'me':''}"><span class="no n${i+1}">${i+1}</span><div><b>${esc(e.x.player)}</b><small>${e===my?'あなた':'選んだ3体はひみつ'}</small></div><span class="vsr">${r?r.map(v=>v?'<span class="o">○</span>':'<span class="x">×</span>').join(''):''}</span><span class="wl">${e.w}勝${e.l}敗<small>土地${e.p}勝</small></span></div>`;}).join('')||'<p class="note">今週はまだ誰も選んでいない。</p>'}
  ${mine?`<button class="btn ${my?'':'main'}" onclick="openDraft('${g.i}')">${my?`選び直す（今日あと${Math.max(0,draftLeft(g.i))}回）`:'3体を選ぶ'}</button>`:'<p class="note">上で出場する生物を選ぶと、ドラフト戦にも参加できる。</p>'}</section>`;}
function openDraft(id){const g=groups()[id],t=g&&g.e[myKey()]&&draftOf(g.e[myKey()].x);S.df={id,p:t?t.map(o=>o.i):[null,null,null],d:t?t.map(o=>o.d):['first','hold','guard'],k:0};if(!t)S.df.k=0;showDraft();}
function showDraft(){const u=S.df,w=weekNow(),l6=draftSet(w),lands=draftLands(w),left=u.bulk?TEAM_EDITS:draftLeft(u.id),full=u.p.every(v=>v!=null),y=window.scrollY,re=!!$('#draftp');
  render(`<div class="panel hpad" id="draftp"><h2>今週のドラフト戦</h2><p class="lead">土地を選んでから、下の6体から置く生物を選ぶ。</p>
  <div class="lands">${lands.map((env,i)=>{const c=u.p[i]!=null?l6[u.p[i]]:null;return `<div class="land ${u.k===i?'on':''}" style="--c:${ENVS[env].c}" onclick="S.df.k=${i};showDraft()"><div>${c?`<div class="dsv">${creatureSVG(c.base,c.evos,{})}</div>`:'<div class="emp">＋</div>'}</div><div><b class="ln">${ENVS[env].name}</b><small>${ENVS[env].desc}</small>${c?`<b>${esc(creatureName(c.base,c.evos,-1,0))}</b>`:''}<select onclick="event.stopPropagation()" onchange="S.df.d[${i}]=this.value">${DIR_ORDER.map(k=>`<option value="${k}" ${k===u.d[i]?'selected':''}>${DIRECTIVES[k].name}（${DIR_GN[DIR_G[k]]}）</option>`).join('')}</select></div></div>`;}).join('')}</div>
  <h3>今週の6体</h3><div class="drl">${l6.map((c,i)=>{const s=teamStats(c),at=u.p.indexOf(i),b=Math.round(envBonus(s,lands[u.k])*100);return `<button class="drc ${at>=0?'used':''}" onclick="draftPut(${i})"><div class="dsv">${creatureSVG(c.base,c.evos,{})}</div><div><b>${esc(creatureName(c.base,c.evos,-1,0))}</b><small>HP${Math.round(s.hp)}　攻撃${Math.round(s.atk)}　防御${Math.round(s.def)}　速度${Math.round(s.spd)}</small><div class="chips">${chips(c.evos)}</div><small>${at>=0?`<b>${ENVS[lands[at]].name}に配置中</b>`:b?`${ENVS[lands[u.k]].name}で能力+${b}%`:''}</small></div></button>`;}).join('')}</div>
  <button class="btn" onclick="${u.bulk?'showBulk(true)':`showTeam('${u.id}')`}">やめる</button><p class="note">決定できるのは、グループごとに1日${TEAM_EDITS}回まで${u.bulk?'':`（今日あと${Math.max(0,left)}回）`}。</p></div>`);
  if(re){$('#app').classList.remove('in');window.scrollTo(0,y);}
  fixBar(`<button class="btn main" ${full&&left>0?'':'disabled'} onclick="draftSave()">${left<=0?'今日はもう変えられない':full?'この3体で決定':`あと${u.p.filter(v=>v==null).length}体選んでください`}</button>`);}
function draftPut(i){const u=S.df,j=u.p.indexOf(i);if(j===u.k)u.p[j]=null;else{if(j>=0)u.p[j]=u.p[u.k];u.p[u.k]=i;const n=u.p.indexOf(null);if(n>=0)u.k=n;}showDraft();}
function draftCode(p,d){return 'R~'+weekNow()+'~'+p.map((v,i)=>v+','+d[i]).join('~');}
function draftSave(){if(S.df.bulk){if(S.df.p.every(v=>v!=null))bulkState().d={p:S.df.p,d:S.df.d};return showBulk(true);}const u=S.df,g=groups()[u.id],e=g&&g.e[myKey()];if(!e||u.p.some(v=>v==null)||draftLeft(u.id)<=0)return showTeam(u.id);
  e.x=setSeg(e.x,draftCode(u.p,u.d));e.u=Math.max(Date.now(),(e.u||0)+1000);saveGroup(g);let o=lsGet('ea_draftd',{});if(o.d!==todayStr())o={d:todayStr(),g:{}};o.g[u.id]=(o.g[u.id]||0)+1;lsSet('ea_draftd',o);showTeam(u.id,'ドラフト戦の3体を決めた！');}
// x 欄の部品（T=チーム、D=今日の研究、R=ドラフト）。1つだけ入れ替え、ほかは残す
function segsOf(x){return [teamSeg(x),daySeg(x),draftSeg(x)].filter(Boolean);}
function setSeg(x,seg){return withTeam(x,[...segsOf(x).filter(s=>s[0]!==seg[0]),seg].join(';'));}

// ===================== 週のまとめ =====================
function wk(){let o=lsGet('ea_week',null);const w=weekNow();if(!o||o.w!==w){const pv=o&&o.r?Object.assign({},o,{prev:undefined}):null;o={w,r:0,ok:0,hd:0,td:0,top:null,g:{},prev:pv};lsSet('ea_week',o);}return o;}
function wkRun(r,win){const o=wk();o.r++;if(win){o.ok++;o.hd=Math.max(o.hd,dOf(r));const c={base:r.base,evos:r.evos.slice(),mut:r.mut,god:r.god||0,awk:!!r.awk,pers:r.pers,lim:r.lim||null},p=powerOf(buildStats(r.base,r.evos,r.mut,r.god,0,r.pers,r.awk));if(!o.top||p>o.top.p)o.top={p,c,n:creatureName(r.base,r.evos,r.mut,r.god)};}
  const t=todayState();if(t&&t.done)o.td=Math.max(o.td,t.s);lsSet('ea_week',o);}
function wkRank(g,rank,n){if(rank<0)return;const o=wk(),e=o.g[g.i]||{a:rank+1};e.n=g.n;e.b=rank+1;e.k=n;o.g[g.i]=e;lsSet('ea_week',o);}
function wkDates(w){const f=t=>{const d=new Date(t+9*36e5);return (d.getUTCMonth()+1)+'/'+d.getUTCDate();},a=RAID_EPOCH+(w-1)*7*864e5;return f(a)+'〜'+f(a+6*864e5);}
function wkFacts(o){return [['研究した回数',o.r+'回'],['最終試験に合格',o.ok+'回'],['合格した難度',o.hd?'最高 '+o.hd:'なし'],['今日の研究',o.td?'最高 '+o.td+'点':'なし']];}
function wkMove(e){return e.a>e.b?`${e.a}位から${e.b}位に上がった`:e.a<e.b?`${e.a}位から${e.b}位に下がった`:`${e.b}位のまま`;}
function showWeek(pv){const c=wk(),o=pv&&c.prev?c.prev:c,gs=Object.values(o.g||{});if(pv){c.seen=1;lsSet('ea_week',c);}
  render(`<div class="panel"><h2>${pv?'先週':'今週'}のまとめ<small class="note">　${wkDates(o.w)}</small></h2>
  ${o.top?`<div class="plate"><div class="csv">${creatureSVG(o.top.c.base,o.top.c.evos,{mut:o.top.c.mut,god:o.top.c.god,awk:o.top.c.awk,pers:o.top.c.pers,lim:o.top.c.lim})}</div><div class="plab"><b>${esc(o.top.n)}</b><small>いちばん強く育った生物　戦闘力${o.top.p}</small></div></div>`:'<p class="lead">最終試験に合格すると、ここにいちばん強い生物が載る。</p>'}
  <dl class="facts">${wkFacts(o).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}${gs.map(e=>`<div><dt>${esc(e.n)}</dt><dd>${wkMove(e)}</dd></div>`).join('')}</dl>
  ${o.r?`<div id="wkimg"></div><button class="btn main" onclick="wkImage(${pv?1:0},this)">画像にして送る</button>`:''}
  ${pv?'<button class="btn" onclick="showWeek()">今週のまとめを見る</button>':c.prev?'<button class="btn" onclick="showWeek(1)">先週のまとめを見る</button>':''}</div>`);tabBar('home');}
async function wkPNG(o){const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),F=CARD_FONT;
  g.fillStyle='#e8eef6';g.fillRect(0,0,W,H);g.fillStyle='#1d4f91';g.fillRect(0,0,W,150);g.fillStyle='#fff';g.font=`700 52px ${F}`;g.fillText('週のまとめ',60,95);g.textAlign='right';g.font=`500 34px ${F}`;g.fillText(wkDates(o.w),W-60,92);
  g.textAlign='center';let y=230;if(o.top){const c=o.top.c;g.fillStyle='#cddcef';g.fillRect(240,200,600,520);const im=await svgImg(creatureSVG(c.base,c.evos,{mut:c.mut,god:c.god,awk:c.awk,pers:c.pers,lim:c.lim}),500);g.drawImage(im,290,205,500,500);g.fillStyle='#fff';g.fillRect(240,700,600,110);g.fillStyle='#14294a';g.font=`700 46px ${F}`;g.fillText(o.top.n,W/2,752,560);g.font=`500 28px ${F}`;g.fillText('戦闘力 '+o.top.p,W/2,794);y=890;}
  const rows=[...wkFacts(o),...Object.values(o.g||{}).slice(0,2).map(e=>[e.n,wkMove(e)])];rows.forEach(([a,b],i)=>{const yy=y+i*66;g.textAlign='left';g.fillStyle='#4a5d78';g.font=`500 34px ${F}`;g.fillText(a,100,yy,380);g.textAlign='right';g.fillStyle='#14294a';g.font=`700 38px ${F}`;g.fillText(b,W-100,yy,500);g.fillStyle='#b8c7da';g.fillRect(100,yy+20,W-200,2);});
  g.textAlign='right';g.fillStyle='#4a5d78';g.font=`700 30px ${F}`;g.fillText('しんか研究所',W-60,H-40);return cv.toDataURL('image/png');}
async function wkImage(pv,btn){const c=wk(),o=pv&&c.prev?c.prev:c;btn.disabled=true;try{const u=await wkPNG(o),box=$('#wkimg');if(box)box.innerHTML=`<div class="cardimg"><img src="${u}" alt="週のまとめ"></div><p class="note">画像を長押しすると保存できる。</p>`;
    try{const f=new File([await (await fetch(u)).blob()],'shinka-week.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});}catch(e){}
  }catch(e){toast('画像を作れなかった','もう一度押してください');}btn.disabled=false;}
function weekBtn(){const o=wk();return o.prev&&!o.seen?'<button class="lk new" onclick="showWeek(1)">先週のまとめができた</button>':'<button class="lk" onclick="showWeek()">今週のまとめ</button>';}

// ===================== 最初の1回だけの案内（画面の場所を指して説明する） =====================
const GUIDE={
 select:[['.landbox','今回の戦いは、すべてこの土地で行う。土地に合う生物は少し強くなる。'],['.bcard','まず種族を1つ選ぼう。好みで選んで大丈夫。「ふるさと」の印があれば、その種族が少し有利。']],
 el:[['.cands','最初の進化で属性が決まる。気になる候補を1つタップしよう。'],['.nextopp','ここには次の相手が出る。相性が有利になる属性を選ぶと戦いやすい。']],
 tr:[['.cands','2回目からは特性を足していく。緑の文字が良いところ、赤の文字が弱点。'],['.load','強い特性ほど遺伝子負荷が重い。合計13までなので、使い道を考えよう。']],
 route:[['.rn','行き先を選ぶ。最初は「ふつうの道」がおすすめ。'],['.re','「強敵の道」は手ごわいが、勝つと次の候補がすべて突然変異になる。']],
 pre:[['.fore','相手の予告。どんな作戦で来るかが先にわかる。'],['.dirs',()=>{const d=S.run.cur.opp.dir,g=DIR_G[d]||'atk',w=Object.keys(DIR_WIN).find(k=>DIR_WIN[k]===g);return `作戦は「攻め→技→守り→攻め」の順に強い。相手は${DIR_GN[g]}なので、${DIR_GN[w]}の作戦を選ぶと有利。`;}]]};
function guideOn(){const o=lsGet('ea_guide',{});return !o.off&&(o.f||runsDone()===0);}
function guide(k){if(!GUIDE[k]||!guideOn())return;const o=lsGet('ea_guide',{});if((o.d||[]).includes(k))return;S.gt=setTimeout(()=>{if(!document.querySelector('.coach')&&document.querySelector(GUIDE[k][0][0]))guideStep(k,0);},380);}
function guideStep(k,i){document.querySelectorAll('.coach').forEach(e=>e.remove());const L=GUIDE[k];
  if(i>=L.length){const o=lsGet('ea_guide',{});o.d=[...(o.d||[]),k];if(k==='pre'){o.off=1;o.f=0;}lsSet('ea_guide',o);return;}
  const [q,t]=L[i],el=document.querySelector(q);if(!el)return guideStep(k,i+1);
  el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect(),H=innerHeight,top=Math.max(6,r.top-6),bot=Math.min(H-6,r.bottom+6),d=document.createElement('div');d.className='coach';d.setAttribute('role','dialog');
  const low=H-bot>190,hi=top>190;
  d.innerHTML=`<div class="hole" style="top:${top}px;left:${Math.max(4,r.left-6)}px;width:${Math.min(innerWidth-8,r.width+12)}px;height:${bot-top}px"></div><div class="cbox" style="${low?`top:${bot+12}px`:hi?`bottom:${H-top+12}px`:'bottom:16px'}"><p>${typeof t==='function'?t():t}</p><div class="crow"><button class="lk" onclick="guideOff()">案内を終わる</button><button class="btn main" onclick="guideStep('${k}',${i+1})">${i+1<L.length?'次へ':'わかった'}</button></div></div>`;
  document.body.appendChild(d);d.querySelector('.btn').focus({preventScroll:true});}
function guideOff(){document.querySelectorAll('.coach').forEach(e=>e.remove());lsSet('ea_guide',{off:1});}
function guideAgain(){lsSet('ea_guide',{f:1,d:[]});newRun();}
