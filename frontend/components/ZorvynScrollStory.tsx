"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";

type Pose = [number, number, number, number, number];
type Point = [number, number, number];

const HEADLINE = "Posts in Motion";
const art = [
  ["/product/sample-times-square-billboard.webp", "3D billboard campaign"],
  ["/product/sample-thanksgiving.webp", "Seasonal creative"],
  ["/images/lifestyle_cafe_shoot.png", "Lifestyle photography"],
  ["/product/sample-bangalore-hiring.webp", "Hiring campaign"],
  ["/images/meta_ad_showcase.png", "Social ad creative"],
  ["/images/editorial_showcase.png", "Editorial creative"],
  ["/product/smart-scheduling.webp", "Smart scheduling example"],
  ["/product/draft-review.webp", "Draft review"],
  ["/product/brand-knowledge.webp", "Brand knowledge"],
  ["/product/post-scheduler.webp", "Post scheduler"],
  ["/product/social-workspace.webp", "Social workspace"],
  ["/images/thanksgiving_hero_card.png", "Thank-you campaign"],
] as const;

// Original 9x9 Zorvyn-themed pixel art: idea, image, caption, channels,
// calendar, approval and spark. The icon artwork is decorative.
const pixels = [
  ["...kkk...","..koook..",".koooook.",".koowook.",".koooook.","..kok....","...k.....","..kkk....","........."],
  [".........",".kkkkkkk.",".kwwowwk.",".kwowwwk.",".kwwkkwk.",".kwkookk.",".kkkkkkk.",".........","........."],
  [".........",".kkkkkkk.",".kwwwwwk.",".kwkkkwk.",".kwwwwwk.",".kwkkwwk.",".kkkkkkk.","..k......","........."],
  [".........","..kk.kk..",".kookook.","..kk.kk..","....k....","....k....","..kkkkk..","...kkk...","........."],
  ["..k...k..",".kkkkkkk.",".koooook.",".kkkkkkk.",".kwwwwwk.",".kwkwkwk.",".kwwwwwk.",".kkkkkkk.","........."],
  ["....k....","..kkokk..",".koooook.",".kowooook",".koowook.",".kwoook..","..kkk....",".........","........."],
  ["....o....",".o..k..o.","...kok...","..kooook.","okoooooko","..kooook.","...kok...",".o..k..o.","....o...."],
];
const palette: Record<string, string> = { k:"#202129", o:"#F97316", w:"#FFF9F0" };

function Pixel({ index }: { index: number }) {
  return <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
    {pixels[index].flatMap((row, y) => Array.from(row).map((c, x) =>
      palette[c] ? <rect key={y*9+x} x={x} y={y} width="1.02" height="1.02" fill={palette[c]}/> : null))}
  </svg>;
}

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
const range = (p: number, a: number, b: number) => clamp((p-a)/(b-a));
const cubic = (t: number) => t < .5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
const out = (t: number) => 1-Math.pow(1-t,3);
const back = (t: number) => 1+2.15*Math.pow(t-1,3)+1.15*Math.pow(t-1,2);
function glide(t: number) {
  // Solve the x coordinate of cubic-bezier(.25,.75,.2,1).
  let l=0,r=1;
  for(let i=0;i<10;i++) {
    const m=(l+r)/2, s=1-m;
    if(3*s*s*m*.25+3*s*m*m*.2+m*m*m<t) l=m; else r=m;
  }
  const m=(l+r)/2,s=1-m;
  return 3*s*s*m*.75+3*s*m*m+m*m*m;
}
function mix(a: Pose,b: Pose,t: number): Pose {
  return a.map((v,i)=>lerp(v,b[i],t)) as Pose;
}
function catmull(p: Point[], t: number) {
  const j=Math.max(0,Math.min(p.length-2,p.findIndex((v,i)=>i<p.length-1 && t>=v[0] && t<=p[i+1][0])));
  const a=p[Math.max(0,j-1)], b=p[j], c=p[j+1], d=p[Math.min(p.length-1,j+2)];
  const u=range(t,b[0],c[0]);
  const coord=(k:1|2)=>.5*((2*b[k])+(-a[k]+c[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(-a[k]+3*b[k]-3*c[k]+d[k])*u*u*u);
  return [coord(1),coord(2)];
}

function Arrow() {
  return <svg aria-hidden="true" className="zs-arrow" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function Spark({ check=false }: {check?:boolean}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">{check
    ? <path d="m5 12 5 5 9-10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    : <path fill="currentColor" d="M12 0c1.4 7.8 4.2 10.6 12 12-7.8 1.4-10.6 4.2-12 12C10.6 16.2 7.8 13.4 0 12 7.8 10.6 10.6 7.8 12 0Z"/>}</svg>;
}

function Words({ text, muted = [], offset=0 }: { text:string; muted?:string[]; offset?:number }) {
  return <>{text.split(" ").map((word,i)=><span className={muted.includes(word)?"zs-muted":""} key={i} style={{"--word":i+offset} as CSSProperties}>{word}{" "}</span>)}</>;
}
function TrackWord({ word, muted=false }: {word:string;muted?:boolean}) {
  return <span className={"zs-track-word zs-reveal"+(muted?" zs-muted":"")} aria-label={word}>
    {Array.from(word).map((letter,i)=><i key={i} style={{"--char":i} as CSSProperties} aria-hidden="true">{letter}</i>)}
  </span>;
}
function Sticker({text, color, tilt=0}: {text:string;color:string;tilt?:number}) {
  return <span className="zs-sticker zs-reveal" style={{"--sticker":color,"--tilt":tilt+"deg"} as CSSProperties}>{text}</span>;
}

export function ZorvynScrollStory({ authenticated }: {authenticated:boolean}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element=root.current;
    if(!element) return;
    const host: HTMLDivElement=element;
    const story=host.querySelector<HTMLElement>(".zs-story")!;
    const stage=host.querySelector<HTMLElement>(".zs-stage")!;
    const hero=host.querySelector<HTMLElement>(".zs-hero")!;
    const title=host.querySelector<HTMLElement>(".zs-title")!;
    const row=host.querySelector<HTMLElement>(".zs-title-row")!;
    const letters=Array.from(host.querySelectorAll<HTMLElement>(".zs-letter"));
    const icons=Array.from(host.querySelectorAll<HTMLElement>(".zs-pixel"));
    const cards=Array.from(host.querySelectorAll<HTMLElement>(".zs-card"));
    const plane=host.querySelector<HTMLElement>(".zs-plane")!;
    const process=host.querySelector<HTMLElement>(".zs-process")!;
    const sky=host.querySelector<HTMLElement>(".zs-product")!;
    const device=host.querySelector<HTMLElement>(".zs-device")!;
    const blackout=host.querySelector<HTMLElement>(".zs-blackout")!;
    const manifesto=host.querySelector<HTMLElement>(".zs-manifesto")!;
    const track=host.querySelector<HTMLElement>(".zs-track")!;
    const items=Array.from(track.querySelectorAll<HTMLElement>(".zs-reveal"));
    const parent=host.closest<HTMLElement>(".landing-body");
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine=window.matchMedia("(pointer:fine) and (hover:hover)");
    let W=0,H=0,cw=0,hfs=0,mobile=false, top=0, storyLength=1, manTop=0, manLength=1;
    let sy=window.scrollY, target=sy,lastWheel=0,raf=0,last=performance.now(),started=last;
    let display:Pose[] = [], panelProgress=0, processVisible=false, skyVisible=false, settled=false;
    let lastCount=-1, introDone=false, headOffset=0, navHeight=76;
    let rowAnimation: Animation|undefined;
    const showIntro=()=> {
      if(introDone)return;
      introDone=true;
      letters.forEach(e=>{e.style.display="inline-block";e.style.opacity="1";e.style.clipPath="none";});
      icons.forEach(e=>{e.style.display="none";});
      plane.style.display="none";
      hero.classList.add("zs-intro-complete");
    };
    const setSizes=()=>{
      W=window.innerWidth; H=stage.clientHeight || window.innerHeight;
      mobile=W<820 && W<window.innerHeight*1.1;
      hfs=mobile?Math.min(W*.112,H*.083):Math.min(W*.074,H*.135);
      cw=mobile?Math.min(W*.30,H*.20):Math.min(W/1440,H/780)*218;
      const vars:Record<string,number> = {
        "--zs-hfs":hfs,"--zs-ic":hfs*.62,"--zs-cw":cw,"--zs-ch":cw*1.32,
        "--zs-pfs":mobile?Math.min(W*.085,40):Math.min(W*.0335,H*.062),
        "--zs-sfs":mobile?Math.min(W*.09,44):Math.min(W*.042,H*.078),
        "--zs-mfs":mobile?Math.min(W*.108,H*.075):Math.min(W*.05,H*.10),
        "--zs-device":mobile?Math.min(W*.73,H*.39):Math.min(W*.43,H*.72),
        "--zs-plane":62*Math.min(W/1440,H/800),
      };
      Object.entries(vars).forEach(([k,v])=>host.style.setProperty(k,v+"px"));
      host.classList.toggle("zs-mobile",mobile);
      const storyRect=story.getBoundingClientRect();
      top=storyRect.top+window.scrollY;
      headOffset=(title.querySelector("h1")?.getBoundingClientRect().top??title.getBoundingClientRect().top)-storyRect.top;
      navHeight=parent?.querySelector("header")?.getBoundingClientRect().height??76;
      storyLength=Math.max(1,story.offsetHeight-H);
      manTop=manifesto.getBoundingClientRect().top+window.scrollY;
      manLength=Math.max(1,manifesto.offsetHeight-H);
      display=[];
    };
    const step=(r:number)=>2*Math.asin(clamp(1.05*cw/(2*r),0,.99));
    const fan=(i:number):Pose=>{
      if(i>=6)return [W*.5,H*1.4,0,1,0];
      const r=mobile?W*1.35:1250*W/1440, a=(i-2.5)*step(r);
      return [(mobile?W*.5:W*.53)+r*Math.sin(a),H*.86+r*(1-Math.cos(a))+(mobile?cw*.2:0),a*180/Math.PI,1,1];
    };
    const scatter=(i:number):Pose=>{
      const poses = mobile?[[.06,.60,-20],[.45,.66,12],[.94,.60,16],[.22,.93,-14],[.72,.96,9],[.5,1.3,0]]:
        [[.08,.50,-20],[.20,.86,-12],[.80,.84,14],[.38,1.04,-8],[.92,.50,16],[.62,1.04,9]];
      if(i>=6)return [W*.5,H*1.4,0,1,0];
      const [x,y,a]=poses[i];
      return [W*x,H*y+(H<500?H*.07:0),a,1,1];
    };
    const pile=(i:number):Pose=>[W*.5+((i%3)-1)*cw*.08,H*.65+(((i*7)%5)-2)*cw*.04,(i%2?-1:1)*(4+i*1.3),1,1];
    const wheel=(i:number,rot:number):Pose=>{
      const r=mobile?W*1.2:900*W/1440;
      const slot=((i+rot)%12+12)%12-5.5,a=slot*step(r);
      // Fade near the ends of the visible arc, avoiding a visible wrap jump.
      return [W*.5+r*Math.sin(a),H*(mobile?.78:.82)+r*(1-Math.cos(a)),a*180/Math.PI,1,1-range(Math.abs(a),52*Math.PI/180,62*Math.PI/180)];
    };
    const paint=(i:number,p:Pose)=>{
      cards[i].style.transform="translate3d("+p[0]+"px,"+p[1]+"px,0) rotate("+p[2]+"deg) scale("+p[3]+")";
      cards[i].style.opacity=String(clamp(p[4]));
    };
    const intro=(t:number)=>{
      if(introDone||t>=5.20){showIntro();return;}
      const stepTime=3.30/HEADLINE.length;
      const elapsed=Math.max(0,t-1.9);
      const count=t<1.9?0:Math.min(HEADLINE.length,Math.floor(elapsed/stepTime)+1);
      const changed=count!==lastCount;
      const oldLeft=changed?row.getBoundingClientRect().left:0;
      if(changed){
        letters.forEach((e,i)=>{
          e.style.display=i<count?"inline-block":"none";
          if(i<count-1){e.style.opacity="1";e.style.clipPath="none";}
        });
        lastCount=count;
      }
      letters.forEach((e,i)=>{
        if(i>=count)return;
        const q=range(elapsed,i*stepTime+.32*stepTime,(i+.90)*stepTime);
        e.style.opacity=String(q>0?1:0);
        e.style.clipPath="inset(0 "+(100*(1-out(q)))+"% 0 0)";
      });
      const left=Math.ceil(7*(HEADLINE.length-count)/HEADLINE.length);
      const previous=Math.ceil(7*(HEADLINE.length-Math.max(0,count-1))/HEADLINE.length);
      icons.forEach((e,i)=>{
        const appear=i===0?1.27:1.27+.03+(i-1)*.07;
        const removed=7-left, oldRemoved=7-previous;
        const consuming=i<removed && i>=oldRemoved && t>=1.9;
        if(t>=1.9&&i<removed&&!consuming){e.style.display="none";return;}
        e.style.display="inline-flex";
        let s=back(range(t,appear,appear+.32)),opacity=range(t,appear,appear+.12),scaleY=s,rot=0;
        if(consuming){
          const q=range(elapsed,(count-1)*stepTime,count*stepTime);
          s=lerp(1,1.25,range(q,0,.45));scaleY=lerp(1,.16,range(q,0,.45));
          rot=lerp(0,-28,range(q,0,.45))-62*range(q,.45,1);
          opacity=1-range(q,.45,1);e.style.filter="brightness("+(1-range(q,0,.45))+")";
        } else e.style.filter="none";
        e.style.opacity=String(opacity);
        e.style.transform="scale("+s+","+scaleY+") rotate("+rot+"deg)";
      });
      if(changed&&count>0&&row.animate){
        rowAnimation?.cancel();
        const dx=oldLeft-row.getBoundingClientRect().left;
        rowAnimation=row.animate([{transform:"translateX("+dx+"px)"},{transform:"translateX(0)"}],{duration:stepTime*1000,easing:"cubic-bezier(.25,.75,.2,1)"});
      }
      if(t>=.33&&t<1.33){
        const box=row.getBoundingClientRect(), first=icons[0].getBoundingClientRect();
        const landingX=(first.width?first.left+first.width/2:box.left+hfs*.31)/W;
        const landingY=(box.top+box.height/2)/H;
        const path:Point[]=[[.33,-.03,.73],[.45,.04,.71],[.60,.13,.65],[.70,.22,.55],[.80,.31,.44],[.87,.325,.475],[.93,.26,.48],[1,.215,.45],[1.07,.225,.515],[1.15,.27,.52],[1.27,landingX,landingY]];
        const time=Math.min(t,1.27), a=catmull(path,time), b=catmull(path,Math.min(1.27,time+.009));
        const angle=Math.atan2((b[1]-a[1])*H,(b[0]-a[0])*W)*180/Math.PI+18;
        plane.style.display="block";plane.style.opacity=String(1-range(t,1.27,1.33));
        plane.style.transform="translate3d("+a[0]*W+"px,"+a[1]*H+"px,0) translate(-50%,-50%) rotate("+angle+"deg) scale("+lerp(1,.6,range(t,1.27,1.33))+")";
      }else plane.style.display="none";
    };
    function resetMotion(){
      const isReduced=reduce.matches;
      host.classList.toggle("zs-reduced",isReduced);
      if(isReduced){
        showIntro();cards.forEach((_,i)=>paint(i,fan(i)));
        process.classList.add("zs-visible");sky.classList.add("zs-visible","zs-full");
        hero.inert=false;process.inert=false;process.removeAttribute("aria-hidden");items.forEach(e=>e.classList.add("zs-shown"));
        parent?.classList.remove("zs-dark-nav");
      }
      setSizes();
    }
    function onWheel(e:WheelEvent){
      if(reduce.matches||!fine.matches||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
      if(window.scrollY<top-1||window.scrollY>manTop+manLength+H)return;
      if((e.target as HTMLElement)?.closest("input,textarea,select,button,[role=menu],.mobile-drawer,.nav-landing-dropdown,.browser-storage-notice"))return;
      e.preventDefault();
      if(performance.now()-lastWheel>250)target=window.scrollY;
      const delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?H:1)*.75;
      target=clamp(target+delta,0,document.documentElement.scrollHeight-window.innerHeight);
      lastWheel=performance.now();window.scrollTo({top:target,behavior:"instant"});
    }
    function loop(now:number){
      raf=requestAnimationFrame(loop);
      if(document.hidden)return;
      const dt=clamp(now-last,1,64);last=now;
      if(reduce.matches)return;
      if(now-lastWheel>250)target=window.scrollY;
      sy=fine.matches?lerp(sy,target,1-Math.pow(.94,dt/16.67)):window.scrollY;
      const p=range(sy,top,top+storyLength),t=(now-started)/1000;
      // Don't continue doing visual work when a visitor is browsing the regular feature sections.
      const inArea=window.scrollY<=manTop+manLength+H;
      if(!inArea){parent?.classList.remove("zs-dark-nav");return;}
      if(p<.07){
        intro(t);
        const headingY=top+headOffset-window.scrollY;
        const fadeEnd=Math.min(navHeight+.55*hfs,headOffset-10);
        const fadeStart=Math.max(fadeEnd+1,Math.min(navHeight+1.9*hfs,headOffset));
        const heroOpacity=range(headingY,fadeEnd,fadeStart);
        hero.style.opacity=String(heroOpacity);hero.inert=heroOpacity<.1;
      }else{hero.style.opacity="0";hero.inert=true;showIntro();}
      let allSettled=true;
      for(let i=0;i<12;i++){
        let pose:Pose;
        if(p<.085)pose=mix(fan(i),scatter(i),cubic(range(p,.004,.085)));
        else if(p<.21)pose=scatter(i);
        else if(p<.31)pose=mix(scatter(i),pile(i),cubic(range(p,.21,.31)));
        else if(p<.41)pose=mix(pile(i),wheel(i,0),glide(range(p,.31,.41)));
        else pose=wheel(i,-3*cubic(range(p,.41,.57)));
        if(t<1.56&&p<.004&&i<6){
          const order=[5,2,0,1,3,4],starts=[.53,.60,.63,.70,.80,.86];
          const q=back(range(t,starts[order.indexOf(i)],starts[order.indexOf(i)]+.7));
          pose=[pose[0],lerp(H+cw*1.2,pose[1],q),lerp(8,pose[2],q),1,1];
        }
        let d=display[i]??pose;
        if(p<.004)d=pose;
        else d=mix(d,pose,1-Math.pow(1-(.055+i%4*.008),dt/16.67));
        display[i]=d;paint(i,d);
        if(Math.abs(d[0]-pose[0])>3||Math.abs(d[1]-pose[1])>3||Math.abs(d[2]-pose[2])>1)allSettled=false;
      }
      const opacity=range(p,.05,.075)*(1-range(panelProgress,.2,.8));
      process.style.opacity=String(opacity);
      const canSee=p>.078&&panelProgress<.85;
      if(p>.078&&!processVisible){processVisible=true;process.classList.add("zs-visible");}
      if(p<.05&&processVisible){processVisible=false;process.classList.remove("zs-visible");}
      process.inert=!canSee;process.setAttribute("aria-hidden",String(!canSee));
      if(p<.57)settled=false;
      if(p>=.57&&allSettled)settled=true;
      const panelTarget=settled?range(p,.62,.74):0;
      panelProgress=lerp(panelProgress,panelTarget,1-Math.pow(.91,dt/16.67));
      if(Math.abs(panelProgress-panelTarget)<.001)panelProgress=panelTarget;
      const g=cubic(panelProgress), windowW=mobile?.42:.17,windowH=mobile?.16:.20,shift=mobile?.06:.12;
      sky.style.visibility=panelProgress>.001?"visible":"hidden";
      sky.style.clipPath="inset("+((1-windowH)/2-shift)*(1-g)*100+"% "+(1-windowW)/2*(1-g)*100+"% "+((1-windowH)/2+shift)*(1-g)*100+"% "+(1-windowW)/2*(1-g)*100+"% round "+14*(1-g)+"px)";
      sky.style.setProperty("--plate-scale",String(lerp(1.18,1,g)));
      if(panelProgress>.995&&!skyVisible){skyVisible=true;sky.classList.add("zs-full");}
      if(panelProgress<.85&&skyVisible){skyVisible=false;sky.classList.remove("zs-full");}
      const zoom=Math.pow(range(p,.88,.97),1.6)*range(panelProgress,.9,1);
      const yaw=lerp(-10,10,range(p,.74,.88))*(1-zoom);
      const bob=Math.sin(t*1.6)*6*(1-zoom)*g;
      device.style.transform="translate(-50%,-50%) translateY("+bob+"px) perspective(900px) rotateY("+yaw+"deg) scale("+lerp(.5,1,g)*(1+28*zoom*zoom)+")";
      blackout.style.opacity=String(range(zoom,.45,.85));
      const mp=range(sy,manTop,manTop+manLength);
      const trackX=lerp(W*(mobile?.08:.06),-Math.max(0,track.scrollWidth-W*.9),mp);
      track.style.transform="translate3d("+trackX+"px,-50%,0)";
      if(window.scrollY>=manTop-H*.2){
        for(const item of items) if(trackX+item.offsetLeft<W*(mobile?.92:.86))item.classList.add("zs-shown");
      }
      parent?.classList.toggle("zs-dark-nav",(p>.985&&window.scrollY<manTop+manifesto.offsetHeight-2));
    }

    setSizes();resetMotion();window.addEventListener("resize",setSizes);
    window.addEventListener("wheel",onWheel,{passive:false});
    reduce.addEventListener("change",resetMotion);
    // Recalculate the track after the variable font finishes loading.
    document.fonts?.ready.then(()=>{if(host.isConnected)setSizes();});
    raf=requestAnimationFrame(loop);
    return ()=>{
      rowAnimation?.cancel();cancelAnimationFrame(raf);window.removeEventListener("resize",setSizes);
      window.removeEventListener("wheel",onWheel);reduce.removeEventListener("change",resetMotion);
      parent?.classList.remove("zs-dark-nav");
    };
  }, []);

  const cta=authenticated?"/dashboard":"/signup";
  return <div className="zs" ref={root}>
    <section className="zs-story" aria-label="Zorvyn AI scroll story">
      <div className="zs-stage">
        <div className="zs-cards" aria-hidden="true">
          {art.map(([image,label],i)=><div className="zs-card" key={image} style={{backgroundImage:"url("+image+")","--i":i} as CSSProperties}><span>{label}</span></div>)}
        </div>
        <div className="zs-process" aria-hidden="true" inert>
          <h2><Words text="From idea" muted={["From"]}/><span className="zs-chip" aria-hidden="true"/><Words text="to social post" muted={["to"]} offset={3}/><br/><Words text="built around your brand" muted={["around"]} offset={6}/></h2>
          <p className="zs-process-note">One brief, platform-specific captions and visuals, ready for your review.</p>
          <a className="zs-button zs-process-button" href="#channels">Explore the workflow <Arrow/></a>
        </div>
        <div className="zs-product">
          <div className="zs-aurora" aria-hidden="true"/>
          <div className="zs-sky-words zs-sky-tl"><Words text="Not just visuals." muted={["Not","just"]}/></div>
          <div className="zs-device" aria-label="Example Zorvyn AI social workspace">
            <div className="zs-device-frame">
              <div className="zs-device-bar"><span/><span/><span/><b>Zorvyn Studio</b></div>
              <img src="/product/social-workspace.webp" alt="Zorvyn AI social workspace preview" width="1180" height="827" draggable={false}/>
              <div className="zs-device-logo"><img src="/zorvyn-logo.svg" alt="" width="48" height="48"/></div>
            </div>
          </div>
          <div className="zs-sky-words zs-sky-br"><Words text="Real drafts. Your approval." muted={["Real","Your"]}/></div>
        </div>
        <div className="zs-blackout" aria-hidden="true"/>
      </div>
      <div className="zs-hero">
        <div className="zs-plane" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M5 30 59 5 43 56 29 37Z" fill="#fff5e8" stroke="#773b20" strokeWidth="1.2"/><path d="M29 37 59 5 22 33 29 49Z" fill="#ed9f6a"/><path d="m29 37 30-32-16 51Z" fill="#ffd0ac"/></svg></div>
        <div className="zs-title">
          <div className="zs-kicker">YOUR AI SOCIAL MEDIA WORKSPACE</div>
          <h1 aria-label={HEADLINE}>
            <span className="zs-title-row" aria-hidden="true">
              {Array.from(HEADLINE).map((c,i)=><span className="zs-letter" key={i}>{c===" "?"\u00a0":c}</span>)}
              {pixels.map((_,i)=><span key={i} className="zs-pixel"><Pixel index={i}/></span>)}
            </span>
          </h1>
          <p>Create on-brand posts. Review AI-generated visuals and captions, then publish on your schedule.</p>
          <div className="zs-hero-actions"><Link href={cta} className="zs-button"> {authenticated?"Open Studio":"Start creating"} <Arrow/></Link><a href="#channels" className="zs-text-link">Explore features <span aria-hidden="true">↓</span></a></div>
        </div>
        <div className="zs-scroll-hint" aria-hidden="true"><span/> Scroll to explore</div>
      </div>
    </section>
    <section className="zs-manifesto" aria-label="Zorvyn AI: create, review and publish on your terms">
      <div className="zs-man-stage">
        <div className="zs-track">
          <div className="zs-man-intro">
            <span className="zs-mini-sticker">Zorvyn AI</span>
            <span className="zs-mini-sticker zs-mini-right">made for your brand</span>
            <div><TrackWord word="Create" muted/> <TrackWord word="with"/> <TrackWord word="intent."/></div>
            <div><TrackWord word="Publish"/> <TrackWord word="with"/> <TrackWord word="confidence." muted/></div>
          </div>
          <div className="zs-orb zs-reveal" aria-hidden="true"><Spark/></div>
          <TrackWord word="Ideas" muted/>
          <Sticker text="Brand Kit" color="#f6c5a9" tilt={-8}/>
          <TrackWord word="become"/>
          <TrackWord word="creative."/>
          <div className="zs-star zs-reveal" aria-hidden="true"><Spark/></div>
          <TrackWord word="One" muted/>
          <TrackWord word="brief"/>
          <Sticker text="LinkedIn" color="#cddbf1" tilt={5}/>
          <Sticker text="Instagram" color="#f8c9d8" tilt={-7}/>
          <Sticker text="Facebook" color="#d4dff8" tilt={4}/>
          <TrackWord word="Three" muted/>
          <TrackWord word="channels."/>
          <div className="zs-orb zs-small-orb zs-reveal" aria-hidden="true"><Spark check/></div>
          <TrackWord word="You" muted/><TrackWord word="review."/>
          <Sticker color="#fbd4a8" text="Approve" tilt={-9}/>
          <TrackWord word="You" muted/><TrackWord word="schedule."/>
          <TrackWord word="Your"/><TrackWord word="brand."/>
          <TrackWord word="Your" muted/><TrackWord word="voice."/>
          <Link href={cta} className="zs-final-cta zs-reveal"> {authenticated?"Open Studio":"Start creating"} <Arrow/></Link>
          <span className="zs-spacer"/>
        </div>
      </div>
    </section>
  </div>;
}
