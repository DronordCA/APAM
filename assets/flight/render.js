// One mesh and camera for WebGL and a compact software renderer. All buffers are reused.
export function camera(mesh) {
 const {positions:p,normals:n,colors:c,indices,propStart}=mesh;
 const buffer=new Float32Array(2*p.length);
 return function project(yaw,bank,pitch,prop,aspect){
  const C=Math.cos(yaw),S=Math.sin(yaw),B=Math.cos(bank),D=Math.sin(bank),
        E=Math.cos(pitch),F=Math.sin(pitch),H=Math.cos(prop),J=Math.sin(prop);
  let left=100,top=-100,right=-100,bottom=100;
  for(let i=0,k=0,a=0;i<p.length;i+=3,k+=6,a+=4){
   let x=p[i],y=p[i+1],z=p[i+2],nx=n[i],ny=n[i+1],nz=n[i+2];
   if(i>=propStart*3){
    const t=y-.07,ty=ny;
    y=.07+H*t-J*z;z=J*t+H*z;ny=H*ty-J*nz;nz=J*ty+H*nz;
   }
   // Bank around the longitudinal axis, orbit horizontally, then elevate.
   const v=y*B-z*D,w=y*D+z*B, h=x*S+w*C;
   const X=x*C-w*S,Y=v*E-h*F,Z=v*F+h*E, f=16/(16-Z);
   buffer[k]=X*f;buffer[k+1]=Y*f;buffer[k+2]=-Z*.09;
   if(i<propStart*3){
    left=Math.min(left,X*f);right=Math.max(right,X*f);
    top=Math.max(top,Y*f);bottom=Math.min(bottom,Y*f)
   }
   const nv=ny*B-nz*D,nw=ny*D+nz*B,nh=nx*S+nw*C;
   let u=nx*C-nw*S,b=nv*E-nh*F,d=nv*F+nh*E;
   if(d<0){u=-u;b=-b;d=-d}
   const sun=Math.max(0,-u*.51+b*.76+d*.4);
   const light=.57+.19*b+.32*sun;
   const shine=Math.pow(Math.max(0,-u*.305+b*.454+d*.838),58);
   let r=c[a]*light,g=c[a+1]*(light+.026),bl=c[a+2]*(light+.063);
   const spec=shine*(c[a+3]===2?9:78)+Math.pow(1-d,4)*21;
   if(c[a+3]===1){
    const sky=Math.min(1,Math.max(0,(2*b*d+.22)*1.43)),glint=Math.pow(1-d,3)*72;
    r=12+sky*36+glint;g=25+sky*67+glint;bl=39+sky*89+glint
   }
   buffer[k+3]=Math.min(255,r+spec);buffer[k+4]=Math.min(255,g+spec);buffer[k+5]=Math.min(255,bl+spec);
  }
  const size=Math.min(1.92/(right-left),1.85/(top-bottom)/aspect,.265);
  const ox=(left+right)*.5,oy=(top+bottom)*.5;
  for(let k=0;k<buffer.length;k+=6){buffer[k]=(buffer[k]-ox)*size;buffer[k+1]=(buffer[k+1]-oy)*size*aspect}
  return {buffer,indices}
 }
}
export function raster(width,height){
 const pixels=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height);
 return function paint({buffer:v,indices:ix}){
  pixels.fill(0);depth.fill(1);
  for(let j=0;j<ix.length;j+=3){
   const a=ix[j]*6,b=ix[j+1]*6,c=ix[j+2]*6;
   const x0=(v[a]+1)*width*.5,y0=(1-v[a+1])*height*.5;
   const x1=(v[b]+1)*width*.5,y1=(1-v[b+1])*height*.5;
   const x2=(v[c]+1)*width*.5,y2=(1-v[c+1])*height*.5;
   const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,det=dx*ey-dy*ex;
   if(Math.abs(det)<.0001)continue;
   const l=Math.max(0,Math.floor(Math.min(x0,x1,x2))),r=Math.min(width-1,Math.ceil(Math.max(x0,x1,x2)));
   const t=Math.max(0,Math.floor(Math.min(y0,y1,y2))),f=Math.min(height-1,Math.ceil(Math.max(y0,y1,y2)));
   const du=ey/det,dw=-dy/det;
   for(let y=t;y<=f;y++){
    let u=((l+.5-x0)*ey-(y+.5-y0)*ex)/det,w=((y+.5-y0)*dx-(l+.5-x0)*dy)/det;
    for(let x=l,id=y*width+l;x<=r;x++,id++,u+=du,w+=dw){
     const m=1-u-w;if(u<0||w<0||m<0)continue;
     const z=m*v[a+2]+u*v[b+2]+w*v[c+2];if(z>=depth[id])continue;
     depth[id]=z;
     for(let channel=0;channel<3;channel++)pixels[4*id+channel]=m*v[a+3+channel]+u*v[b+3+channel]+w*v[c+3+channel];
     pixels[4*id+3]=255
    }
   }
  }
  return pixels
 }
}
export function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});
 if(!gl){
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('No canvas');
  let paint,width,height,image;
  return {software:true,draw(data){
   if(width!==canvas.width||height!==canvas.height){
    width=canvas.width;height=canvas.height;paint=raster(width,height);image=ctx.createImageData(width,height)
   }
   image.data.set(paint(data));ctx.putImageData(image,0,0)
  }}
 }
 const program=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader');
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,'attribute vec3 p; attribute vec3 c; varying lowp vec3 color; void main(){gl_Position=vec4(p,1.);color=c/255.;}');
 shader(gl.FRAGMENT_SHADER,'precision mediump float; varying lowp vec3 color; void main(){gl_FragColor=vec4(color,1.);}');
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Program');
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 for(const [attr,offset] of [['p',0],['c',12]]){
  const slot=gl.getAttribLocation(program,attr);gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,3,gl.FLOAT,false,24,offset)
 }
 let last;
 return {software:false,draw({buffer,indices}){
  if(gl.isContextLost())throw Error('Context lost');
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(last!==indices){gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);last=indices}
  gl.bufferData(gl.ARRAY_BUFFER,buffer,gl.DYNAMIC_DRAW);
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
 }}
}
