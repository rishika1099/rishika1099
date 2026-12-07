import { createWaterFlow } from "./waterFlow";

// Pointer momentum carries the painting through a gently settling fluid field.
export function createLiquidSky(canvas: HTMLCanvasElement, painting: {slug: string; mode: number; desktopImage?: string; originalImage?: string}) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const vertex = `attribute vec2 position; varying vec2 uv;
    void main(){ uv=position*.5+.5; gl_Position=vec4(position,0.,1.); }`;
  const fragment = `precision mediump float;
    varying vec2 uv; uniform sampler2D painting; uniform sampler2D flow; uniform sampler2D original; uniform vec2 originalSize; uniform float hasOriginal;
    uniform vec2 viewport; uniform vec2 imageSize; uniform float time; uniform float mode; uniform float framing;
    void main(){
      vec2 p=vec2(uv.x,1.-uv.y);
      vec2 displacement=(texture2D(flow,p).rg-vec2(128./255.))*(255./127.)*24./viewport;

      float light=1.;
      if(mode>0.5 && mode<1.5){
        displacement*=.45;
        displacement+=vec2(sin(p.y*9.+time*.32)*.0025,cos(p.x*8.+time*.23)*.001);
      } else if(mode>1.5 && mode<2.5){
        float field=smoothstep(.38,.65,p.y);
        displacement*=.4;
        displacement+=vec2(sin(p.y*17.+time*.4)*.0015+field*sin(p.x*22.+time*.65)*.002,0.);
      } else if(mode>2.5 && mode<3.5){
        float water=smoothstep(.4,.6,p.y);
        displacement*=water;
        displacement+=vec2(sin(p.y*65.+time*.7)*.0025*water,0.);
        light+=sin(p.y*75.+time*.6)*.015*water;
      } else if(mode>3.5 && mode<4.5){
        displacement*=.12;
        light+=.018*sin(time*.55)+.008*sin(time*1.1);
      }
      float scale=max(viewport.x/imageSize.x,viewport.y/imageSize.y)*framing;
      vec2 crop=viewport/(imageSize*scale);
      vec2 q=(p-displacement-.5)*crop+.5;
      vec3 color=texture2D(painting,clamp(q,.001,.999)).rgb;
      if(hasOriginal>.5) {
        float fit=min(viewport.x/originalSize.x,viewport.y/originalSize.y);
        vec2 originalUV=(p-displacement-.5)*viewport/(originalSize*fit)+.5;
        if(originalUV.x>=0. && originalUV.x<=1. && originalUV.y>=0. && originalUV.y<=1.) {
          vec2 edge=min(originalUV,1.-originalUV);
          float blend=smoothstep(0.,.045,min(edge.x,edge.y));
          color=mix(color,texture2D(original,originalUV).rgb,blend);
        }
      }
      float shade=mix(.79,.57,exp(-pow((p.x-.58)*2.8,2.)));
      gl_FragColor=vec4(color*shade*light,1.);
    }`;
  const shaders: WebGLShader[] = [];
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    shaders.push(shader);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) { shaders.forEach(s => gl.deleteShader(s)); return null; }
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); shaders.forEach(s => gl.deleteShader(s)); return null; }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const textures: WebGLTexture[] = [];
  function texture(unit: number) {
    const tex = gl!.createTexture();
    if (tex) textures.push(tex);
    gl!.activeTexture(gl!.TEXTURE0 + unit); gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
  }
  texture(0); gl.uniform1i(gl.getUniformLocation(program,"painting"),0);
  texture(1); gl.uniform1i(gl.getUniformLocation(program,"flow"),1);
  texture(2); gl.uniform1i(gl.getUniformLocation(program,"original"),2);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.uniform1f(gl.getUniformLocation(program,"hasOriginal"),painting.originalImage?1:0);
  let fluid=createWaterFlow(innerWidth,innerHeight);
  gl.uniform1f(gl.getUniformLocation(program,"mode"),painting.mode);
  gl.uniform1f(gl.getUniformLocation(program,"framing"),painting.slug==="starry-night"?1.06:1);
  const timeLocation=gl.getUniformLocation(program,"time");
  const viewportLocation=gl.getUniformLocation(program,"viewport");
  let frame=0, previous=0, alive=true, ready=false;
  // Work only when it shows. Starry Night (mode 0) and the Monet paintings
  // (mode 5) have no motion of their own: once the water settles every frame
  // is identical, so the loop sleeps until the pointer stirs it again. The
  // others keep their gentle ambient motion but skip the water maths while it
  // is calm. Nothing changes in what is drawn, or at what resolution.
  const still = painting.mode < 0.5 || painting.mode > 4.5;
  let lastFlow = new Uint8Array(0), calmFrames = 0, settled = false, drewSettled = false, scrolling = false;
  let scrollTimer: ReturnType<typeof setTimeout> | undefined;
  const image=new Image();
  const originalImage=new Image();
  let extensionReady=false, originalReady=!painting.originalImage;
  const resize=()=>{
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(8000000/(innerWidth*innerHeight)));
    canvas.width=Math.round(innerWidth*ratio); canvas.height=Math.round(innerHeight*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(viewportLocation,innerWidth,innerHeight);
    fluid=createWaterFlow(innerWidth,innerHeight);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,fluid.columns,fluid.rows,0,gl.RGBA,gl.UNSIGNED_BYTE,fluid.step(0));
    wake();
  };
  // start the loop again after it slept (pointer stir, resize, scroll end)
  const wake=()=>{
    settled=false; drewSettled=false; calmFrames=0;
    if(alive && ready && !document.hidden && !scrolling && !frame){ previous=performance.now(); frame=requestAnimationFrame(tick); }
  };
  const sameFlow=(next:Uint8Array)=>{
    if(next.length!==lastFlow.length) return false;
    for(let i=0;i<next.length;i++) if(next[i]!==lastFlow[i]) return false;
    return true;
  };
  const tick=(now:number)=>{
    frame=0;
    // paused while scrolling: the page moves over a fixed backdrop, so the
    // scroll itself gets the whole frame budget
    if (!alive || !ready || document.hidden || scrolling) return;
    frame=requestAnimationFrame(tick);
    if(now-previous<14) return;
    const dt=Math.min((now-previous)/16.667,2);
    previous=now;
    if(!settled){
      const flow=fluid.step(dt);
      if(sameFlow(flow)) { if(++calmFrames>20) settled=true; }
      else {
        calmFrames=0;
        if(lastFlow.length!==flow.length) lastFlow=new Uint8Array(flow.length);
        lastFlow.set(flow);
        gl.activeTexture(gl.TEXTURE1);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,fluid.columns,fluid.rows,gl.RGBA,gl.UNSIGNED_BYTE,flow);
      }
    }
    if(still && settled && drewSettled){ cancelAnimationFrame(frame); frame=0; return; }
    gl.uniform1f(timeLocation,now*.001);
    gl.drawArrays(gl.TRIANGLES,0,6);
    if(settled) drewSettled=true;
  };
  let last: {x:number;y:number;id:number}|null=null;
  const overControl=(target:EventTarget|null)=>target instanceof Element&&target.closest("a,button,input,textarea,select,[role=dialog]");
  const move=(e:PointerEvent)=>{
    if(overControl(e.target)){last=null;return;}
    if(last&&last.id===e.pointerId) {
      const dx=e.clientX-last.x,dy=e.clientY-last.y;
      const steps=Math.min(24,Math.max(1,Math.ceil(Math.hypot(dx,dy)/8)));
      for(let step=1;step<=steps;step++) fluid.stir(last.x+dx*step/steps,last.y+dy*step/steps,Math.max(-8,Math.min(8,dx/steps)),Math.max(-8,Math.min(8,dy/steps)));
      if(dx||dy) wake();
    }
    last={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  const down=(e:PointerEvent)=>{ if(!overControl(e.target)) {last={x:e.clientX,y:e.clientY,id:e.pointerId};} };
  const end=()=>{last=null;};
  const visibility=()=>{cancelAnimationFrame(frame);frame=0;if(!document.hidden)wake();};
  const scroll=()=>{
    scrolling=true;
    clearTimeout(scrollTimer);
    scrollTimer=setTimeout(()=>{scrolling=false;if(!still||!settled||!drewSettled)wake();},150);
  };
  const start=()=>{
    if(!alive || !extensionReady || !originalReady)return;
    ready=true; resize(); canvas.style.opacity="1"; cancelAnimationFrame(frame); frame=0; wake();
  };
  originalImage.onload=()=>{
    if(!alive)return;
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,originalImage);
    gl.uniform2f(gl.getUniformLocation(program,"originalSize"),originalImage.width,originalImage.height);
    originalReady=true;start();
  };
  image.onload=()=>{
    if(!alive)return;
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.uniform2f(gl.getUniformLocation(program,"imageSize"),image.width,image.height);
    extensionReady=true;start();
  };
  const lost=()=>{cancelAnimationFrame(frame);frame=0;ready=false;canvas.style.opacity="0";};
  canvas.addEventListener("webglcontextlost",lost);
  if(painting.originalImage)originalImage.src=painting.originalImage;
  image.src=painting.originalImage ? painting.desktopImage! : painting.desktopImage ?? (innerWidth<768 ? `/art/${painting.slug}-mobile.webp` : `/art/${painting.slug}.webp`);
  window.addEventListener("resize",resize);
  window.addEventListener("pointermove",move,{passive:true});
  window.addEventListener("pointerdown",down,{passive:true});
  window.addEventListener("pointerup",end); window.addEventListener("pointercancel",end);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("scroll",scroll,{passive:true});
  return {
    stir:()=>{fluid.stir(innerWidth*.35,innerHeight*.3,8,3);fluid.stir(innerWidth*.7,innerHeight*.22,-8,3);wake();},
    dispose:()=>{
      canvas.removeEventListener("webglcontextlost",lost);
      alive=false;cancelAnimationFrame(frame);image.onload=null;originalImage.onload=null;canvas.style.opacity="0";
      window.removeEventListener("resize",resize);window.removeEventListener("pointermove",move);
      window.removeEventListener("pointerdown",down);window.removeEventListener("pointerup",end);
      window.removeEventListener("pointercancel",end);document.removeEventListener("visibilitychange",visibility);
      window.removeEventListener("scroll",scroll);clearTimeout(scrollTimer);
      textures.forEach(t=>gl.deleteTexture(t));gl.deleteBuffer(buffer);gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));
    },
  };
}
