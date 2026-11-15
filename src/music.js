// ===================== Musik (eigene Kompositionen, live erzeugt) =====================
const M_NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const mN=s=>{const r=/^([A-G])(#|b)?(-?\d)$/.exec(s);return 12*(+r[3]+1)+M_NOTE[r[1]]+(r[2]==='#'?1:r[2]==='b'?-1:0)};
const mHz=n=>440*Math.pow(2,(n-69)/12);
const mCh=s=>s.split(' ').map(mN);
function mrng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}


let MU={mode:'normal',cur:null,timer:null,nextT:0,stepI:0,loopI:0,endT:0,fadeG:null,pauseTO:null,last:null,ready:false,out:null,bus:null};
let pulse12,pulse25,mDelay,mFb,mWet;
function muInit(){if(MU.out||!AC)return;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;MU.out=AC.createGain();MU.out.gain.value=musicVol();MU.out.connect(AC.destination);lp.connect(MU.out);MU.lp=lp;
  mDelay=AC.createDelay(2);mFb=AC.createGain();mWet=AC.createGain();mDelay.connect(mFb);mFb.connect(mDelay);mDelay.connect(mWet);mWet.connect(lp);
  const pw=duty=>{const n=32,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)im[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*duty);return AC.createPeriodicWave(re,im)};pulse12=pw(.125);pulse25=pw(.25)}
const musicVol=()=>(S.musicVol==null?.6:S.musicVol)*.85;
function mVoice(type,note,t,dur,vol,send){const g=AC.createGain(),f=mHz(note);let o=[],a=.01,rel=.25,sus=.6;
  const add=(wave,fr,detune)=>{const x=AC.createOscillator();if(typeof wave==='string')x.type=wave;else x.setPeriodicWave(wave);x.frequency.value=fr;if(detune)x.detune.value=detune;x.connect(g);o.push(x);return x};
  if(type==='tri'){add('triangle',f);a=.015;sus=.75;rel=.3}
  else if(type==='p12'){add(pulse12,f);a=.005;sus=.35;rel=.12}
  else if(type==='p25'){add(pulse25,f);a=.01;sus=.5;rel=.2}
  else if(type==='bass'){add('triangle',f);a=.02;sus=.85;rel=.25}
  else if(type==='bell'){add('sine',f);const h=AC.createGain();h.gain.value=.25;const x=AC.createOscillator();x.frequency.value=f*2.76;x.connect(h);h.connect(g);o.push(x);a=.004;sus=.0;rel=1.6;dur=Math.max(dur,.05)}
  else if(type==='pad'){add('triangle',f,-6);add('triangle',f,6);a=.9;sus=1;rel=1.6}
  else if(type==='rhodes'){add('sine',f);const h=AC.createGain();h.gain.value=.18;const x=AC.createOscillator();x.frequency.value=f*2;x.connect(h);h.connect(g);o.push(x);
    const tr=AC.createOscillator(),tg=AC.createGain();tr.frequency.value=4.5;tg.gain.value=vol*.22;tr.connect(tg);tg.connect(g.gain);o.push(tr);a=.008;sus=.35;rel=.9}
  else if(type==='whistle'){const x=add('sine',f);const lf=AC.createOscillator(),lg=AC.createGain();lf.frequency.value=5.2;lg.gain.value=f*.007;lf.connect(lg);lg.connect(x.frequency);o.push(lf);a=.18;sus=.85;rel=.5}
  else if(type==='box'){add('sine',f);const h=AC.createGain();h.gain.value=.12;const x=AC.createOscillator();x.frequency.value=f*4;x.connect(h);h.connect(g);o.push(x);a=.003;sus=0;rel=1.1}
  const peak=vol;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);
  if(type==='bell'||type==='box'){g.gain.exponentialRampToValueAtTime(.0008,t+a+rel)}
  else{g.gain.setTargetAtTime(peak*sus,t+a,.12);g.gain.setValueAtTime(peak*sus,t+Math.max(a,dur));g.gain.linearRampToValueAtTime(0,t+Math.max(a,dur)+rel)}
  g.connect(MU.bus);if(send){const s=AC.createGain();s.gain.value=send;g.connect(s);s.connect(mDelay)}
  const end=t+Math.max(a,dur)+rel+(type==='bell'||type==='box'?.1:.05);o.forEach(x=>{x.start(t);x.stop(end)})}
function mHat(t,vol){const len=.04,b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);let s=1;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=(s/2147483647*2-1)*(1-i/d.length)}
  const src=AC.createBufferSource(),g=AC.createGain(),hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=7000;src.buffer=b;g.gain.value=vol;src.connect(hp);hp.connect(g);g.connect(MU.bus);src.start(t)}

function mWind(t,dur,vol){const len=2,b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/2147483647*2-1}
  const src=AC.createBufferSource();src.buffer=b;src.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.4;bp.frequency.setValueAtTime(500,t);bp.frequency.linearRampToValueAtTime(1400,t+dur*.5);bp.frequency.linearRampToValueAtTime(600,t+dur);
  const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+dur*.45);g.gain.linearRampToValueAtTime(0,t+dur);src.connect(bp);bp.connect(g);g.connect(MU.bus);src.start(t);src.stop(t+dur+.1)}
const mL=(arr,spb=8)=>{const o={};arr.forEach(([b,s,n,d])=>{(o[b*spb+s]=o[b*spb+s]||[]).push([mN(n),d])});return o};
const MTRACKS=[
 {id:'chip',title:'Sanftes 8-Bit',desc:'Klassischer Chiptune-Klang, aber langsam und weich: Dreieck-Melodie, leise Pulswelle, keine Trommeln.',tag:'8-Bit · C-Dur · 72 bpm',bpm:72,echo:[.36,.28,.22],
  chords:[mCh('C3 E3 G3 B3'),mCh('A2 C3 E3 G3'),mCh('F2 A2 C3 E3'),mCh('G2 B2 D3 E3'),mCh('E2 G2 B2 D3'),mCh('A2 C3 E3 G3'),mCh('D3 F3 A3 C4'),mCh('G2 C3 D3 G3')],
  lead:mL([[0,0,'E5',2],[0,2,'G5',2],[0,4,'B5',3],[0,7,'A5',1],[1,0,'G5',3],[1,3,'E5',1],[1,4,'C5',4],[2,0,'A5',2],[2,2,'C6',2],[2,4,'E6',2],[2,6,'D6',2],[3,0,'B5',3],[3,3,'A5',1],[3,4,'G5',4],
    [4,0,'G5',2],[4,2,'B5',2],[4,4,'D6',3],[4,7,'C6',1],[5,0,'B5',2],[5,2,'A5',2],[5,4,'E5',4],[6,0,'F5',2],[6,2,'A5',2],[6,4,'C6',2],[6,6,'B5',2],[7,0,'G5',2],[7,2,'A5',2],[7,4,'D5',4]]),
  step(b,s,t,e,loop){const C=this.chords[b];if(s===0||s===4)mVoice('bass',C[0]-12,t,e*3.6,.22);
    mVoice('p12',C[[0,1,2,3,2,1,2,3][s]]+12,t,e*.8,.045,.3);
    if(loop%2===0)(this.lead[b*8+s]||[]).forEach(([n,d])=>mVoice('tri',n,t,e*d*.95,.13,.35));
    else if(s===0)mVoice('tri',C[3]+24,t,e*6,.06,.5);
    if(s%2===1)mHat(t,.012)}},
 {id:'crystal',title:'Kristallklang',desc:'Weiche Flächen und gläserne Glöckchen mit Echo – wie Licht, das durchs Eis fällt. Am ruhigsten.',tag:'Ambient · F-Lydisch · 64 bpm',bpm:64,echo:[.47,.42,.35],
  chords:[mCh('F2 A3 C4 E4'),mCh('E2 G3 C4 B3'),mCh('D2 A3 C4 F4'),mCh('Bb1 F3 A3 D4'),mCh('F2 A3 C4 E4'),mCh('C2 G3 B3 E4'),mCh('A1 G3 C4 E4'),mCh('Bb1 F3 C4 D4')],
  step(b,s,t,e,loop){const C=this.chords[b];if(s===0){C.slice(1).forEach(n=>mVoice('pad',n,t,e*7.5,.035,.25));mVoice('bass',C[0],t,e*7,.13)}
    const R=mrng(b*31+s*7+loop*101);const scale=[65,67,69,71,72,74,76,77,79,81,84];
    if((s===0||s===3||s===5||(s===6&&R()<.5))&&R()<.85){const n=scale[Math.floor(R()*scale.length)];mVoice('bell',n,t,e,.09,.55)}}},
 {id:'snow',title:'Schneefall',desc:'Die Mischung aus beidem: 8-Bit-Melodie über einer warmen Fläche, leicht verträumt. Mein Favorit fürs Spiel.',tag:'8-Bit + Fläche · G-Dur · 80 bpm',bpm:80,echo:[.375,.33,.28],
  chords:[mCh('G2 B3 D4 F#4'),mCh('E2 G3 B3 D4'),mCh('C3 E3 G3 B3'),mCh('D3 F#3 A3 C4'),mCh('B1 D3 F#3 A3'),mCh('E2 G3 B3 D4'),mCh('A2 C#4 E4 G4'),mCh('D3 G3 A3 C4')],
  lead:mL([[0,0,'D5',2],[0,2,'B4',1],[0,3,'D5',1],[0,4,'F#5',4],[1,0,'E5',3],[1,3,'D5',1],[1,4,'B4',4],[2,0,'C5',2],[2,2,'E5',2],[2,4,'G5',3],[2,7,'F#5',1],[3,0,'A5',6],
    [4,0,'F#5',2],[4,2,'D5',1],[4,3,'F#5',1],[4,4,'A5',4],[5,0,'G5',3],[5,3,'F#5',1],[5,4,'E5',4],[6,0,'C#5',2],[6,2,'E5',2],[6,4,'A5',2],[6,6,'G5',2],[7,0,'F#5',4],[7,4,'D5',4]]),
  step(b,s,t,e,loop){const C=this.chords[b];if(s===0){C.slice(1).forEach(n=>mVoice('pad',n,t,e*7.5,.022,.2));mVoice('bass',C[0],t,e*3.5,.18)}if(s===4)mVoice('bass',C[0]+(b%2?7:12),t,e*3.5,.13);
    if(s%2===0)mVoice('p25',C[[1,2,3,2][s/2]]+12,t,e*.9,.03,.35);
    if(loop%2===0)(this.lead[b*8+s]||[]).forEach(([n,d])=>mVoice('tri',n,t,e*d*.95,.12,.4));
    else{const R=mrng(b*13+s*3+loop);if((s===0||s===5)&&R()<.7)mVoice('bell',C[1+Math.floor(R()*3)]+24,t,e,.05,.5)}}},
 {id:'secret',secret:true,title:'Amethyst (Geheimwelt)',desc:'Für die violetten Geheimlevel: geheimnisvoll, schwebend, ein bisschen magisch – Moll mit hellen Glöckchen und langem Echo.',tag:'Geheim · D-Dorisch · 60 bpm',bpm:60,echo:[.75,.5,.42],
  chords:[mCh('D2 A3 E4 F4'),mCh('Bb1 D4 F4 A4'),mCh('G1 Bb3 D4 E4'),mCh('A1 D4 E4 G4'),mCh('D2 A3 C4 F4'),mCh('C2 E4 G4 B4'),mCh('Bb1 D4 E4 A4'),mCh('A1 C#4 E4 G4')],
  step(b,s,t,e,loop){const C=this.chords[b];if(s===0){C.slice(1).forEach(n=>mVoice('pad',n,t,e*7.8,.03,.3));mVoice('bass',C[0],t,e*7.5,.16);mVoice('bass',C[0]+7,t,e*7.5,.05)}
    const arp=[1,2,3,2+12-12,3,1,2,3];if(s%1===0)mVoice('p12',C[arp[s]]+12+(s>=4?12:0),t,e*.5,.026,.6);
    const R=mrng(b*17+loop*53+s);if((s===2||s===6)&&R()<.6){const sc=[74,76,77,79,81,83,84,86];mVoice('bell',sc[Math.floor(R()*sc.length)],t,e,.07,.7)}}},
 {id:'polar',title:'Polarnacht',desc:'Weiches E-Piano mit leichtem Beben, warme Moll-Akkorde – wie ein ruhiger Abend in einer Hütte im Schnee.',tag:'E-Piano · A-Moll · 66 bpm',bpm:66,echo:[.45,.3,.25],
  chords:[mCh('A2 G3 C4 E4 B4'),mCh('F2 E3 A3 C4'),mCh('C3 D4 E4 G4'),mCh('G2 B3 D4 E4'),mCh('D2 C4 E4 F4'),mCh('A2 G3 C4 E4'),mCh('Bb1 A3 D4 F4'),mCh('E2 D4 E4 A4')],
  lead:mL([[0,0,'E5',3],[0,3,'C5',1],[0,4,'D5',2],[0,6,'E5',2],[1,0,'C5',4],[1,4,'A4',4],[2,0,'G4',2],[2,2,'E5',2],[2,4,'D5',3],[2,7,'C5',1],[3,0,'D5',6],
    [4,0,'F5',3],[4,3,'E5',1],[4,4,'D5',2],[4,6,'C5',2],[5,0,'E5',4],[5,4,'C5',2],[5,6,'A4',2],[6,0,'D5',2],[6,2,'F5',2],[6,4,'A5',3],[6,7,'G5',1],[7,0,'E5',6],[7,6,'B4',2]]),
  step(b,s,t,e,loop){const C=this.chords[b];if(s===0||s===3||s===6)C.slice(1).forEach(n=>mVoice('rhodes',n,t,e*(s===6?1.8:2.6),.045,.15));
    if(s===0)mVoice('bass',C[0],t,e*3.5,.2);if(s===4)mVoice('bass',C[0]+7,t,e*3,.12);
    if(loop%2===0)(this.lead[b*8+s]||[]).forEach(([n,d])=>mVoice('rhodes',n+12,t,e*d,.09,.35));
    else{const R=mrng(b*7+s+loop*31);if((s===2||s===6)&&R()<.55)mVoice('bell',C[1+Math.floor(R()*4)]+24,t,e,.045,.5)}
    if(s===2||s===6)mHat(t,.007)}},
 {id:'kingfisher',title:'Eisvogel',desc:'Das fröhlichste Stück: hüpfender 8-Bit-Bass und eine verspielte Pentatonik-Melodie, trotzdem ohne Hektik.',tag:'8-Bit · D-Dur · 88 bpm',bpm:88,echo:[.34,.25,.2],
  chords:[mCh('D3 F#3 A3 D4'),mCh('B2 D3 F#3 A3'),mCh('G2 B2 D3 G3'),mCh('A2 C#3 E3 A3'),mCh('F#2 A2 D3 F#3'),mCh('E2 G2 B2 E3'),mCh('G2 B2 D3 G3'),mCh('A2 C#3 E3 G3')],
  lead:mL([[0,0,'A5',1],[0,1,'F#5',1],[0,2,'A5',2],[0,4,'B5',2],[0,6,'A5',2],[1,0,'F#5',3],[1,3,'E5',1],[1,4,'D5',4],[2,0,'B4',2],[2,2,'D5',2],[2,4,'E5',2],[2,6,'F#5',2],[3,0,'E5',6],[3,6,'A4',2],
    [4,0,'A5',1],[4,1,'B5',1],[4,2,'A5',2],[4,4,'F#5',2],[4,6,'E5',2],[5,0,'F#5',2],[5,2,'E5',2],[5,4,'B4',4],[6,0,'D5',2],[6,2,'E5',2],[6,4,'F#5',2],[6,6,'A5',2],[7,0,'D6',4],[7,4,'A5',4]]),
  step(b,s,t,e,loop){const C=this.chords[b];if(s%2===0)mVoice('bass',C[0]-(s%4===0?12:0),t,e*.9,.2);
    if(s%2===1)mVoice('p25',C[[1,2,3,2][(s-1)/2]]+12,t,e*.7,.03,.3);
    if(loop%2===0)(this.lead[b*8+s]||[]).forEach(([n,d])=>mVoice('p12',n,t,e*d*.9,.06,.3));
    else(this.lead[b*8+s]||[]).forEach(([n,d])=>mVoice('box',n,t,e*d,.07,.4));
    if(s===4)mHat(t,.01)}},
 {id:'glacierwind',title:'Gletscherwind',desc:'Sehr ruhig und weit: Wind weht über die Flächen, eine Pfeifmelodie schwebt darüber. Fast nur Atmosphäre.',tag:'Ambient · E-Lydisch · 56 bpm',bpm:56,echo:[.54,.4,.33],
  chords:[mCh('E2 B3 D#4 F#4 G#4'),mCh('E2 A#3 C#4 F#4'),mCh('C#2 G#3 B3 E4'),mCh('A1 E3 G#3 C#4 D#4'),mCh('E2 B3 D#4 F#4 G#4'),mCh('E2 A#3 C#4 F#4'),mCh('C#2 G#3 B3 E4'),mCh('B1 F#3 A#3 D#4')],
  lead:mL([[0,2,'B5',6],[1,0,'A#5',4],[1,4,'G#5',4],[2,0,'G#5',8],[3,2,'F#5',3],[3,5,'D#5',3],[4,2,'B5',4],[4,6,'C#6',2],[5,0,'D#6',6],[6,0,'B5',4],[6,4,'G#5',4],[7,0,'A#5',8]]),
  step(b,s,t,e,loop){const C=this.chords[b];if(s===0){C.slice(1).forEach(n=>mVoice('pad',n,t,e*7.8,.03,.3));mVoice('bass',C[0],t,e*7.5,.12);if(b%2===0)mWind(t,e*14,.035)}
    if(loop%2===1)(this.lead[b*8+s]||[]).forEach(([n,d])=>mVoice('whistle',n,t,e*d*.95,.05,.45));
    else{const R=mrng(b*11+s*5+loop);if((s===3||s===7)&&R()<.5)mVoice('bell',C[2+Math.floor(R()*3)]+24,t,e,.04,.6)}}},
 {id:'waltz',title:'Nordlicht-Walzer',desc:'Ein langsamer Walzer im Dreivierteltakt mit Spieluhr – verträumt, ein bisschen nostalgisch.',tag:'Spieluhr · B-Dur · 3/4',bpm:96,spb:6,echo:[.31,.3,.22],
  chords:[mCh('Bb2 D4 F4'),mCh('G2 Bb3 D4'),mCh('Eb2 G3 Bb3'),mCh('F2 A3 C4'),mCh('Bb2 D4 F4'),mCh('D2 F3 A3'),mCh('Eb2 G3 Bb3'),mCh('F2 A3 Eb4'),
    mCh('G2 Bb3 D4'),mCh('Eb2 G3 Bb3'),mCh('Bb2 D4 F4'),mCh('F2 A3 C4'),mCh('Eb2 G3 Bb3'),mCh('C2 Eb3 G3 Bb3'),mCh('F2 Bb3 C4'),mCh('Bb2 D4 F4')],
  lead:mL([[0,0,'D5',2],[0,2,'F5',2],[0,4,'Bb5',2],[1,0,'A5',4],[1,4,'G5',2],[2,0,'G5',2],[2,2,'Eb5',2],[2,4,'G5',2],[3,0,'F5',6],
    [4,0,'D5',2],[4,2,'F5',2],[4,4,'D6',2],[5,0,'C6',4],[5,4,'A5',2],[6,0,'Bb5',2],[6,2,'G5',2],[6,4,'Eb5',2],[7,0,'F5',4],[7,4,'Eb5',2],
    [8,0,'D5',2],[8,2,'G5',2],[8,4,'Bb5',2],[9,0,'Bb5',4],[9,4,'G5',2],[10,0,'F5',2],[10,2,'D5',2],[10,4,'F5',2],[11,0,'C5',6],
    [12,0,'Eb5',2],[12,2,'G5',2],[12,4,'Bb5',2],[13,0,'G5',4],[13,4,'Eb5',2],[14,0,'F5',2],[14,2,'G5',2],[14,4,'A5',2],[15,0,'Bb5',6]],6),
  step(b,s,t,e,loop){const C=this.chords[b];if(s===0)mVoice('bass',C[0],t,e*1.8,.18);if(s===2||s===4)C.slice(1).forEach(n=>mVoice('box',n,t,e,.035,.2));
    (this.lead[b*6+s]||[]).forEach(([n,d])=>mVoice(loop%2?'whistle':'box',n+(loop%2?0:12),t,e*d*.95,loop%2?.045:.08,.35))}}
];


const SONG_LOOPS=4,FADE=10;
function musicAllowed(){return S.music!==false&&!S.mute&&MU.ready&&!document.hidden}
// Stück starten; normale Stücke spielen SONG_LOOPS Durchläufe und klingen dann sanft aus
function songStart(tr){muInit();songStop(.3);MU.cur=tr;const now=AC.currentTime;
  mDelay.delayTime.setValueAtTime(tr.echo[0],now);mFb.gain.setValueAtTime(tr.echo[1],now);mWet.gain.setValueAtTime(tr.echo[2],now);
  const g=AC.createGain();g.connect(MU.lp);g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(1,now+(tr.secret?2.5:4));MU.fadeG=g;MU.bus=g;
  const e=60/tr.bpm/2,spb=tr.spb||8,loopLen=tr.chords.length*spb*e;MU.nextT=now+.1;MU.stepI=0;MU.loopI=0;
  if(!tr.secret){MU.endT=MU.nextT+SONG_LOOPS*loopLen;g.gain.setValueAtTime(1,MU.endT-FADE);g.gain.setTargetAtTime(0,MU.endT-FADE,FADE/4);g.gain.setValueAtTime(0.0001,MU.endT+1.5)}else MU.endT=Infinity;
  MU.timer=setInterval(songTick,25)}
function songTick(){const tr=MU.cur;if(!tr)return;const e=60/tr.bpm/2,spb=tr.spb||8;
  while(MU.nextT<AC.currentTime+.15){if(MU.nextT>=MU.endT){clearInterval(MU.timer);MU.timer=null;const g=MU.fadeG;MU.last=tr.id;MU.cur=null;setTimeout(()=>{try{g.disconnect()}catch(_){}},4000);
      MU.pauseTO=setTimeout(()=>{MU.pauseTO=null;if(MU.mode==='normal'&&musicAllowed())songStart(nextSong())},(25+Math.random()*35)*1000);return}
    const b=Math.floor(MU.stepI/spb)%tr.chords.length,s=MU.stepI%spb;try{tr.step(b,s,MU.nextT,e,MU.loopI)}catch(_){}MU.stepI++;if(MU.stepI%(tr.chords.length*spb)===0)MU.loopI++;MU.nextT+=e}}
function songStop(sec){if(MU.timer){clearInterval(MU.timer);MU.timer=null}if(MU.pauseTO){clearTimeout(MU.pauseTO);MU.pauseTO=null}
  if(MU.fadeG&&AC){const g=MU.fadeG,now=AC.currentTime;g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(g.gain.value,now);g.gain.linearRampToValueAtTime(0,now+(sec||.5));setTimeout(()=>{try{g.disconnect()}catch(_){}},(sec||.5)*1000+3000)}
  MU.fadeG=null;MU.cur=null}
// nie zweimal dasselbe Stück hintereinander, Start zufällig
function nextSong(){if(S.musicPlay==='one'){const one=MTRACKS.find(t=>t.id===S.musicSong);if(one)return one}const pool=MTRACKS.filter(t=>!t.secret&&t.id!==MU.last);return pool[Math.floor(Math.random()*pool.length)]}
// Vorschau / Wechseln aus den Einstellungen: spielt das Stück sofort (auch wenn die Musik aus ist, solange man in den Einstellungen bleibt)
function songPreview(id){musicKick();if(!MU.ready)return;if(MU.cur&&MU.cur.id===id){songStop(.8);MU.preview=false;return}MU.preview=true;songStart(MTRACKS.find(t=>t.id===id))}
function musicMode(m){if(m)MU.mode=m;
  if(MU.preview){if(document.querySelector('#settings.on'))return;MU.preview=false;if(!musicAllowed()){songStop(1.2);return}if(MU.cur&&!MU.cur.secret&&MU.mode==='normal')return}
  if(!musicAllowed()){songStop(.6);return}
  // nur ein Stück: läuft gerade ein anderes normales Stück, sanft wechseln
  if(MU.mode==='normal'&&S.musicPlay==='one'&&MU.cur&&MU.cur.id!==S.musicSong){const one=MTRACKS.find(t=>t.id===S.musicSong);if(one&&!(MU.cur.secret&&!one.secret)){songStart(one);return}}
  if(MU.mode==='secret'){if(!MU.cur||!MU.cur.secret)songStart(MTRACKS.find(t=>t.secret))}
  else{if(MU.cur&&MU.cur.secret&&!(S.musicPlay==='one'&&S.musicSong==='secret')){songStop(2.5);MU.pauseTO=setTimeout(()=>{MU.pauseTO=null;if(MU.mode==='normal'&&musicAllowed())songStart(nextSong())},5000)}
    else if(!MU.cur&&!MU.pauseTO)MU.pauseTO=setTimeout(()=>{MU.pauseTO=null;if(MU.mode==='normal'&&musicAllowed()&&!MU.cur)songStart(nextSong())},1500)}}
// Browser erlauben Ton erst nach einer Berührung
function musicKick(){if(MU.ready)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(_){return}MU.ready=true;musicMode()}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,musicKick,{capture:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)songStop(.3);else musicMode()});
function musicNow(){return MU.cur?t('mt_'+MU.cur.id):MU.pauseTO?t('musicPause'):'–'}
// ===================== Ende Musik =====================
