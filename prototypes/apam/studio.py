# Executed by scene.py with APAM_STUDIO set. One independent studio shoot.
sections=aircraft(0)
s.world.color=(.008,.013,.029)
s.cycles.max_bounces=5
s.cycles.sample_clamp_indirect=2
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
base=color(base,(D<115)*(U+Y*22>396)*(D>88),stripe)
base=color(base,(U<70)*(D<47),stripe)
def panes(p):
 return rounded(U-276+(D-105)*.26,D-105,20+p,10+p)+rounded(U-322-(D-105)*.14,D-105,21+p,11+p)+((U-(D-105)*.3>355-p)*(U+Y*28<396+p)*(D<113+p)*(D>85-p))+((U>217)*(U<246+p)*(D<112+p)*(D>83))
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
   return ((u-306)*.0148,-w*max(.0001,1-abs((2*v-bot-t)/(bot-t))**(2/.73))**(.73/2)-d,(207-v)*.0148)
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
 oval(2.354,sign*.199,1.256,.065,.112,.073,black)
 for z in [1.232,1.26,1.288]:rod((2.417,sign*.13,z),(2.417,sign*.267,z),.0035,steel)
 rod((1.617,sign*.13,.77),(1.537,sign*.15,.571),.039,chrome)
 rod((1.537,sign*.15,.571),(1.53,sign*.15,.559),.032,black)
 rod((1.65,sign*.11,.16),(1.65,sign*.119,.16),.045,chrome)
rod((-1.3,0,1.493),(-1.5,0,1.835),.013,white,.005)
oval(-1.3,0,1.496,.066,.038,.025,white)
for o in list(s.objects):
 if o.active_material==rim and o.data and len(o.data.vertices)==32 and o.dimensions.length>2:b.data.objects.remove(o,do_unlink=True)
cement=mat('373d47',.26)
noise=grain(cement,2.4,.29,.015)
t=cement.node_tree;r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.21;r.color_ramp.elements[0].color=(.11,.11,.11,1);r.color_ramp.elements[1].position=.79;r.color_ramp.elements[1].color=(.49,.49,.49,1)
t.links.new(noise.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],surface(cement)['Roughness'])
box(0,0,-.11,50,54,.22,cement)
for i in range(-5,6):
 box(i*3+.7,0,.0004,.006,32,.0006,black);box(0,i*3+.52,.0004,33,.006,.0006,black)
for sign in [-1,1]:
 for dx,w in [(0,.07),(.14,.021)]:box(-1+sign*(5+dx),0,.001,w,15,.001,yellow)
box(-1,-5.9,.001,10,.08,.001,yellow)
box(0,0,8,40,38,.1,black)
warm=mat('ff9b54',.35,1.25);ice=mat('b2e2ff',.35,9)
for k in range(-2,3):
 x=k*6
 box(x,8,3.95,6,.15,8,panel)
 for j in range(30):box(x-3+j*.2,7.88,3.95,.045,.09,8,panel)
 for z in [.15,2.84,5.1,7.2]:box(x,7.7,z,6,.24,.11,girder)
 for j in range(8):
  for z in [3.4,4.43]:box(x-2.625+j*.75,7.79,z,.704,.03,.965,warm)
 for y in [7.5,1,-5]:
  if y>6 or abs(x-3)>6:box(x-3,y,4,.18,.46,8,girder)
  for d in ([-1,1] if y>6 or abs(x-3)>6 else []):box(x-3,y+d*.22,4,.42,.05,8,girder)
  for z in [6.4,7.75]:box(x,y,z,6,.22,.14,girder)
  for j in range(4):rod((x-3+1.5*j,y,6.4+j%2*1.35),(x-1.5+1.5*j,y,7.75-j%2*1.35),.065,steel)
 box(x,7.63,1.37,5.95,.12,2.63,girder)
 box(x,7.53,.37,6,.05,.076,yellow)
 if abs(k)<2:
  for y in [4.8,-3.2]:
   for d in [-1,1]:rod((x+d*1.5,y,5.47),(x+d*1.5,y,8),.012,black)
   box(x,y,5.46,3.5,.33,.1,girder)
   for d in [-1,1]:box(x,y+.085*d,5.4,3.38,.055,.025,ice)
text('A P A M',-6,7.54,1.65,.56,white)
def soft(pos,tar,power,w,h,col):
 light(*pos,tar,power,w,col);l=s.objects[-1].data;l.shape='RECTANGLE';l.size_y=h
soft((0,-3,5.2),(0,0,1),250,5,1,(.76,.87,1))
soft((-3,6,3.9),(-1,0,.6),980,6,1.5,(1,.49,.21))
soft((4,-4,2.8),(1,0,1),115,3,.55,(.67,.81,1))
soft((-6,-3,3),(-2,0,1),300,1,4,(.31,.56,1))
soft((4,4,5),(0,0,1),530,3,1,(1,.68,.42))
# A softer falloff across the clerestory glass.
nw=warm.node_tree
sep=nw.nodes.new('ShaderNodeSeparateXYZ')
nw.links.new(nw.nodes.new('ShaderNodeNewGeometry').outputs[0],sep.inputs[0])
ramp=nw.nodes.new('ShaderNodeMapRange')
for k,value in enumerate([2.95,4.94,2.4,.32],1):ramp.inputs[k].default_value=value
nw.links.new(sep.outputs[2],ramp.inputs[0]);nw.links.new(ramp.outputs[0],surface(warm)['Emission Strength'])
soft((3.9,-2.2,1.05),(2.3,0,.91),28,.15,2,(.71,.82,1))
soft((3,6.4,1.7),(2,0,1.5),250,1.5,3,(1,.66,.4))
for x in [-1,1]:
 for i in range(5):
  a=i*2*m.pi/5
  rod((1.657+.049*m.cos(a),.101*x,.158+.049*m.sin(a)),(1.657+.049*m.cos(a),.11*x,.158+.049*m.sin(a)),.009,rim)
b.ops.object.camera_add()
cam=b.context.object;s.camera=cam
shots=[((4.7,-11.7,1.08),(-.64,0,1.22),47),((7.8,-5.4,1.47),(.52,0,1.23),58),((-6.4,-7.4,2.55),(-2.37,0,1.45),55)]
s.use_nodes=True
nt=s.node_tree;nt.nodes.clear()
src=nt.nodes.new('CompositorNodeRLayers')
blur=nt.nodes.new('CompositorNodeBilateralblur');blur.iterations=2;blur.sigma_space=2.5;blur.sigma_color=.34
nt.links.new(src.outputs[0],blur.inputs[0]);nt.links.new(src.outputs[0],blur.inputs[1])
glow=nt.nodes.new('CompositorNodeGlare');glow.glare_type='FOG_GLOW';glow.quality='HIGH';glow.threshold=1.3;glow.size=7;glow.mix=-.78
nt.links.new(blur.outputs[0],glow.inputs[0]);nt.links.new(glow.outputs[0],nt.nodes.new('CompositorNodeComposite').inputs[0])
for i in map(int,os.getenv('SHOTS','0').split(',')):
 pos,target,lens=shots[i];cam.location=pos;cam.data.lens=lens;v=V(target)-V(pos);cam.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
 cam.data.dof.use_dof=True;cam.data.dof.focus_distance=v.length-.6;cam.data.dof.aperture_fstop=3
 s.render.filepath=os.path.abspath('studio-'+str(i)+'.webp')
 b.ops.render.render(write_still=True)
