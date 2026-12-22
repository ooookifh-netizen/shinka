
// ===================== 研究ルート（実戦テストの前に行き先を選ぶ。HPは持ち越し） =====================
const ROUTE={heal:0.6,eh:1.2,ea:1.1,pt:15};
const RT_N={n:'ふつう',e:'強敵',r:'休息'},RT_I={n:'🟩',e:'🟥',r:'🟦'};
function rtOf(r,i){return (r.rt||{})[i];}
function hpOf(r){return r.hpr==null?1:r.hpr;}
function withHp(s,r){toolFx(s,toolOf(r));if(r&&r.hpr!=null)s.hpr=r.hpr;return s;}
function healOf(r){return dOf(r)>=4?0.4:ROUTE.heal;}
function triesOf(r){return dOf(r)>=5?2:3;}
function canRest(r){return dOf(r)<7&&!r.rested&&hpOf(r)<1;}
// 相手の強化：最終試験の上乗せ・難度・強敵をまとめて返す
function mulOf(r,boss,chal,i){let h=1,a=1;const d=dOf(r);if(boss&&!chal){h=1.1;a=1.08;if(d>=2)h+=0.15;if(d>=6)a+=0.15;}if(!boss){if(d>=3){h*=1.1;a*=1.1;}if(rtOf(r,i)==='e'){h*=ROUTE.eh;a*=ROUTE.ea;}}return {h,a};}
function hpBar(r){const p=Math.round(hpOf(r)*100);return p>=100?'':`<div class="carry"><span>残りHP ${p}%</span><div class="bar"><i style="width:${p}%"></i></div><small>減ったHPは次の戦いに持ち越す</small></div>`;}
function showRoute(){const r=S.run,U=upcoming(r),o=U.opp,A=withHp(withHome(buildStats(r.base,r.evos,r.mut,r.god,r.bond,r.pers,r.awk),r),r);saveRun('route');
  const rest=canRest(r),why=dOf(r)>=7?'難度7からは休息できない':r.rested?'休息は1回の研究で1度だけ':'HPが減っていないので休む必要がない';
  render(`${progress()}<div class="panel route"><h2>行き先を選ぶ</h2>${hpBar(r)}
  <div class="nextopp"><b>この先にいる相手（${ENVS[U.env].name}）</b><div class="no-row"><div class="dsv">${creatureSVG(o.base,o.evos,{cls:'flip',god:o.god})}</div><div><span>${esc(creatureName(o.base,o.evos,o.mut,o.god))}</span><div class="chips">${chips(o.evos)}</div></div></div>${foreBox(A,null,upStats(U),U.env,o.dir)}</div>
  <button class="btn rt rn" onclick="pickRoute('n')"><b>ふつうの道</b><small>この相手と戦う。勝つと次の候補が${dOf(r)>=9?3:4}つ</small></button>
  <button class="btn rt re" onclick="pickRoute('e')"><b>強敵の道</b><small>相手のHP+20%・攻撃+10%。勝つと<b>HP全回復</b>、${r.mut<0?'<b>次の候補がすべて突然変異</b>（効果も弱点も1.5倍）':'次の候補が1つ増える'}＋研究ポイント${ROUTE.pt}</small></button>
  <button class="btn rt rr" ${rest?'':'disabled'} onclick="pickRoute('r')"><b>休息の道</b><small>${rest?`戦わずにHPを全回復。かわりに次の候補は2つに減る`:why}</small></button>
  <p class="note">ふつうの道で勝つと、HPは最大値の${Math.round(healOf(r)*100)}%だけ回復する。</p>
  <button class="mini pauseb" onclick="pauseRun()">中断してホームへ（ここまで保存される）</button></div>`);guide('route');}
function pickRoute(k){const r=S.run;if(k==='r'&&!canRest(r))return;r.rt=Object.assign({},r.rt,{[r.step]:k});
  if(k==='r'){r.rested=true;r.restd=true;r.hpr=1;r.wonLast=false;r.lastLoss=null;r.step++;toast('ゆっくり休んだ','HPが全回復した');return nextStep();}
  showPre(false);}
function routeWin(r,res){ // 実戦テストに勝ったあとの処理（説明文を返す）
  r.hpr=rtOf(r,r.step)==='e'?1:Math.min(1,res.final[0]+healOf(r));let t=`HPは ${Math.round(r.hpr*100)}% まで回復した。`;
  if(rtOf(r,r.step)==='e'){r.eb=true;lsSet('ea_xp',xp()+ROUTE.pt);t+=`強敵に勝った！ ${r.mut<0?'次の進化候補がすべて突然変異':'次の進化候補が1つ増える'}・研究ポイント+${ROUTE.pt}。`;}
  return t;}
// 進化の候補を作る（今日の研究は、全員が同じ候補になるよう段階ごとの乱数を使い、設備や解放の差をなくす）
function drawCands(r,first){
  const td=!!r.today,rg=td?mulberry32(hashStr(r.today+'|'+r.step+'|'+(r.rrn||0))):r.rng,d9=dOf(r)>=9;
  let n=first&&r.restd?2:first?((r.wonLast&&!d9)||(r.step===0&&r.firstBonus)?4:3):r.cands.filter(c=>!c.inh&&!c.nom).length||3;
  if(first&&r.eb&&r.mut>=0)n++;
  r.cands=genCandidates(rg,r.evos,n,first?r.lastLoss:null,{wonLast:r.wonLast,lostLast:!!r.lastLoss,noLoss:!r.lostAny,streak:td?0:lsGet('ea_streak',0),env:r.boss,land:td?[]:landEvos(r.boss),room:roomOf(r),plain:td});
  if(r.mut<0){if(r.eb)r.cands.forEach(c=>{c.mut=true;});else if(first&&rg()<0.06)r.cands[Math.floor(rg()*r.cands.length)].mut=true;}
  const h=r.inh;if(h&&elemsOf(r.evos).length&&!r.evos.includes(h.id)&&loadFits(r.evos,h.id,roomOf(r))){const c=r.cands.find(c=>c.id===h.id);if(c)c.inh=true;else r.cands.push({id:h.id,res:!!findSpecial([...r.evos,h.id])&&!findSpecial(r.evos),el:0,inh:true,mut:!!(r.eb&&r.mut<0)});}
  sortCands(r);S.sel=-1;}

// ===================== 難度1〜10（合格するたびに次が開く。制限は積み重なる） =====================
const DIFFS=['制限なし','試験体のHPがさらに+15%','実戦テストの相手のHP・攻撃+10%','勝ったあとの回復が40%に減る','再挑戦が2回までに減る','試験体の攻撃がさらに+15%','休息の道を選べない','候補の引き直しが1回減る','勝っても次の候補が増えない','試験体が神格化している（全能力+8%）'];
function diffState(){const o=lsGet('ea_diff',null)||{};return {m:Math.min(10,Math.max(1,o.m||1)),sel:o.sel||1,c:o.c||0};}
function dOf(r){return !r||r.fromSpec||r.challenge||r.today?1:r.diff||1;}
function setDiff(d){const o=diffState();if(d>o.m)return;o.sel=d;lsSet('ea_diff',o);S.run.diff=d;const y=window.scrollY;showSelect();window.scrollTo(0,y);}
function diffWin(r){ // 合格したとき。開いた難度の説明を返す
  if(r.today||r.challenge)return '';const d=dOf(r),o=diffState();let t='';o.c=Math.max(o.c,d);
  if(d===o.m&&d<10){o.m=d+1;o.sel=o.m;t=`<div class="rankup">難度${o.m} が開いた！<small>新しい制限：${DIFFS[o.m-1]}</small></div>`;}
  const tn={5:'挑戦する研究者',10:'極みの研究者'}[d];if(tn){const tl=lsGet('ea_titles',[]);if(!tl.includes(tn)){tl.push(tn);lsSet('ea_titles',tl);t+=`<div class="rankup">称号「${tn}」を手に入れた！</div>`;}}
  lsSet('ea_diff',o);return t;}
function diffBox(r){if(r.today||r.challenge||(!lsGet('ea_diff',null)&&!runsDone()))return '';const o=diffState(),d=dOf(r);
  return `<div class="optbox"><b>難度 ${d}</b><small>合格すると次の難度が開く。もらえる研究ポイントは難度1ごとに+10%</small><div class="dnums">${DIFFS.map((_,i)=>`<button class="${i+1===d?'on':''} ${i+1<=o.c?'ok':''}" ${i+1<=o.m?`onclick="setDiff(${i+1})"`:'disabled'}>${i+1}</button>`).join('')}</div>
  ${d>1?`<ul>${DIFFS.slice(1,d).map(x=>`<li>${x}</li>`).join('')}</ul>`:'<small>制限なし</small>'}</div>`;}

// ===================== 継承（前に育てた子や仲間の子から、特性を1つ受け継ぐ） =====================
function inhTraits(evos){const u=unlockedEvos();return [...new Set(evos)].filter(e=>TRAITS.includes(e)||u.includes(e));}
function inhSources(){const own=loadSpecs().map(s=>({n:specName(s),c:s,k:s.k,p:specPow(s)})),fr=[],me=myKey(),seen=new Set();
  Object.values(groups()).forEach(g=>Object.values(g.e||{}).forEach(x=>{if(x.k===me||seen.has(x.k))return;const c=decodeCreature(x.c);if(!c)return;seen.add(x.k);fr.push({n:monName(x),pl:x.p,c,p:specPow(c)});}));
  const f=l=>l.filter(s=>inhTraits(s.c.evos).length).sort((a,b)=>b.p-a.p);return {own:f(own),fr:f(fr)};}
function inhBox(r){if(r.today)return '';const s=inhSources();if(!s.own.length&&!s.fr.length)return '';
  return `<div class="optbox"><b>継承</b>${r.inh?`<small>${esc(r.inh.n)}から「<b>${EVO[r.inh.id].name}</b>」を受け継ぐ。第2進化から、選ぶまで毎回候補に並ぶ</small>`:'<small>前に育てた子や仲間の子から、特性を1つ受け継げる</small>'}<div class="row"><button class="mini" onclick="showInherit()">${r.inh?'選び直す':'受け継ぐ特性を選ぶ'}</button>${r.inh?'<button class="mini" onclick="S.run.inh=null;showSelect()">やめる</button>':''}</div></div>`;}
function showInherit(){const s=inhSources();S.inhL=[...s.own,...s.fr];
  const row=(x,i)=>`<div class="inhr"><div class="dsv">${creatureSVG(x.c.base,x.c.evos,{mut:x.c.mut,god:x.c.god,awk:x.c.awk,skin:x.c.skin,pers:x.c.pers})}</div><div><b>${esc(x.n)}</b><small>${x.pl?esc(x.pl)+'の生物・':''}戦闘力${x.p}</small><div class="inht">${inhTraits(x.c.evos).map(e=>`<button class="mini" style="border-color:${TAGS[EVO[e].tag].c}" onclick="pickInherit(${i},'${e}')">${EVO[e].name}</button>`).join('')}</div></div></div>`;
  render(`<div class="panel hpad"><h2>受け継ぐ特性を選ぶ</h2><p class="note">選んだ特性は、第2進化から毎回の候補に加わる（1度選ぶまで）。元の子の能力は減らない。</p>
  ${s.fr.length?`<h3>仲間の生物</h3>${s.fr.map((x,i)=>row(x,s.own.length+i)).join('')}`:''}${s.own.length?`<h3>自分の生物</h3>${s.own.map(row).join('')}`:''}</div>`);
  fixBar('<button class="btn main" onclick="showSelect()">受け継がずに戻る</button>');}
function pickInherit(i,e){const x=S.inhL[i];S.run.inh={id:e,n:(x.pl?x.pl+'の':'')+x.n,k:x.k||null};showSelect();}

// ===================== 今日の研究（全員が同じ土地・候補・相手。1日1回。順位はグループ画面に並ぶ） =====================
// 結果は出場の記録の x 欄に「D~日付~点~生物のコード~道筋」で入れる（ルールは変えずに済む。古い版は読み飛ばす）
function todayState(){const o=lsGet('ea_today',null);return o&&o.d===todayStr()?o:null;}
function todayEnv(d){return ENV5[Math.floor(mulberry32(hashStr('today'+d))()*5)];}
function todayRun(){const o=savedRun();return o&&o.today===todayStr()?o:null;}
function todayRoute(r){return [2,4].map(i=>rtOf(r,i)||'').join('');}
function todayScore(r,win,res){const rt=todayRoute(r),e=[2,4].filter(i=>rtOf(r,i)==='e'&&(r.step>i)).length,wins=r.log.filter(x=>x.win&&!x.boss).length,ls=r.log.filter(x=>!x.win&&!x.boss).length;
  const boss=STEPS[r.step]==='boss';return {s:Math.max(0,(win?1000+Math.round(res.final[0]*500):wins*150+(boss?200+Math.round((1-res.final[1])*300):0))+e*100-ls*50),e,ls,rt};}
function todayEnd(r,win,res){if(!r.today)return '';const q=todayScore(r,win,res),o={d:r.today,s:q.s,w:win?1:0,hp:Math.round(res.final[0]*100),rt:q.rt,ls:q.ls,done:1,c:encodeCreature({base:r.base,evos:r.evos,mut:r.mut,god:r.god,awk:r.awk,pers:r.pers,env:r.boss,dir:r.cur.dir})};
  lsSet('ea_today',o);if(r.today===todayStr())Object.values(groups()).forEach(g=>{if(g.o&&dayPut(g)){saveGroup(g);syncOnline(g.i).catch(()=>{});}});
  return `<div class="todayres"><small>今日の研究 ${r.today.slice(4,6)}/${r.today.slice(6)}</small><b>${q.s}点</b><small>${win?`合格1000＋残りHP${Math.round(res.final[0]*500)}`:'合格できなかったぶん、進んだところまでの点'}${q.e?`＋強敵${q.e*100}`:''}${q.ls?`−負け${q.ls}回ぶん${q.ls*50}`:''}</small></div>`;}
function daySeg(x){return String(x||'').split(';').find(s=>/^D~/.test(s)&&s.split('~').length===5)||'';}
function dayOf(x){const p=daySeg(x).split('~');if(p.length!==5||p[1]!==todayStr())return null;const c=decodeCreature(p[3]);return c?{s:Math.max(0,Math.min(1700,+p[2]||0)),c,rt:p[4].replace(/[^ner]/g,''),w:/w/.test(p[4])}:null;}
function dayPut(g){const o=todayState(),e=g.e[myKey()];if(!o||!o.done||!e||e.s!==seasonNow())return false;const seg=['D',o.d,o.s,o.c,(o.w?'w':'')+o.rt].join('~');if(daySeg(e.x)===seg)return false;
  e.x=setSeg(e.x,seg);e.u=Math.max(Date.now(),(e.u||0)+1000);return true;}
function todayTags(w,rt){return [...rt].map(k=>`<i class="rti ${k}">${RT_N[k]}</i>`).join('')+`<i class="rti ${w?'w':'l'}">${w?'合格':'不合格'}</i>`;}
function todayIcons(w,rt){return [...rt].map(k=>RT_I[k]).join('')+(w?'🏅':'💥');}
function todayTable(ms){const me=myKey(),dn=(todayState()||{}).done,L=ms.map(x=>({x,t:dayOf(x.x)})).filter(e=>e.t).sort((a,b)=>b.t.s-a.t.s);let no=0;
  return L.map((e,i)=>{if(!i||L[i-1].t.s!==e.t.s)no=i+1;return `<div class="trk ${e.x.key===me?'me':''}"><span class="no n${no}">${no}</span><div><b>${esc(e.x.player)}</b><small>${todayTags(e.t.w,e.t.rt)}</small><small>${dn?`${BASES[e.t.c.base].name}：${e.t.c.evos.map(id=>TAGS[EVO[id].tag].n).join('→')}`:'選び方は、自分が挑んだあとに見える'}</small></div><span class="wl">${e.t.s}点</span></div>`;}).join('');}
function todayBtn(main){const o=todayState(),sv=todayRun();return o&&o.done?`<button class="btn" onclick="copyToday(this)">結果をコピーして送る（選び方は伏せたまま）</button>`:sv?`<button class="btn main" onclick="resumeRun()">今日の研究のつづきから</button>`:o?'<p class="note">今日の研究は途中でやめた。また明日挑もう。</p>':`<button class="btn ${main?'main':''}" onclick="newRun('daily')">今日の研究に挑む（1日1回）</button>`;}
function todayBlock(g,ms,mine){if(!g.o)return '';const t=todayTable(ms);
  return `<section class="gsec"><h2>今日の研究</h2><p class="note">全員が同じ土地・同じ候補・同じ相手に1日1回だけ挑む。今日の土地：<b style="color:${ENVS[todayEnv(todayStr())].c}">${ENVS[todayEnv(todayStr())].name}</b></p>${t||'<p class="note">今日はまだ誰も挑んでいない。</p>'}${mine?'':'<p class="note">出場する生物を選ぶと、自分の結果もここに並ぶ。</p>'}${todayBtn(false)}</section>`;}
function showToday(synced){const o=todayState(),d=todayStr(),env=todayEnv(d),gs=Object.values(groups()).filter(g=>g.o);
  render(`<div class="panel" id="todaypanel"><h2>今日の研究 ${d.slice(4,6)}/${d.slice(6)}</h2>${banner(env,{h:150})}<p class="env-note" style="--c:${ENVS[env].c}">今日の土地：<b>${ENVS[env].name}</b>　${ENVS[env].desc}</p>
  ${o&&o.done?`<div class="todayres"><small>あなたの結果 ${todayTags(o.w,o.rt)}</small><b>${o.s}点</b><small>${o.w?`合格・残りHP${o.hp}%`:'不合格'}</small></div>`:''}${todayBtn(true)}
  <ul class="rules"><li>全員が<b>同じ土地・同じ相手</b>。候補も、同じ選び方をすれば同じものが並ぶ</li><li>種族を選んだ時点で、その日の1回を使う（途中で閉じても続きからできる）</li><li>設備・継承・難度・解放した進化は使えない。引き直しは2回、特性の指名は1回</li><li>点数：合格1000＋残りHP（最大500）＋強敵に勝つと100ずつ−負けるたび50。不合格でも進んだぶんの点が入る</li></ul>
  ${gs.map(g=>`<h3>${esc(g.n)}の順位</h3>${todayTable(members(g))||'<p class="note">まだ誰も挑んでいない。</p>'}`).join('')||'<p class="note">オンラインのグループに参加すると、仲間との順位が自動で並ぶ。</p>'}
  <button class="btn" onclick="showTitle()">ホームへ</button></div>`);tabBar('home');
  if(!synced&&gs.length)Promise.all(gs.map(g=>{if(dayPut(g))saveGroup(g);return syncOnline(g.i).catch(()=>{});})).then(()=>{if($('#todaypanel'))showToday(true);});}
function copyToday(btn){const o=todayState();if(!o)return;copyText(`しんか研究所 今日の研究 ${o.d.slice(4,6)}/${o.d.slice(6)}\n${o.w?'合格':'不合格'} ${o.s}点　${todayIcons(o.w,o.rt)}\n（🟩ふつう 🟥強敵 🟦休息）\n${PAGE_URL}`,btn);}

// ===================== 下部のタブ =====================
const TABS=[['home','<path d="M4 11.5 12 4l8 7.5M6 10v10h12V10M10 20v-6h4v6"/>','ホーム','showTitle()'],['story','<path d="M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.600 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>','ストーリー','showStory()'],['team','<path d="M4 4l11 11M4 4v4M4 4h4M20 4 9 15M20 4v4M20 4h-4M13 17l4-4M11 17l-4-4M16 16l4 4M8 16l-4 4"/>','対戦','showTeamMenu()'],['zukan','<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 14M4 21c2-5 5-8 9-10"/>','図鑑',"showZukan('mine')"],['lab','<path d="M9 3h6M10 3v6L4.500 19a1.500 1.500 0 0 0 1.300 2h12.400a1.500 1.500 0 0 0 1.300-2L14 9V3M7.500 15h9"/>','研究所','showLab()']];
function tabBar(cur){document.querySelectorAll('body>.tabbar').forEach(e=>e.remove());const n=collReady().length+reqReady().length,d=document.createElement('nav');d.className='tabbar';
  d.innerHTML=`<div>${TABS.map(([k,ic,t,f])=>`<button class="${k===cur?'on':''}" onclick="S.pick=null;${f}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg></i>${t}${k==='lab'&&n?`<em>${n}</em>`:''}</button>`).join('')}</div>`;document.body.appendChild(d);document.body.classList.add('hastab');}
