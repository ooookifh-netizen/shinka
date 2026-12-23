
// ===================== 版の番号と、新しい版のお知らせ =====================
// build.py がこの番号を読んで version.json を作る。公開ページはそれを見て、古い版を開いている人に知らせる
const VER='3.10';
function verNum(v){const p=String(v||'').split('.');return (+p[0]||0)*1000+(+p[1]||0);}
async function checkVer(){
  if(!/(\.github\.io|^localhost)$/.test(location.hostname)||(S.verT&&Date.now()-S.verT<6e4))return;S.verT=Date.now();
  try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).v;if(verNum(v)>verNum(VER)){S.newVer=v;verBar();}}catch(e){}}
function verBar(){const t=$('.title');if(!t||!S.newVer||$('.verbar'))return;const tried=lsGet('ea_updtry','')===S.newVer;
  const d=document.createElement('button');d.className='btn verbar';d.onclick=doUpdate;d.innerHTML=`新しい版 v${esc(S.newVer)} が出ています<small>${tried?'まだ反映の途中かもしれない。数分たってからもう一度押してね':'ここを押すと更新できる（記録はそのまま残る）'}</small>`;t.prepend(d);}
function doUpdate(){lsSet('ea_updtry',S.newVer);location.replace(location.pathname+'?v='+encodeURIComponent(S.newVer)+location.hash);}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkVer();else bkRun();});

// ===================== 自動バックアップ（オンライン。引っ越し番号を知っている人だけが読める） =====================
const BK_AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789',BK_GAP=18e4; // まぎらわしい 0 O 1 I L は使わない／3分に1回まで
let BKB=false;
function bkState(){return lsGet('ea_bk',null);}
function bkFmt(id){return String(id).replace(/(.{4})(?=.)/g,'$1-');}
function bkNewId(){const a=new Uint8Array(12);crypto.getRandomValues(a);return Array.from(a,x=>BK_AL[x%BK_AL.length]).join('');}
function bkTime(t){if(!t)return 'まだ';const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;}
function bkErrText(k){return k==='rule'?'オンライン保存の準備がまだできていない（ゲームの作者が設定すると使えるようになる）':k==='big'?'記録が大きすぎて保存できなかった':'通信できなかった。電波を確かめてもう一度試してね。claude.ai版ではオンライン機能が使えないことがある';}
async function bkSend(id,code,ut){
  const t=await fbToken(),q=ut?'updateTime='+encodeURIComponent(ut):'exists=false';
  const r=await fetch(FS_URL+'/saves/'+id+'?currentDocument.'+q,{method:'PATCH',headers:{'Authorization':'Bearer '+t.id,'Content-Type':'application/json'},body:JSON.stringify(toFs({d:code,u:t.uid,t:Date.now(),v:VER}))});
  if(r.ok)return (await r.json()).updateTime||'';
  let m='';try{const j=await r.json();m=(j.error||(j[0]||{}).error||{}).status||'';}catch(e){}
  throw new Error(r.status===403?'rule':/FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND|ABORTED/.test(m)||[404,409,412].includes(r.status)?'moved':'net');}
async function bkRun(force){
  const b=bkState();if(!b||!b.on||BKB||(!force&&Date.now()-(b.t||0)<BK_GAP))return false;BKB=true;let ok=false;
  try{const code=await makeMoveCode(),h=hashStr(code);
    if(code.length>380000)throw new Error('big');
    if(!force&&b.h===h&&!b.err)ok=true;
    else{const ut=await bkSend(b.id,code,b.ut);lsSet('ea_bk',Object.assign({},b,{ut,h,t:Date.now(),err:''}));ok=true;}
  }catch(e){const k=/rule|moved|big/.test(e.message)?e.message:'net';lsSet('ea_bk',Object.assign({},b,{err:k,on:k!=='moved'}));}
  BKB=false;const el=$('#bkbox');if(el)el.outerHTML=bkBox();return ok;}
async function bkStart(btn){ // オンにする（番号を作って、すぐ1回保存する）
  if(btn){btn.disabled=true;btn.textContent='保存しています…';}
  const id=bkNewId();
  try{const code=await makeMoveCode();const ut=await bkSend(id,code,'');lsSet('ea_bk',{id,on:true,ut,h:hashStr(code),t:Date.now(),err:''});toast('自動バックアップをオンにした','引っ越し番号を控えておいてね');}
  catch(e){const k=/rule|big/.test(e.message)?e.message:'net';const old=bkState()||{};lsSet('ea_bk',Object.assign({},old,{err:k,on:false}));}
  const el=$('#bkbox');if(el)el.outerHTML=bkBox();}
function bkBox(mv){const b=bkState()||{};if(mv==null)mv=!!$('#bkn'); // mv: 引っ越しの画面の中では「引っ越し」ボタンを出さない
  if(b.id&&b.on)return `<div class="movebox ok" id="bkbox"><b>自動バックアップ：オン</b><div class="bkno">${bkFmt(b.id)}</div><small>これが<b>引っ越し番号</b>。機種変更や記録が消えたときは、この番号だけで元に戻せる。<b>スクショかメモで残し、ほかの人には見せないでね。</b><br>最後に保存：${bkTime(b.t)}${b.err?`<br><b>${bkErrText(b.err)}</b>`:''}</small>
    <div class="row"><button class="btn" onclick="copyText('しんか研究所の引っ越し番号：${bkFmt(b.id)}',this)">番号をコピー</button>${mv?'':'<button class="btn" onclick="showMove()">データの引っ越し</button>'}</div></div>`;
  const moved=b.err==='moved';
  return `<div class="movebox" id="bkbox"><b>${moved?'自動バックアップを止めた':'記録を守る'}</b><small>${moved?'この引っ越し番号は、別の端末で使われている。この端末でも続けるなら、新しい番号を作ってね。':'記録はこの端末のブラウザにしか保存されていない。自動バックアップをオンにすると、オンラインにも保存され、<b>番号だけで</b>別の端末に引っ越せる。'}${b.err&&!moved?`<br><b>${bkErrText(b.err)}</b>`:''}</small>
    <button class="btn move" onclick="bkStart(this)">${moved?'新しい番号で自動バックアップを始める':'自動バックアップをオンにする'}</button>${mv?'':'<button class="btn" onclick="showMove()">データの引っ越しをする</button>'}</div>`;}
async function bkLoad(btn){ // 番号で読み込む
  const out=$('#bkr'),id=($('#bkn').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(id.length!==12||[...id].some(c=>!BK_AL.includes(c))){out.textContent='番号は12文字（例：ABCD-EFGH-JKMN）。0・O・1・I・L は使っていないので、見まちがいがないか確かめてね。';return;}
  btn.disabled=true;out.textContent='読み込んでいます…';
  try{const t=await fbToken(),r=await fetch(FS_URL+'/saves/'+id,{headers:{'Authorization':'Bearer '+t.id}});
    if(r.status===404){out.textContent='その番号の記録が見つからない。番号を確かめてね。';btn.disabled=false;return;}
    if(!r.ok)throw new Error(r.status===403?'rule':'net');
    const j=await r.json(),o=await readMoveCode(fromFs(j).d),n=importMove(o);
    lsSet('ea_bk',{id,on:true,ut:j.updateTime||'',h:0,t:0,err:''});
    out.textContent=`読み込み完了！ 生物${n.s}体と図鑑${n.d}種を追加した。これからは、この端末で自動バックアップが続く。`;toast('引っ越し完了',`生物${n.s}体・図鑑${n.d}種を追加`);await bkRun(true);
  }catch(e){out.textContent=/rule|net/.test(e.message)?bkErrText(e.message):'記録を読み取れなかった。もう一度試してね。';}
  btn.disabled=false;}
