// Canvas nieve decorativa: no bloquea interacciones, respeta movimiento reducido.
(() => {
  const canvas = document.getElementById('snow');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, flakes=[], frame=0, previous=0;
  function resize(){
    width=innerWidth; height=innerHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    flakes=Array.from({length:Math.min(85, Math.round(width/10))},()=>({
      x:Math.random()*width,y:Math.random()*height,r:.7+Math.random()*2,
      speed:12+Math.random()*35,drift:Math.random()*22-11,alpha:.2+Math.random()*.55
    }));
  }
  function render(time){
    const dt=previous?Math.min((time-previous)/1000,.05):0; previous=time;
    ctx.clearRect(0,0,width,height);
    for(const f of flakes){
      f.y+=f.speed*dt; f.x+=f.drift*dt;
      if(f.y>height+4){f.y=-4;f.x=Math.random()*width;}
      if(f.x<-4)f.x=width+4; if(f.x>width+4)f.x=-4;
      ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);
      ctx.fillStyle=`rgba(245,236,217,${f.alpha})`;ctx.fill();
    }
    frame=requestAnimationFrame(render);
  }
  function sync(){
    cancelAnimationFrame(frame);previous=0;
    if(media.matches||document.hidden){ctx.clearRect(0,0,width,height);return;}
    frame=requestAnimationFrame(render);
  }
  addEventListener('resize',resize);media.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  resize();sync();
})();
