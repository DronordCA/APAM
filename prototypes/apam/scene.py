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
# Sections mesurées sur les trois profils, exprimées dans un cadre 500 x 250.
def aircraft(i):
 start=set(s.objects)
 low=i==1
 tint=[blue,red,navy][i]
 paint=mat(['aaaa01','aaaa02','aaaa03'][i]);foil=mat('f1f1ed')
 scale=[.0148,.0154,.0152][i];ground=[207,219,210][i]
 X=lambda u:(u-306)*scale
 Z=lambda v:(ground-v)*scale
 rows=[
 [(33,117,133,.04),(46,109,141,.09),(102,102,145,.15),(180,105,151,.27),(221,106,155,.398),(240,103,158,.48),(268,85,162,.526),(282,81,164,.553),(336,80,166,.57),(351,82,166,.56),(391,102,165,.537),(414,103,164,.502),(448,107,156,.437),(461,110,149,.38),(465,111,135,.328)],
 [(42,123,145,.07),(108,117,151,.15),(154,110,154,.26),(204,99,158,.415),(239,92,161,.56),(268,89,162,.633),(316,89,164,.65),(334,91,164,.645),(372,111,166,.571),(405,114,165,.53),(450,120,158,.45),(463,124,149,.352)],
 [(34,119,143,.055),(68,111,148,.127),(124,113,154,.22),(201,113,162,.36),(230,110,165,.45),(265,88,168,.537),(289,84,169,.584),(343,84,171,.585),(353,89,171,.574),(384,105,169,.532),(416,103,168,.511),(442,109,162,.458),(455,113,154,.381),(461,116,140,.31)]][i]
 studio=i==0 and os.getenv('APAM_STUDIO')
 if studio:
  # Extra stations at the windshield sill and around the engine inlets.
  rows=rows[:9]+[(346,80,166,.565),(352,82,166,.56),(361,86,166,.555),
   (381,98,165,.543),(392,101,165,.536),(399,101,164,.529),
   (419,103,162,.507),(442,106,157,.465),(453,108,153,.427),
   (461,110,146,.392),(464,111,140,.366),(465,112,137,.343)]
 def section(u,t,b,w):
  def curve(t):return m.copysign(abs(t)**(.62 if studio and u>=352 else .73),t)
  return [(X(u),w*curve(m.cos(j*m.pi/24)),Z((b+t)/2-(b-t)/2*curve(m.sin(j*m.pi/24)))) for j in range(48)]
 skin([section(*a) for a in rows],paint)
 tail=[[(35,104,118),(27,82,85),(10,49,50),(10,42,43)],[(48,128,132),(42,102,114),(18,57,39),(18,53,36)],[(35,112,131),(29,91,108),(11,53,48),(10,46,42)]][i]
 skin([[(X(a),-d,Z(h)),(X(b),-d,Z(h)),(X(b),d,Z(h)),(X(a),d,Z(h))] for (a,b,h),d in zip(tail,[.079,.069,.042,.038])],paint,False)
 oval(X([45,26,36][i]),0,Z(tail[-1][2]),.042,.027,.033,signal)
 def airfoil(x,z,span,chord,up,tip,stabilizer=False):
  for sign in [-1,1]:
   def line(f,w):
    pts=[]
    for j in range(48):
     a=j*m.pi/24;u=(1-m.cos(a))*.5
     thick=(.2969*m.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1015*u**4)*(.43 if stabilizer else .69)
     pts.append((x+chord*(.5-u)*w,sign*span*f,z+f*up+chord*w*(m.copysign(thick,m.sin(a))+.055*u*(1-u))))
    return pts
   skin([line(f,w) for f,w in [(0,1),(.46,1),(.93,.73),(.978,.705)]],foil)
   skin([line(f,w) for f,w in [(.978,.705),(.995,.68),(1,.55)]],tip)
   if not stabilizer:
    oval(x+.25,sign*span,z+up,.057,.034,.031,signal if sign<0 else aqua)
    for f in [.46,.72,.925]:
     skin([line(f,.999-(f-.46)*.575+.008),line(f+.001,1.007-(f-.46)*.575)],rim)
    rod((x-.38*chord,sign*.72,z+.043),(x-.23*chord,sign*span*.943,z+up*.94+.045),.006,rim)
 airfoil(X(62),Z(133),1.63,1.23,.018,foil,True)
 airfoil(X(302),Z([78,155,82][i]),[5.08,5,5.53][i],1.56 if not low else 1.72,.41 if low else .157,tint)
 for sign in [-1,1]:
  if not low:
   rod((X(366),.36*sign,Z(159)),(X(333),3.22*sign,Z(77)),.051,foil,.041)
   oval(X(366),.385*sign,Z(159),.093,.07,.077,foil)
  box(X(307),sign*[.564,.648,.59][i],Z([123,130,122][i]),.108,.024,.028,ink,.011)
  x=X([303,301,306][i]);y=sign*[.96,1.14,1][i]
  rod((x+.04,.34*sign,.84),(x,y,.24),.062,foil,.048)
  if low:rod((x,y,.93),(x,y,.22),.089,foil)
  def wheel(x,y,r,fair):
   rod((x,y-.086,r),(x,y+.086,r),r,tire,n=48)
   for side in [-1,1]:
    for rad,depth,col in [(.85,.091,tire),(.585,.094,rim),(.47,.096,ink),(.36,.099,rim),(.17,.101,steel)]:
     rod((x,y,r),(x,y+side*depth,r),rad*r,col,n=32)
   if fair:
    bodywheel=[(-.54,.015,.024),(-.436,.093,.075),(-.19,.146,.142),(.013,.166,.169),(.215,.15,.15),(.308,.086,.082),(.336,.019,.02)]
    skin([[(x+dx,y+w*m.cos(t*m.pi/16),r+.088+h*m.sin(t*m.pi/16)) for t in range(32)] for dx,w,h in bodywheel],foil)
    oval(x-.096,y,r+.069,.414,.166,.018,red if low else rim)
  wheel(x,y,.187,True)
 nx=X([418,407,418][i])
 rod((nx-.07,0,.9),(nx,0,.195),.056,foil,.044)
 rod((nx,0,.42),(nx,0,.16),.033,rim)
 for side in [-1,1]:rod((nx,0,.35),(nx,.108*side,.16),.018,steel)
 wheel(nx,0,.158,low)
 nose=X(rows[-1][0]);hub=Z([121,132,123][i])
 for sign in [-1,1]:
  if studio:continue
  oval(nose-.024,sign*.205,hub+.038,.048,.107,.065,tire)
  for j in range(3):rod((nose+.018,sign*.14,hub+.012+j*.024),(nose+.018,sign*.269,hub+.012+j*.024),.004,steel)
 rod((nose,0,hub),(nose+.105,0,hub),.146,tire)
 body([(nose+.107,hub,.147,.147),(nose+.22,hub,.118,.118),(nose+.345,hub,.032,.032),(nose+.365,hub,.004,.004)],foil if i==0 else tint)
 for sign in [-1,1]:
  def blade(d,w):
   return [(nose+.079+.018*m.sin(a),sign*(d*.32+w*m.cos(a)),hub+sign*(d*.947-w*.34*m.cos(a))) for a in [k*m.pi/8 for k in range(16)]]
  skin([blade(.083,.023),blade(.28,.061),blade(.5,.068),blade(.867,.042)],tire)
  skin([blade(.866,.042),blade(.913,.039),blade(.928,.034)],foil)
 for o in set(s.objects)-start:o.location.x+=i*12
 return rows
def light(x,y,z,target,power,size,color):
 l=b.data.lights.new('Softbox','AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=color
 o=b.data.objects.new('Light',l);s.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler()
if os.getenv("APAM_STUDIO"):
 import runpy
 runpy.run_path(os.path.join(os.path.dirname(__file__),"studio.py"),init_globals=globals())
else:
 for i in range(3):aircraft(i)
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

