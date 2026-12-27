# Executed by scene.py with APAM_STUDIO set. One independent studio shoot.
sections=aircraft(0)
s.world.color=(.008,.013,.029)
s.cycles.max_bounces=3
s.cycles.sample_clamp_indirect=1.35
s.cycles.blur_glossy=.7
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.016
s.render.resolution_x=1800;s.render.resolution_y=1080
s.render.image_settings.quality=93
def surface(c):
 return c.node_tree.nodes.get('Principled BSDF').inputs
def coat(c,metal=.15,rough=.25):
 p=surface(c);p['Metallic'].default_value=metal;p['Roughness'].default_value=rough;p['Coat Weight'].default_value=.36
def grain(c,scale,strength,distance):
 t=c.node_tree;n=t.nodes.new;link=t.links.new
 a=n('ShaderNodeTexNoise');a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=5
 link(n('ShaderNodeTexCoord').outputs['Object'],a.inputs[0]);bump=n('ShaderNodeBump')
 bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=distance
 link(a.outputs[0],bump.inputs['Height']);link(bump.outputs[0],surface(c)['Normal'])
 return a
paint=b.data.materials['aaaa01'];foil=b.data.materials['f1f1ed']
for c in (foil,blue,paint,white):coat(c)
coat(rim,.86,.23);coat(steel,.78,.34)
# Project only the livery, keeping the specular response in world space.
tree=paint.node_tree;n=tree.nodes.new;link=tree.links.new
pic=n('ShaderNodeTexImage');pic.image=b.data.images.load(os.path.abspath('152.webp'));pic.extension='CLIP'
link(n('ShaderNodeTexCoord').outputs['UV'],pic.inputs[0])
mix=n('ShaderNodeMixRGB');mix.inputs[1].default_value=(.83,.84,.85,1)
link(pic.outputs[1],mix.inputs[0]);link(pic.outputs[0],mix.inputs[2]);link(mix.outputs[0],surface(paint)['Base Color'])
for o in list(s.objects):
 if o.active_material==paint:
  uv=o.data.uv_layers.new()
  for l in o.data.loops:
   x,y,z=o.data.vertices[l.vertex_index].co;uv.data[l.index].uv=((306+x/.0148)/500,(43+z/.0148)/250)
  if len(o.data.vertices)>50:
   mod=o.modifiers.new('Lissage','SUBSURF');mod.levels=2;mod.render_levels=2
 if o.active_material==rim and len(o.data.vertices)==96:b.data.objects.remove(o,do_unlink=True)
# Hangar
black=mat('10151c');panel=mat('354054');girder=mat('232c39');yellow=mat('df8c25')
# Avoid duplicating the support strut from the original side view.
split=n('ShaderNodeSeparateXYZ');link(pic.inputs[0].links[0].from_socket,split.inputs[0])
def op(kind,x,y):
 a=n('ShaderNodeMath');a.operation=kind
 for j,u in enumerate([x,y]):
  if isinstance(u,(int,float)):a.inputs[j].default_value=u
  else:link(u,a.inputs[j])
 return a.outputs[0]
u,v=split.outputs[:2]
a=op('ADD',u,op('MULTIPLY',v,.135))
mask=op('MULTIPLY',op('GREATER_THAN',a,.763),op('LESS_THAN',a,.781))
adj=n('ShaderNodeCombineXYZ');link(op('ADD',u,op('MULTIPLY',mask,.03)),adj.inputs[0]);link(v,adj.inputs[1]);link(adj.outputs[0],pic.inputs[0])
# Glossy glazing, cowling and fin cap defined on the surface in metres.
class F:
 def __init__(self,val):self.x=val
 def __add__(self,v):return F(op('ADD',self.x,F.get(v)))
 def __mul__(self,v):return F(op('MULTIPLY',self.x,F.get(v)))
 def __sub__(self,v):return self+v*(-1)
 def __abs__(self):return F(op('ABSOLUTE',self.x,0))
 def __gt__(self,v):return F(op('GREATER_THAN',self.x,F.get(v)))
 def __lt__(self,v):return F(op('LESS_THAN',self.x,F.get(v)))
 def get(v):return v.x if isinstance(v,F) else v
geo=n('ShaderNodeNewGeometry');sp=n('ShaderNodeSeparateXYZ');link(geo.outputs[0],sp.inputs[0])
U=F(sp.outputs[0])*(1/.0148)+306;Y=abs(F(sp.outputs[1]));D=F(sp.outputs[2])*(-1/.0148)+207
def color(prev,mask,value):
 node=n('ShaderNodeMixRGB');link(mask.x,node.inputs[0]);link(prev,node.inputs[1]);node.inputs[2].default_value=(*value,1);return node.outputs[0]
def rounded(dx,dy,w,h):
 x=abs(dx)-(w-3);y=abs(dy)-(h-3)
 x=x*(x>0);y=y*(y>0);return x*x+y*y<9
stripe=(.005,.058,.41)
base=color(mix.outputs[0],(D<119)*(D>70)*(U>247)*(U<397),(.79,.815,.84))
base=color(base,U>460,(.79,.815,.84))
base=color(base,(U>460)*((D>122)*(D<125)+(D>129)*(D<132)),stripe)
base=color(base,(D<115)*(U+Y*19>399)*(D>88),stripe)
base=color(base,(U<70)*(D<47),stripe)
def panes(p):
 return rounded(U-276+(D-105)*.26,D-105,20+p,10+p)+rounded(U-322-(D-105)*.14,D-105,21+p,11+p)+((U-(D-105)*.41>359-p)*(U+Y*30<394+p)*(D<112+p)*(D>82-p))+((U>217)*(U<246+p)*(D<112+p)*(D>83))
base=color(base,panes(1.3),(.012,.016,.023))
base=color(base,panes(0),(.032,.076,.104))
link(base,surface(paint)['Base Color']);link((panes(0)*(-.125)+.25).x,surface(paint)['Roughness'])
link((panes(0)*.31+.16).x,surface(paint)['Metallic'])
def curve(pts,r,c):
 data=b.data.curves.new('Détail','CURVE');data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=2
 path=data.splines.new('POLY');path.points.add(len(pts)-1)
 for a,p in zip(path.points,pts):a.co=(*p,1)
 o=b.data.objects.new('Détail',data);s.collection.objects.link(o);data.materials.append(c)
def shell(u,v,d=.002):
 for a,e in zip(sections,sections[1:]):
  if a[0]<=u<=e[0]:
   t,bot,w=[l+(h-l)*(u-a[0])/(e[0]-a[0]) for l,h in zip(a[1:],e[1:])]
   exponent=.62 if u>=352 else .73
   return ((u-306)*.0148,-w*max(.0001,1-abs((2*v-bot-t)/(bot-t))**(2/exponent))**(exponent/2)-d,(207-v)*.0148)
seam=mat('536173');chrome=mat('bbc9cd');coat(chrome,.93,.145)
for u0,v0,v1 in [(299,92,149),(350,92,149),(399,109,153),(442,112,148),(212,110,149),(119,107,140)]:
 curve([shell(u0,v) for v in range(v0,v1)],.0027,seam)
 curve([shell(u0+1,v) for v in range(v0,v1)],.0016,white)
curve([shell(u,149) for u in range(299,351)],.003,seam)
# A single mesh for flush fasteners
vs=[];fs=[]
for u0,v0,v1 in [(302,118,149),(347,118,149),(401,109,154),(440,112,148),(210,109,149),(117,106,141),(181,108,148)]:
 for v in range(v0,v1,4):
  p=V(shell(u0,v,.003));k=len(vs)
  vs.extend([p+V((.0048*m.cos(j*m.pi/4),0,.0048*m.sin(j*m.pi/4))) for j in range(8)]+[p+V((0,-.002,0))])
  fs.extend([(k+j,k+(j+1)%8,k+8) for j in range(8)])
mesh=b.data.meshes.new('Rivets');mesh.from_pydata(vs,[],fs);o=b.data.objects.new('Rivets',mesh);s.collection.objects.link(o);finish(o,chrome)
for sign in [-1,1]:
 rod((1.617,sign*.13,.77),(1.537,sign*.15,.571),.039,chrome)
 rod((1.537,sign*.15,.571),(1.53,sign*.15,.559),.032,black)
 rod((1.65,sign*.11,.16),(1.65,sign*.119,.16),.045,chrome)
rod((-1.3,0,1.493),(-1.5,0,1.835),.013,white,.005)
oval(-1.3,0,1.496,.066,.038,.025,white)
for o in list(s.objects):
 if o.active_material==rim and o.data and len(o.data.vertices)==32 and o.dimensions.length>2:b.data.objects.remove(o,do_unlink=True)
# Thin glazing, with surface reflections independent of the cabin illumination.
glassmix=n('ShaderNodeMixShader')
link((panes(0)*.78).x,glassmix.inputs[0])
link(tree.nodes['Principled BSDF'].outputs[0],glassmix.inputs[1])
clear=n('ShaderNodeBsdfTransparent')
clear.inputs[0].default_value=(.79,.89,.95,1)
link(clear.outputs[0],glassmix.inputs[2])
link(glassmix.outputs[0],tree.nodes['Material Output'].inputs[0])
# Interior volumes visible through the cabin glazing, not an instrument replica.
leather=mat('363435',.49);tan=mat('8b7056',.52)
box(.07,0,.84,1.67,.83,.09,black)
box(-.97,0,1.15,.15,.77,.58,leather,.07)
box(.84,0,1.17,.28,.92,.47,black,.07)
box(.79,0,1.4,.37,.94,.05,leather,.024)
for side in [-1,1]:
 y=.24*side
 box(.01,y,.978,.47,.43,.13,leather,.06)
 back=box(-.24,y,1.261,.133,.411,.566,tan,.061)
 back.rotation_euler.y=-.179
 box(-.293,y,1.575,.114,.282,.177,leather,.055)
 for t in [-1,1]:rod((-.281,y+t*.083,1.45),(-.29,y+t*.083,1.57),.012,chrome)
 rod((.77,y,1.217),(.46,y,1.217),.025,chrome)
 curve([(.45,y+dy,1.21+dz) for dy,dz in [(-.126,.072),(-.116,-.032),(-.072,-.067),(0,0),(.072,-.067),(.116,-.032),(.126,.072)]],.016,black)
 rod((.49,.432*side,1.36),(.31,.417*side,1.79),.023,black)
# Ground equipment and landing gear
rubber=mat('18191b',.68);safety=mat('ef9b26',.55)
def ring(x,y,z,r,t,c):
 curve([(x+r*m.cos(k*m.pi/32),y,z+r*m.sin(k*m.pi/32)) for k in range(65)],t,c)
for o in list(s.objects):
 if o.type=='MESH' and o.active_material==tire and len(o.data.vertices)==96:
  o.scale.x=.78;o.scale.y=.78
for y,x,r in [(-.96,-.044,.187),(.96,-.044,.187),(0,1.658,.158)]:
 for d in [-1,1]:
  ring(x,y+d*.036,r,r-.05,.050,rubber)
  ring(x,y+d*.091,r,r*.68,.003,black)
  ring(x,y+d*.096,r,r*.51,.005,chrome)
  ring(x,y+d*.084,r,r*.785,.002,seam)
for side in [-1,1]:
 x=1.658+side*.194
 a=box(x,0,.047,.155,.32,.092,safety,.013)
 for y in [-.1,.1]:box(x,y,.094,.143,.033,.003,black)
curve([(1.47,-.16,.044),(1.45,-.21,.007),(1.53,-.284,.007),(1.67,-.306,.007),(1.8,-.28,.007),(1.87,-.211,.008),(1.85,-.16,.043)],.007,black)
# Inspection seams, hinges, antenna and cockpit step.
for u0 in [312,322,333]:
 curve([shell(u0,142),shell(u0+4,142)],.0032,seam)
for v0 in [119,143]:
 rod(shell(350,v0,.008),shell(350,v0+3,.008),.008,chrome)
rod((.18,-.423,.747),(.165,-.714,.579),.017,chrome)
box(.165,-.728,.582,.235,.102,.015,steel,.005)
for sign in [-1,1]:
 for f in [.47,.65,.833]:
  w=1-(f-.46)*.575
  pts=[]
  for j in range(25):
   u=j/25
   thick=(.2969*m.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1015*u**4)*.69
   pts.append((-.059+1.56*(.5-u)*w,sign*5.08*f,1.909+f*.157+1.56*w*(-thick+.055*u*(1-u))-.002))
  curve(pts,.0021,seam)
cement=mat('373d47',.26)
noise=grain(cement,2.4,.29,.015)
t=cement.node_tree;r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.21;r.color_ramp.elements[0].color=(.24,.24,.24,1);r.color_ramp.elements[1].position=.79;r.color_ramp.elements[1].color=(.62,.62,.62,1)
t.links.new(noise.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],surface(cement)['Roughness'])
box(0,0,-.11,50,54,.22,cement)
for i in range(-5,6):
 box(i*3+.7,0,.0004,.006,32,.0006,black);box(0,i*3+.52,.0004,33,.006,.0006,black)
for sign in [-1,1]:
 for dx,w in [(0,.07),(.14,.021)]:box(-1+sign*(5+dx),0,.001,w,15,.001,yellow)
box(-1,-5.9,.001,10,.08,.001,yellow)
box(0,0,8,40,38,.1,black)
# Dark corrugated walls, a narrow high clerestory and structural cross-bracing.
def slab(x,y,z,w,d,h,c):
 mesh=b.data.meshes.new('Bardage')
 mesh.from_pydata([(x+i*w/2,y+j*d/2,z+k*h/2) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
 obj=b.data.objects.new('Bardage',mesh);s.collection.objects.link(obj);finish(obj,c)
warm=mat('ffb365',.32,6);ice=mat('c4e6ff',.3,6);sky=mat('799fcf',.28,.82)
slab(0,8,4,42,.23,9,black)
slab(-13,0,4,.15,24,8,girder)
for i in range(-80,81):slab(i*.195,7.84,4,.065,.086,8,panel)
for z in [.19,1.5,3.93,4.71,6.24]:
 slab(0,7.69,z,35,.18,.08,steel)
for i in range(-17,18):
 slab(i*.83,7.72,4.32,.784,.05,.66,sky)
 slab(i*.83,7.65,4.32,.81,.06,.033,girder)
for x in [-12,-6,0,6,12]:
 for d in [-1,1]:slab(x+3,7.2+d*.24,4,.32,.046,8,steel)
 slab(x+3,7.2,4,.103,.45,8,girder)
 slab(x,7.57,.74,5.92,.14,1.44,panel)
 slab(x,7.44,.39,6,.03,.04,yellow)
 if x:
  for d in [-1,1]:curve([(x-2.9*d,7.33,1.55),(x+2.9*d,7.33,3.86)],.025,steel)
 for y in [2.6,6.5]:
  slab(x,y,5.51,6,.19,.12,steel)
  for j in range(6):curve([(x-3+j,y,5.54+j%2),(x-2+j,y,6.54-j%2)],.055,girder)
  for d in [-1,1]:slab(x+d*1.68,y,5.21,.012,.012,.56,chrome)
  slab(x,y,4.94,3.51,.36,.11,black)
  for d in [-1,1]:slab(x,y+d*.12,4.868,3.44,.053,.021,ice)
 for z in [1.56,1.68]:slab(x,7.16,z,6,.046,.045,chrome)
 slab(x+3,6.93,2.71,.05,.08,.77,warm)
for x in [-9,-4.55,2.9]:
 slab(x,5.55,.52,1.04,.54,.89,ink)
 slab(x,5.55,1,.99,.63,.081,steel)
 for j in range(6):slab(x,5.265,.21+j*.132,.927,.045,.019,rim)
 for d in [-1,1]:ring(x+d*.399,5.34,.087,.055,.031,rubber)
text('01',-.81,7.66,3.04,1.45,steel)
text('A P A M',.98,7.66,2.92,.37,rim)
def soft(pos,tar,power,w,h,col):
 light(*pos,tar,power,w,col);l=s.objects[-1].data;l.shape='RECTANGLE';l.size_y=h
soft((-.8,-2.5,5.6),(0,0,1),270,6,.68,(.81,.9,1))
soft((-3,5,4.1),(-.73,0,1),435,4,1,(.46,.65,1))
soft((4.7,-3.8,2.4),(1,0,1),152,3,.47,(.84,.91,1))
soft((-6,-2.8,3.7),(-2,0,1),165,.75,3,(.39,.64,1))
soft((4,3,3.5),(0,0,1),415,1,3,(1,.58,.29))
soft((-.2,1.6,1.8),(-.1,0,1.4),13,.76,.51,(1,.83,.69))
soft((.31,-.1,1.737),(0,0,1.3),1.1,.45,.11,(1,.78,.54))
soft((.4,-2,.36),(0,0,.25),10,2,.31,(.61,.74,1))
soft((1.1,4,3.5),(-1,7.72,2),81,3,1,(.42,.56,.83))
for x in [-1,1]:
 for i in range(5):
  a=i*2*m.pi/5
  rod((1.657+.049*m.cos(a),.101*x,.158+.049*m.sin(a)),(1.657+.049*m.cos(a),.11*x,.158+.049*m.sin(a)),.009,rim)
# Split line on cowling, latch and door frame.
for z in [132,134]:
 curve([shell(u,z,.004) for u in range(399,459)],.002,steel if z==132 else white)
for u in [405,435]:
 p=shell(u,131,.005)
 box(*p,.049,.008,.019,chrome,.003)
for u in [350,351]:
 curve([shell(u,v,.004) for v in range(97,146)],.003,seam if u==350 else white)
curve([shell(u,119,.004) for u in range(300,349)],.002,seam)
for u in [304,311]:
 oval(*shell(u,123,.006),.009,.011,.009,chrome)
curve([shell(304,123,.012),shell(305,123,.029),shell(311,123,.029),shell(311,123,.012)],.009,chrome)
rod((1.655,-.115,.16),(1.655,-.123,.16),.035,chrome)
for d in [-1,1]:
 rod((1.653,d*.135,.165),(1.63,d*.078,.392),.019,chrome)
 rod((1.653,d*.135,.165),(1.653,d*.091,.165),.023,steel)
# Rolled inlet lips, recessed cooling fins and lower induction duct.
nose=159*.0148
hub=86*.0148
def inlet(y,z,w,h,x):
 def edge(scale,offset):
  def rounded(t):return m.copysign(abs(t)**.68,t)
  return [(x+offset,y+w*scale*rounded(m.cos(i*m.pi/32)),z+h*scale*rounded(m.sin(i*m.pi/32))) for i in range(64)]
 skin([edge(1.12,-.081),edge(1.09,-.024),edge(1,.005),edge(.94,.009)],foil)
 skin([edge(.92,.010),edge(.86,.012)],black)
 for j in range(-2,3):
  a=w*(.76-.043*j*j)
  rod((x+.014,y-a,z+j*h*.285),(x+.014,y+a,z+j*h*.285),.0026,steel)
for d in [-1,1]:
 inlet(d*.241,hub+.021,.088,.063,nose)
 # Propeller screw heads
 for k in range(4):
  angle=(k+.5)*m.pi/4
  oval(nose+.132,d*.143*m.cos(angle),hub+.143*m.sin(angle),.006,.006,.006,chrome)
inlet(0,hub-.205,.104,.043,nose-.016)
# Directional task lighting in the bay
for x in [-5,1.6]:
 spot=b.data.lights.new('Projecteur','SPOT')
 spot.energy=440;spot.spot_size=.86;spot.spot_blend=.63;spot.shadow_soft_size=.39
 spot.color=(.67,.78,1)
 fixture=b.data.objects.new('Projecteur',spot);s.collection.objects.link(fixture);fixture.location=(x,2,5.17)
 fixture.rotation_euler=(V((x-.42,.13,.41))-fixture.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add()
cam=b.context.object;s.camera=cam
shots=[((8.85,-11.9,.565),(-.18,0,1.38),49),((6.7,-4.15,2.24),(1.21,0,1.22),54),((-6.4,-7.4,2.55),(-2.37,0,1.45),55),((14.7,0,1.0),(0,0,1.48),43)]
s.use_nodes=True
nt=s.node_tree;nt.nodes.clear()
src=nt.nodes.new('CompositorNodeRLayers')
blur=nt.nodes.new('CompositorNodeBilateralblur');blur.iterations=2;blur.sigma_space=2.5;blur.sigma_color=.35
nt.links.new(src.outputs[0],blur.inputs[0]);nt.links.new(src.outputs[0],blur.inputs[1])
glow=nt.nodes.new('CompositorNodeGlare');glow.glare_type='FOG_GLOW';glow.quality='HIGH';glow.threshold=1.3;glow.size=7;glow.mix=-.78
nt.links.new(blur.outputs[0],glow.inputs[0]);nt.links.new(glow.outputs[0],nt.nodes.new('CompositorNodeComposite').inputs[0])
for i in map(int,os.getenv('SHOTS','0').split(',')):
 pos,target,lens=shots[i];cam.location=pos;cam.data.lens=lens;v=V(target)-V(pos);cam.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
 cam.data.dof.use_dof=True;cam.data.dof.focus_distance=v.length-.6;cam.data.dof.aperture_fstop=6.3
 s.render.filepath=os.path.abspath('studio-'+str(i)+'.webp')
 b.ops.render.render(write_still=True)

