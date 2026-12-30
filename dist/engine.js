/* Original formant/PSG-inspired speech synthesizer. Not hardware-accurate. */
(function(root){
const SR=16000, V={
 aa:[730,1090,2440],ae:[660,1720,2410],ah:[640,1190,2390],ax:[500,1500,2500],ao:[570,840,2410],eh:[530,1840,2480],er:[490,1350,1690],ih:[390,1990,2550],iy:[270,2290,3010],uh:[440,1020,2240],uw:[300,870,2240],
 ey:[530,1850,2480],ay:[730,1100,2420],aw:[730,1090,2440],ow:[570,840,2410],oy:[570,840,2410]
};
const D={ey:'iy',ay:'iy',aw:'uw',ow:'uw',oy:'iy'};
const C={m:[250,1100,2200],n:[270,1700,2600],ng:[300,2000,2600],l:[400,1200,2600],r:[420,1300,1650],w:[300,800,2200],y:[300,2250,2900]};
const fric={s:[4000,5500,6500],z:[4000,5500,6500],sh:[2100,3400,5000],zh:[2100,3400,5000],f:[1500,4000,6000],v:[1500,4000,6000],th:[1300,3800,5500],dh:[1300,3800,5500],hh:[800,1600,2800]};
const stops={p:[1000,3000,5000],b:[1000,2200,3600],t:[1800,4000,6000],d:[1500,3200,4600],k:[1600,2500,3900],g:[1300,2100,3300],ch:[2100,3400,5000],jh:[2100,3400,5000]};
const voicedF=new Set(['z','zh','v','dh']),voicedS=new Set(['b','d','g','jh']);
const nums=['zero','one','two','three','four','five','six','seven','eight','nine'];
const names={a:'ey1',b:'b iy1',c:'s iy1',d:'d iy1',e:'iy1',f:'eh1 f',g:'jh iy1',h:'ey1 ch',i:'ay1',j:'jh ey1',k:'k ey1',l:'eh1 l',m:'eh1 m',n:'eh1 n',o:'ow1',p:'p iy1',q:'k y uw1',r:'aa1 r',s:'eh1 s',t:'t iy1',u:'y uw1',v:'v iy1',w:'d ah1 b ax0 l y uw0',x:'eh1 k s',y:'w ay1',z:'z iy1'};
let dict={},ltsModel=null;
function lts(w){if(!ltsModel||!/^[a-z]+$/.test(w))return null;let out=[],padded='000#'+w+'#000';for(let i=0;i<w.length;i++){let j=i+4,context=padded.slice(j-4,j)+padded.slice(j+1,j+5),a=ltsModel.indices[w.charCodeAt(i)-97];for(let k=0;k<300;k++){let offset=a*6,f=ltsModel.bytes[offset],v=ltsModel.bytes[offset+1];if(f===255){if(v)out.push(...ltsModel.phones[v].split('-'));break}let start=offset+(context.charCodeAt(f)===v?2:4);a=ltsModel.bytes[start]+256*ltsModel.bytes[start+1];}}return out.join(' ')||null}
function guess(w){let a=[];const pairs=[['tion','sh ax0 n'],['sion','zh ax0 n'],['ough','ow1'],['igh','ay1'],['eau','ow1'],['tch','ch'],['sch','s k'],['ph','f'],['sh','sh'],['ch','ch'],['th','th'],['ng','ng'],['ck','k'],['qu','k w'],['ee','iy1'],['ea','iy1'],['oo','uw1'],['ou','aw1'],['ow','ow1'],['ai','ey1'],['ay','ey1'],['oi','oy1'],['oy','oy1'],['au','ao1'],['ar','aa1 r'],['er','er1'],['ir','er1'],['ur','er1'],['or','ao1 r']];const one={a:'ae1',e:'eh1',i:'ih1',o:'aa1',u:'ah1',y:'iy0',c:'k',g:'g',j:'jh',q:'k',x:'k s',h:'hh'};for(let i=0;i<w.length;){let p=pairs.find(([s])=>w.startsWith(s,i));if(p){a.push(p[1]);i+=p[0].length;continue}let c=w[i];if(c==="'"||c==='e'&&i===w.length-1&&i>1){i++;continue}if(c===w[i-1]&&!/[aeiou]/.test(c)){i++;continue}a.push(c==='c'&&/[eiy]/.test(w[i+1]||'')?'s':c==='g'&&/[eiy]/.test(w[i+1]||'')?'jh':one[c]||c);i++}return a.join(' ')}
function phones(text){const result=[];const words=text.match(/[A-Za-z]+(?:'[A-Za-z]+)?|\d+|[,.!?;:]/g)||[];for(const w of words){if(/^[,.!?;:]$/.test(w)){result.push(w==='.'||w==='!'||w==='?'?'PAUSE':'BREAK');continue}
let p;if(/^\d+$/.test(w)){p=w.split('').map(n=>dict[nums[+n]]||lts(nums[+n])||guess(nums[+n])).join(' ')}else if(w.length>1&&w===w.toUpperCase()&&w.length<=6){p=w.toLowerCase().split('').map(letter=>names[letter]).join(' ')}else{const key=w.toLowerCase();p=dict[key]|| (key.length===1?names[key]:(lts(key)||guess(key)));}if(p)result.push(...p.split(' '),'WORD')}return result}
function synth(text,opt={}){
let seq=phones(text);let pitch=opt.pitch||115,speed=opt.rate||1,grit=(opt.grit??35)/100,noise=(opt.noise??35)/100,psg=opt.mode==='psg',levels=opt.levels||[15,12,8];
const dac=[0,.009,.014,.021,.031,.045,.064,.091,.128,.18,.25,.35,.47,.61,.78,1];
let parts=[],length=0;let prev=[500,1500,2500];let phase=0, osc=[0,0,0], seed=1234567, lfsr=0x1ffff,hold=0,held=0;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
function silence(ms){let b=new Float32Array(Math.round(SR*ms/1000/speed));parts.push(b);length+=b.length}
for(let k=0;k<seq.length;k++){let tok=seq[k];if(tok==='WORD'||tok==='PAUSE'||tok==='BREAK'){silence(tok==='WORD'?36:tok==='BREAK'?120:230);continue}
let ph=tok.replace(/[0-9]/g,''),stress=tok.endsWith('1'),v=V[ph],c=C[ph],f=fric[ph],s=stops[ph];if(!v&&!c&&!f&&!s)continue;
let target=v||c||f||s;let dur=v?(stress?155:98):c?83:f?111:ph==='ch'||ph==='jh'?125:72;
let n=Math.max(1,Math.round(dur*SR/(1000*speed))),buf=new Float32Array(n),hist1=[0,0,0],hist2=[0,0,0],nz=0,pul=0;
let end=D[ph]?V[D[ph]]:target;
for(let i=0;i<n;i++){let t=i/n, attack=Math.min(1,t*18),release=Math.min(1,(1-t)*12),env=attack*release;
let f0=pitch*(stress?1.055:1)*(1-.05*t)*(1+.021*Math.sin(k*.83));
let old=phase;phase=(phase+f0/SR)%1;
let pulse=phase<old?1:0;pul=pul*.80+pulse*2.2;
let breath=rnd(); if(i%Math.max(1,Math.round(3+noise*9))===0){lfsr=(lfsr>>1)|(((lfsr^(lfsr>>3))&1)<<16);nz=(lfsr&1)?1:-1}
let vAmp=v?1:c?.65:voicedF.has(ph)?.22:voicedS.has(ph)?.16:0;
let nAmp=f?(ph==='hh'?.60:.85):s?(t>.37?.72:0):v?.012:c?.025:0;
if(s){vAmp*=t<.3?.4:0;nAmp*=Math.min(1,Math.max(0,(t-.37)*6));if(t<.32)env*=.46;}
let input=vAmp*pul+nAmp*breath*(.42+noise*1.25);
let y=0;
for(let j=0;j<3;j++){let x=target[j]+(end[j]-target[j])*Math.max(0,(t-.26)/.74);let blend=Math.min(1,t*4);let hz=prev[j]+(x-prev[j])*blend;
let w=(v||c)?[95,130,220][j]:[400,650,950][j];let wt=(v||c)?[1,.70,.42][j]:[.30,.46,.54][j];
let volume=psg?dac[levels[j]]:levels[j]/15;
if(psg){let period=Math.max(1,Math.min(4095,Math.round(2000000/(16*hz))));hz=2000000/(16*period);osc[j]=(osc[j]+hz/SR)%1;
let gate=phase<.35?1:.04;let amp=vAmp*gate*.83; amp=Math.round(amp*15)/15;
y+=volume*wt*((osc[j]<.5?1:-1)*amp+nAmp*nz*.18*(.4+noise));}
else{let r=Math.exp(-Math.PI*w/SR),z=(1-r)*input+2*r*Math.cos(2*Math.PI*hz/SR)*hist1[j]-r*r*hist2[j];hist2[j]=hist1[j];hist1[j]=z;y+=z*wt*volume;}
}
if(!psg)y+=nAmp*(breath*.13+ (breath-hold)*.08)*(noise+.3);hold=breath;
buf[i]=y*env*(v?1:c?.72:.83);
}
prev=end;parts.push(buf);length+=buf.length;
}
let data=new Float32Array(length);let offset=0,peak=0;for(const p of parts){data.set(p,offset);offset+=p.length;for(let x of p)peak=Math.max(peak,Math.abs(x))}
if(peak>0){let step=Math.max(1,Math.round(1+grit*3)),bits=psg?4:Math.round(14-grit*10),quant=2**(bits-1)-1,smoothed=0;for(let i=0;i<data.length;i++){if(i%step===0)held=Math.round(data[i]/peak*.82*quant)/quant;smoothed=smoothed*.18+held*.82;data[i]=smoothed}}
return {data,rate:SR,phones:seq.filter(x=>x!=='WORD')};
}
root.VoiceEngine={synth,phones,setDictionary(d){dict=d},setLTS(m){ltsModel={indices:m.indices,phones:m.phones,bytes:Uint8Array.from(atob(m.data),c=>c.charCodeAt(0))}},SR};
})(typeof globalThis!=='undefined'?globalThis:this);
