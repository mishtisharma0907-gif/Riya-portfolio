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
  function attachLabel(source,c){
    const quad=faces[c.id],w=440,h=168,{cv,ctx,image}=texture(source,quad,w,h);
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
    ctx.fillStyle='#080808';ctx.textBaseline='top';ctx.font='italic 800 29px Arial, sans-serif';
    ctx.fillText(c.label.toUpperCase(),w*.065,h*.13,w*.82);
    cv.className='surface-label';cv.setAttribute('aria-hidden','true');
    cv.style.width=w+'px';cv.style.height=h+'px';
    project(cv,quad.map(([x,y])=>[x-c.x,y-c.y]),w,h);c.el.append(cv);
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
      cv.getContext('2d').drawImage(rendered,0,0);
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
      const [entrance,doors]=await Promise.all([raster('./assets/entrance.webp'),raster('./assets/open-light.webp')]);
      for(const c of crates)attachLabel(entrance,c);
      createDoors(doors);
    }catch(error){console.warn('Reference textures could not be prepared',error)}
  }
  return {init,setDoors,smooth};
})();
