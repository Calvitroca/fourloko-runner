/* ═══════════════════════════════════════════════════════════════
   MÚSICA v2 — UNA MISMA CANCIÓN, TRES MOODS
   ---------------------------------------------------------------
   La continuidad se sostiene con tres anclas que NO cambian nunca:
     · misma tónica (re) en las 3 etapas
     · mismo motivo melódico (MOTIF) — es "el tema" del juego
     · misma progresión en grados (PROG): I · V · vi · IV
   Lo que cambia es el MODO y la instrumentación, que es de donde
   sale el mood. Modos paralelos sobre la misma tónica:
     1 · TRÓPICO  jónico     → día, soleado, marimba y skank
     2 · NOCHE    dórico     → oscuro pero groovy, nunca de terror
     3 · FIESTA   mixolidio  → clímax, metales y palmas
   El dórico es la pieza clave del pedido: es menor (oscuro) pero
   con la 6ª mayor, que lo mantiene cálido. Lo que suena a terror
   es el trítono y la 2ª menor (frigio) — aquí no se usan.
   La lógica de BPM es idéntica a la v1.
   ═══════════════════════════════════════════════════════════════ */
const MUSIC_VERSION="v2";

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

/* ── las tres anclas de continuidad ───────────────────────────── */
const TONIC = 50;                    // re — la misma nota en las 3 etapas
const MOTIF = [0,2,4,2,3,4,6,4];     // el tema, en grados de la escala
/* I · V · IV · ii — grados elegidos a propósito: son los únicos que dan
   acorde consonante en los tres modos a la vez. Los grados 2, 5 y 6
   producen tríadas disminuidas según el modo, y el trítono es
   justo lo que haría sonar la etapa 2 a terror. */
const PROG  = [0,4,3,1];

/* tríada diatónica del grado d, en semitonos desde la tónica.
   Así el acorde sale del modo y no de intervalos fijos: en jónico da
   mayor, en dórico menor, sin que haya que escribir cada acorde. */
function chordOf(mode,d){
  const g=i=>mode[i%mode.length]+12*Math.floor(i/mode.length);
  return [g(d),g(d+2),g(d+4)];
}

/* ── el mood de cada etapa ────────────────────────────────────── */
const VIBES=[
  { /* 1 · TRÓPICO LOKO — día abierto, soleado */
    mode:[0,2,4,5,7,9,11],           // jónico (mayor)
    mel :[0,2,4,7,9],                // pentatónica mayor
    bpmBase:88,
    bass:{type:'sawtooth',oct:-12,gain:.34,cut:11,res:7},
    lead:{type:'square',  oct:12, gain:.115},
    pad :{gain:.05,cut:1600,det:6},
    kick:.90, snare:{g:.26,tone:210,nz:1700,q:.7}, hat:{f:8000,g:.055},
    ident:{type:'triangle',gain:.070,every:2,oct:0,thr:.18},   // marimba
    skank:.045                                                  // acordes a contratiempo
  },
  { /* 2 · NOCHE LOKA — oscura, de neón, nunca de terror */
    mode:[0,2,3,5,7,9,10],           // dórico: menor con 6ª mayor
    mel :[0,2,3,5,7,10],
    bpmBase:94,
    bass:{type:'square',  oct:-12,gain:.31,cut:6, res:9},       // filtro más cerrado
    lead:{type:'triangle',oct:12, gain:.10},                    // timbre suave
    pad :{gain:.085,cut:820,det:10},                            // colchón grande y grave
    kick:.84, snare:{g:.15,tone:180,nz:1050,q:1.8}, hat:{f:6200,g:.030},
    ident:{type:'sine',   gain:.060,every:4,oct:12,thr:.18},    // pluck cristalino
    shaker:.026, sub:.17                                        // shaker + sub-bajo
  },
  { /* 3 · FIESTA XL — clímax, celebración */
    mode:[0,2,4,5,7,9,10],           // mixolidio: mayor con 7ª menor
    mel :[0,2,4,7,10],
    bpmBase:100,
    bass:{type:'sawtooth',oct:-12,gain:.36,cut:13,res:6},
    lead:{type:'square',  oct:12, gain:.125},
    pad :{gain:.06,cut:2100,det:5},
    kick:1.0, snare:{g:.29,tone:240,nz:2100,q:.6}, hat:{f:9500,g:.060},
    ident:{type:'square', gain:.055,every:4,oct:0,thr:.18},
    clap:.15, tamb:.042, brass:.065                             // palmas, pandero, metales
  }
];
const VIBE=()=>VIBES[Math.min(GS.stage,VIBES.length-1)];

const MUS={
  master:null, comp:null, timer:null, running:false,
  step:0, nextT:0, bpm:92, bpmT:92, inten:.2,

  start(){
    const a=ac(); if(!a||this.running) return;
    if(a.state==='suspended') a.resume();
    if(!this.master){
      this.master=a.createGain(); this.master.gain.value=0;
      this.comp=a.createDynamicsCompressor();
      this.master.connect(this.comp); this.comp.connect(a.destination);
    }
    noiseBuf();
    this.step=0; this.nextT=a.currentTime+.08; this.running=true;
    this.timer=setInterval(()=>this.tick(),25);
  },
  stop(){ this.running=false; clearInterval(this.timer); this.timer=null; },

  /* tempo: idéntico a la v1, sólo que la base sale del mood */
  tempo(dt){
    const V=VIBE();
    let b=V.bpmBase;
    b += clamp((GS.speed-13.5)*2.6, 0, 34);
    if(GS.power==='turbo') b*=1.16;
    if(GS.power==='x2')    b*=1.05;
    let inten=clamp((GS.speed-12)/14,0,1)+(GS.power?.25:0);
    if(GS.state!=='play'){ b=76+Math.min(GS.stage,2)*4; inten=.18; }
    this.bpmT=clamp(b,70,182);
    this.inten=clamp(inten,0,1);
    this.bpm=lerp(this.bpm,this.bpmT,1-Math.pow(.15,dt));
    if(this.master){
      const want = muted ? 0 : (GS.state==='over'||GS.state==='win') ? 0 : .34;
      this.master.gain.value=lerp(this.master.gain.value,want,1-Math.pow(.02,dt));
    }
  },
  tick(){
    const a=ac(); if(!a||!this.running) return;
    const spb=()=>60/this.bpm/4;
    if(this.nextT<a.currentTime) this.nextT=a.currentTime+.05;
    while(this.nextT<a.currentTime+.12){
      if(!GS.paused && GS.state!=='over' && GS.state!=='win' && !muted)
        this.bar(this.step,this.nextT,spb());
      this.nextT+=spb();
      this.step=(this.step+1)%64;
    }
  },

  /* un paso de semicorchea */
  bar(step,t,sp){
    const V=VIBE();
    const s16=step&15, deg=PROG[(step>>4)&3];
    const ch=chordOf(V.mode,deg);          // acorde diatónico de este compás
    const rootM=TONIC+ch[0];
    const P=GS.power, I=this.inten;

    /* — batería con el carácter de la etapa — */
    if(s16%4===0) vKick(t, V.kick*(P==='turbo'?1.08:1));
    else if(P==='turbo' && s16%8===6) vKick(t, V.kick*.55);
    if(s16===4||s16===12) vSnare(t, V.snare.g, V.snare);
    if(P==='turbo' && s16===14) vSnare(t, V.snare.g*.6, V.snare);
    const hatEvery = P==='turbo' ? 1 : (I>.55?2:4);
    if(s16%hatEvery===0) vHat(t, s16%4===0?V.hat.g:V.hat.g*.62, V.hat.f);
    if(V.shaker && s16%2===1)         vHat(t, V.shaker, 4400);   // noche
    if(V.tamb   && s16%4===2)         vHat(t, V.tamb, 11000);    // fiesta
    if(V.clap   && (s16===4||s16===12)) vClap(t, V.clap);
    if(P==='x2' && s16%4===2)         vHat(t, .05, 12000);

    /* — bajo — */
    const bs = P==='turbo'?2:4;
    if(step%bs===0){
      const oct=(P==='turbo' && (step%8)===4)?12:0;
      vBass(t, mtof(rootM+V.bass.oct+oct), sp*bs*.92, V.bass.gain,
            V.bass.type, V.bass.cut, V.bass.res);
    }
    if(V.sub && s16===0) vSub(t, mtof(rootM-24), sp*15, V.sub);

    /* — colchón: fundamental y quinta del acorde, ambas diatónicas — */
    if(s16===0) [ch[0],ch[2]].forEach(n=>
      vPad(t, mtof(TONIC+n), sp*15, V.pad.gain, V.pad.cut, V.pad.det));

    /* — firma de cada etapa (tríada completa del modo) — */
    if(V.skank && s16%4===2)                                     // trópico
      ch.forEach(n=> vLead(t, mtof(TONIC+n+12), sp*1.1, V.skank,'square'));
    if(V.brass && (s16===0||s16===6))                            // fiesta
      ch.forEach(n=> vLead(t, mtof(TONIC+n+12), sp*3, V.brass,'sawtooth'));

    /* — EL TEMA: mismo motivo en las 3 etapas, distinto timbre — */
    const md=V.ident;
    if(I>md.thr && step%md.every===0){
      const d=V.mel[MOTIF[(step/md.every|0)%MOTIF.length]%V.mel.length];
      vLead(t, mtof(TONIC+d+md.oct), sp*md.every*1.3, md.gain, md.type);
    }
    /* el mismo motivo otra vez arriba, cuando hay powerup o vas rápido */
    if(P || I>.68){
      const every=(P==='turbo'||P==='x2')?1:2;
      if(step%every===0){
        const d=V.mel[MOTIF[(step/every|0)%MOTIF.length]%V.mel.length];
        const oct=V.lead.oct+12*((step>>3)&1)+(P==='turbo'?12:0);
        vLead(t, mtof(TONIC+d+oct), sp*1.7,
              P==='iman'?V.lead.gain*.75:V.lead.gain,
              P==='iman'?'triangle':V.lead.type);
      }
    }
    /* escudo: acorde sostenido, aire de fanfarria */
    if(P==='escudo' && (s16===0||s16===8))
      [ch[0],ch[2],ch[0]+12].forEach(n=> vLead(t, mtof(TONIC+n+12), sp*7, .055,'sawtooth'));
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

/* ── voces sintetizadas ───────────────────────────────────────── */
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
function vSnare(t,g,sn){
  sn=sn||{tone:210,nz:1700,q:.7};
  vNz(t,.15,sn.nz,sn.q,g,'bandpass');
  const a=ac(); if(!a) return;
  const o=a.createOscillator(), gn=a.createGain();
  o.type='triangle'; o.frequency.setValueAtTime(sn.tone,t);
  gn.gain.setValueAtTime(g*.5,t); gn.gain.exponentialRampToValueAtTime(.001,t+.09);
  o.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+.11);
}
function vClap(t,g){                       // tres golpes muy juntos = palmas
  for(let i=0;i<3;i++) vNz(t+i*.012,.09,1900,1.4,g*(1-i*.22),'bandpass');
}
function vBass(t,freq,dur,g,type,cut,res){
  const a=ac(); if(!a) return;
  const o=a.createOscillator(); o.type=type; o.frequency.setValueAtTime(freq,t);
  const f=a.createBiquadFilter(); f.type='lowpass'; f.Q.value=res||7;
  f.frequency.setValueAtTime(Math.min(3000,freq*(cut||11)),t);
  f.frequency.exponentialRampToValueAtTime(Math.max(150,freq*3),t+dur);
  const gn=a.createGain(); gn.gain.setValueAtTime(.0001,t);
  gn.gain.linearRampToValueAtTime(g,t+.012);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(f); f.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+dur+.02);
}
function vSub(t,freq,dur,g){               // sub-bajo sinusoidal (noche)
  const a=ac(); if(!a) return;
  const o=a.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(freq,t);
  const gn=a.createGain(); gn.gain.setValueAtTime(.0001,t);
  gn.gain.linearRampToValueAtTime(g,t+.05);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+dur+.02);
}
function vLead(t,freq,dur,g,type){
  const a=ac(); if(!a) return;
  const o=a.createOscillator(); o.type=type; o.frequency.setValueAtTime(freq,t);
  const gn=a.createGain(); gn.gain.setValueAtTime(.0001,t);
  gn.gain.linearRampToValueAtTime(g,t+.008);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(gn); gn.connect(MUS.master); o.start(t); o.stop(t+dur+.02);
}
function vPad(t,freq,dur,g,cut,det){
  const a=ac(); if(!a) return;
  const f=a.createBiquadFilter(); f.type='lowpass';
  f.frequency.value=cut||1400; f.Q.value=.6;
  const gn=a.createGain(); gn.gain.setValueAtTime(.0001,t);
  gn.gain.linearRampToValueAtTime(g,t+dur*.35);
  gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  const D=det||6;
  for(const c of [-D,D]){
    const o=a.createOscillator(); o.type='sawtooth';
    o.frequency.value=freq*Math.pow(2,c/1200);
    o.connect(f); o.start(t); o.stop(t+dur+.02);
  }
  f.connect(gn); gn.connect(MUS.master);
}
