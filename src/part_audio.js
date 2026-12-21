
// ---------- audio: BGM sequencer + character voices (all synthesized) ----------
var BGM={on:lsGet('ea_bgm',true),cur:null,want:'menu',timer:null,step:0,next:0};
var THEMES={
  // ゆったりしたテンポ＋耳に残る短いメロディ（ペンタトニックの繰り返し）
  menu:{bpm:72,steps:8,chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,67]],arp:'sine',bass:'sine',vol:.026,hat:false,
    mel:[76,null,79,null,81,79,76,null, 74,null,76,null,72,null,null,null, 72,null,74,null,76,79,76,null, 74,null,72,null,69,null,null,null]},
  battle:{bpm:92,steps:8,chords:[[57,60,64,67],[53,57,60,64],[50,53,57,60],[52,56,59,62]],arp:'triangle',bass:'sine',vol:.022,hat:true,
    mel:[69,null,72,74,null,72,69,null, 67,null,69,null,64,null,null,null, 69,null,72,74,76,null,74,72, 71,null,69,null,68,null,null,null]},
  care:{bpm:66,steps:8,chords:[[65,69,72,76],[60,64,67,71],[62,65,69,72],[58,62,65,69]],arp:'sine',bass:'sine',vol:.024,hat:false,box:true,
    mel:[81,null,null,79,77,null,76,null, 77,null,null,76,74,null,72,null, 74,null,76,null,77,null,79,null, 77,null,76,null,72,null,null,null]}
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
    if(T.box){if(i%2===0)note(c,t,mtof(ch[(i/2)%ch.length]+12),dur*3,'sine',T2.vol*.7);}
    else if(i%2===0)note(c,t,mtof(ch[(i/2)%ch.length]),dur*1.8,T.arp,T2.vol*(i%4===0?.8:.55));
    if(T.mel){const m=T.mel[s%T.mel.length];if(m!=null){note(c,t,mtof(m),dur*1.7,'triangle',T2.vol*1.05);note(c,t+0.006,mtof(m+12),dur*1.2,'sine',T2.vol*.18);}}
    if(T.hat&&i%4===2)hat(c,t,T.vol*0.4);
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
var PVOICE=[{p:560,sp:.075},{p:520,sp:.1},{p:680,sp:.055},{p:600,sp:.08},{p:720,sp:.09},{p:650,sp:.07,jump:true}];
var BVOICE={slime:40,beast:-30,shell:-60,puff:110,draco:0};
function speak(text,pers,base,delay){
  if(!SND.on)return 0;const c=audioCtx();if(!c)return 0;const V=PVOICE[pers]||PVOICE[3];const p0=V.p+(BVOICE[base]||0);
  let t=c.currentTime+(delay||0);const chars=[...String(text)].filter(ch=>!/[、。！？!?…\s「」（）・ー]/.test(ch)).slice(0,24);
  chars.forEach((ch,i)=>{const code=ch.charCodeAt(0);let semi=[0,2,4,7,9][code%5]-2;if(V.jump)semi+=(code%3)*2;const up=i===chars.length-1&&/[？?！!]/.test(text);const f=(p0+(BVOICE[base]?0:0))*Math.pow(2,semi/12)*(up?1.2:1);
    const o=c.createOscillator(),o2=c.createOscillator(),bp=c.createBiquadFilter(),g=c.createGain(),g2=c.createGain();o.type='sine';o2.type='sine';
    o.frequency.setValueAtTime(f*0.88,t);o.frequency.exponentialRampToValueAtTime(f*(up?1.3:1.12),t+V.sp*0.7);o2.frequency.setValueAtTime(f*2,t);o2.frequency.exponentialRampToValueAtTime(f*2.2,t+V.sp*0.7);
    bp.type='peaking';bp.frequency.value=f*3;bp.Q.value=1.2;bp.gain.value=6;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.22,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+V.sp*0.85);g2.gain.value=0.25;
    o.connect(bp).connect(g).connect(outNode());o2.connect(g2).connect(g);o.start(t);o2.start(t);o.stop(t+V.sp);o2.stop(t+V.sp);t+=V.sp*1.08;});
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
// なかまと話す：話題ごとのテンプレート（Bの返しは性格で変わる）
var TALKS=[
 [['A','{B}、見て見て！ 研究員さんにおやつもらったの'],['B',['おっ、いいな！ 半分こしようぜ！','わぁ〜…いいにおい〜…','え、ずるい！ いつ？ どこで？','よかったね。ちゃんとお礼は言った？','いいなぁ…わたしの分もある…？','ふーん。…それ、何味？']],['A','ふたつあるから、ひとつどうぞ！'],['B','わーい！ ……もぐもぐ。おいしいね！'],['A','えへへ、いっしょに食べるとおいしさ2倍だね']],
 [['A','ねえ{B}、きのう変な夢を見たの'],['B',['どんな夢だ？ 戦う夢か？','ん〜…ゆめ〜？ きかせて〜','はやく教えて！ 気になる！','どんな夢だったの？ 落ち着いて話してね','こわい夢じゃなかった…？','夢うらないなら得意だよ、たぶん']],['A','空を飛んでて、雲がぜーんぶわたあめだったの'],['B','それ、絶対おいしいやつだ…！'],['A','今夜もその夢の続き、見られるといいな']],
 [['A','見て！ この{ae}の力、ちょっとかっこよくない？'],['B',['かっこいい！ でもオレも負けてないぞ！','きらきらしてる〜','すごい！ ちょっと触ってもいい？','うん、よく似合ってると思うよ','すごい…近くで見てもいい？','まあまあかな。…うそ、かなりかっこいい']],['A','えへへ、研究員さんが選んでくれたんだ'],['B','じゃあ次は、ふたりでおそろいの進化しようよ！'],['A','いいね！ 約束だよ！']],
 [['A','{B}、かくれんぼしよう！ 鬼はまかせて！'],['B',['よし、絶対見つからないぞ！','じゃあ〜ここで寝てるね〜','もう隠れた！ はやく探して！','時間は何分にする？','すぐ見つけてね…ひとりはさみしいから','やっぱり鬼やりたい。だめ？']],['A','いーち、にーい……もういいかい？'],['B','……もういいよ〜！'],['A','みーつけた！ しっぽが見えてたよ'],['B','あっ、しまった！ 次はもっとうまく隠れるもん']],
 [['A','ねえ、研究員さんって、いつも何してるのかな'],['B',['きっとオレたちを強くする作戦を考えてるんだ！','おひるねじゃない〜？','いろんなところを走り回ってるよ、たぶん！','ノートにいっぱいメモしてるの、見たことあるよ','わたしたちのこと、考えてくれてるといいな','たぶん、おやつのことを考えてる']],['A','今度、こっそりのぞいてみようか'],['B','しーっ、聞こえちゃうよ！'],['A','ふふ、じゃあ今日はふたりのひみつね']],
 [['A','今日はぽかぽかだね〜'],['B',['こんな日は外で特訓だな！','ひなたぼっこ日和だね〜…すやぁ','どこか遊びに行こうよ、いますぐ！','せんたくものがよく乾きそうだね','いっしょにひなたぼっこしよ？','雨のほうが好きだけど、今日は許す']],['A','あ、見て。雲が{B}の形してる！'],['B','ほんとだ！ ……ちょっと太ってない？'],['A','気のせい気のせい！']],
 [['A','次の試験、ちょっとドキドキする…'],['B',['大丈夫だ！ オレがついてる！','なんとかなるよ〜','先に作戦決めちゃおう！ 速攻で！','相手の属性をよく見ておけば大丈夫','いっしょにがんばろうね','緊張するのは本気の証拠だよ']],['A','うん…{B}がそう言うなら、がんばれる気がする'],['B','終わったら、いっぱい遊ぼうね！'],['A','よーし、約束！']],
 [['A','ふんふふ〜ん♪'],['B',['いい歌だな！ オレも歌うぞ！','その歌、ねむくなる〜…いい意味で','なんの歌？ はやく続き！','音程、ばっちりだね','もっと聞かせて…','その歌、わたしが作ったことにしていい？']],['A','{B}もいっしょに歌おう！ せーの！'],['B','ら〜らら〜♪'],['A','ふたりだと、もっといい歌になるね']],
 [['A','じゃーん！ きれいな石を拾ったよ'],['B',['すげえ！ 光ってるな！','わぁ〜…まるいね〜','見せて見せて！ どこで拾ったの！？','きれいに磨いてあるね','きれい…','ふーん。…それ、けっこういいね']],['A','{B}にあげる。友だちのしるし！'],['B','いいの？ 大事にするね！'],['A','おそろいの石、もうひとつ探しに行こう']],
 [['A','あの…この前はごめんね'],['B',['気にするな！ もう忘れたぜ！','ん〜？ なんのことだっけ〜','もういいよ！ それより遊ぼう！','ちゃんと言えてえらいね。こっちこそごめん','…うん。わたしも、ごめんね','許してあげる。今回だけね、ふふ']],['A','よかった…！ じゃあ、仲直りのぎゅー！'],['B','ぎゅー！']],
 [['A','{B}は{bb}なんだよね。こっちは{ab}だから、ちょっとうらやましい'],['B',['でも、{ab}も強くてかっこいいぞ！','{ab}のほうがうらやましいな〜','えー！ {ab}のほうがすごいよ、絶対！','どっちにも、いいところがあるよ','{A}が{ab}でよかったと思う','ないものねだりってやつだね。よくある']],['A','そっか。ちがうから、いっしょにいると楽しいんだね'],['B','うん！ だから友だちなんだよ']],
 [['A','大きくなったら、なにになりたい？'],['B',['世界一強い生物だ！','ふかふかのおふとん〜','いますぐ大人になりたい！','みんなを守れる、神さまみたいな存在かな','ずっと、みんなといっしょにいたい','ないしょ。でも、きっとびっくりするよ']],['A','すてき！ じゃあ、ずーっと応援するね'],['B','えへへ、ありがとう。{A}もいっしょにね']]];
function chat(i){
  const a=loadSpecs(),A=a[i];if(!A||a.length<2)return;
  const others=a.filter((_,j)=>j!==i);const B=others[Math.floor(Math.random()*others.length)];
  const r=addAff(A.k,'talk');if(!r){const t=$('#talk');if(t)t.textContent='今日はもうたくさん話したよ';return;}
  addAff(B.k,'talk');const pa=persOf(A),pb=persOf(B);
  const nm=sp=>sp.custom||creatureName(sp.base,sp.evos,sp.mut,sp.god),el=sp=>(elemsOf(sp.evos).map(e=>EL_NAME[e])[0]||'ふつう'),bn=sp=>(BASES[sp.base]||{}).name||'';
  let ti=Math.floor(Math.random()*TALKS.length);if(ti===lsGet('ea_lastt',-1))ti=(ti+1)%TALKS.length;lsSet('ea_lastt',ti);
  const fill=t=>t.replace(/\{A\}/g,nm(A)).replace(/\{B\}/g,nm(B)).replace(/\{ae\}/g,el(A)).replace(/\{ab\}/g,bn(A)).replace(/\{bb\}/g,bn(B));
  const lines=TALKS[ti].map(([w,t])=>{const sp=w==='A'?A:B,p=w==='A'?pa:pb;return [sp,fill(Array.isArray(t)?t[p]:t),p];});
  render(`<div class="panel care"><h2>${esc(specName(A))}と${esc(specName(B))}のおしゃべり</h2>
  <div class="duo"><div class="csv sm" id="ca">${creatureSVG(A.base,A.evos,{mut:A.mut,god:A.god,bond:A.bond,lim:A.lim})}</div><div class="csv sm" id="cbb">${creatureSVG(B.base,B.evos,{mut:B.mut,god:B.god,bond:B.bond,lim:B.lim,cls:'flip'})}</div></div>
  <div class="convo" id="convo"></div><p class="note">性格：${PERS[pa].n} と ${PERS[pb].n}／2体とも愛着度が上がった</p>
  <button class="btn main" onclick="showCare(${i})">もどる</button></div>`);
  let delay=0;lines.forEach(([sp,txt,p],k)=>{setTimeout(()=>{const cv=$('#convo');if(!cv)return;const d=document.createElement('div');const isB=sp===B;d.className='bub '+(isB?'r':'l');d.innerHTML=`<small>${esc(nm(sp))}</small>${esc(txt)}`;cv.appendChild(d);cv.scrollTop=cv.scrollHeight;anim($(isB?'#cbb':'#ca'),'squish');speak(txt,p,sp.base);},delay);delay+=1100+[...txt].length*55;});
}
