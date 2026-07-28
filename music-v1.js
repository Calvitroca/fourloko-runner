/* ═══════════════════════════════════════════════════════════════
   MÚSICA v1 — versión original (respaldo)
   Una banda sonora por etapa, con armonías independientes.
   Se carga con ?music=v1 o cambiando MUSIC_DEFAULT en index.html.
   ═══════════════════════════════════════════════════════════════ */
const MUSIC_VERSION="v1";

/* ═══════════════════════════════════════════════════════════════
   MÚSICA ADAPTATIVA
   Secuenciador propio sobre WebAudio: el BPM es una variable que
   sigue a GS.speed, y cada powerup reescribe el groove en vivo.
   Nada de archivos de audio — todo se sintetiza en el momento.
   ═══════════════════════════════════════════════════════════════ */
const mtof = m => 440*Math.pow(2,(m-69)/12);
let NOISE=null;
function noiseBuf(){
  if(NOISE) return NOISE;
  const a=ac(); if(!a) return null;
  const n=a.sampleRate|0;
  NOISE=a.createBuffer(1,n,a.sampleRate);
  const d=NOISE.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
  return NOISE;
}
/* una banda sonora por etapa: raíz, progresión de 4 acordes y escala */
const MUSIC=[
  { root:50, prog:[0,7,9,5],  scale:[0,2,4,7,9],      bass:'sawtooth', lead:'square'   }, // trópico · mayor
  { root:45, prog:[0,8,3,10], scale:[0,3,5,7,10],     bass:'square',   lead:'triangle' }, // noche  · menor
  { root:40, prog:[0,1,8,10], scale:[0,1,4,5,7,8,10], bass:'sawtooth', lead:'square'   }  // fiesta · frigio
];

const MUS={
  master:null, timer:null, running:false,
  step:0, nextT:0, bpm:92, bpmT:92, inten:.2,

  start(){
    const a=ac(); if(!a || this.running) return;
    if(a.state==='suspended') a.resume();
    if(!this.master){
      this.master=a.createGain(); this.master.gain.value=.0;
      this.comp=a.createDynamicsCompressor();
      this.master.connect(this.comp); this.comp.connect(a.destination);
    }
    noiseBuf();
    this.step=0; this.nextT=a.currentTime+.08; this.running=true;
    this.timer=setInterval(()=>this.tick(),25);
  },
  stop(){ this.running=false; clearInterval(this.timer); this.timer=null; },

  /* llamado cada frame: el tempo persigue a la velocidad del juego */
  tempo(dt){
    const st=Math.min(GS.stage,2);
    let b = 88 + st*6;
    b += clamp((GS.speed-13.5)*2.6, 0, 34);      // más rápido corres, más rápido suena
    if(GS.power==='turbo') b*=1.16;              // el turbo empuja el tempo aparte
    if(GS.power==='x2')    b*=1.05;
    let inten = clamp((GS.speed-12)/14,0,1) + (GS.power?.25:0);
    if(GS.state!=='play'){ b = 76+st*4; inten=.18; }
    this.bpmT = clamp(b,70,182);
    this.inten = clamp(inten,0,1);
    this.bpm = lerp(this.bpm, this.bpmT, 1-Math.pow(.15,dt));
    if(this.master){
      const want = muted ? 0 : (GS.state==='over'||GS.state==='win') ? 0 : .34;
      this.master.gain.value = lerp(this.master.gain.value, want, 1-Math.pow(.02,dt));
    }
  },
  tick(){
    const a=ac(); if(!a||!this.running) return;
    const spb=()=>60/this.bpm/4;                 // segundos por semicorchea
    // si la pestaña estuvo en segundo plano el reloj se atrasa: resincroniza
    if(this.nextT < a.currentTime) this.nextT = a.currentTime+.05;
    while(this.nextT < a.currentTime+.12){
      if(!GS.paused && GS.state!=='over' && GS.state!=='win' && !muted)
        this.bar(this.step, this.nextT, spb());
      this.nextT += spb();
      this.step = (this.step+1)%64;               // 4 compases de 16
    }
  },

  /* un paso de semicorchea */
  bar(step,t,sp){
    const M=MUSIC[Math.min(GS.stage,2)];
    const s16=step&15, chord=M.prog[(step>>4)&3];
    const rootM=M.root+chord, P=GS.power, I=this.inten;

    // batería
    if(s16%4===0) vKick(t, P==='turbo'?1.0:.9);
    else if(P==='turbo' && s16%8===6) vKick(t,.5);
    if(s16===4||s16===12) vSnare(t,.26);
    if(P==='turbo' && s16===14) vSnare(t,.16);
    const hatEvery = P==='turbo' ? 1 : (I>.55?2:4);
    if(s16%hatEvery===0) vHat(t, s16%4===0?.055:.035, 8000);
    if(P==='x2' && s16%4===2) vHat(t,.05,12000);   // pandero brillante

    // bajo
    const bs = P==='turbo' ? 2 : 4;
    if(step%bs===0){
      const oct = (P==='turbo' && (step%8)===4) ? 12 : 0;
      vBass(t, mtof(rootM-12+oct), sp*bs*.92, .34, M.bass);
    }
    // colchón de acordes al inicio de compás
    if(s16===0) [0,7].forEach(iv=> vPad(t, mtof(rootM+iv), sp*15, .05));

    // arpegio: aparece con la intensidad y cambia con cada powerup
    if(P || I>.68){
      const every = (P==='turbo'||P==='x2') ? 1 : 2;
      if(step%every===0){
        const sc=M.scale, seq=[0,2,4,2,3,4,6,4];
        const d=sc[seq[(step/every|0)%seq.length]%sc.length];
        const oct=12*(1+((step>>3)&1)) + (P==='turbo'?12:0);
        vLead(t, mtof(rootM+d+oct), sp*1.7,
              P==='iman'?.085:.115,
              P==='iman'?'triangle':M.lead);
      }
    }
    // escudo: acorde sostenido, aire de fanfarria
    if(P==='escudo' && (s16===0||s16===8))
      [0,7,12].forEach(iv=> vLead(t, mtof(rootM+iv+12), sp*7, .055,'sawtooth'));
  },

  /* barrido ascendente al soltar un powerup */
  riser(){
    const a=ac(); if(!a||muted) return;
    const b=noiseBuf(); if(!b) return;
    const t=a.currentTime;
    const s=a.createBufferSource(); s.buffer=b; s.loop=true;
    const f=a.createBiquadFilter(); f.type='bandpass'; f.Q.value=7;
    f.frequency.setValueAtTime(380,t);
    f.frequency.exponentialRampToValueAtTime(7500,t+.55);
    const g=a.createGain(); g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(.20,t+.5);
    g.gain.exponentialRampToValueAtTime(.0001,t+.78);
    s.connect(f); f.connect(g); g.connect(a.destination);
    s.start(t); s.stop(t+.8);
  }
};

/* — voces sintetizadas — */
function vKick(t,g){
  const a=ac(); if(!a) return;
  const o=a.createOscillator(), gn=a.createGain();
  o.type='sine';
  o.frequency.setValueAtTime(160,t);
  o.frequency.exponentialRampToValueAtTime(45,t+.09);
  gn.gain.setValueAtTime(.85*g,t);
  gn.gain.exponentialRampToValueAtTime(.001,t+.26);
  o.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+.28);
}
function vNz(t,dur,freq,q,g,type){
  const a=ac(), b=noiseBuf(); if(!a||!b) return;
  const s=a.createBufferSource(); s.buffer=b; s.loop=true;
  const f=a.createBiquadFilter(); f.type=type||'highpass';
  f.frequency.value=freq; f.Q.value=q;
  const gn=a.createGain(); gn.gain.setValueAtTime(g,t);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f); f.connect(gn); gn.connect(MUS.master);
  s.start(t); s.stop(t+dur+.02);
}
const vHat=(t,g,f)=> vNz(t,.045,f||8000,1,g,'highpass');
function vSnare(t,g){
  vNz(t,.15,1700,.7,g,'bandpass');
  const a=ac(); if(!a) return;
  const o=a.createOscillator(), gn=a.createGain();
  o.type='triangle'; o.frequency.setValueAtTime(210,t);
  gn.gain.setValueAtTime(g*.5,t); gn.gain.exponentialRampToValueAtTime(.001,t+.09);
  o.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+.11);
}
function vBass(t,freq,dur,g,type){
  const a=ac(); if(!a) return;
  const o=a.createOscillator(); o.type=type; o.frequency.setValueAtTime(freq,t);
  const f=a.createBiquadFilter(); f.type='lowpass'; f.Q.value=7;
  f.frequency.setValueAtTime(Math.min(3000,freq*11),t);
  f.frequency.exponentialRampToValueAtTime(Math.max(160,freq*3),t+dur);
  const gn=a.createGain(); gn.gain.setValueAtTime(.0001,t);
  gn.gain.linearRampToValueAtTime(g,t+.012);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(f); f.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+dur+.02);
}
function vLead(t,freq,dur,g,type){
  const a=ac(); if(!a) return;
  const o=a.createOscillator(); o.type=type; o.frequency.setValueAtTime(freq,t);
  const gn=a.createGain(); gn.gain.setValueAtTime(.0001,t);
  gn.gain.linearRampToValueAtTime(g,t+.008);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+dur+.02);
}
function vPad(t,freq,dur,g){
  const a=ac(); if(!a) return;
  const f=a.createBiquadFilter(); f.type='lowpass'; f.frequency.value=1400; f.Q.value=.6;
  const gn=a.createGain(); gn.gain.setValueAtTime(.0001,t);
  gn.gain.linearRampToValueAtTime(g,t+dur*.35);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  for(const det of [-6,6]){
    const o=a.createOscillator(); o.type='sawtooth';
    o.frequency.value=freq*Math.pow(2,det/1200);
    o.connect(f); o.start(t); o.stop(t+dur+.02);
  }
  f.connect(gn); gn.connect(MUS.master);
}
