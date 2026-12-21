
// ---------- audio: BGM sequencer + character voices (all synthesized) ----------
var BGM={on:lsGet('ea_bgm',true),cur:null,want:'menu',timer:null,step:0,next:0};
var THEMES={
  menu:{bpm:84,steps:8,chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]],arp:'sine',bass:'sine',vol:.028,hat:false},
  battle:{bpm:108,steps:8,chords:[[57,60,64,67],[53,57,60,64],[48,52,55,59],[55,59,62,65]],arp:'triangle',bass:'sine',vol:.022,hat:false},
  care:{bpm:96,steps:8,chords:[[65,69,72],[60,64,67],[62,65,69],[58,62,65]],arp:'sine',bass:'sine',vol:.025,hat:false,box:true}
};
function mtof(n){return 440*Math.pow(2,(n-69)/12);}
function outNode(){const c=SND.ctx;if(!SND.master){const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2800;const cp=c.createDynamicsCompressor();const g=c.createGain();g.gain.value=0.8;g.connect(lp).connect(cp).connect(c.destination);SND.master=g;}return SND.master;}
function audioCtx(){try{SND.ctx=SND.ctx||new (window.AudioContext||window.webkitAudioContext)();if(SND.ctx.state==='suspended')SND.ctx.resume();return SND.ctx;}catch(e){return null;}}
function note(c,t,f,d,type,v){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g).connect(outNode());o.start(t);o.stop(t+d+0.02);}
function hat(c,t,v){const b=c.createBuffer(1,c.sampleRate*0.04,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();f.type='highpass';f.frequency.value=7000;g.gain.value=v;s.buffer=b;s.connect(f).connect(g).connect(c.destination);s.start(t);}
function bgmTick(){
  const c=SND.ctx;if(!c||!BGM.on||!BGM.cur)return;const T=THEMES[BGM.cur];const dur=60/T.bpm/(T.steps/4);
  while(BGM.next<c.currentTime+0.25){
    const s=BGM.step,bar=Math.floor(s/T.steps)%4,i=s%T.steps,ch=T.chords[bar],t=BGM.next;
    const dk=(BGM.duck&&t<BGM.duck)?0.25:1;const T2=Object.assign({},T,{vol:T.vol*dk});
    if(i%(T.steps/2)===0)note(c,t,mtof(ch[0]-24),dur*(T.steps/2)*0.9,T.bass,T2.vol*1.2);
    if(T.box){if(i%2===0)note(c,t,mtof(ch[(i/2)%ch.length]+12),dur*3,'sine',T2.vol);}
    else note(c,t,mtof(ch[i%ch.length]+(i>=T.steps/2?12:0)),dur*0.9,T.arp,T2.vol*(i%4===0?1:.7));
    if(T.hat&&i%2===1)hat(c,t,T.vol*0.6);
    if(i===0&&!T.hat)ch.forEach(n=>note(c,t,mtof(n),dur*T.steps*0.95,'sine',T2.vol*0.25));
    BGM.step++;BGM.next+=dur;
  }
}
function setBGM(name){BGM.want=name;if(!BGM.on||!SND.ctx||SND.ctx.state!=='running')return;const c=SND.ctx;
  if(BGM.cur!==name){BGM.cur=name;BGM.step=0;BGM.next=c.currentTime+0.1;}
  if(!BGM.timer)BGM.timer=setInterval(bgmTick,90);}
function toggleBGM(btn){BGM.on=!BGM.on;lsSet('ea_bgm',BGM.on);if(BGM.on){audioCtx();BGM.cur=null;setTimeout(()=>setBGM(BGM.want),50);}else{BGM.cur=null;}if(btn)btn.textContent='BGM：'+(BGM.on?'オン':'オフ');}
// browsers only allow audio after a tap: start the wanted theme on the first one
addEventListener('pointerdown',()=>{const c=audioCtx();if(c&&c.resume)c.resume().then(()=>{if(BGM.on&&!BGM.cur)setBGM(BGM.want);}).catch(()=>{});},{passive:true});

// character voice: short blips whose pitch, speed and timbre follow personality and species
var PVOICE=[{p:300,sp:.075,w:'triangle'},{p:260,sp:.11,w:'sine'},{p:420,sp:.05,w:'triangle'},{p:340,sp:.08,w:'sine'},{p:500,sp:.09,w:'sine'},{p:450,sp:.07,w:'triangle',jump:true}];
var BVOICE={slime:30,beast:-40,shell:-70,puff:90,draco:0};
function speak(text,pers,base,delay){
  if(!SND.on)return 0;const c=audioCtx();if(!c)return 0;const V=PVOICE[pers]||PVOICE[3];const p0=V.p+(BVOICE[base]||0);
  let t=c.currentTime+(delay||0);const chars=[...String(text)].filter(ch=>!/[、。！？!?…\s「」（）・ー]/.test(ch)).slice(0,24);
  chars.forEach((ch,i)=>{const code=ch.charCodeAt(0);let semi=(code%7)-2;if(V.jump)semi+=(code%3)*3;const f=p0*Math.pow(2,semi/12)*(i===chars.length-1&&/[？?]/.test(text)?1.25:1);
    const o=c.createOscillator(),bp=c.createBiquadFilter(),g=c.createGain();o.type=V.w;o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*1.08,t+V.sp*0.8);
    bp.type='peaking';bp.frequency.value=f*2.5;bp.Q.value=1;bp.gain.value=8;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.32,t+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+V.sp*0.9);
    o.connect(bp).connect(g).connect(outNode());o.start(t);o.stop(t+V.sp);t+=V.sp*1.05;});
  const len=chars.length*V.sp*1.05;BGM.duck=c.currentTime+len+0.3;return len;
}

// personality dialogue
var LINES={
 hello:[['よっ！今日も鍛えようぜ！','来たな！待ってたぞ！'],['ふわぁ…あ、来てくれたんだ〜','ん〜？おはよ〜'],['おそい！ずっと待ってた！','来た来た！なにする？なにする？'],['おかえり。準備はできてるよ','今日もよろしくね'],['…来てくれた！うれしい','ひとりで待ってたの…'],['あれ、来たの？ふーん','今日は気分がいい日かも']],
 pet:[['へへっ、悪くないな','もっと強くなでてもいいぞ！'],['きもちいい〜…ねむくなる','ふにゃ〜'],['もっと！もっと！','はやくはやく、次も！'],['ありがとう、落ち着く','うん、ちょうどいい'],['ずっとなでてて…','はなれないでね'],['くすぐったいってば','ふふっ、気まぐれでなでた？']],
 food:[['うまい！力がみなぎる！','おかわりだ！'],['ゆっくり味わうね〜','もぐ…もぐ…しあわせ'],['いただきます！ごちそうさま！','はやっ、もう食べちゃった'],['栄養バランスもばっちりだね','ちゃんと残さず食べたよ'],['いっしょに食べるとおいしい','ひとりで食べるよりずっといい'],['今日はこれが食べたかったの','…まあまあかな、うそ、おいしい']],
 play:[['勝負だ！負けないぞ！','いい運動になった！'],['のんびり遊ぶの好き〜','ちょっと休憩しよ〜'],['もう一回！いますぐ！','はやく次の遊び！'],['楽しかった。また遊ぼう','ルールはちゃんと守ったよ'],['いっしょだと楽しい！','もう少しだけ…いい？'],['今日はこっちの遊びがいい','飽きた！…うそ、もう一回']],
 talkA:[['おい、今度いっしょに特訓しないか？','最近どうだ、強くなったか？'],['ねえねえ、ひなたぼっこしない？','いい天気だね〜'],['ねえ聞いて！さっきすごいことが！','ちょっと競争しよ！'],['最近ちゃんと休めてる？','次の試験、作戦考えた？'],['…いっしょにいてもいい？','わたしのこと、忘れてない？'],['ねえ、どっちの進化がかっこいいと思う？','なんか面白いことない？']],
 talkB:[['いいぜ、受けて立つ！','当然だ、見てろよ！'],['うん〜いいよ〜','ゆっくりでいいならね〜'],['えっなになに！？','いいよ、よーいどん！'],['うん、大丈夫だよ','もちろん、準備はしてある'],['うん…うれしい','もちろん、ずっといっしょ'],['うーん、気分次第かな','ふふ、ないしょ']],
 talkC:[['よし、決まりだな！','ははっ、楽しみだ！'],['じゃあ、おやつも持っていこ〜','ふわぁ…なんだか眠くなってきた'],['よーし、行こう行こう！','決まり！いまから！'],['じゃあ、明日の予定に入れておくね','ありがとう、心強いよ'],['えへへ、よかった','ずっと友だちでいてね'],['…まあ、付き合ってあげる','やっぱりやめた、うそ、行く']]
};
function pline(kind,pers){const L=(LINES[kind]||[])[pers!=null?pers:3]||['…'];return L[Math.floor(Math.random()*L.length)];}
function persOf(sp){return sp.pers!=null&&PERS[sp.pers]?sp.pers:hashStr(sp.k||'x')%PERS.length;}
function chat(i){
  const a=loadSpecs(),A=a[i];if(!A||a.length<2)return;
  const others=a.filter((_,j)=>j!==i);const B=others[Math.floor(Math.random()*others.length)];
  const r=addAff(A.k,'talk');if(!r){const t=$('#talk');if(t)t.textContent='今日はもうたくさん話したよ';return;}
  addAff(B.k,'talk');const pa=persOf(A),pb=persOf(B);
  const lines=[[A,pline('talkA',pa),pa],[B,pline('talkB',pb),pb],[A,pline('talkC',pa),pa]];
  render(`<div class="panel care"><h2>${esc(specName(A))}と${esc(specName(B))}のおしゃべり</h2>
  <div class="duo"><div class="csv sm" id="ca">${creatureSVG(A.base,A.evos,{mut:A.mut,god:A.god,bond:A.bond,lim:A.lim})}</div><div class="csv sm" id="cbb">${creatureSVG(B.base,B.evos,{mut:B.mut,god:B.god,bond:B.bond,lim:B.lim,cls:'flip'})}</div></div>
  <div class="convo" id="convo"></div><p class="note">性格：${PERS[pa].n} と ${PERS[pb].n}／2体とも愛着度が上がった</p>
  <button class="btn main" onclick="showCare(${i})">もどる</button></div>`);
  let delay=0;lines.forEach(([sp,txt,p],k)=>{setTimeout(()=>{const cv=$('#convo');if(!cv)return;const d=document.createElement('div');d.className='bub '+(k%2?'r':'l');d.textContent=specName(sp)+'「'+txt+'」';cv.appendChild(d);anim($(k%2?'#cbb':'#ca'),'squish');speak(txt,p,sp.base);},delay);delay+=1400+[...txt].length*60;});
}
