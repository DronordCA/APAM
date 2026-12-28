# Executed by scene.py with APAM_STUDIO set. One independent studio shoot.
s.world.color=(.008,.013,.029)
s.cycles.max_bounces=3
s.cycles.sample_clamp_indirect=1.35
s.cycles.blur_glossy=.7
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.016
s.cycles.use_denoising=True
s.cycles.denoiser='OPENIMAGEDENOISE'
s.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
s.render.resolution_x=3840;s.render.resolution_y=2304
s.render.filter_size=1.25
s.render.image_settings.quality=90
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
black=mat('10151c');panel=mat('354054');girder=mat('232c39');yellow=mat('df8c25')
def curve(pts,r,c):
 data=b.data.curves.new('Détail','CURVE');data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=2
 path=data.splines.new('POLY');path.points.add(len(pts)-1)
 for a,p in zip(path.points,pts):a.co=(*p,1)
 o=b.data.objects.new('Détail',data);s.collection.objects.link(o);data.materials.append(c)
rubber=mat('18191b',.68);safety=mat('ef9b26',.55)
def ring(x,y,z,r,t,c):
 curve([(x+r*m.cos(k*m.pi/32),y,z+r*m.sin(k*m.pi/32)) for k in range(65)],t,c)
chrome=mat("bbc9cd")
cement=mat('373d47',.26)
noise=grain(cement,2.4,.13,.009)
t=cement.node_tree;r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.21;r.color_ramp.elements[0].color=(.435,.435,.435,1);r.color_ramp.elements[1].position=.79;r.color_ramp.elements[1].color=(.68,.68,.68,1)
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
soft((-.8,-2.5,5.6),(0,0,1),215,6,1.1,(.81,.9,1))
soft((-3,5,4.1),(-.73,0,1),435,4,1,(.46,.65,1))
soft((4.7,-3.8,2.4),(1,0,1),115,3,.82,(.84,.91,1))
soft((-6,-2.8,3.7),(-2,0,1),165,.75,3,(.39,.64,1))
soft((4,3,3.5),(0,0,1),305,1.3,3,(1,.58,.29))
soft((-.2,1.6,1.8),(-.1,0,1.4),13,.76,.51,(1,.83,.69))
soft((.31,-.1,1.737),(0,0,1.3),1.1,.45,.11,(1,.78,.54))
soft((.4,-2,.36),(0,0,.25),10,2,.31,(.61,.74,1))
soft((1.1,4,3.5),(-1,7.72,2),81,3,1,(.42,.56,.83))
for x in [-5,1.6]:
 spot=b.data.lights.new('Projecteur','SPOT')
 spot.energy=440;spot.spot_size=.86;spot.spot_blend=.63;spot.shadow_soft_size=.39
 spot.color=(.67,.78,1)
 fixture=b.data.objects.new('Projecteur',spot);s.collection.objects.link(fixture);fixture.location=(x,2,5.17)
 fixture.rotation_euler=(V((x-.42,.13,.41))-fixture.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add()
cam=b.context.object;s.camera=cam
import runpy
airframe=os.getenv('APAM_AIRCRAFT','152')
runpy.run_path('tobago.py' if airframe=='200' else 'flightgear.py',init_globals=globals())
for side in [-1,1]:
 box((1.56 if airframe=="200" else 1.61)+side*(.275 if airframe!="152" else .2),0,.047,.155,.32,.092,safety,.013)
 for y in [-.1,.1]:box((1.56 if airframe=="200" else 1.61)+side*(.275 if airframe!="152" else .2),y,.094,.143,.033,.003,black)
soft((.02,0,1.72),(.76,0,1.31),5,.5,.16,(1,.91,.82))
soft((.28,.35,1.66),(.74,.16,1.32),1.3,.32,.06,(.77,.89,1))
soft((2.8,-3.9,3.7),(.25,0,1.56),68,3.7,.39,(.71,.84,1))
soft((-.4,3.2,4.1),(-2,0,1.3),215,3,.36,(.98,.79,.59))
# Confine the haze to the back of the bay.
haze=mat('253547')
tree=haze.node_tree
output=tree.nodes.get('Material Output')
tree.links.remove(output.inputs['Surface'].links[0])
scatter=tree.nodes.new('ShaderNodeVolumeScatter')
scatter.inputs['Density'].default_value=.012
scatter.inputs['Anisotropy'].default_value=.36
tree.links.new(scatter.outputs[0],output.inputs['Volume'])
box(0,5.65,3.35,24,4,6.6,haze)
shots=[((8.85,-11.9,.565),(-.18,0,1.38),51),((6.7,-4.15,2.24),(1.21,0,1.22),50),((-6.4,-7.4,2.55),(-2.37,0,1.45),55),((14.7,0,1.0),(0,0,1.48),43),((.14,.184,1.603),(.772,.055,1.334),21.3)]
if airframe=='172':
 shots[0]=((8.4,-14.6,.83),(-.28,0,1.4),50)
if airframe=='200':
 shots[0]=((7.25,-14.25,2.99),(-.27,0,1.25),51)
s.use_nodes=False
if os.getenv("APAM_TRAVEL"):
 runpy.run_path("travel.py",init_globals=globals())
for i in () if os.getenv('APAM_TRAVEL') else map(int,os.getenv('SHOTS','0').split(',')):
 pos,target,lens=shots[i];cam.location=pos;cam.data.lens=lens;v=V(target)-V(pos);cam.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
 cam.data.dof.use_dof=i!=4;cam.data.dof.focus_distance=v.length-.6;cam.data.dof.aperture_fstop=10
 s.render.filepath=os.path.join(os.getenv('APAM_OUTPUT',os.getcwd()),'detail-'+str(i)+'.webp')
 b.ops.render.render(write_still=True)
