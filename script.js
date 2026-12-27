'use strict';
const canvas = document.querySelector('#tank');
const ctx = canvas.getContext('2d');
const TAU = Math.PI * 2;
const rand = (lo,hi) => lo + Math.random()*(hi-lo);
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const palette = [
  ['#edaa53','#ffddb1','#b54b33','#ffe8b8'],
  ['#56c2d5','#c5f3e4','#187794','#bff1e7'],
  ['#ed784e','#ffbaa6','#a63a42','#ffe0b4'],
  ['#bfd27d','#ebf0b7','#58966b','#e7f4bf'],
  ['#a4a1df','#eccef8','#6457a0','#efe0f5']
];

// MODEL — fish, food, bubbles, pebbles and plants.
const Model = {
  w:0,h:0,time:0,fish:[],food:[],bubbles:[],plants:[],stones:[],paused:matchMedia('(prefers-reduced-motion: reduce)').matches,
  resize(w,h){
    this.w=w;this.h=h;
    this.fish=Array.from({length:16},(_,i)=>({x:rand(w*.25,w*.97),y:rand(h*.2,h*.7),s:rand(.4,.9)*(w<760?.85:1.25),dir:Math.random()<.5?-1:1,speed:rand(18,47),phase:rand(0,TAU),colors:palette[i%palette.length],species:i%4}));
    this.food=[];this.bubbles=Array.from({length:40},()=>({x:rand(0,w),y:rand(0,h),r:rand(1.2,5.5),v:rand(12,34),phase:rand(0,TAU)}));
    this.stones=Array.from({length:310},()=>({x:rand(-10,w+10),y:rand(h*.885,h+16),rx:rand(3,20),ry:rand(2,9),shade:Math.floor(rand(0,5))})).sort((a,b)=>a.y-b.y);
    const position=[.015,.045,.10,.18,.40,.47,.57,.84,.91,.96,.99];
    this.plants=position.map((p,i)=>({x:p*w,y:h*.91,ht:rand(h*.13,h*.42),width:rand(9,27),color:i%3,phase:rand(0,TAU),stems:Array.from({length:7},()=>({lean:rand(-70,70),scale:rand(.52,1),phase:rand(0,TAU)}))}));
  },
  feed(x,y){
    for(let i=0;i<16;i++)this.food.push({x:clamp(x+rand(-40,40),8,this.w-8),y:clamp(y+rand(-10,10),15,this.h*.8),r:rand(1.7,3.4),life:10,v:rand(8,19)});
  },
  step(dt){
    this.time+=dt;
    for(const b of this.bubbles){b.y-=b.v*dt;if(b.y<-8){b.y=this.h*.94;b.x=rand(0,this.w)}}
    for(const p of this.food){p.life-=dt;p.y+=p.v*dt}
    for(const f of this.fish){
      let p=null,d=Infinity;
      for(const food of this.food){if(food.life<=0)continue;const dist=Math.hypot(food.x-f.x,food.y-f.y);if(dist<d){p=food;d=dist}}
      if(p&&d<Math.min(this.w*.6,520)){f.dir=p.x<f.x?-1:1;const dx=p.x-f.x,dy=p.y-f.y;f.x+=clamp(dx*1.5,-75,75)*dt;f.y+=clamp(dy*1.3,-55,55)*dt;if(d<16)p.life=0}
      else {f.x+=f.dir*f.speed*dt;f.y+=Math.sin(this.time*.6+f.phase)*10*dt;}
      if(f.x>this.w+65){f.dir=-1;f.x=this.w+65}if(f.x<-65){f.dir=1;f.x=-65}
      f.y=clamp(f.y,this.h*.13,this.h*.81);
    }
    this.food=this.food.filter(p=>p.life>0&&p.y<this.h*.91);
  }
};
const ellipse=(x,y,rx,ry,color,rotation=0)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,TAU);ctx.fill()};
const poly=(points,fill,stroke=null,width=1)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}};

// VIEW — a layered, original canvas illustration.
const View = {
  water(m){
    const {w,h,time:t}=m;
    let gradient=ctx.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#407b80');gradient.addColorStop(.25,'#235b67');gradient.addColorStop(.72,'#113f4b');gradient.addColorStop(1,'#102923');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    let glow=ctx.createRadialGradient(w*.7,0,0,w*.7,0,w*.75);glow.addColorStop(0,'#c6e9c76e');glow.addColorStop(.55,'#65b6a518');glow.addColorStop(1,'#143b4500');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<9;i++){const x=w*(.18+i*.11),sw=Math.sin(t*.2+i)*w*.035;let g=ctx.createLinearGradient(0,0,0,h*.8);g.addColorStop(0,'#c6eed41a');g.addColorStop(1,'#c6eed400');poly([[x,0],[x+w*.031,0],[x+w*.30+sw,h*.83],[x+w*.19+sw,h*.83]],g)}
    ctx.restore();
    ctx.strokeStyle='#b8e8d226';ctx.lineWidth=1.2;
    for(let row=0;row<5;row++){ctx.beginPath();for(let x=0;x<=w;x+=9){const y=12+row*8+Math.sin(x*.027+t*.4+row)*4+Math.sin(x*.012-t*.5)*3;x?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
    // Soft distant silhouettes lend depth.
    for(let i=0;i<14;i++){const x=w*(i/14),y=h*.9,ht=h*(.10+.05*Math.sin(i*4));ctx.strokeStyle='#183f3d80';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+18,y-ht*.65,x-16,y-ht);ctx.stroke()}
  },
  gravel(m){
    const {w,h,time:t}=m;
    const g=ctx.createLinearGradient(0,h*.85,0,h);g.addColorStop(0,'#625c45');g.addColorStop(.45,'#867b59');g.addColorStop(1,'#3a4037');
    ctx.beginPath();ctx.moveTo(0,h*.9);ctx.quadraticCurveTo(w*.2,h*.86,w*.4,h*.895);ctx.quadraticCurveTo(w*.68,h*.92,w,h*.88);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fillStyle=g;ctx.fill();
    const colors=['#9d9274','#c1ae83','#6d766c','#666054','#89836a'];
    for(const s of m.stones){ellipse(s.x+1,s.y+3,s.rx,s.ry,'#292d27a6',-.1);let lg=ctx.createLinearGradient(s.x,s.y-s.ry,s.x,s.y+s.ry);lg.addColorStop(0,colors[s.shade]);lg.addColorStop(1,'#4a5148');ellipse(s.x,s.y,s.rx,s.ry,lg,Math.sin(s.x)*.42);ellipse(s.x-s.rx*.2,s.y-s.ry*.48,s.rx*.45,s.ry*.24,'#e0d4ad35')}
    ctx.strokeStyle='#e6efd132';ctx.lineWidth=1.5;
    for(let k=0;k<13;k++){ctx.beginPath();const y=h*.91+k*7;for(let x=0;x<=w;x+=12){const yy=y+Math.sin(x*.06+t*.6+k)*2;x?ctx.lineTo(x,yy):ctx.moveTo(x,yy)}ctx.stroke()}
  },
  plant(p,t){
    const hues=[['#2a6348','#6fa578','#b2c98a'],['#3f7860','#92b17c','#d1dca4'],['#1b665b','#419982','#8bc1a5']][p.color];
    ctx.save();ctx.translate(p.x,p.y);
    p.stems.forEach((stem,i)=>{
      const len=p.ht*stem.scale,lean=stem.lean+Math.sin(t*.7+p.phase+stem.phase)*12;
      const point=u=>({x:lean*u*u+Math.sin(u*3+t*.8+p.phase)*8*u,y:-len*u});
      ctx.strokeStyle=hues[0];ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);for(let j=1;j<=30;j++){const q=point(j/30);ctx.lineTo(q.x,q.y)}ctx.stroke();
      for(let j=1;j<=7;j++){
        const u=j/8,q=point(u),side=(j+i)%2?1:-1,ls=p.width*(1.1-u*.45),dx=side*ls*1.6,dy=-ls*.75;
        let g=ctx.createLinearGradient(q.x,q.y,q.x+dx,q.y+dy);g.addColorStop(0,hues[0]);g.addColorStop(.55,hues[1]);g.addColorStop(1,hues[2]);
        ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.quadraticCurveTo(q.x+dx*.35,q.y+dy*1.8,q.x+dx,q.y+dy);ctx.quadraticCurveTo(q.x+dx*.65,q.y+ls*.45,q.x,q.y);ctx.fillStyle=g;ctx.fill();
        ctx.strokeStyle='#d6efc524';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x+dx*.8,q.y+dy*.8);ctx.stroke();
      }
      const tip=point(1);ellipse(tip.x,tip.y+7,5,15,hues[1],lean*.006);
    });ctx.restore();
  },
  ship(m){
    const {w,h,time:t}=m;const s=Math.min(w/900,h/620,1.48)*(w<760?1.5:1);
    ctx.save();ctx.translate(w*(w<760?.61:.73),h*.877);ctx.scale(s,s);ctx.rotate(-.095);
    ellipse(0,19,162,20,'#061f2470');
    // Weathered wooden wreck: broken hull, timber ribs and torn sails.
    const wood=ctx.createLinearGradient(0,-26,0,54);wood.addColorStop(0,'#947b57');wood.addColorStop(.42,'#68543c');wood.addColorStop(1,'#2c3028');
    ctx.beginPath();ctx.moveTo(-151,-33);ctx.lineTo(-126,4);ctx.quadraticCurveTo(-99,46,21,45);ctx.quadraticCurveTo(105,38,142,-4);ctx.lineTo(153,-43);ctx.lineTo(128,-28);ctx.lineTo(89,-30);ctx.lineTo(70,-40);ctx.lineTo(51,-24);ctx.lineTo(16,-30);ctx.lineTo(-13,-22);ctx.lineTo(-46,-35);ctx.lineTo(-78,-25);ctx.closePath();ctx.fillStyle=wood;ctx.fill();ctx.strokeStyle='#332d25';ctx.lineWidth=3;ctx.stroke();
    ctx.save();ctx.clip();for(let y=-31;y<51;y+=9){ctx.strokeStyle='#302f28';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-160,y);ctx.quadraticCurveTo(0,y+19,150,y-8);ctx.stroke();ctx.strokeStyle='#ae936452';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-160,y-3);ctx.quadraticCurveTo(0,y+16,150,y-11);ctx.stroke()}
    for(let i=-120;i<150;i+=28){ctx.strokeStyle='#b394624d';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(i,-38);ctx.lineTo(i+10,46);ctx.stroke()}
    ctx.restore();
    for(let x=-99;x<100;x+=31){ctx.save();ctx.translate(x,-4+Math.cos(x*.03)*4);ctx.fillStyle='#283331';ctx.strokeStyle='#9e8058';ctx.lineWidth=2;ctx.fillRect(-7,-6,14,12);ctx.strokeRect(-7,-6,14,12);ctx.restore()}
    const mast=(x,y,top)=>{ctx.strokeStyle='#392f28';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-10,top);ctx.stroke();ctx.strokeStyle='#9f8059';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-2,y);ctx.lineTo(x-12,top);ctx.stroke()};
    mast(-28,-23,-211);mast(75,-22,-151);
    ctx.strokeStyle='#8d7350';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-101,-161);ctx.lineTo(35,-153);ctx.moveTo(35,-116);ctx.lineTo(111,-107);ctx.stroke();
    const sail=ctx.createLinearGradient(-100,-160,40,-70);sail.addColorStop(0,'#d2c3a18a');sail.addColorStop(.5,'#a59b7dc9');sail.addColorStop(1,'#777e69a0');
    ctx.beginPath();ctx.moveTo(-93,-157);ctx.quadraticCurveTo(-35,-140+Math.sin(t*.8)*4,27,-151);ctx.quadraticCurveTo(33,-113,18,-85);ctx.lineTo(7,-98);ctx.lineTo(-3,-75);ctx.lineTo(-18,-91);ctx.lineTo(-38,-70);ctx.lineTo(-30,-108);ctx.lineTo(-62,-92);ctx.quadraticCurveTo(-88,-112,-93,-157);ctx.fillStyle=sail;ctx.fill();ctx.strokeStyle='#d8cba749';ctx.lineWidth=1;ctx.stroke();
    poly([[41,-112],[105,-104],[87,-65],[75,-82],[63,-59],[61,-86],[42,-76]],'#968e74ad','#d8cba733');
    ctx.strokeStyle='#a6a18566';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-38,-207);ctx.lineTo(-139,-32);ctx.moveTo(-38,-207);ctx.lineTo(65,-144);ctx.lineTo(136,-36);ctx.moveTo(-95,-160);ctx.lineTo(-100,-29);ctx.stroke();
    // Small weathered pennant with a stylized skull and bones.
    poly([[-39,-213],[-83,-213],[-76,-203],[-82,-194],[-38,-197]],'#222e30','#7b8375');
    ellipse(-58,-205,4.2,4.1,'#d4d4bd');ellipse(-60,-206,1,1,'#344039');ellipse(-56,-206,1,1,'#344039');ctx.strokeStyle='#d4d4bd';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-64,-200);ctx.lineTo(-52,-204);ctx.moveTo(-64,-204);ctx.lineTo(-52,-200);ctx.stroke();
    // Algae on sunken timbers.
    for(let i=0;i<14;i++){const x=-135+i*19;ellipse(x,23+Math.sin(i)*8,7,3,'#56765a82',i);ellipse(x+3,27+Math.sin(i)*8,3,6,'#70877265',i)}
    ctx.restore();
  },
  fish(f,t){
    const [base,light,dark,fin]=f.colors;
    ctx.save();ctx.translate(f.x,f.y+Math.sin(t*1.8+f.phase)*4);ctx.scale(f.s*f.dir,f.s);
    const beat=Math.sin(t*6+f.phase),tailX=-47+beat*6;
    const body=ctx.createLinearGradient(0,-18,0,20);body.addColorStop(0,dark);body.addColorStop(.34,base);body.addColorStop(.63,light);body.addColorStop(1,base);
    let tail=ctx.createLinearGradient(-56,0,-22,0);tail.addColorStop(0,fin+'86');tail.addColorStop(.55,base+'b8');tail.addColorStop(1,dark);
    ctx.beginPath();ctx.moveTo(-24,0);ctx.quadraticCurveTo(-39,-6,tailX-12,-20);ctx.quadraticCurveTo(tailX-4,-4,tailX+2,0);ctx.quadraticCurveTo(tailX-4,6,tailX-12,20);ctx.quadraticCurveTo(-38,9,-24,0);ctx.fillStyle=tail;ctx.fill();
    ctx.strokeStyle=light+'88';ctx.lineWidth=.8;for(let j=-15;j<=15;j+=6){ctx.beginPath();ctx.moveTo(-27,0);ctx.lineTo(tailX-8,j);ctx.stroke()}
    ctx.beginPath();ctx.moveTo(-18,-11);ctx.quadraticCurveTo(-2,-32,18,-15);ctx.lineTo(4,-10);ctx.closePath();ctx.fillStyle=fin+'ae';ctx.fill();
    ctx.beginPath();ctx.moveTo(-15,11);ctx.quadraticCurveTo(-6,26,9,13);ctx.fillStyle=fin+'8f';ctx.fill();
    ctx.save();ctx.beginPath();ctx.moveTo(-30,0);ctx.bezierCurveTo(-18,-20,3,-23,26,-7);ctx.quadraticCurveTo(40,0,26,9);ctx.bezierCurveTo(5,22,-20,15,-30,0);ctx.closePath();ctx.fillStyle=body;ctx.fill();ctx.clip();
    if(f.species===0||f.species===2){for(let k=-17;k<=16;k+=12){ctx.beginPath();ctx.moveTo(k,-21);ctx.quadraticCurveTo(k+10,0,k-2,20);ctx.strokeStyle=f.species===0?'#fff4d7b0':dark+'87';ctx.lineWidth=f.species===0?5:4;ctx.stroke()}}
    else {ctx.strokeStyle=light+'b5';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-29,-3);ctx.quadraticCurveTo(-3,-8,26,-3);ctx.stroke()}
    // Shimmering scale texture.
    ctx.strokeStyle='#fff8d82f';ctx.lineWidth=.6;for(let y=-12;y<=12;y+=5)for(let x=-24;x<19;x+=5){ctx.beginPath();ctx.arc(x+(y%2)*2,y,3,-1,1);ctx.stroke()}
    ellipse(5,-10,17,4,'#ffffe326',-.1);ctx.restore();
    ctx.strokeStyle=dark+'c0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(15,-11);ctx.quadraticCurveTo(8,0,15,11);ctx.stroke();
    ellipse(21,-4,5.7,5.7,fin);ellipse(22,-4,3.6,3.6,'#142932');ellipse(23,-5,1.3,1.3,'#ffffff');
    ctx.strokeStyle=dark;ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(31,3);ctx.lineTo(26,3);ctx.stroke();
    ctx.save();ctx.translate(6,3);ctx.rotate(.25+beat*.16);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-13,-3,-20,9);ctx.quadraticCurveTo(-8,9,0,0);ctx.fillStyle=fin+'91';ctx.fill();ctx.restore();
    ctx.restore();
  },
  render(m){
    this.water(m);this.gravel(m);
    m.plants.filter((_,i)=>i%2===0).forEach(p=>this.plant(p,m.time));
    this.ship(m);m.plants.filter((_,i)=>i%2!==0).forEach(p=>this.plant(p,m.time));
    for(const b of m.bubbles){const x=b.x+Math.sin(m.time+b.phase+b.y*.015)*7;ctx.strokeStyle='#d0f8ef66';ctx.lineWidth=.9;ctx.beginPath();ctx.arc(x,b.y,b.r,0,TAU);ctx.stroke();ellipse(x-b.r*.3,b.y-b.r*.35,b.r*.23,b.r*.18,'#eefff0a0')}
    [...m.fish].sort((a,b)=>a.s-b.s).forEach(f=>this.fish(f,m.time));
    for(const p of m.food)ellipse(p.x,p.y,p.r,p.r,'#e6c989');
  }
};

// CONTROLLER — animation loop, accessible controls and project dialogs.
const Controller = {
  last:0,
  resize(){
    const rect=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);Model.resize(rect.width,rect.height);View.render(Model);
  },
  frame(now){const dt=Math.min((now-(this.last||now))/1000,.05);this.last=now;if(!Model.paused){Model.step(dt);View.render(Model)}requestAnimationFrame(n=>this.frame(n))},
  status(text){document.querySelector('#tank-status').textContent=text},
  toggle(){
    Model.paused=!Model.paused;const b=document.querySelector('#pause');b.textContent=Model.paused?'Resume':'Pause';b.setAttribute('aria-pressed',String(Model.paused));this.status(Model.paused?'Aquarium paused.':'Aquarium swimming.');
  },
  feed(x,y){if(Model.paused)this.toggle();Model.feed(x,y);this.status('Fish food added. The fish will swim towards it.');},
  init(){
    if(Model.paused){document.querySelector('#pause').textContent='Resume';document.querySelector('#pause').setAttribute('aria-pressed','true')}
    this.resize();window.addEventListener('resize',()=>this.resize());
    document.querySelector('#pause').addEventListener('click',()=>this.toggle());
    document.querySelector('#feed').addEventListener('click',()=>this.feed(Model.w*.72,Model.h*.38));
    canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();this.feed(e.clientX-r.left,e.clientY-r.top)});
    requestAnimationFrame(n=>this.frame(n));
    const projects={
      vr:{category:'VR & AR',title:'Jules Verne Interior Design',description:'A Unity-based virtual interior design and furniture showroom, developed as a university project. Visitors explore the environment using teleportation orbs and collect coins to unlock the exit. The project received a Commendation Award at the SUSS Art + Design Showcase.',tools:'Unity · C# · Virtual reality · Interaction design'},
      mobile:{category:'iOS Development',title:'Blackjack Boss Hunt: Singapore Showdown',description:'An iOS project that combines blackjack gameplay with augmented reality and map-based markers. The application explores mobile interface design, AR interaction and location-based experiences.',tools:'SwiftUI · RealityKit · ARKit · MapKit'}
    };
    const dialog=document.querySelector('#project-dialog');
    document.querySelectorAll('[data-project]').forEach(b=>b.addEventListener('click',()=>{const p=projects[b.dataset.project];document.querySelector('#project-category').textContent=p.category;document.querySelector('#project-title').textContent=p.title;document.querySelector('#project-description').textContent=p.description;document.querySelector('#project-tools').textContent=p.tools;dialog.showModal()}));
    dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  }
};
if(ctx)Controller.init();
