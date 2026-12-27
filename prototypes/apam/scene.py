"""APAM • fabrication hors ligne avec bake.sh et Blender 4.3."""
import bpy as b, math as m, sys, os
from mathutils import Vector as V
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=int(os.getenv('SAMPLES','6'))
s.cycles.max_bounces=2
s.cycles.use_denoising=False
s.cycles.use_adaptive_sampling=False
s.render.resolution_x=1280
s.render.resolution_y=800
s.render.resolution_percentage=int(os.getenv('SIZE','100'))
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=88
s.render.use_persistent_data=True
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Bleu')
s.world.color=(.23,.32,.53)
def mat(hex,rough=.45,light=0):
 a=b.data.materials.new(hex);a.use_nodes=True
 p=a.node_tree.nodes.get('Principled BSDF').inputs
 rgb=[(c/255)**2.2 for c in bytes.fromhex(hex)]+[1]
 p['Base Color'].default_value=rgb;p['Roughness'].default_value=rough
 if light:p['Emission Color'].default_value=rgb;p['Emission Strength'].default_value=light
 return a
white=mat('fff7e5',.35);ink=mat('172039');tire=mat('131928',.8);rim=mat('889bb4')
glass=mat('164569',.19);blue=mat('1962ec');red=mat('ec383f');navy=mat('163477')
gold=mat('ffad39');wall=mat('263e5a');beam=mat('13233e');steel=mat('486786')
floor=mat('435878',.34);lamp=mat('fff0c5',.3,8);window=mat('ffbc83',.35,3)
aqua=mat('6acfff',.25,4);signal=mat('ff3517',.4,3)
def finish(o,c,bev=0,smooth=False):
 o.data.materials.append(c)
 if bev:
  q=o.modifiers.new('Congé','BEVEL');q.width=bev;q.segments=3
  o.modifiers.new('Normales','WEIGHTED_NORMAL')
 if smooth:
  for f in o.data.polygons:f.use_smooth=True
 return o
def box(x,y,z,w,d,h,c,r=0):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
 o=b.context.object
 for v in o.data.vertices:v.co=V((v.co.x*w,v.co.y*d,v.co.z*h))
 return finish(o,c,r)
def oval(x,y,z,w,d,h,c):
 b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=(x,y,z))
 o=b.context.object;o.scale=(w,d,h)
 return finish(o,c,0,True)
def rod(a,e,r,c,r2=None,n=16):
 a,e=V(a),V(e);v=e-a
 b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2==None else r2,depth=v.length,location=(a+e)/2)
 o=b.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
 return finish(o,c)
def text(t,x,y,z,h,c):
 b.ops.object.text_add(location=(x,y,z),rotation=(m.pi/2,0,0))
 o=b.context.object;o.data.body=t;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=h;o.data.extrude=.003;o.data.offset=.006
 return finish(o,c)
def skin(rows,c,smooth=True):
 N=len(rows[0]);vs=sum(rows,[]);fs=[]
 for i in range(len(rows)-1):
  for j in range(N):
   k=i*N+j;l=i*N+(j+1)%N;fs.append((k,l,l+N,k+N))
 fs.extend([tuple(reversed(range(N))),tuple(range(len(vs)-N,len(vs)))])
 mesh=b.data.meshes.new('Coque');mesh.from_pydata(vs,[],fs);mesh.update()
 o=b.data.objects.new('Coque',mesh);s.collection.objects.link(o);return finish(o,c,0,smooth)
def body(rows,c):
 def curve(t):return m.copysign(abs(t)**.79,t)
 return skin([[(x,w*curve(m.cos(t*.19635)),z+h*curve(m.sin(t*.19635))) for t in range(32)] for x,z,w,h in rows],c)
def wing(x,z,span,chord,c,up):
 for sign in [-1,1]:
  def layer(f,w,h):
   return [(x+.08*f+chord*w*.5*m.cos(t*.19635),sign*span*f,z+up*f+.092*h*m.sin(-sign*t*.19635)*(1+.32*m.cos(t*.19635))) for t in range(32)]
  skin([layer(0,1,1),layer(.54,.98,1),layer(.94,.71,.72),layer(.977,.69,.68)],white)
  skin([layer(.976,.695,.70),layer(.996,.64,.61),layer(1,.58,.43)],c)
  oval(x+.1,sign*span,z+up,.087,.047,.05,signal if sign<0 else aqua)
def aircraft(i):
 low=i==1; c=[blue,red,navy][i]; secondary=[navy,ink,blue][i]
 reg=['F-GHKE','F-GSZA','F-GBQH'][i]
 start=set(s.objects)
 rows=[(-3.8,1.55,.06,.09),(-3.48,1.53,.14,.17),(-2.8,1.48,.215,.22),(-1.68,1.38,.38,.36),(-.85,1.30,.54,.46),(-.45,1.28,.61,.49),(.54,1.28,.62,.49),(1.17,1.32,.53,.435),(1.88,1.36,.49,.398),(2.08,1.37,.45,.36),(2.16,1.37,.37,.295)]
 body(rows,white)
 # La bande suit les flancs jusqu'au capot.
 for sign in [-1,1]:
  for dz,h,col in [(0,.119,c),(-.112,.036,secondary)]:
   layers=[]
   for x,z,w,r in rows[1:]:
    y=sign*(w+.006);k=z+.015+dz
    layers.append([(x,y,k-h/2),(x,y,k+h/2),(x,y*.80,k+h/2),(x,y*.80,k-h/2)])
   skin(layers,col,False)
 body([(-1.73,1.58,.28,.14),(-.94,1.79,.48,.35),(-.69,1.88,.53,.4),(.51,1.87,.594,.43),(1.23,1.66,.48,.097)],white)
 # Verrière et montants
 body([(-1.39,1.77,.37,.12),(-.82,1.91,.53,.31),(-.55,1.925,.575,.342),(.47,1.925,.609,.355),(.62,1.9,.595,.32),(1.235,1.712,.494,.065)],glass)
 for sign in [-1,1]:
  for x in [-.69,.03 if i else -.23,.57]:
   rod((x,sign*(.56 if x==-.69 else .607),1.59),(x-.08,sign*(.54 if x==-.69 else .598),2.22),.036,white)
  box(.31,sign*.622,1.52,.15,.032,.033,ink,.012)
  for yy in [.22,.375]:oval(2.097,sign*yy,1.46,.05,.082,.08,ink)
 rod((1.23,0,1.74),(.53,0,2.296),.035,white)
 if low:oval(-.12,0,2.245,.76,.46,.082,white)
 else:
  wing(.02,2.324,5.17 if i else 4.7,1.48,c,.14)
  for sign in [-1,1]:
   rod((.25,.41*sign,1.05),(.31,3.21*sign,2.36),.047,white)
 if low:wing(.05,.98,4.81,1.59,c,.44)
 wing(-3.22,1.575,1.62,.84,c,.04)
 def fin(f,z,w,d,col):
  return [(x,y,z) for x,y in [(f-w,-d),(f+w,-d),(f+w,d),(f-w,d)]]
 skin([fin(-3.05,1.58,.67,.087,c),fin(-3.44,2.47,.38,.061,c),fin(-3.61,2.83,.26,.04,c)],c,False)
 skin([fin(-3.46,2.52,.37,.068,c),fin(-3.51,2.63,.329,.061,c)],white,False)
 oval(-3.76,0,2.85,.07,.055,.055,signal)
 label=text(reg,-1.737,-.39,1.559,.273,secondary)
 label.rotation_euler.z=-.168;label.rotation_euler.y=.076
 for x,y in [(-.18,-.98),(-.18,.98),(1.62,0)]:
  rod((x+.12,.38*y,1.18),(x,y,.237),.067,white)
  rod((x,y-.102,.23),(x,y+.102,.23),.23,tire,n=32)
  for sign in [-1,1]:rod((x,y,.23),(x,y+sign*.109,.23),.111,rim)
  oval(x-.057,y,.362,.361,.161,.149,white)
  oval(x-.053,y,.348,.368,.164,.039,c)
 rod((2.13,0,1.37),(2.33,0,1.37),.11,ink)
 for sign in [-1,1]:
  a=.48
  def v(t):return (2.26,sign*t*m.sin(a),1.37+sign*t*m.cos(a))
  o=oval(*v(.558),.045,.089,.51,tire);o.rotation_euler.x=-a
  rod(v(.941),v(1.032),.049,gold,.043)
 oval(2.33,0,1.37,.26,.191,.191,c)
 for o in set(s.objects)-start:o.location.x+=i*12
for i in range(3):aircraft(i)
def light(x,y,z,target,power,size,color):
 l=b.data.lights.new('Softbox','AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=color
 o=b.data.objects.new('Light',l);s.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler()
box(10,0,-.15,68,56,.30,floor)
box(10,8,5,65,.3,10,wall)
box(10,0,8.5,65,28,.3,beam)
for end in [-17,36]:box(end,0,4,.3,28,9,wall)
for x in range(-12,37,12):
 box(x,7.78,4,.4,.4,8,beam)
 box(x,7.47,1.22,11.9,.4,2.44,steel)
 box(x,7.19,2.35,12,.13,.09,gold)
 for j in range(-5,6):
  box(x+j,7.62,4.57,.93,.10,1.98,window)
  box(x+j,7.52,4.78,1,.08,.07,beam)
 box(x,7.29,6.92,12,.54,.24,beam)
 box(x,7.31,5.89,12,.47,.19,beam)
 for k in range(12):
  rod((x-6+k,7.3,6+ k%2*.85),(x-5+k,7.3,6.85-k%2*.85),.072,steel)
 for d in [-1,1]:
  box(x+d*5.85,7,3.98,.32,.66,8,beam)
  box(x+d*5.85,6.63,2,.078,.04,2.98,aqua)
  box(x+d*4.88,0,.006,.065,12,.009,gold)
  rod((x+d*5.8,6.91,4.36),(x+d*3.3,6.91,6.81),.14,beam)
 box(x,-5.98,.006,9.8,.07,.009,gold)
 box(x,7,6.41,2.5,.15,.94,ink,.055);text('APAM   0'+str(1+x//12),x,6.9,6.41,.48,white)
 if x in [0,12,24]:
  light(x+2,-3,6.85,(x,0,0),1100,5,(1,.84,.69))
  light(x-2,6,4.8,(x,0,1),1550,4,(1,.53,.23))
  light(x-4,-2,4,(x,0,1),650,5,(.35,.6,1))
  for k in [-1,1]:
   rod((x+k*3,2,8.45),(x+k*3,2,4.72),.035,ink)
   rod((x+k*3,2,4.75),(x+k*3,2,4.35),.15,gold,.48)
   oval(x+k*3,2,4.34,.451,.451,.066,lamp)
  for j in range(3):
   box(x-4.8+j*.7,5,.55,.57,.68,1.1,red if j==0 else beam,.05)
   for h in [.42,.64,.87]:box(x-4.8+j*.7,4.65,h,.42,.03,.038,rim)
# Marquer les vantaux pour le moteur de rendu stylisé.
doors=[]
for sign in [-1,1]:
 start=set(s.objects)
 box(sign*8,-8,4,16,.4,9,wall)
 for k in range(16):box(sign*(k+.5),-8.22,4,.93,.12,9,steel,.04)
 for z in [.3,5.7]:box(sign*8,-8.35,z,16,.22,.22,beam)
 box(sign*.14,-8.31,4,.23,.25,9,beam)
 box(sign*.16,-8.47,3,.051,.04,4.8,aqua)
 text('AP' if sign<0 else 'AM',sign*1.82,-8.41,3.1,2.23,white)
 doors.extend((o,sign,o.location.x) for o in set(s.objects)-start)
light(0,-12,6,(0,-8,3),750,6,(.52,.74,1))
b.ops.object.camera_add()
cam=b.context.object;s.camera=cam;cam.data.lens=46
import bpy as b, struct
from mathutils import Vector as V
s=b.context.scene
dg=b.context.evaluated_depsgraph_get()
file=open(os.path.join(os.environ['APAM_WORK'],'apam.mesh'),'wb')
for o in s.objects:
 if o.type not in ('MESH','FONT'):continue
 ev=o.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles()
 world=o.matrix_world;normal=world.to_3x3().inverted().transposed()
 mat=o.data.materials[0]
 col=int(mat.name[:6],16)
 side=(1 if o.location.x>0 else -1) if -9<o.location.y<-7 else 0
 verts=[tuple(world@v.co) for v in mesh.vertices]
 ns=[tuple((normal@v.vector).normalized()) for v in mesh.corner_normals]
 for t in mesh.loop_triangles:
  file.write(struct.pack('ii',col,side))
  for v,n in zip(t.vertices,t.loops):file.write(struct.pack('ffffff',*verts[v],*ns[n]))
 ev.to_mesh_clear()
file.close()
