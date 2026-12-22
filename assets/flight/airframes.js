// APAM — illustrative airframes. Coordinates in model units, X nose, Y up, Z span.
// Geometry is generated locally. No downloads, textures or remote model loader.
const {sin,cos,PI,sqrt,abs,pow}=Math, tau=PI*2;
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=v=>{const m=Math.hypot(...v)||1;return v.map(n=>n/m)};
const rgb=hex=>[hex>>16,(hex>>8)&255,hex&255];
const pearl=0xf5f6f3, silver=0xb6c3cf, dark=0x19222b, rubber=0x242830, glass=0x294661, panel=0x738697;
const letters={F:'111100110100100',G:'111100101101111',H:'101101111101101',K:'101101110101101',E:'111100110100111',B:'110101110101110',Q:'111101101111001',S:'111100111001111',Z:'111001010100111',A:'010101111101101','-':'000000111000000'};
export const fleet=[
 {name:'Cessna 152',code:'F-GHKE',photo:'FGHKE2.png',id:'cessna-152',paint:0x1155a4,trim:0x5ea9e4},
 {name:'TB200 Goldstar',code:'F-GSZA',photo:'TB200M.png',id:'tb200',paint:0xc9182e,trim:0x242934},
 {name:'Cessna 172N',code:'F-GBQH',photo:'C172.png',id:'cessna-172',paint:0x142f60,trim:0xc32d3c}
];
export function airframe(index){
 const model=fleet[index], {paint,trim,code}=model, low=index===1, long=index!==0;
 const positions=[],normals=[],colors=[],indices=[];
 function grid(rows,cols,fn,mat,reverse=false){
  const base=positions.length/3, at=(r,c)=>points[r*(cols+1)+c],points=[];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++)points.push(fn(r/rows,c/cols));
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
   const dr=sub(at(Math.min(rows,r+1),c),at(Math.max(0,r-1),c));
   const dc=sub(at(r,Math.min(cols,c+1)),at(r,Math.max(0,c-1)));
   const n=unit(reverse?cross(dc,dr):cross(dr,dc));
   const col=typeof mat==='function'?mat(r/rows,c/cols):mat;
   const pos=at(r,c);
   positions.push(...pos);normals.push(...n);colors.push(...rgb(col),col===glass?1:col===rubber?2:col===dark?3:0);
   if(r<rows&&c<cols){const a=base+r*(cols+1)+c,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1)}
  }
 }
 function ell(x,y,z,a,b,c,m,n=16){grid(n/2,n,(u,v)=>{
  const t=(u-.5)*3.1414,q=v*tau;return [x+a*sin(t),y+b*cos(t)*cos(q),z+c*cos(t)*sin(q)]
 },m,true)}
 function rod(a,b,w,mat,n=8){
  const dir=unit(sub(b,a)),U=unit(cross(dir,abs(dir[1])>.94?[1,0,0]:[0,1,0])),V=cross(dir,U);
  grid(1,n,(u,v)=>a.map((x,k)=>x+u*(b[k]-x)+w*(U[k]*cos(v*tau)+V[k]*sin(v*tau))),mat,true)
 }
 function patch(p,q,r,s,m){grid(1,1,(u,v)=>p.map((x,k)=>(x*(1-u)+q[k]*u)*(1-v)+(r[k]*(1-u)+s[k]*u)*v),m)}
 // Smooth longitudinal stations: centreline, half-height, half-beam.
 const stations=[
 [-4.8,.19,.034,.025],[-4.55,.17,.117,.115],[-3.8,.13,.157,.154],
 [-2.4,.055,.263,.246],[-1.54,.015,.355,.352],[-1.04,.018,.431,.421],
 [-.55,.087,.552,.51],[-.11,.134,.63,.553],[.46,.135,.66,.581],[1.02,.135,.647,.572],
 [1.27,.1,.602,.559],[1.72,-.002,.474,.535],[1.96,-.008,.45,.497],
 [2.44,.005,.392,.458],[2.74,.028,.335,.414],[2.835,.045,.282,.352],[2.88,.055,.19,.26],[2.91,.06,.042,.041]];
 if(low){stations[5]=[-1.04,.04,.477,.433];stations[6]=[-.55,.11,.598,.54];stations[7]=[-.11,.14,.674,.62];stations[8]=[.46,.16,.684,.641];stations[9]=[1.02,.13,.642,.61]}
 function shape(x){
  let i=1;while(i<stations.length-1&&stations[i][0]<x)i++;
  const a=stations[i-1],b=stations[i],u=(x-a[0])/(b[0]-a[0]);
  return [a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2]),a[3]+u*(b[3]-a[3])]
 }
 const power=n=>Math.sign(n)*pow(abs(n),.77);
 function surface(x,t,add=0){const [y,h,w]=shape(x);return [x,y+(h+add)*power(cos(t)),(w+add)*power(sin(t))]}
 function skin(x,y,s,add=.005){const [cy,h,w]=shape(x);
  return [x,y,s*(add+w*pow(Math.max(.0001,1-pow(abs(y-cy)/h,2/.77)),.77/2))]}
 grid((stations.length-1)*2,44,(u,v)=>{const j=u*(stations.length-1),i=Math.min(stations.length-2,Math.floor(j));return surface(stations[i][0]+(j-i)*(stations[i+1][0]-stations[i][0]),tau*v)},pearl,true);
 for(const s of [-1,1]){
  const ribbon=(a,b,bottom,top,mat,d=.009)=>grid(50,3,(u,v)=>{const x=a+(b-a)*u;return skin(x,bottom(x)*(1-v)+top(x)*v,s,d)},mat,s<0);
  const line=x=>x< -1.1?-.134-.095*(x+1.1):-.134+.049*(x+1.1);
  ribbon(-4.5,2.81,x=>line(x)-.032,x=>line(x)+.064,paint);
  ribbon(-4.4,2.78,x=>line(x)-.077,x=>line(x)-.048,trim);
  ribbon(-1,1.3,x=>line(x)+.075,x=>line(x)+.075+.055*(1.3-x)/2.3,trim);
  // Flush glazing, frames and door joints
  function windowPanel(a,b,c,d){
   for(const inset of [0,.022]){
    grid(10,7,(u,v)=>{
     const point=[0,1].map(k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(c[k]*(1-u)+d[k]*u)*v);
     const x=point[0]+(.5-u)*inset*2,y=point[1]+(.5-v)*inset*2;
     return skin(x,y,s,inset?.019:.012)
    },inset?glass:dark,s<0)
   }
  }
  windowPanel([.14,.216],[1.526,.20],[.14,.641],[1.025,.638]);
  windowPanel([long?-.67:-.48,.215],[.07,.216],[long?-.265:-.19,.566],[.07,.64]);
  if(long)windowPanel([-.99,.204],[-.722,.213],[-.64,.39],[-.48,.465]);
  for(const x of [.095,1.505])for(let j=0;j<7;j++)rod(skin(x,-.32+.073*j,s,.012),skin(x,-.32+.073*(j+1),s,.012),.006,panel,4);
  rod(skin(.21,.126,s,.022),skin(.36,.126,s,.022),.017,dark);
  // Radio registration follows the tapered tail surface.
  const font=.043;
  for(let i=0;i<code.length;i++){
   const pattern=letters[code[i]];
   for(let j=0;j<15;j++)if(pattern[j]==='1'){
    const k=(i*4+j%3)-11.5;
    const point=(u,v)=>{const x=-2.04+s*(k+u)*font;return skin(x,line(x)+.098+font*(4-Math.floor(j/3)+v),s,.015)};
    patch(point(0,0),point(1.02,0),point(0,1.02),point(1.02,1.02),paint);
   }
  }
  // Wrap front and rear windscreens over the cowling.
  grid(12,14,(u,v)=>surface(1.08+u*.626-.024*v-.144*v*u,v*s*1.18,.014),glass,s>0);
  grid(10,12,(u,v)=>surface(-1.11+u*.67-.22*v,v*s*1.08,.012),glass,s>0);
  // NACA-inspired cambered wing sections with tapered tips.
  function foil(t,v,tail=false,lift=0){
   const span=tail?1.78:low?4.93:long?5.52:5.08;
   const tip=Math.max(0,(t-.94)/.06);
   const chord=(tail?.98:1.66)*(1-(tail?.42*t:low?.40*t:.28*Math.max(0,t-.48)/.52)-tip*tip*.09);
   const x=(tail?-3.01-.43*t:1.47-(low?.4:.14)*t)-chord*v;
   const y=(tail?.157:low?-.265:.754)+t*(tail?.055:low?.36:.19)+.034*sin(PI*v);
   const h=chord*(.011+.112*sqrt(v)*(1-v)*2.22)*(1-tip**3*.85);
   return [x,y+lift*h,s*t*span]
  }
  for(const tail of [true,false]){
   for(const side of [-1,1]){
    for(const [lo,hi,steps,color] of [[0,.928,16,pearl],[.928,.94,1,trim],[.94,.95,1,pearl],[.95,1,6,paint]]){
     grid(steps,22,(u,v)=>foil(lo+u*(hi-lo),(1-cos(v*PI))/2,tail,side),color,s*side>0);
    }

    if(!tail){

     for(const t of [.105,.49,.68,.91])grid(1,12,(u,v)=>foil(t+u*.0015,v,false,side*1.034),silver,s*side>0);
     grid(10,1,(u,v)=>foil(.11+.86*u,.763+.008*v,false,side*1.06),panel,s*side>0);
    }
   }
   grid(1,14,(u,v)=>foil(1,v,tail,u*2-1),paint);
   for(const edge of [0,1])grid(15,1,(u,v)=>foil(u,edge,tail,v*2-1),edge===0?pearl:silver);
  }
  if(!low){
   rod([.85,-.394,s*.39],[1.03,.826,s*2.99],.036,pearl,10);
   rod([.78,-.398,s*.42],[.95,.805,s*2.97],.016,silver);
  }
  ell(...foil(.995,.17),.077,.038,.055,s===1?0x0cc581:0xf44035,10);
  // Undercarriage and fairings
  rod([.16,-.353,s*.29],[.05,-1.05,s*1.03],.056,silver);
  rod([.18,-.36,s*.29],[.09,-1.01,s*1.01],.04,pearl);
  ell(.076,-1.13,s*1.046,.221,.22,.087,rubber,20);
  ell(.076,-1.13,s*1.118,.106,.106,.026,silver);
  ell(.076,-1.13,s*1.139,.049,.049,.014,dark,10);
  if(long)ell(.045,-1.03,s*1.048,.34,.153,.12,pearl);
  ell(2.832,.092,s*.252,.079,.115,.121,dark);
  rod([2.762,-.035,s*.166],[2.738,-.157,s*.109],.01,panel);
  for(let i=0;i<4;i++)rod(skin(1.85+.04*i,-.165,s,.011),skin(1.813+.04*i,-.25,s,.011),.011,dark,5);
  for(let j=0;j<12;j++)rod(skin(2.41,-.256+.05*j,s,.009),skin(2.41,-.206+.05*j,s,.009),.004,panel,4);
  for(let j=0;j<12;j++)rod(skin(-.045,-.337+.07*j,s,.009),skin(-.045,-.267+.07*j,s,.009),.004,silver,4);
  rod([2.43,-.25,s*.27],[2.35,-.454,s*.3],.042,dark);
 }
 // Raked fin with painted cap.
 function fin(u,v,s){
  const a=-4.65-.184*v,b=-3.02-1.092*v;
  return [a+u*(b-a),.17+1.53*v,s*(.013+.057*sin(PI*u))*(1-.51*v)]
 }
 for(const s of [-1,1]){
  grid(10,6,(u,v)=>fin(u,v,s),pearl,s<0);
  for(const [start,width,color] of [[.822,.178,paint],[.765,.028,trim],[.705,.023,paint]]){
   grid(10,2,(u,v)=>fin(u,start+width*v,s*1.1),color,s<0)
  }
  grid(1,6,(u,v)=>fin(.29+u*.009,v,s*1.15),panel,s<0)
 }
 grid(10,1,(u,v)=>fin(u,1,v*2-1),paint);
 for(const end of [0,1])grid(1,10,(u,v)=>fin(end,v,2*u-1),pearl);
 ell(-4.72,1.722,0,.065,.04,.045,0xe9362d,10);
 rod([.24,.763,0],[.11,1.08,0],.014,dark);
 rod([-.77,.495,0],[-.97,.899,0],.012,silver);
 rod([2.1,-.31,0],[2.08,-1.12,0],.06,panel);
 rod([2.09,-.66,0],[2.08,-1.04,0],.047,pearl);
 ell(2.06,-1.18,0,.17,.17,.077,rubber,20);
 ell(2.06,-1.18,0,.09,.09,.086,silver);
 if(long)ell(2.04,-1.09,0,.25,.121,.104,pearl);
 ell(2.921,.07,0,.219,.151,.151,paint,24);
 const propStart=positions.length/3;
 for(const s of [-1,1]){
  ell(2.924,.07+s*.479,s*.027,.024,.47,.074,dark,12);
  ell(2.924,.07+s*.9,s*.027,.023,.05,.04,silver,10)
 }
 return {positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Uint8Array(colors),indices:new Uint16Array(indices),propStart}
}
