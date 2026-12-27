// Rasterizer for the APAM miniature. World Z up, camera looking along +Y.
#include <string>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
extern "C" size_t WebPEncodeRGB(const unsigned char*,int,int,int,float,unsigned char**);
extern "C" void WebPFree(void*);
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float s)const{return {x*s,y*s,z*s};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1.f/sqrtf(dot(*this)+1.e-16f));}
};
struct Vertex{V p,n;};
struct Face{int col,side;Vertex v[3];};
vector<Face> mesh;
float sat(float x){return clamp(x,0.f,1.f);}
float ease(float x){x=sat(x);return x*x*(3-2*x);}
float sq(float x){return x*x;}
V mix(V a,V b,float f){return a+(b-a)*f;}
extern "C" unsigned char *WebPDecodeRGBA(const unsigned char*,size_t,int*,int*);
struct Paint{
 int w,h;unsigned char*tex;
 void read(const char*path){
  FILE*file=fopen(path,"rb");if(!file)abort();
  fseek(file,0,SEEK_END);vector<unsigned char> d(ftell(file));rewind(file);
  if(fread(d.data(),1,d.size(),file)!=d.size())abort();
  fclose(file);tex=WebPDecodeRGBA(d.data(),d.size(),&w,&h);if(!tex)abort();
 }
 V sample(float u,float v)const{
  float a=clamp(u*w/500-.5f,0.f,w-2.f),b=clamp(v*h/250-.5f,0.f,h-2.f);
  auto at=[&](int x,int y){auto t=tex+(y*w+x)*4;return t[3]<120?V{237,238,243}:V{float(t[0]),float(t[1]),float(t[2])};};
  int i=a,j=b;
  return mix(mix(at(i,j),at(i+1,j),a-i),mix(at(i,j+1),at(i+1,j+1),a-i),b-j);
 }
} maps[3];
V shade(V p,V n,V eye,int id){
 V c={float(id>>16),float(id>>8&255),float(id&255)};
 float x=remainderf(p.x,12),y=p.y,z=p.z;
 if(id==0x435878){
  float glow=expf(-.047f*(x*x+y*y*.56f));
  float shadow=expf(-sq((x+.47f)/2.55f)-sq(y/1.08f))+.44f*expf(-sq(x/1.14f)-sq(y/3.5f));
  shadow+=.9f*expf(-sq((x+.05f)/.46f)-sq((abs(y)-(abs(p.x-12)<5?1.14f:.98f))/.25f))+.9f*expf(-sq((x-1.64f)/.4f)-sq(y/.21f));
  return V{42,28,15}*expf(-sq((abs(x)-3.f)/1.55f)-sq((y-2)/1.24f))+mix(V{24,37,61},V{106,146,174},glow)*(1-.79f*sat(shadow))+V{34,21,10}*sat((y-1)/6);
 }
 if(id==0xffbc83)return mix({255,200,127},{126,178,217},ease((z-3.55f)/2));
 if(id==0xfff0c5||id==0x6acfff||id==0xff3517)return c;
 n=n.unit();V v=(eye-p).unit();if(n.dot(v)<0)n=n*(-1);
 float l=n.dot({.36f,-.48f,.8f});
 float rim=sq(1-sat(n.dot(v)));
 float edge=sat(n.dot({-.56f,.68f,.47f}));
 if(id>=0xaaaa01&&id<=0xaaaa03){
  int i=id-0xaaaa01;
  float scale=i==0?.0148f:i==1?.0154f:.0152f;
  float u=x/scale+306,t=(i==0?207:i==1?219:210)-z/scale;
  float uv=u;
  if(i!=1&&t>84&&t<166&&abs(u-(341+.255f*(t-84)))<7)uv+=13;
  if(i==1&&t>141&&t<162&&u>210&&u<354)t=142;
  V base=maps[i].sample(uv,t);
  float shine=powf(sat(n.dot((v+V{.32f,-.34f,.87f}).unit())),48.f);
  float sky=sat(n.z);
  float cabin=i==1?126:116;
  bool windshield=u>(i==1?332:350)&&u<(i==1?370:390)&&t<(i==1?110:103);
  bool darkGlass=t<cabin&&u>(i==1?210:228)&&u<390&&base.x<144&&abs(base.x-base.z)<67;
  if(darkGlass||windshield){
   float r=2*n.dot(v)*n.z-v.z;
   float band=ease((r+.07f)*8);
   V reflected=mix({14,25,40},{70,104,135},band);
   return base*(windshield?.15f:.39f)+reflected*.73f+V{112,146,169}*rim+V{75,67,46}*expf(-sq((r-.3f)*22));
  }
  if(abs(n.y)<.39f&&u>390&&i!=1&&t<120)base=i==0?V{22,77,165}:V{14,32,79};
  float underWing=i==1?0:expf(-sq((u-304)/69)-sq((t-94)/34));
  float gradient=.77f+.20f*l+.15f*sky-.20f*underWing;
  return base*gradient+V{3,8,16}*(1-sat(l))+V{59,47,32}*edge+V{32,43,58}*rim+V{73,69,62}*shine;
 }
 if(id==0x164569){
  float h=n.z+.08f*x;
  return mix({9,30,62},{56,144,183},sat(h+.24f))+V{50,77,95}*(rim+.54f*ease((h-.48f)*22));
 }
 float diffuse=.54f+.17f*l+.16f*ease((l+.11f)*6)+.095f*ease((l-.63f)*9);
 V color=c*diffuse+V{1,10,28}*(1-sat(l));
 if(y>6||abs(p.x)>32||z>6){
  if(id==0x486786||id==0x263e5a)color=color*(.56f+.27f*sat(z/3));
  color=color+V{37,21,12}*expf(-sq((z-3.4f)*1.4f));
 }else if(y<-7){
  color=color*(.56f+.53f*expf(-sq(p.x/4)-sq((z-4)/3)))+V{6,32,53}*expf(-abs(p.x)*1.2f);
 }else{
  color=color+V{74,49,18}*sq(edge)+V{26,37,48}*rim;
  color=color* (.72f+.28f*ease(z*1.2f));
 }
 return color;
}
struct Sample{float depth;V n;int c;};
struct Point{V p,n;};
void draw(int frame,int w,int h,const char* folder){
 float p=frame/159.f,open=ease(p/.16f),pos=ease((p-.29f)/.24f)+ease((p-.63f)/.24f);
 float pull=sq(sinf(pos*3.141593f)),entry=1-ease(p/.235f);
 float angle=(.54f+.095f*sinf(p*17)-.48f*pull)*(1-entry);
 float dist=12.9f+7.8f*pull+5*entry,center=pos*12-.44f*(1-entry);
 V eye={center+dist*sinf(angle),-dist*cosf(angle),2.81f+entry*1.89f+2.2f*pull};
 V target={center,0,1.43f+entry*.39f};
 V fw=(target-eye).unit(),rt=fw.cross({0,0,1}).unit(),up=rt.cross(fw);
 float lens=w*1.22f;
 vector<Sample> buf(w*h);
 for(auto &f:mesh){
  if(f.side&&open==1)continue;
  Point raw[3],clip[5];int count=0;
  for(int k=0;k<3;k++){
   V a=f.v[k].p-eye;a.x+=f.side*open*16;
   raw[k]={{a.dot(rt),-a.dot(up),a.dot(fw)},f.v[k].n};
  }
  for(int k=0;k<3;k++){
   Point a=raw[k],b=raw[(k+1)%3];
   if(a.p.z>=.2f)clip[count++]=a;
   if((a.p.z>=.2f)!=(b.p.z>=.2f)){
    float t=(.2f-a.p.z)/(b.p.z-a.p.z);
    clip[count++]={mix(a.p,b.p,t),mix(a.n,b.n,t)};
   }
  }
  for(int k=0;k<count;k++){
   V &a=clip[k].p;a.z=1/a.z;a.x=w*.5f+a.x*lens*a.z;a.y=h*.5f+a.y*lens*a.z;
  }
  for(int k=2;k<count;k++){
   V a=clip[0].p,b=clip[k-1].p,c=clip[k].p,e=b-a,g=c-a;
   int x0=max(0,int(min({a.x,b.x,c.x}))),x1=min(w-1,int(max({a.x,b.x,c.x})));
   int y0=max(0,int(min({a.y,b.y,c.y}))),y1=min(h-1,int(max({a.y,b.y,c.y})));
   float det=e.x*g.y-e.y*g.x;if(abs(det)<.00001f||x0>x1||y0>y1)continue;
   for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){
    float x=i+.5f-a.x,y=j+.5f-a.y,u=(x*g.y-y*g.x)/det,v=(y*e.x-x*e.y)/det;
    if(u<0||v<0||u+v>1)continue;
    float d=a.z+u*e.z+v*g.z;auto &q=buf[j*w+i];if(d<=q.depth)continue;
    q={d,clip[0].n*(1-u-v)+clip[k-1].n*u+clip[k].n*v,f.col};
   }
  }
 }
 vector<unsigned char> pixels;
 for(int j=0;j<h;j+=2)for(int i=0;i<w;i+=2){
  V total={};
  for(int k=0;k<4;k++){
   int a=i+k%2,b=j+k/2;
   auto &q=buf[b*w+a];V col={11,23,44};
   if(q.depth>0){
    V world=eye+(fw+rt*((a+.5f-w*.5f)/lens)-up*((b+.5f-h*.5f)/lens))*(1/q.depth);
    col=shade(world,q.n,eye,q.c);
    if(p>.04f&&world.y>2){float t=(2-eye.y)/(world.y-eye.y);V a=mix(eye,world,t);float dz=4.35f-a.z;float dx=abs(remainderf(a.x,12))-3.f; if(dz>0)col=col+V{46,34,18}*(sat(1-dz*.22f)*ease((.45f+.36f*dz-abs(dx))/(.25f+dz*.21f))); col=col+V{78,55,24}*expf(-sq(dx/.48f)-sq(dz/.34f));}
   }
   total=total+col;
  }
  float light=.25f*(1-.53f*(sq(i/float(w)-.5f)+sq(j/float(h)-.5f)));
  for(float t:{total.x,total.y,total.z})pixels.push_back(clamp(t*light,0.f,255.f));
 }
 unsigned char*data;size_t n=WebPEncodeRGB(pixels.data(),w/2,h/2,w/2*3,96,&data);
 char path[512];snprintf(path,sizeof path,"%s/%03d.webp",folder,frame);
 FILE *out=fopen(path,"wb");if(!out)abort();fwrite(data,1,n,out);fclose(out);WebPFree(data);
}
int main(int argc,char**argv){
 maps[0].read("152.webp");maps[1].read("200.webp");maps[2].read("172.webp");
 FILE *src=fopen((string(getenv("APAM_WORK"))+"/apam.mesh").c_str(),"rb");if(!src)return 1;
 Face face;while(fread(&face,sizeof face,1,src))mesh.push_back(face);fclose(src);
 #pragma omp parallel for schedule(dynamic) num_threads(4)
 for(int i=2;i<argc;i++)draw(atoi(argv[i]),2880,1800,argv[1]);
}
