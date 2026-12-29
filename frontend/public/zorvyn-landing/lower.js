(()=>{
const root=document.querySelector('.zl');if(!root)return;
const caption={
 LinkedIn:["Wishing our community a joyful Diwali. May the festival of lights bring new opportunities, shared success and meaningful connections.","#HappyDiwali #FestivalOfLights #Community"],
 Instagram:["A little light, a lot of love. 🪔 Wishing you and your loved ones a beautiful, joyful Diwali!","#HappyDiwali #DiwaliVibes #FestivalOfLights"],
 Facebook:["From our family to yours, Happy Diwali! May every diya bring happiness, warmth and wonderful memories to your home.","#HappyDiwali #CelebrateTogether #FestivalOfLights"]
};
const festivePreviews={
 Instagram:{
  diwali:["A little light, a lot of love. Wishing you a bright and beautiful Diwali! 🪔","#HappyDiwali #FestivalOfLights"],
  christmas:["May your Christmas sparkle with warmth, love, and joyful memories. 🎄","#MerryChristmas #ChristmasJoy"],
  actions:["♡ Like","Comment","Share"]},
 Facebook:{
  diwali:["From our family to yours, Happy Diwali! May your home be filled with light, happiness and togetherness.","#HappyDiwali #CelebrateTogether"],
  christmas:["Wishing you and your loved ones a Merry Christmas filled with peace, happiness and treasured moments.","#MerryChristmas #SeasonOfJoy"],
  actions:["Like","Comment","Share"]},
 LinkedIn:{
  diwali:["Wishing our community a prosperous Diwali. May the festival of lights inspire new beginnings, collaboration and continued success.","#HappyDiwali #Community"],
  christmas:["Season's greetings to our colleagues, clients and partners. Wishing everyone a Merry Christmas and a joyful holiday season.","#MerryChristmas #SeasonGreetings"],
  actions:["Like","Comment","Repost","Send"]}
};
const languages={
 English:"Celebrate the season with a refreshing iced coffee. Your moment of calm, one sip at a time.",
 Hindi:"इस मौसम का आनंद लें एक ताज़गी भरी आइस्ड कॉफी के साथ। हर घूंट में सुकून का एक पल।",
 Hinglish:"Is season ko refreshing iced coffee ke saath celebrate karo. Har sip mein ek chhota sa sukoon!",
 Spanish:"Celebra la temporada con un café helado refrescante. Tu momento de calma, un sorbo a la vez.",
 Tamil:"புத்துணர்ச்சி தரும் ஐஸ்ட் காபியுடன் இந்தப் பருவத்தைக் கொண்டாடுங்கள். ஒவ்வொரு மிடறிலும் ஒரு அமைதியான தருணம்."
};
function activate(button,selector){root.querySelectorAll(selector).forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))})}
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.platform){activate(b,'[data-platform]');const post=document.querySelector('#zl-channel-post');post.dataset.currentPlatform=b.dataset.platform;document.querySelector('#zl-preview-logo').src='/zorvyn-landing/assets/'+b.dataset.platform.toLowerCase()+'.svg';document.querySelector('#zl-platform').textContent=b.dataset.platform+' · Draft preview';document.querySelector('#zl-caption').textContent=caption[b.dataset.platform][0];document.querySelector('#zl-tags').textContent=caption[b.dataset.platform][1];post.classList.remove('zl-post-switch');void post.offsetWidth;post.classList.add('zl-post-switch')}
 if(b.dataset.festPlatform){
  const name=b.dataset.festPlatform, data=festivePreviews[name], feed=document.getElementById('zl-fest-feed');
  activate(b,'[data-fest-platform]');feed.closest('#festivals').classList.add('zl-fest-skip');feed.dataset.feedPlatform=name;
  feed.querySelectorAll('[data-festival-post]').forEach(post=>{
   const content=data[post.dataset.festivalPost];post.querySelector('.zl-fest-caption').textContent=content[0];post.querySelector('.zl-fest-tags').textContent=content[1];
   post.querySelector('.zl-fest-post-meta').textContent=name+' · Draft preview';const logo=post.querySelector('.zl-fest-platform-logo');logo.src='/zorvyn-landing/assets/'+name.toLowerCase()+'.svg';logo.alt=name;
   post.querySelector('.zl-fest-post-actions').replaceChildren(...data.actions.map(label=>{const span=document.createElement('span');span.textContent=label;return span}));
  });
  document.getElementById('zl-fest-active-platform').textContent=name;feed.classList.remove('zl-fest-switch');void feed.offsetWidth;feed.classList.add('zl-fest-switch');
 }

 if(b.dataset.language){
  if(b.getAttribute('aria-pressed')==='true')return;
  activate(b,'[data-language]');const p=document.querySelector('#zl-language-copy'),card=p.closest('.zl-translation');
  p.textContent=languages[b.dataset.language];p.lang={English:'en',Hindi:'hi',Hinglish:'hi-Latn',Spanish:'es',Tamil:'ta'}[b.dataset.language];
  document.getElementById('zl-language-active').textContent=b.textContent.trim();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){card.classList.remove('zl-caption-swap');void card.offsetWidth;card.classList.add('zl-caption-swap')}
 }

});
const studio=root.querySelector('.zl-command-studio');
const studioReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
// The Image Studio opens with its own scroll-controlled card scene, like the hero.
if(studio&&!studioReduced&&'IntersectionObserver' in window){
 const runway=studio.querySelector('.zl-studio-runway'),stage=runway.querySelector('.zl-studio-pinned'),title=runway.querySelector('.zl-studio-motion-title'),pixelLine=title.querySelector('.zl-studio-pixels');
 const cards=[...runway.querySelectorAll('.zl-studio-story-card')],progress=runway.querySelector('.zl-studio-progress i');
 const cue=runway.querySelector('.zl-studio-scroll-cue');
 const patterns=[
  ['....o....','....o....','...ooo...','..ooooo..','ooooooooo','..ooooo..','...ooo...','....o....','....o....'],
  ['.........','.kkkkkkk.','.kwwwwwk.','.kwpwwwk.','.kwwgwwk.','.kwgggwk.','.kgggggk.','.kkkkkkk.','.........'],
  ['....k....','..kkokk..','.koooook.','koookoook','kookoko k'.replace(' ',''),'kokoookok','.kooookk.','..kkokk..','....k....'],
  ['.........','...kkk...','.kkkkkkk.','kpppppppk','kppkkkppk','kpkwwwkpk','kppkkkppk','kkkkkkkkk','.........'],
  ['.......o.','......oo.','.....oo..','....oo...','...oo....','..oo.....','.oo......','.o.......','.........']
 ];
 const palette={o:'#f4aa78',k:'#e6c4a9',w:'#fff5e9',p:'#b76b48',g:'#8f8273'};
 let charIndex=0;
 function splitText(node){
  const children=[...node.childNodes];
  for(const child of children){
   if(child.nodeType===3){
    const frag=document.createDocumentFragment();
    child.textContent.split(/(\s+)/).forEach(word=>{
     if(!word||/^\s+$/.test(word)){frag.append(document.createTextNode(word));return}
     const wrapper=document.createElement('span');wrapper.className='zl-studio-title-word';wrapper.setAttribute('aria-hidden','true');
     for(const c of word){const span=document.createElement('span');span.className='zl-studio-title-char';span.textContent=c;span.style.setProperty('--char-in',(0.82+charIndex++*.045).toFixed(3)+'s');wrapper.append(span)}
     frag.append(wrapper);
    });
    child.replaceWith(frag);
   }else if(child.nodeType===1)splitText(child);
  }
 }
 title.querySelectorAll('.zl-studio-title-line').forEach(splitText);
 patterns.forEach((rows,i)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('zl-studio-pixel');svg.setAttribute('viewBox','0 0 9 9');svg.setAttribute('shape-rendering','crispEdges');svg.style.setProperty('--pixel-in',(0.08+i*.095)+'s');svg.style.setProperty('--pixel-out',(0.73+i*.20)+'s');
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{if(palette[key]){const r=document.createElementNS('http://www.w3.org/2000/svg','rect');r.setAttribute('x',x);r.setAttribute('y',y);r.setAttribute('width','1.02');r.setAttribute('height','1.02');r.setAttribute('fill',palette[key]);svg.append(r)}}));pixelLine.append(svg);
 });
 runway.classList.add('is-animated');
 let visible=false,raf=0,last=0,poses=[],W=0,H=0,cw=0,dirty=true,played=false,headBottom=0,footerSpace=0;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const phase=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 function measure(){
  W=stage.clientWidth;H=stage.clientHeight;
  const head=stage.querySelector('.zl-studio-scene-head');headBottom=head.offsetTop+head.offsetHeight;footerSpace=H<440?24:Math.max(46,H*.06);
  cw=Math.max(24,Math.min(W*(W<650?.26:.18),H*(H<440?.23:.245),245,(H-headBottom-footerSpace-14)/2.35));
  stage.style.setProperty('--studio-story-width',cw+'px');poses=[];dirty=false;
 }
 function target(i,p){
  const slot=i-1,center=W*.5,short=H<440;
  const cy=H*(short?.69:.65),spread=Math.min(W*.28,cw*1.19);
  const fan=[center+slot*spread,cy+Math.abs(slot)*cw*.13,slot*13,1,1];
  const scatter=[center+slot*Math.min(W*.37,spread*1.72),H*(i===1?(short?.64:.68):(i===0?.61:.73)),slot*22,.91,1];
  const pile=[center+slot*cw*.065,cy+slot*cw*.045,slot*8,1.02,1];
  const R=Math.max(cw*1.7,Math.min(W*.43,H*.7)),step=2*Math.asin(Math.min(.9,cw*1.14/(2*R)));
  const theta=slot*step+mix(.24,-.24,phase(p,.44,.70));
  const wheel=[center+R*Math.sin(theta),cy+R*(1-Math.cos(theta)),theta*180/Math.PI,1,1];
  const hero=[center,cy,0,1.06,1];
  const end=i===1?hero:[center+slot*cw*.18,cy+cw*.2,slot*4,.75,0];
  if(p<.19)return blend(fan,scatter,phase(p,.02,.19));
  if(p<.35)return blend(scatter,pile,phase(p,.19,.35));
  if(p<.49)return blend(pile,wheel,phase(p,.35,.49));
  if(p<.71)return wheel;
  return blend(wheel,end,phase(p,.71,.96));
 }
 function tick(now){
  raf=0;if(!visible)return;if(dirty||!W)measure();
  const rect=runway.getBoundingClientRect(),pinTop=parseFloat(getComputedStyle(stage).top)||0;
  const p=clamp((pinTop-rect.top)/Math.max(1,runway.offsetHeight-H));
  const dt=last?Math.min(64,now-last):16.67;last=now;
  let moving=false;
  for(let i=0;i<cards.length;i++){
   const dest=target(i,p);
   const radians=dest[2]*Math.PI/180,targetScale=dest[3],halfW=cw*.5*targetScale,halfH=cw*(i===2?1/.5625:2)*.5*targetScale;
   const extentX=Math.abs(Math.cos(radians))*halfW+Math.abs(Math.sin(radians))*halfH,extentY=Math.abs(Math.sin(radians))*halfW+Math.abs(Math.cos(radians))*halfH;
   dest[0]=clamp(dest[0],extentX+9,W-extentX-9);
   dest[1]=clamp(dest[1],headBottom+extentY+6,Math.max(headBottom+extentY+6,H-footerSpace-extentY));
   if(!poses[i])poses[i]=dest.slice();
   const k=1-Math.pow(1-(.067+i*.009),dt/16.67);
   poses[i]=poses[i].map((v,j)=>{const d=dest[j]-v;if(Math.abs(d)>(j===4?.002:.06))moving=true;return Math.abs(d)<(j===4?.002:.06)?dest[j]:v+d*k});
   const [x,y,r,scale,opacity]=poses[i];
   cards[i].style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+r+'deg) scale('+scale+')';
   cards[i].style.opacity=opacity;cards[i].style.zIndex=i===1?3:2;
  }
  progress.style.transform='scaleX('+p+')';cue.style.opacity=1-phase(p,.66,.94);
  if(!played&&rect.top<innerHeight*.85){played=true;runway.classList.add('is-playing')}
  if(moving)raf=requestAnimationFrame(tick)
 }
 const request=()=>{if(visible&&!raf)raf=requestAnimationFrame(tick)};
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;
  if(visible){dirty=true;last=0;request()}
  else{if(raf)cancelAnimationFrame(raf);raf=0;last=0}
 },{threshold:0,rootMargin:'0px 0px 0px 0px'});
 observer.observe(runway);
 window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',()=>{dirty=true;request()},{passive:true});

}
// Multilingual captions: one scroll-driven artwork and a kinetic headline.
const langSection=root.querySelector('.zl-languages');
if(langSection&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){
 const runway=langSection.querySelector('.zl-language-runway'),stage=langSection.querySelector('.zl-language-pinned'),visual=langSection.querySelector('.zl-language-visual');
 const title=langSection.querySelector('.zl-language-title');
 let letter=0;
 title.querySelectorAll('.zl-lang-line').forEach(line=>{
  const words=line.textContent.split(' ');line.replaceChildren();
  words.forEach((word,i)=>{if(i)line.append(document.createTextNode(' '));
   const group=document.createElement('span');group.className='zl-lang-word';group.setAttribute('aria-hidden','true');
   Array.from(word).forEach(c=>{const span=document.createElement('span');span.className='zl-lang-char';span.textContent=c;span.style.setProperty('--lang-delay',(.18+letter++*.052)+'s');group.append(span)});line.append(group);
  });
 });
 langSection.querySelectorAll('[data-language]').forEach((b,i)=>b.style.setProperty('--language-index',i));
 langSection.classList.add('zl-lang-enhanced');
 let active=false,frame=0,last=0,pose=0,started=false,init=false;
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
 const smoothstep=t=>t*t*(3-2*t);
 function render(now){
  frame=0;if(!active)return;
  const rect=runway.getBoundingClientRect(),h=window.innerHeight,sticky=getComputedStyle(stage).position==='sticky';
  let raw=sticky?clamp((h*.6-rect.top)/Math.max(1,runway.offsetHeight-stage.offsetHeight+h*.6-76)):clamp((h-visual.getBoundingClientRect().top)/(h*.8));
  const target=smoothstep(raw),dt=last?Math.min(60,now-last):16.67;last=now;
  if(!init){pose=target;init=true}
  pose+=(target-pose)*(1-Math.pow(.89,dt/16.67));
  const v=pose,angle=(1-v)*-7;
  langSection.style.setProperty('--lang-photo-tilt',angle.toFixed(3)+'deg');
  langSection.style.setProperty('--lang-photo-yaw',((1-v)*-12).toFixed(2)+'deg');
  langSection.style.setProperty('--lang-photo-scale',(.84+.16*v).toFixed(3));
  langSection.style.setProperty('--lang-photo-lift',((1-v)*34).toFixed(2)+'px');
  langSection.style.setProperty('--lang-photo-zoom',(1.12-.12*v).toFixed(3));
  langSection.style.setProperty('--lang-caption-lift',((1-v)*12).toFixed(2)+'px');
  langSection.style.setProperty('--lang-caption-scale',(.94+.06*v).toFixed(3));
  if(!started&&rect.top<h*.85){started=true;langSection.classList.add('zl-lang-playing')}
  if(Math.abs(pose-target)>.001)frame=requestAnimationFrame(render);
 }
 const request=()=>{if(active&&!frame)frame=requestAnimationFrame(render)};
 const watcher=new IntersectionObserver(entries=>{active=entries[0].isIntersecting;
  if(active){init=false;last=0;request()}
  else {if(frame)cancelAnimationFrame(frame);frame=0}
 },{threshold:0});
 watcher.observe(runway);window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request,{passive:true});
 langSection.addEventListener('focusin',()=>{if(!started){started=true;langSection.classList.add('zl-lang-playing')}});
}
// Brand Kit: hero-style physical card motion, followed by a precise assembly into the kit.
const brand=root.querySelector('.zl-brand');
if(brand&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){
 const runway=brand.querySelector('.zl-brand-runway'),stage=brand.querySelector('.zl-brand-pinned'),header=brand.querySelector('.zl-brand-head');
 const cards=[...brand.querySelectorAll('.zl-brand-motion-card')],slots=[...brand.querySelectorAll('.zl-brand-mini .zl-photo')],swatches=[...brand.querySelectorAll('.zl-swatch-row i')],details=[...brand.querySelectorAll('.zl-brand-detail')],bar=brand.querySelector('.zl-brand-progress i'),cue=brand.querySelector('.zl-brand-motion-footer span');
 let index=0;
 brand.querySelectorAll('.zl-brand-line').forEach(line=>{const words=line.textContent.split(' ');line.replaceChildren();
  words.forEach((word,i)=>{if(i)line.append(document.createTextNode(' '));const wrap=document.createElement('span');wrap.className='zl-brand-word';wrap.setAttribute('aria-hidden','true');
   for(const ch of word){const span=document.createElement('span');span.className='zl-brand-char';span.style.setProperty('--brand-delay',(.15+index++*.045)+'s');span.textContent=ch;wrap.append(span)}line.append(wrap);
  });
 });
 brand.classList.add('zl-brand-enhanced');
 let active=false,frame=0,last=0,stageW=0,stageH=0,cardW=0,cardH=0,headBottom=0,slotPos=[],poses=[],dirty=true,played=false,fp=0,initialized=false;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const phase=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t)};
 const blend=(a,b,t)=>a.map((v,j)=>mix(v,b[j],t));
 function localRect(el){
  let x=0,y=0,n=el;
  while(n&&n!==stage){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}
  return [x+el.offsetWidth*.5,y+el.offsetHeight*.5,el.offsetWidth,el.offsetHeight]
 }
 function measure(){
  stageW=stage.clientWidth;stageH=stage.clientHeight;
  const headerRect=header.getBoundingClientRect(),stageRect=stage.getBoundingClientRect();
  headBottom=headerRect.bottom-stageRect.top;
  cardW=Math.max(72,Math.min(stageW*.17,stageH*.255,(stageH-headBottom-59)*.43,220));cardH=cardW*1.77778;
  slotPos=slots.map(localRect);poses=[];dirty=false;
 }
 function target(i,p){
  const slot=i-1,cx=stageW*.5,cy=headBottom+(stageH-headBottom-54)*.53;
  const fan=[cx+slot*cardW*1.17,cy+Math.abs(slot)*cardW*.14,slot*13,cardW,cardH,1];
  const scatter=[cx+slot*Math.min(stageW*.34,cardW*1.92),cy+slot*cardW*.18,slot*23,cardW*.92,cardH*.92,1];
  const pile=[cx+slot*cardW*.055,cy+slot*cardW*.055,slot*8,cardW*.99,cardH*.99,1];
  const R=Math.max(cardW*2,Math.min(stageW*.41,stageH*.65)),step=2*Math.asin(Math.min(.9,cardW*1.16/(2*R)));
  const theta=slot*step+mix(.20,-.20,phase(p,.39,.57));
  const wheel=[cx+R*Math.sin(theta),cy+R*(1-Math.cos(theta)),theta*180/Math.PI,cardW,cardH,1];
  const [x,y,w,h]=slotPos[i],end=[x,y,0,w,h,1-phase(p,.94,1)];
  let pose=p<.18?blend(fan,scatter,phase(p,.025,.18)):p<.32?blend(scatter,pile,phase(p,.18,.32)):p<.43?blend(pile,wheel,phase(p,.32,.43)):p<.57?wheel:blend(wheel,end,phase(p,.57,.91));
  // Keep the posters clear of the text and scroll indicator until they move into their final slots.
  if(p<.57){
   const rad=pose[2]*Math.PI/180,hx=Math.abs(Math.cos(rad))*pose[3]/2+Math.abs(Math.sin(rad))*pose[4]/2,hy=Math.abs(Math.sin(rad))*pose[3]/2+Math.abs(Math.cos(rad))*pose[4]/2;
   pose[0]=clamp(pose[0],hx+10,stageW-hx-10);pose[1]=clamp(pose[1],headBottom+hy+9,Math.max(headBottom+hy+9,stageH-hy-49));
  }
  if(p>=.91)pose=end;
  return pose;
 }
 function paint(now){
  frame=0;if(!active)return;
  const sticky=getComputedStyle(stage).position==='sticky',rect=runway.getBoundingClientRect(),pinTop=76;
  if(dirty)measure();
  const raw=sticky?clamp((pinTop-rect.top)/Math.max(1,runway.offsetHeight-stageH)):clamp((innerHeight-header.getBoundingClientRect().top)/(innerHeight*.75));
  const dt=last?Math.min(60,now-last):16.67;last=now;
  if(!initialized){fp=raw;initialized=true}
  fp+=(raw-fp)*(1-Math.pow(.89,dt/16.67));
  let moving=Math.abs(raw-fp)>.001;
  if(!played&&rect.top<innerHeight*.9){played=true;brand.classList.add('zl-brand-playing')}
  const picture=sticky?phase(fp,.40,.78):phase(fp,0,.8),kit=sticky?phase(fp,.48,.79):phase(fp,.05,.8);
  const style=brand.style;
  style.setProperty('--brand-photo-opacity',sticky?picture:mix(.45,1,picture));
  style.setProperty('--brand-photo-x',((1-picture)*-48)+'px');style.setProperty('--brand-photo-angle',((1-picture)*-6)+'deg');
  style.setProperty('--brand-photo-scale',(.72+.28*picture));style.setProperty('--brand-photo-clip',sticky?((1-picture)*18)+'%':'0%');
  style.setProperty('--brand-kit-opacity',sticky?kit:mix(.55,1,kit));style.setProperty('--brand-kit-x',((1-kit)*58)+'px');style.setProperty('--brand-kit-y',((1-kit)*28)+'px');style.setProperty('--brand-kit-scale',(.88+.12*kit));
  swatches.forEach((el,i)=>{const q=sticky?phase(fp,.62+i*.035,.84+i*.035):phase(fp,.04+i*.035,.60+i*.035);
   el.style.setProperty('--sw-opacity',sticky?q:mix(.5,1,q));el.style.setProperty('--sw-scale',.25+.75*q);el.style.setProperty('--sw-y',((1-q)*(-34+i*13))+'px');el.style.setProperty('--sw-angle',((1-q)*(i-1.5)*14)+'deg');
  });
  details.forEach((el,i)=>{const q=sticky?phase(fp,.68+i*.05,.88+i*.04):phase(fp,.20+i*.10,.80);el.style.setProperty('--detail-opacity',sticky?q:mix(.5,1,q));el.style.setProperty('--detail-y',((1-q)*16)+'px')});
  if(sticky){
   cards.forEach((el,i)=>{const desired=target(i,fp);if(!poses[i])poses[i]=desired.slice();const k=1-Math.pow(1-(.073+i*.011),dt/16.67);
    poses[i]=poses[i].map((v,j)=>{const d=desired[j]-v;if(Math.abs(d)>(j===5?.003:.08))moving=true;return Math.abs(d)<(j===5?.003:.08)?desired[j]:v+d*k});
    const [x,y,r,w,h,o]=poses[i];el.style.width=w+'px';el.style.height=h+'px';el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+r+'deg)';el.style.opacity=o;el.style.zIndex=i===1?2:1;
   });
   const maxError=poses.reduce((max,pose,i)=>Math.max(max,Math.abs(pose[0]-slotPos[i][0]),Math.abs(pose[1]-slotPos[i][1]),Math.abs(pose[3]-slotPos[i][2]),Math.abs(pose[4]-slotPos[i][3])),0);
   const handoff=fp>.91&&maxError<15?phase(fp,.91,.985):0;
   style.setProperty('--brand-slot-opacity',handoff);cards.forEach((el,i)=>{el.style.opacity=poses[i][5]*(1-handoff)});
   bar.style.transform='scaleX('+raw+')';cue.style.opacity=1-phase(fp,.78,.98);
  }else style.setProperty('--brand-slot-opacity',1);
  if(moving)frame=requestAnimationFrame(paint);
 }
 const request=()=>{if(active&&!frame)frame=requestAnimationFrame(paint)};
 const io=new IntersectionObserver(entries=>{active=entries[0].isIntersecting;
  if(active){dirty=true;last=0;initialized=false;request()}
  else{if(frame)cancelAnimationFrame(frame);frame=0;last=0}
 },{threshold:0});io.observe(runway);
 window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',()=>{dirty=true;request()},{passive:true});
}
// Workflow storyboard: each step takes centre stage, then all three resolve into a clean grid.
const workflow=root.querySelector('.zl-workflow');
if(workflow&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const runway=workflow.querySelector('.zl-workflow-runway'),stage=workflow.querySelector('.zl-workflow-pinned'),grid=workflow.querySelector('.zl-workflow-grid'),cards=[...grid.querySelectorAll('.zl-workflow-card')],bar=workflow.querySelector('.zl-workflow-track i'),nodes=[...workflow.querySelectorAll('.zl-workflow-track b')],cue=workflow.querySelector('.zl-workflow-cue');
 let idx=0;
 workflow.querySelectorAll('.zl-workflow-line').forEach(line=>{
  const words=line.textContent.split(' ');line.replaceChildren();words.forEach((word,i)=>{if(i)line.append(' ');const wrap=document.createElement('span');wrap.className='zl-workflow-word';wrap.setAttribute('aria-hidden','true');for(const ch of word){const span=document.createElement('span');span.className='zl-workflow-char';span.textContent=ch;span.style.setProperty('--wf-delay',(.02+idx++*.024)+'s');wrap.append(span)}line.append(wrap)});
 });
 workflow.classList.add('zl-workflow-enhanced');
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const phase=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t)};
 const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 let frame=0,last=0,poses=[],width=0,height=0,cw=0,ch=0,dirty=true,fp=0,initialized=false,entered=false,introStart=null,introDone=false;
 function measure(){
  width=grid.clientWidth;height=grid.clientHeight;cw=(width-36)/3;grid.style.setProperty('--wf-card',cw+'px');ch=Math.max(...cards.map(c=>c.offsetHeight));poses=[];dirty=false;
 }
 function focused(i,selected){
  const d=i-selected,abs=Math.abs(d),dir=Math.sign(d);
  const scale=Math.min(1.22,(height-16)/Math.max(ch,1));
  const x=width*(d===0?.5:.5+dir*(abs===1?.335:.445));
  return [x,height*.51+(abs?Math.min(34,abs*18):0),d===0?0:dir*(abs===1?10:17),d===0?scale:abs===1?.76:.57,d===0?1:abs===1?.85:.55,d===0?1:0];
 }
 function fanPose(i){
  const d=i-1;
  return [width*(.5+d*.285),height*.53+Math.abs(d)*22,d*12,.82,1,1];
 }
 function entrancePose(i,dest,elapsed){
  // Centre first, then the outside cards, rising from below in a soft spring.
  const delay=[115,0,215][i]||0,t=clamp((elapsed-delay)/780),v=t-1;
  const spring=1+2.15*v*v*v+1.15*v*v;
  const d=i-1,start=[width*(.5+d*.065),height+ch*.55,d*4+8,.70,1,1];
  return blend(start,dest,spring);
 }
 function target(i,p){
  const fan=fanPose(i);
  const flat=[cw/2+i*(cw+18),height*.51,0,1,1,1];
  if(p<.12)return fan;
  if(p<.24)return blend(fan,focused(i,0),phase(p,.12,.24));
  if(p<.29)return focused(i,0);
  if(p<.40)return blend(focused(i,0),focused(i,1),phase(p,.29,.40));
  if(p<.54)return focused(i,1);
  if(p<.65)return blend(focused(i,1),focused(i,2),phase(p,.54,.65));
  if(p<.78)return focused(i,2);
  return blend(focused(i,2),flat,phase(p,.78,.94));
 }
 function paint(now){
  frame=0;
  const sticky=getComputedStyle(stage).position==='sticky',rect=runway.getBoundingClientRect();
  // The native scroll position is authoritative, even if observer callbacks arrive late.
  if(rect.bottom< -innerHeight*.25||rect.top>innerHeight*1.25){
   last=0;initialized=false;
   if(rect.top>innerHeight*1.25){introStart=null;introDone=false}
   return;
  }
  if(sticky){
   if(!workflow.classList.contains('zl-workflow-ready')){workflow.classList.add('zl-workflow-ready');dirty=true}
   if(dirty)measure();
   if(!Number.isFinite(cw)||cw<=0||height<=0){workflow.classList.remove('zl-workflow-ready');cards.forEach(el=>{el.style.removeProperty('transform');el.style.removeProperty('opacity');el.style.removeProperty('z-index')});dirty=true;return}
  }else{
   workflow.classList.remove('zl-workflow-ready');
   dirty=true;initialized=false;
  }
  const raw=sticky?clamp((76-rect.top)/Math.max(1,runway.offsetHeight-stage.offsetHeight)):0;
  const dt=last?Math.min(55,Math.max(1,now-last)):16.67;last=now;
  if(!entered&&rect.top<innerHeight*.9){entered=true;workflow.classList.add('zl-workflow-playing')}
  if(!sticky){
   cards.forEach((el,i)=>{const b=el.getBoundingClientRect(),q=phase((innerHeight-b.top)/(Math.min(innerHeight,450)),.04,.82);el.style.setProperty('--wf-mobile-opacity',mix(.68,1,q));el.style.setProperty('--wf-mobile-y',((1-q)*32)+'px');el.style.setProperty('--wf-mobile-angle',((1-q)*(i%2?5:-5))+'deg');el.style.setProperty('--wf-mobile-scale',mix(.92,1,q));el.style.removeProperty('transform');el.style.removeProperty('opacity');el.style.setProperty('--wf-caption',1)});
   return;
  }
  if(!initialized){fp=raw;initialized=true}
  if(!introDone&&raw>=.24){introDone=true;introStart=null}
  if(!introDone&&introStart===null&&grid.getBoundingClientRect().top<innerHeight*.98)introStart=now;
  if(introStart!==null&&now-introStart>=995){introDone=true;introStart=null}
  const introActive=introStart!==null;
  fp+=(raw-fp)*(1-Math.pow(.87,dt/16.67));let moving=introActive||Math.abs(raw-fp)>.0008;
  cards.forEach((el,i)=>{
   const dest=target(i,fp);if(!poses[i])poses[i]=dest.slice();
   if(introActive)poses[i]=entrancePose(i,dest,now-introStart);
   const k=1-Math.pow(1-(.075+i*.009),dt/16.67);
   if(!introActive)poses[i]=poses[i].map((v,j)=>{const diff=dest[j]-v,tol=j<3?.045:.002;if(Math.abs(diff)>tol)moving=true;return Math.abs(diff)<tol?dest[j]:v+diff*k});
   const [x,y,r,scale,opacity,caption]=poses[i];
   el.style.transform='translate3d('+(x-cw/2)+'px,'+(y-el.offsetHeight/2)+'px,0) rotate('+r+'deg) scale('+scale+')';el.style.opacity=opacity;el.style.zIndex=introActive?([2,3,1][i]):Math.round(scale*100);
   el.style.setProperty('--wf-caption',caption);el.style.setProperty('--wf-caption-y',((1-caption)*14)+'px');
  });
  bar.style.transform='scaleX('+raw+')';cue.style.opacity=1-phase(fp,.80,.99);
  nodes.forEach((el,i)=>{const q=phase(fp,i===0?0:i===1?.29:.54,i===0?.24:i===1?.4:.65);el.classList.toggle('is-complete',q>.5);el.style.setProperty('--wf-node',.65+.35*q)});
  if(moving)frame=requestAnimationFrame(safePaint);
 }
 // Fail open: a rendering exception must not leave content hidden.
 function safePaint(now){
  try{paint(now)}catch(error){
   workflow.classList.remove('zl-workflow-enhanced','zl-workflow-ready','zl-workflow-playing');
   cards.forEach(el=>{el.style.removeProperty('transform');el.style.removeProperty('opacity');el.style.removeProperty('z-index');el.style.removeProperty('--wf-caption');el.style.removeProperty('--wf-caption-y')});
   window.removeEventListener('scroll',request);
   console.warn('Workflow animation unavailable; showing the standard layout.',error);
  }
 }
 const request=()=>{if(!frame&&workflow.classList.contains('zl-workflow-enhanced'))frame=requestAnimationFrame(safePaint)};
 window.addEventListener('scroll',request,{passive:true});
 window.addEventListener('resize',()=>{dirty=true;request()},{passive:true});
 window.addEventListener('pageshow',request);
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(request,{rootMargin:'25% 0px',threshold:0});
  observer.observe(runway);
 }
 request();
}
// The closing scene keeps native FAQ semantics, a scroll-driven flight, and a staggered footer.
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const faq=root.querySelector('.zl-faq'),finale=root.querySelector('.zl-final'),footer=document.querySelector('.interactive-footer');
 function kineticTitle(section){
  let idx=0;section.querySelectorAll('.zl-finale-line').forEach(line=>{
   const words=line.textContent.split(' ');line.replaceChildren();words.forEach((word,i)=>{if(i)line.append(' ');const wrap=document.createElement('span');wrap.className='zl-finale-word';wrap.setAttribute('aria-hidden','true');for(const ch of word){const span=document.createElement('span');span.className='zl-finale-char';span.textContent=ch;span.style.setProperty('--fin-delay',(.1+idx++*.038)+'s');wrap.append(span)}line.append(wrap)});
  });
  section.classList.add('zl-finale-enhanced');
  const play=()=>section.classList.add('zl-finale-playing');
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){play();observer.disconnect()}},{threshold:.08});observer.observe(section);
  section.addEventListener('focusin',play,{once:true});
 }
 if(faq){
  kineticTitle(faq);
  faq.querySelectorAll('details').forEach((details,i)=>{
   details.style.setProperty('--faq-delay',(.13+i*.10)+'s');
   const summary=details.querySelector('summary');let animation=null,closing=false;
   summary.addEventListener('click',e=>{
    if(!details.animate)return;e.preventDefault();
    const start=details.getBoundingClientRect().height,willOpen=animation?closing:!details.open;
    if(animation){animation.cancel();animation=null}
    details.style.height='auto';details.style.overflow='hidden';
    if(willOpen)details.open=true;
    const end=willOpen?details.getBoundingClientRect().height:summary.offsetHeight+2;
    closing=!willOpen;
    animation=details.animate([{height:start+'px'},{height:end+'px'}],{duration:340,easing:'cubic-bezier(.2,.76,.2,1)',fill:'both'});
    animation.onfinish=()=>{if(closing)details.open=false;animation.cancel();animation=null;details.style.height='';details.style.overflow=''};
   });
  });
 }
 if(finale){
  kineticTitle(finale);
  const runway=finale.querySelector('.zl-finale-runway'),stage=finale.querySelector('.zl-finale-stage');
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t),phase=(p,a,b)=>ease(clamp((p-a)/(b-a)));
  let active=false,frame=0,last=0,fp=0,ready=false;
  function paint(now){
   frame=0;if(!active)return;const rect=runway.getBoundingClientRect(),sticky=getComputedStyle(stage).position==='sticky',w=stage.clientWidth,h=stage.clientHeight;
   const raw=sticky?clamp((76-rect.top)/Math.max(1,runway.offsetHeight-h)):clamp((innerHeight-rect.top)/(innerHeight*.9));
   const dt=last?Math.min(55,Math.max(1,now-last)):16.67;last=now;if(!ready){fp=raw;ready=true}fp+=(raw-fp)*(1-Math.pow(.88,dt/16.67));
   const p=fp,grow=sticky?phase(p,0,.64):phase(p,0,.8),style=finale.style;
   style.setProperty('--fin-inset',(sticky?mix(9,0,grow):mix(3,0,grow))+'%');style.setProperty('--fin-radius',mix(34,0,grow)+'px');
   // Flight climbs from the left to the upper right, then settles clear of the headline.
   const launch=phase(p,.02,.72),settle=phase(p,.72,1),arc=Math.sin(launch*Math.PI);
   const planeX=mix(w*.075,w*.81,launch)-w*.025*settle;
   const planeY=mix(h*.56,h*.03,launch)-h*.12*arc+h*.015*settle;
   style.setProperty('--fin-plane-x',planeX+'px');style.setProperty('--fin-plane-y',planeY+'px');style.setProperty('--fin-plane-r',mix(-28,22,launch)-12*settle+'deg');style.setProperty('--fin-plane-s',mix(.72,1,launch));
   style.setProperty('--fin-loop-x',mix(w*.81,w*.72,phase(p,.12,.92))+'px');style.setProperty('--fin-loop-y',mix(h*.15,h*.65,phase(p,.12,.92))+'px');style.setProperty('--fin-loop-r',mix(-32,18,p)+'deg');style.setProperty('--fin-loop-s',mix(.65,1,phase(p,.10,.82)));
   style.setProperty('--fin-star-x',mix(w*.13,w*.07,phase(p,.18,.88))+'px');style.setProperty('--fin-star-y',mix(h*.17,h*.60,phase(p,.18,.88))+'px');style.setProperty('--fin-star-r',mix(-25,35,p)+'deg');style.setProperty('--fin-star-s',mix(.5,1,phase(p,.13,.82)));
   style.setProperty('--fin-title-y',mix(18,0,grow)+'px');style.setProperty('--fin-title-s',mix(.91,1,grow));
   if(Math.abs(raw-fp)>.0008)frame=requestAnimationFrame(paint);
  }
  const request=()=>{if(active&&!frame)frame=requestAnimationFrame(paint)};
  const watch=new IntersectionObserver(entries=>{active=entries[0].isIntersecting;if(active){ready=false;last=0;request()}else{if(frame)cancelAnimationFrame(frame);frame=0}},{threshold:0});watch.observe(runway);
  window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request,{passive:true});
 }
 if(footer){
  footer.classList.add('zl-footer-enhanced');
  const items=[...footer.querySelectorAll('.footer-grid>div'),footer.querySelector('.footer-bottom-bar')].filter(Boolean);
  const observe=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('zl-footer-visible');observe.unobserve(entry.target)}}),{threshold:.12});
  items.forEach((el,i)=>{el.style.setProperty('--footer-delay',(.05+Math.min(i,4)*.075)+'s');observe.observe(el);el.addEventListener('focusin',()=>el.classList.add('zl-footer-visible'),{once:true})});
 }
}
// 3D perspective ring. Repeats only for the mathematical wrap; the creative set is unique.
const gallery=root.querySelector('.zl-creative-slider');
if(gallery){
 const shots=[
  {group:['Brand','campaigns.'],url:'gallery-green-perfume.webp',type:'brand',kicker:'Maison Verdant',headline:'Wear the essence.',caption:'Nature, captured in every note.'},
  {group:['Festive','campaigns.'],url:'gallery-diwali.webp',type:'festive',headline:'Happy Diwali',caption:'May light and joy fill your home.'},
  {group:['3D','AI creatives.'],url:'gallery-butterfly.webp',type:'concept',kicker:'AI imagination',headline:'Ideas take flight.',caption:'Make the impossible visible.'},
  {group:['3D','billboards.'],url:'gallery-billboard.webp',type:'billboard',kicker:'Urban impact',headline:'Beyond every boundary.',caption:'Creativity in another dimension.'},
  {group:['SaaS','product campaigns.'],sheet:'tech-sheet',x:11.45,y:0,type:'tech',kicker:'Product launch',headline:'Work smarter. Create faster.',caption:'Your workflow, reimagined.'},
  {group:['AI','technology.'],sheet:'tech-sheet',x:88.55,y:0,type:'tech',kicker:'Intelligent systems',headline:'Powering what’s next.',caption:'Built for an AI-first world.'},
  {group:['Trending','AI concepts.'],sheet:'tech-sheet',x:11.45,y:100,type:'tech',kicker:'The agentic era',headline:'Meet the next workforce.',caption:'AI agents that turn ideas into action.'},
  {group:['Quote','creatives.'],sheet:'tech-sheet',x:88.55,y:100,type:'quote',headline:'“Small steps. Extraordinary journeys.”',caption:'Keep moving forward.'},
  {group:['Clean','catalogs.'],url:'gallery-sneakers.webp',type:'catalog',kicker:'Studio collection',headline:'Everyday motion.',caption:'Designed for wherever you go.'},
  {group:['Brand','campaigns.'],url:'gallery-skincare.webp',type:'brand',kicker:'Petal & Co.',headline:'A softer kind of glow.',caption:'Skin rituals, reimagined.'},
  {group:['Festive','campaigns.'],url:'gallery-christmas.webp',type:'festive',headline:'Merry Christmas',caption:'A season of warmth and wonder.'},
  {group:['Meta','ad creatives.'],url:'gallery-soda.webp',type:'ad',kicker:'Sparkling berry',headline:'Taste the wild.',caption:'A burst of bold berry flavour.'},
  {group:['Clean','catalogs.'],url:'gallery-bag.webp',type:'catalog',kicker:'Everyday collection',headline:'Carry it beautifully.',caption:'A thoughtful everyday essential.'}
 ];
 const ring=gallery.querySelector('.zl-slider-ring'),windowEl=gallery.querySelector('.zl-slider-window'),heading=gallery.querySelector('.zl-slider-heading'),bar=gallery.querySelector('.zl-slider-progress i'),prev=gallery.querySelector('[data-slider-prev]'),next=gallery.querySelector('[data-slider-next]'),play=gallery.querySelector('[data-slider-pause]'),announcement=gallery.querySelector('.zl-slider-announcement');
 const cards=[];const count=shots.length*2,step=360/count;
 for(let i=0;i<count;i++){
  const shot=shots[i%shots.length],card=document.createElement('article');card.className='zl-slider-poster'+(shot.type?' is-'+shot.type:'');card.setAttribute('aria-hidden','true');
  const art=document.createElement('div');art.className='zl-slider-img'+(shot.sheet?' '+shot.sheet:'');if(shot.url)art.style.backgroundImage='url(/zorvyn-landing/assets/'+shot.url+')';else{art.style.setProperty('--pic-x',shot.x+'%');art.style.setProperty('--pic-y',shot.y+'%')}
  const copy=document.createElement('div');copy.className='zl-slider-copy';
  if(shot.kicker){const small=document.createElement('small');small.textContent=shot.kicker;copy.append(small)}
  const strong=document.createElement('strong');strong.textContent=shot.headline;const desc=document.createElement('span');desc.textContent=shot.caption;copy.append(strong,desc);card.append(art,copy);ring.append(card);cards.push(card);
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let radius=900,cw=190,phase=0,target=0,active=false,paused=reduced.matches,hover=false,drag=null,frame=0,last=0,nearest=-1,autoClock=0,manual=false;
 function resize(){
  const w=windowEl.clientWidth,h=windowEl.clientHeight;cw=Math.round(Math.min(w<650?w*.44:w*.178,h*.48,248));
  radius=cw*1.19/(step*Math.PI/180);
  gallery.style.setProperty('--slider-card',cw+'px');gallery.style.setProperty('--slider-radius',radius+'px');paint();
 }
 function updateHeading(i){
  if(i===nearest)return;if(nearest>=0)cards[nearest].setAttribute('aria-hidden','true');cards[i].setAttribute('aria-hidden','false');nearest=i;const shot=shots[(i%shots.length+shots.length)%shots.length],em=document.createElement('em');em.textContent=shot.group[1];
  heading.replaceChildren(document.createTextNode(shot.group[0]+' '),em);heading.classList.remove('is-changing');if(!reduced.matches){void heading.offsetWidth;heading.classList.add('is-changing')}
  if(manual){announcement.textContent=shot.group.join(' ')+' '+shot.headline;manual=false}
 }
 function paint(){
  const w=windowEl.clientWidth;const limit=Math.min(44,Math.atan((w*.63)/radius)*180/Math.PI+step*.5);
  let center=0,min=Infinity;
  cards.forEach((el,i)=>{const a=((i*step+phase)%360+540)%360-180,abs=Math.abs(a);
   if(abs<min){min=abs;center=i}
   if(abs>limit){el.style.visibility='hidden';return}
   const r=a*Math.PI/180,c=Math.cos(r);el.style.visibility='visible';
   el.style.transform='translate3d('+(radius*Math.sin(r))+'px,0,'+(radius*(1-c))+'px) rotateY('+(-a)+'deg)';
   el.style.opacity=clamp(1-abs/145,.68,1);
  });
  updateHeading(center);bar.style.transform='scaleX('+((center%shots.length+1)/shots.length)+')';
 }
 const request=()=>{if(!frame&&active)frame=requestAnimationFrame(tick)};
 function tick(t){
  frame=0;if(!active)return;const dt=last?Math.min((t-last)/1000,.065):0;last=t;
  if(!drag){
   if(!paused&&!hover&&!reduced.matches){autoClock+=dt;if(autoClock>3.15){target-=step;autoClock=0}}
   if(reduced.matches)phase=target;else phase+=(target-phase)*(1-Math.exp(-5.4*dt));
   if(Math.abs(target-phase)<.025)phase=target;
  }
  paint();if((!paused&&!hover&&!reduced.matches)||Math.abs(target-phase)>.025||drag)request();
 }
 function move(dir){manual=true;autoClock=0;target=Math.round(target/step)*step-dir*step;if(reduced.matches){phase=target;paint()}else request()}
 function setPause(value){paused=value;play.setAttribute('aria-pressed',String(value));play.setAttribute('aria-label',value?'Play autoplay':'Pause autoplay');play.textContent=value?'▶':'Ⅱ';autoClock=0;if(!value)request()}
 prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));play.addEventListener('click',()=>setPause(!paused));gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}});
 windowEl.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,start:phase,id:e.pointerId,horizontal:false};windowEl.setPointerCapture(e.pointerId);autoClock=0;request()});
 windowEl.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.horizontal&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy))drag.horizontal=true;if(drag.horizontal){windowEl.classList.add('is-dragging');phase=drag.start+dx/cw*step;target=phase;paint()}});
 function finish(){if(!drag)return;manual=drag.horizontal;drag=null;windowEl.classList.remove('is-dragging');target=Math.round(phase/step)*step;request()}
 windowEl.addEventListener('pointerup',finish);windowEl.addEventListener('pointercancel',finish);windowEl.addEventListener('lostpointercapture',finish);
 windowEl.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});windowEl.addEventListener('pointerleave',()=>{hover=false;autoClock=0;request()});
 reduced.addEventListener('change',()=>{setPause(reduced.matches);request()});
 if('IntersectionObserver' in window){const io=new IntersectionObserver(e=>{active=e[0].isIntersecting;last=0;if(active){resize();request()}else if(frame){cancelAnimationFrame(frame);frame=0}},{threshold:.05});io.observe(gallery)}else{active=true;request()}
 window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)request()});
 resize();setPause(reduced.matches);
}
const demo=document.getElementById('zl-agent-demo');
if(demo){
 const play=document.getElementById('zl-agent-play'),approve=document.getElementById('zl-agent-approve'),live=document.getElementById('zl-agent-live'),note=document.getElementById('zl-agent-note'),rows=[...demo.querySelectorAll('.zl-agent-row')];
 let timers=[],autoPlayed=false;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function run(){
  timers.forEach(clearTimeout);timers=[];demo.classList.remove('is-approved');demo.classList.add('is-running');play.disabled=true;approve.disabled=true;approve.textContent='Approve demo plan';note.textContent='Preparing an example publishing plan…';live.textContent='Reading the campaign prompt…';
  rows.forEach(r=>{r.classList.remove('is-approved');r.classList.add('is-waiting');r.querySelector('.zl-agent-status').textContent='Proposed'});
  const later=(fn,ms)=>timers.push(setTimeout(fn,reduce?0:ms));
  later(()=>{live.textContent='Checking the three connected channels…';rows[0].classList.remove('is-waiting')},650);
  later(()=>{live.textContent='Preparing platform-specific publishing times…';rows[1].classList.remove('is-waiting')},1450);
  later(()=>{rows[2].classList.remove('is-waiting');live.textContent='Suggested schedule ready for review.';note.textContent='Review the suggested times before approval.';demo.classList.remove('is-running');play.disabled=false;approve.disabled=false},2400);
 }
 play.addEventListener('click',run);
 approve.addEventListener('click',()=>{demo.classList.add('is-approved');rows.forEach(r=>{r.classList.add('is-approved');r.querySelector('.zl-agent-status').textContent='Approved'});live.textContent='Demo plan approved.';note.textContent='Example only — no posts were published.';approve.textContent='Approved';approve.disabled=true});
 if(!reduce&&'IntersectionObserver' in window){const watcher=new IntersectionObserver(entries=>{if(!autoPlayed&&entries.some(e=>e.isIntersecting)){autoPlayed=true;watcher.disconnect();run()}},{threshold:.4});watcher.observe(demo)}
}
// Festival story: a viewport-triggered pixel-to-letter build and two-card fan.
const festival=document.querySelector('.zl-fest-motion');
if(festival && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 const heading=festival.querySelector('.zl-fest-animated-title'),pixelLine=heading.querySelector('.zl-fest-pixel-line'),runway=festival.querySelector('.zl-fest-runway'),stage=festival.querySelector('.zl-fest-pinned');
 const patterns=[
  ['....p....','...ppp...','...pwp...','....p....','..kkkkk..','.kpppppk.','..kpppk..','...kkk...','.........'],
  ['....p....','.p..k..p.','...kpk...','..kpppk..','pkpppppkp','..kpppk..','...kpk...','.p..k..p.','....p....'],
  ['....g....','...ggg...','..ggggg..','...gpg...','.ggggggg.','..gpgpg..','ggggggggg','...kkk...','...kkk...'],
  ['..p...p..','...p.p...','....p....','kkkkkkkkk','krrprrrrk','krkpkrrrk','krkpkrrrk','krkpkrrrk','kkkkkkkkk'],
  ['.........','..rr.rr..','.rrrrrrr.','krrrrrrrk','krrrrrrrk','.krrrrrk.','..krrrk..','...krk...','....k....']
 ];
 const colors={p:'#F59A43',k:'#202129',w:'#FFE4AA',g:'#4C7656',r:'#B74436'};
 let index=0;
 heading.querySelectorAll('.zl-fest-title-line').forEach((line,lineIndex)=>{
  const raw=line.textContent;line.replaceChildren();
  raw.split(' ').forEach((word,wi)=>{
   if(wi)line.append(document.createTextNode(' '));
   const group=document.createElement('span');group.className='zl-fest-title-word';group.setAttribute('aria-hidden','true');
   Array.from(word).forEach(c=>{const char=document.createElement('span');char.className='zl-fest-char';char.textContent=c;char.style.setProperty('--char-delay',(0.78+index*.044+lineIndex*.09).toFixed(3)+'s');index++;group.append(char)});
   line.append(group);
  });
 });
 patterns.forEach((rows,i)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 9 9');svg.setAttribute('shape-rendering','crispEdges');svg.setAttribute('aria-hidden','true');svg.classList.add('zl-fest-pixel');svg.style.setProperty('--pixel-delay',(.12+i*.075)+'s');svg.style.setProperty('--pixel-morph',(.70+i*.16)+'s');
  rows.forEach((row,y)=>Array.from(row).forEach((key,x)=>{if(colors[key]){const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');rect.setAttribute('x',x);rect.setAttribute('y',y);rect.setAttribute('width','1.02');rect.setAttribute('height','1.02');rect.setAttribute('fill',colors[key]);svg.append(rect)}}));pixelLine.append(svg);
 });
 const photoEls=Array.from(stage.querySelectorAll('.zl-fest-motion-photo'));
 const photoStage=stage.querySelector('.zl-fest-photo-stage'),title=stage.querySelector('.zl-fest-scene-title'),orbit=stage.querySelector('.zl-fest-platform-orbit'),progress=stage.querySelector('.zl-fest-progress i'),jump=stage.querySelector('.zl-fest-preview-jump'),cue=stage.querySelector('.zl-fest-scroll-cue');
 // Each artwork has a physical pose, independently interpolated from scroll position.
 runway.classList.add('zl-fest-scroll-active');stage.classList.add('zl-fest-motion-ready');
 let active=false,playing=false,raf=0,last=0,poses=[],w=0,h=0,cw=0,gate=0,dirty=true;
 const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
 const phase=(p,a,b)=>ease(clamp((p-a)/(b-a)));
 const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 function measure(){
  const area=photoStage.getBoundingClientRect();w=area.width;h=area.height;
  // A portrait card preserves the entire greeting and keeps clear of the heading.
  cw=Math.min(w*(w<620?.32:.19),h*(w<620?.235:.245),258);
  stage.style.setProperty('--festival-card-width',cw+'px');
  poses=[];dirty=false;
 }
 function target(i,p){
  const sign=i===0?-1:1,cx=w*.5;
  const fan=[cx+sign*cw*.58,h*.67+(i===0?5:0),sign*13,1];
  const scatter=[sign<0?Math.max(cw*.66,w*.16):Math.min(w-cw*.66,w*.84),h*(i===0?.51:.72),sign*(i===0?21:17),.92];
  const pile=[cx+sign*cw*.055,h*.61+sign*cw*.035,sign*9,1.07];
  const r=Math.min(w*.39,h*.78),step=2*Math.asin(Math.min(.85,cw*1.12/(2*r)));
  const turn=phase(p,.53,.73);
  const theta=sign*step*.5+mix(.26,-.26,turn);
  const wheel=[cx+r*Math.sin(theta),h*.67+r*(1-Math.cos(theta)),theta*180/Math.PI,1];
  const final=[cx+sign*cw*.72,h*.63,0,1.02];
  if(p<.18)return blend(fan,scatter,phase(p,.025,.18));
  if(p<.37)return blend(scatter,pile,phase(p,.18,.37));
  if(p<.53)return blend(pile,wheel,phase(p,.37,.53));
  if(p<.73)return wheel;
  return blend(wheel,final,phase(p,.73,.94));
 }
 function startTitle(){if(playing)return;playing=true;stage.classList.add('zl-fest-playing')}
 function tick(now){
  raf=0;if(!active)return;if(dirty)measure();
  if(!w||!h)return;
  const rect=runway.getBoundingClientRect(),pinTop=parseFloat(getComputedStyle(stage).top)||0,len=Math.max(1,runway.offsetHeight-stage.offsetHeight);
  const p=clamp((pinTop-rect.top)/len);
  const dt=clamp(last?now-last:16.67,1,55);last=now;
  let moving=false;
  for(let i=0;i<photoEls.length;i++){
   const desired=target(i,p);
   if(!poses[i])poses[i]=desired.slice();
   const k=1-Math.pow(1-(i===0?.075:.059),dt/16.67);
   poses[i]=poses[i].map((value,j)=>{const d=desired[j]-value;if(Math.abs(d)>.08)moving=true;return Math.abs(d)<.08?desired[j]:value+d*k});
   const [x,y,r,s]=poses[i];photoEls[i].style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+r+'deg) scale('+s+')';
   photoEls[i].style.zIndex=p>.22&&p<.48?(i===1?3:2):2;
  }
  // Signifiers appear only after the poster wheel has finished, then the preview can be opened.
  const targetGate=phase(p,.74,.96);gate=mix(gate,targetGate,1-Math.pow(.88,dt/16.67));
  if(Math.abs(gate-targetGate)>.003)moving=true;
  orbit.style.opacity=gate;orbit.style.transform='translateY('+((1-gate)*12)+'px) scale('+(.86+gate*.14)+')';
  jump.style.opacity=gate;jump.style.pointerEvents=gate>.95?'auto':'none';jump.tabIndex=gate>.95?0:-1;
  cue.style.opacity=1-phase(p,.58,.90);
  progress.style.transform='scaleX('+p+')';
  if(p>.015)startTitle();
  if(moving)raf=requestAnimationFrame(tick);
 }
 const request=()=>{if(active&&!raf)raf=requestAnimationFrame(tick)}
 const watch=new IntersectionObserver(entries=>{
  active=entries[0].isIntersecting;
  if(active){last=0;dirty=true;request();startTitle()}
  else{if(raf)cancelAnimationFrame(raf);raf=0;playing=false;stage.classList.remove('zl-fest-playing');poses=[];gate=0;last=0;}
 },{threshold:0,rootMargin:'0px 0px -7% 0px'});watch.observe(runway);
 window.addEventListener('scroll',request,{passive:true});
 window.addEventListener('resize',()=>{dirty=true;request()},{passive:true});
 // Keyboard navigation and reduced-motion users retain the normal platform preview.
 stage.addEventListener('focusin',startTitle);
 request();

}
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('zl-visible');observer.unobserve(e.target)}}),{threshold:.08});root.querySelectorAll('.zl-reveal').forEach(el=>observer.observe(el));root.classList.add('zl-enhanced')}
})();


/* Photo trail: isolated creative playground. Existing scroll sequences remain untouched. */
(() => {
  const root = document.querySelector(".zl");
  const anchor = root?.querySelector("#faq");
  if (!anchor || root.querySelector("#photo-trail")) return;

  const assets = "/zorvyn-landing/assets/";
  const artworks = [
    { file:"gallery-green-perfume.webp", alt:"Green perfume product campaign" },
    { file:"gallery-diwali.webp", alt:"Festive Diwali artwork" },
    { file:"gallery-butterfly.webp", alt:"Surreal butterfly creative" },
    { file:"gallery-billboard.webp", alt:"Architectural billboard artwork" },
    { file:"gallery-sneakers.webp", alt:"Sneaker product catalog" },
    { file:"gallery-skincare.webp", alt:"Skincare brand campaign" },
    { file:"gallery-christmas.webp", alt:"Festive Christmas artwork" },
    { file:"gallery-soda.webp", alt:"Berry soda advertisement" },
    { file:"gallery-bag.webp", alt:"Fashion accessory campaign" }
  ];
  const section = document.createElement("section");
  section.id = "photo-trail";
  section.className = "zl-photo-trail";
  section.setAttribute("aria-labelledby", "zl-photo-trail-title");
  section.innerHTML = `
    <div class="zl-wrap">
      <div class="zl-trail-stage">
        <div class="zl-trail-gallery" aria-hidden="true"></div>
        <div class="zl-trail-layer" aria-hidden="true"></div>
        <div class="zl-trail-copy">
          <h2 id="zl-photo-trail-title">Let your ideas<br><em>leave a mark.</em></h2>
          <p class="zl-trail-description">Explore brand campaigns, product photography and social-first artwork.</p>
          <a class="zl-button" href="/signup">Start creating <span aria-hidden="true">→</span></a>
        </div>
        <div class="zl-trail-footer">
          <span class="zl-trail-hint"><span class="zl-trail-pointer" aria-hidden="true"></span>Move your cursor to reveal artwork</span>
        </div>
      </div>
    </div>`;
  anchor.before(section);
  const stage = section.querySelector(".zl-trail-stage");
  const gallery = stage.querySelector(".zl-trail-gallery");
  const layer = stage.querySelector(".zl-trail-layer");
  // Three existing images give the section a static composition on touch and reduced-motion devices.
  [0, 3, 7].forEach((index, position) => {
    const image = new Image();
    image.src = assets + artworks[index].file;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.className = "zl-trail-static zl-trail-static-" + position;
    gallery.append(image);
  });

  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const maxCards = 8;
  const slots = [];
  let ready = [];
  let started = false;
  let active = false;
  let last = null;
  let lastTime = 0;
  let next = 0;
  let sequence = 0;
  let paintOrder = 0;

  function clear() {
    last = null;
    lastTime = 0;
    slots.forEach(slot => {
      if (slot.animation) slot.animation.cancel();
      slot.animation = null;
      slot.el.style.visibility = "hidden";
    });
    stage.classList.remove("is-tracing");
    paintOrder = 0;
  }

  function prepare() {
    if (started || !motion.matches || !fine.matches || !("animate" in Element.prototype)) return;
    started = true;
    // Decode known local artwork ahead of first pointer animation. Never show broken cards.
    artworks.forEach(art => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => { ready.push(art); };
      image.src = assets + art.file;
    });
    for (let i = 0; i < maxCards; i++) {
      const element = document.createElement("div");
      element.className = "zl-trail-card";
      element.style.visibility = "hidden";
      layer.append(element);
      slots.push({ el: element, animation: null });
    }
  }

  function sync() {
    active = motion.matches && fine.matches && "animate" in Element.prototype;
    stage.classList.toggle("can-trace", active);
    if (!active) clear();
    else if (visible) prepare();
  }

  let visible = false;
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible && active) prepare();
      if (!visible) clear();
    }, { rootMargin: "220px 0px" });
    observer.observe(section);
  } else {
    visible = true;
  }
  motion.addEventListener?.("change", sync);
  fine.addEventListener?.("change", sync);
  sync();

  stage.addEventListener("pointermove", event => {
    if (!active || event.pointerType !== "mouse") return;
    if (!started) prepare();
    if (ready.length < 2 || slots.length !== maxCards) return;
    // Keep the CTA and all of the original page controls fully interactive.
    if (event.target instanceof Element && event.target.closest("a, button")) {
      last = null;
      return;
    }

    const now = performance.now();
    const distance = last ? Math.hypot(event.clientX - last.x, event.clientY - last.y) : Infinity;
    if (distance < 72 || now - lastTime < 70) return;
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const current = slots[next++ % maxCards];
    const art = ready[sequence++ % ready.length];
    const width = Math.min(220, Math.max(145, bounds.width * .18));
    const height = width * 1.18;
    const x = Math.max(width * .36, Math.min(bounds.width - width * .36, event.clientX - bounds.left));
    const y = Math.max(height * .36, Math.min(bounds.height - height * .36, event.clientY - bounds.top));
    const dx = last ? event.clientX - last.x : 0;
    const dy = last ? event.clientY - last.y : 0;
    const tilt = Math.max(-14, Math.min(14, dx * .12)) + (sequence % 2 ? 4 : -4);
    last = { x: event.clientX, y: event.clientY };
    lastTime = now;
    if (current.animation) current.animation.cancel();
    current.el.style.backgroundImage = 'url("' + assets + art.file + '")';
    current.el.style.width = width + "px";
    current.el.style.height = height + "px";
    current.el.style.left = x + "px";
    current.el.style.top = y + "px";
    // Keep stacking numbers bounded, even after extended use.
    paintOrder = paintOrder % 100000 + 1;
    current.el.style.zIndex = String(paintOrder);
    current.el.style.visibility = "visible";
    stage.classList.add("is-tracing");

    const driftX = Math.max(-44, Math.min(44, dx * .24));
    const driftY = Math.max(-40, Math.min(40, dy * .24));
    const animation = current.el.animate([
      { opacity:0, transform:"translate(-50%,-50%) translate(" + (-driftX) + "px," + (-driftY) + "px) rotate(" + (tilt * .48) + "deg) scale(.44)", offset:0 },
      { opacity:1, transform:"translate(-50%,-50%) rotate(" + tilt + "deg) scale(1)", offset:.18 },
      { opacity:1, transform:"translate(-50%,-50%) rotate(" + tilt + "deg) scale(1)", offset:.48 },
      { opacity:0, transform:"translate(-50%,-50%) translate(" + driftX + "px," + (driftY + 42) + "px) rotate(" + (tilt + 6) + "deg) scale(.82)", offset:1 }
    ], { duration:1150, easing:"cubic-bezier(.2,.68,.26,1)", fill:"both" });
    current.animation = animation;
    animation.onfinish = () => {
      if (current.animation !== animation) return;
      current.el.style.visibility = "hidden";
      current.animation = null;
      animation.cancel();
      if (!slots.some(slot => slot.animation)) stage.classList.remove("is-tracing");
    };
  }, { passive:true });
  stage.addEventListener("pointerleave", () => { last = null; lastTime = 0; });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });
})();
