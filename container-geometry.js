// Screen-space projection of the physical container surfaces.
// The original approved reference artwork remains the texture source.
window.ContainerGeometry=(()=>{
  const faces={
    game:[[25,674],[223,756],[209,839],[15,754]],
    work:[[270,624],[484,559],[512,638],[301,721]],
    welcome:[[592,571],[765,532],[765,611],[592,654]],
    playlist:[[803,563],[996,648],[984,733],[790,645]],
    multimedia:[[307,769],[507,730],[543,804],[341,839]],
    about:[[673,734],[888,745],[861,827],[644,816]],
    resume:[[922,763],[1130,703],[1153,801],[936,840]]
  };
  const doorFaces=[
    [[62,274],[285,246],[286,520],[65,613]],
    [[956,246],[1183,277],[1179,614],[955,519]]
  ];
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  function homography(q){
    const [p0,p1,p2,p3]=q, dx1=p1[0]-p2[0], dx2=p3[0]-p2[0],dx3=p0[0]-p1[0]+p2[0]-p3[0],dy1=p1[1]-p2[1],dy2=p3[1]-p2[1],dy3=p0[1]-p1[1]+p2[1]-p3[1];
    const det=dx1*dy2-dx2*dy1;
    let g=0,h=0;
    if(Math.abs(det)>1e-7){g=(dx3*dy2-dx2*dy3)/det;h=(dx1*dy3-dx3*dy1)/det;}
    return [p1[0]-p0[0]+g*p1[0],p3[0]-p0[0]+h*p3[0],p0[0],p1[1]-p0[1]+g*p1[1],p3[1]-p0[1]+h*p3[1],p0[1],g,h];
  }
  function project(el,q,w,h){
    const [a,b,c,d,e,f,g,k]=homography(q);
    el.style.transform='matrix3d('+[a/w,d/w,0,g/w,b/h,e/h,0,k/h,0,0,1,0,c,f,0,1].join(',')+')';
  }
  async function raster(path){
    const im=new Image();im.src=path;await im.decode();
    const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
    const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
    return {pixels:ctx.getImageData(0,0,cv.width,cv.height).data,w:cv.width,h:cv.height};
  }
  // Sample the actual ribs, not a flat gray rectangle, so the label remains on textured metal.
  function texture(source,q,w,h){
    const [a,b,c,d,e,f,g,k]=homography(q);
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d',{willReadFrequently:true}), image=ctx.createImageData(w,h), target=image.data, src=source.pixels;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=(x+.5)/w,v=(y+.5)/h,div=g*u+k*v+1;
      const sx=clamp((a*u+b*v+c)/div,0,source.w-2),sy=clamp((d*u+e*v+f)/div,0,source.h-2);
      const l=Math.floor(sx),t=Math.floor(sy),fx=sx-l,fy=sy-t,base=(t*source.w+l)*4,offset=(y*w+x)*4;
      for(let i=0;i<3;i++)target[offset+i]=lerp(lerp(src[base+i],src[base+4+i],fx),lerp(src[base+source.w*4+i],src[base+source.w*4+4+i],fx),fy);
      target[offset+3]=255;
    }
    ctx.putImageData(image,0,0);
    return {cv,ctx,image};
  }
  // Runtime chroma mask for the grayscale metal extracted from the pink Figma
  // scene. Never carry pink background pixels with a moving container.
  function cleanPink(cv){
    const ctx=cv.getContext('2d',{willReadFrequently:true}), im=ctx.getImageData(0,0,cv.width,cv.height), a=im.data;
    for(let j=0;j<a.length;j+=4){
      const r=a[j],g=a[j+1],b=a[j+2],pink=Math.max(0,r-g);
      if(pink<=8)continue;
      // Pink source ranges from pale (#ffbdd3) to hot pink; all container
      // metal is nearly neutral. Soften only the antialiased edge.
      const coverage=1-smooth((pink-8)/30);
      a[j+3]=Math.round(a[j+3]*coverage);
      if(coverage>0){
        const gray=Math.min(255,Math.round((g+b)/2));
        a[j]=a[j+1]=a[j+2]=gray;
      }
    }
    ctx.putImageData(im,0,0);
  }
  function maskSprite(source,c){
    const sprite=document.createElement('canvas');sprite.width=c.w;sprite.height=c.h;
    const ctx=sprite.getContext('2d'),im=ctx.createImageData(c.w,c.h);
    for(let y=0;y<c.h;y++){
      const i=((c.y+y)*source.w+c.x)*4;
      im.data.set(source.pixels.subarray(i,i+c.w*4),y*c.w*4);
    }
    ctx.putImageData(im,0,0);cleanPink(sprite);
    c.el.style.backgroundImage='none';
    Object.assign(sprite.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
    c.el.prepend(sprite);
  }
  // The original Figma export has an instruction pill covering the bottom-left
  // corner of About Me. Restore the occluded metal in its physical face planes.
  function repairAbout(source,c){
    const outline=[[632,681],[849,698],[896,742],[866,832],[641,818],[603,765]];
    const front=[[670,725],[896,742],[866,832],[641,818]];
    const side=[[632,681],[670,725],[641,818],[603,765]];
    // Rebuild a clean cropped sprite. Both repair planes reuse the real metal texture.
    const sprite=document.createElement('canvas');
    sprite.width=c.w;sprite.height=c.h;
    const sx=sprite.getContext('2d');
    const base=sx.createImageData(c.w,c.h);
    for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){
      const from=((c.y+y)*source.w+c.x+x)*4,to=(y*c.w+x)*4;
      base.data.set(source.pixels.subarray(from,from+4),to);
    }
    sx.putImageData(base,0,0);
    const inPoly=(x,y,q)=>{
      let sign=0;
      for(let i=0;i<q.length;i++){
        const a=q[i],b=q[(i+1)%q.length];
        const cross=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
        if(Math.abs(cross)<1e-5)continue;
        const z=Math.sign(cross);if(sign&&sign!==z)return false;sign=z;
      }return true;
    };
    // Inverse homography maps each missing screen pixel to its original plane.
    const inverse=(H,x,y)=>{
      const [a,b,c,d,e,f,g,h]=H,A=a-x*g,B=b-x*h,C=x-c,D=d-y*g,E=e-y*h,F=y-f;
      const det=A*E-B*D;return [(C*E-B*F)/det,(A*F-C*D)/det];
    };
    const read=(source,x,y)=>{
      x=clamp(x,0,source.w-2);y=clamp(y,0,source.h-2);
      let l=Math.floor(x),t=Math.floor(y),fx=x-l,fy=y-t,j=(t*source.w+l)*4,s=source.pixels;
      return [0,1,2].map(i=>lerp(lerp(s[j+i],s[j+4+i],fx),lerp(s[j+source.w*4+i],s[j+source.w*4+4+i],fx),fy));
    };
    const at=(H,u,v)=>{
      const [a,b,c,d,e,f,g,h]=H,div=g*u+h*v+1;return [(a*u+b*v+c)/div,(d*u+e*v+f)/div];
    };
    const HF=homography(front),HS=homography(side);
    // Estimate the horizontal rib repeat using clean lower-face material.
    let shift=.28,best=Infinity;
    for(let n=110;n<=154;n++){
      const du=n/440;let err=0,count=0;
      for(let v=.55;v<.91;v+=.04)for(let u=.29;u<.57;u+=.009){
        const a=read(source,...at(HF,u,v)),b=read(source,...at(HF,u+du,v));
        for(let k=0;k<3;k++)err+=(a[k]-b[k])**2;count++;
      }
      if(err/count<best){best=err/count;shift=du;}
    }
    for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){
      const gx=c.x+x+.5,gy=c.y+y+.5;
      if(!inPoly(gx,gy,outline)||gy<789||gx>694)continue;
      const j=(y*c.w+x)*4;
      const H=inPoly(gx,gy,front)?HF:HS,[u,v]=inverse(H,gx,gy);
      let pixel;
      if(H===HF){
        // Translate parallel to the corrugations, retaining the actual bottom rail.
        pixel=read(source,...at(HF,clamp(u+shift,.10,.88),clamp(v,0,1)));
        // The left corner upright should share the same shading as the undamaged upper upright.
        if(u<.045&&v<.93){
          const upright=read(source,...at(HF,clamp(u,0,.045),.47));
          const mix=smooth((.045-u)/.045)*.9;
          pixel=pixel.map((val,k)=>lerp(val,upright[k],mix));
        }
      }else{
        // Mirror the intact upper section to recover the shaded end frame at the bottom.
        pixel=read(source,...at(HS,clamp(u,0,1),clamp(1-v,.02,.42)));
      }
      const a=smooth((gy-789)/3)*smooth((694-gx)/4);
      for(let k=0;k<3;k++)base.data[j+k]=lerp(base.data[j+k],pixel[k],a);
    }
    sx.putImageData(base,0,0);cleanPink(sprite);
    c.el.style.backgroundImage='none';
    c.el.style.clipPath='polygon('+outline.map(([x,y])=>((x-c.x)/c.w*100)+'% '+((y-c.y)/c.h*100)+'%').join(',')+')';
    Object.assign(sprite.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
    c.el.prepend(sprite);
  }
  function attachLabel(source,c){
    const quad=faces[c.id];
    // Use a common physical pixel density for every face. This normalizes the
    // apparent weight/size despite differences in the perspective of each box.
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const w=Math.round(dist(quad[0],quad[1])+dist(quad[3],quad[2]));
    const h=Math.round(dist(quad[0],quad[3])+dist(quad[1],quad[2]));
    const {cv,ctx,image}=texture(source,quad,w,h);
    const data=image.data,patch=ctx.createImageData(w,h),out=patch.data;
    // The old type is printed within the upper strip. Remove its dark ink by
    // sampling the same rib below the letters, keeping the original highlights.
    const mask=new Uint8Array(w*h);
    for(let y=3;y<h*.49;y++)for(let x=4;x<w*.80;x++){
      let j=(y*w+x)*4;let luminance=(data[j]+data[j+1]+data[j+2])/3;
      if(luminance<128&&Math.max(data[j],data[j+1],data[j+2])-Math.min(data[j],data[j+1],data[j+2])<42){
        for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
          let xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)mask[yy*w+xx]=Math.max(mask[yy*w+xx],Math.hypot(dx,dy)<2.6?255:180);
        }
      }
    }
    for(let y=0;y<h*.52;y++)for(let x=0;x<w;x++){
      const j=(y*w+x)*4, alpha=mask[y*w+x];if(!alpha)continue;
      const yy=Math.min(h-9,Math.max(Math.round(h*.55),y+Math.round(h*.37)));
      const from=(yy*w+x)*4;
      for(let i=0;i<3;i++)out[j+i]=(data[from+i]+data[from-w*8+i]+data[from+w*8+i])/3;
      out[j+3]=alpha;
    }
    ctx.clearRect(0,0,w,h);ctx.putImageData(patch,0,0);
    // Type is authored in a flat face plane, then projected through all four
    // corners. Its baseline and vertical stems therefore follow the container.
    cv.className='surface-label';cv.setAttribute('aria-hidden','true');
    cv.style.width=w+'px';cv.style.height=h+'px';
    const localQuad=quad.map(([x,y])=>[x-c.x,y-c.y]);
    project(cv,localQuad,w,h);c.el.append(cv);
    // The actual label is vector text, not pixels baked into the texture.
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('class','surface-label surface-type');
    svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('aria-hidden','true');
    Object.assign(svg.style,{width:w+'px',height:h+'px',zIndex:'2',overflow:'visible'});
    const text=document.createElementNS(ns,'text');
    text.setAttribute('x',String(w*.065));text.setAttribute('y',String(h*.13+23));
    text.setAttribute('fill','#080808');text.setAttribute('font-family','Inter, Arial, sans-serif');
    text.setAttribute('font-size','29');text.setAttribute('font-weight','700');text.setAttribute('font-style','italic');
    text.textContent=c.label.toUpperCase();svg.append(text);
    project(svg,localQuad,w,h);c.el.append(svg);
  }
  const doorW=460,doorH=540;
  let panels=[];
  function createDoors(source){
    panels=doorFaces.map((quad,i)=>{
      const {cv}=texture(source,quad,doorW,doorH);
      const host=document.querySelector(i===0?'.left-door':'.right-door');
      cv.className='projected-door';cv.width=doorW;cv.height=doorH;
      // Width/height assignments clear the canvas, so use the original rectified texture.
      const rendered=texture(source,quad,doorW,doorH).cv;
      cv.getContext('2d').drawImage(rendered,0,0);cleanPink(cv);
      cv.setAttribute('aria-hidden','true');
      host.replaceChildren(cv);host.classList.add('geometry-ready');
      return {host,cv};
    });
    setDoors(0);
  }
  function setDoors(progress){
    const t=clamp(progress);
    if(!panels.length){
      // Safe fallback if the reference texture could not be loaded.
      const l=document.querySelector('.left-door'),r=document.querySelector('.right-door');
      l.style.transform='rotateY('+lerp(170,0,t)+'deg)';r.style.transform='rotateY('+lerp(-170,0,t)+'deg)';return;
    }
    // The hinges are fixed. Only the free edges travel; their perspective changes
    // continuously from meeting at the centre to the original open-door geometry.
    const curve=(1-Math.cos(Math.PI*t))/2,depth=Math.sin(Math.PI*t);
    const leftX=lerp(353,-205,curve),rightX=lerp(353,916,curve);
    const freeTop=lerp(19,49,curve)-34*depth,freeBottom=lerp(294,388,curve)+35*depth;
    const lquad=[[leftX,freeTop],[19,20],[19,294],[leftX+lerp(0,3,curve),freeBottom]];
    const rquad=[[689,20],[rightX,freeTop],[rightX-lerp(0,3,curve),freeBottom],[689,294]];
    [lquad,rquad].forEach((q,i)=>{
      const p=panels[i];const width=Math.abs(q[1][0]-q[0][0]);
      p.cv.style.visibility=width<.9?'hidden':'visible';
      if(width>=.9)project(p.cv,q,doorW,doorH);
      p.host.style.transform='none';
    });
  }
  async function init(crates){
    try{
      const [entrance,doors]=await Promise.all([raster('./entrance.webp'),raster('./open-light.webp')]);
      for(const c of crates){if(c.id==="about")repairAbout(entrance,c);else maskSprite(entrance,c);attachLabel(entrance,c);}
      createDoors(doors);
    }catch(error){console.warn('Reference textures could not be prepared',error)}
  }
  return {init,setDoors,smooth};
})();
