"""APAM studio. Illustrative TB200 from the club profile and the original loft."""
before=set(s.objects)
rows=aircraft(1)
enamel=b.data.materials['aaaa02']
shell=b.data.materials['f1f1ed']
for c in (enamel,shell,red):coat(c,.03,.35)
for obj in set(s.objects)-before:
 obj.location.x-=12
 if obj.active_material==enamel:
  uv=obj.data.uv_layers.new()
  for l in obj.data.loops:
   x,y,z=obj.data.vertices[l.vertex_index].co
   uv.data[l.index].uv=((306+x/.0154)/500,(31+z/.0154)/250)
  if len(obj.data.vertices)>80:
   mod=obj.modifiers.new('Carrosserie','SUBSURF');mod.render_levels=2
 if obj.active_material==shell and len(obj.data.vertices)==224:
  mod=obj.modifiers.new('Carénage','SUBSURF');mod.render_levels=2
 if obj.active_material==ink and abs(obj.location.x)<.1:obj.hide_render=True
tree=enamel.node_tree
n=tree.nodes.new
link=tree.links.new
pic=n('ShaderNodeTexImage')
pic.image=b.data.images.load(os.path.abspath('200.webp'))
pic.extension='CLIP'
base=n('ShaderNodeMixRGB')
base.inputs[1].default_value=(.88,.9,.92,1)
link(pic.outputs[1],base.inputs[0]);link(pic.outputs[0],base.inputs[2])
link(base.outputs[0],surface(enamel)['Base Color'])
# Mask the actual glass across the side and front using the profile coordinate system.
def mathnode(kind,a,b):
 op=n('ShaderNodeMath');op.operation=kind
 for k,v in enumerate((a,b)):
  if isinstance(v,(int,float)):op.inputs[k].default_value=v
  else:link(v,op.inputs[k])
 return op.outputs[0]
def product(*args):
 val=args[0]
 for nextvalue in args[1:]:val=mathnode('MULTIPLY',val,nextvalue)
 return val
def plus(a,b):return mathnode('ADD',a,b)
def gt(a,b):return mathnode('GREATER_THAN',a,b)
def lt(a,b):return mathnode('LESS_THAN',a,b)
coord=n('ShaderNodeSeparateXYZ')
link(n('ShaderNodeTexCoord').outputs['UV'],coord.inputs[0])
u=product(coord.outputs[0],500)
v=plus(250,product(coord.outputs[1],-250))
# Rebuild the belt rather than projecting the wheel and the port wing onto the cabin.
def tint(src,mask,col):
 mix=n('ShaderNodeMixRGB')
 link(mask,mix.inputs[0]);link(src,mix.inputs[1]);mix.inputs[2].default_value=(*col,1)
 return mix.outputs[0]
paint=tint(base.outputs[0],product(gt(u,204),lt(u,377),gt(v,129),lt(v,167)),(.84,.86,.87))
paint=tint(paint,product(gt(u,204),lt(u,456),gt(v,131),lt(v,135)),(.017,.024,.038))
paint=tint(paint,product(gt(u,204),lt(u,378),gt(v,135),lt(v,142)),(.48,.008,.015))
link(paint,surface(enamel)['Base Color'])
glasszone=product(gt(u,208),lt(u,371),gt(v,90),lt(v,130),lt(mathnode('ADD',pic.outputs[0],0),.22),pic.outputs[1])
coatglass=n('ShaderNodeBsdfPrincipled')
coatglass.inputs['Base Color'].default_value=(.028,.059,.091,1)
coatglass.inputs['Roughness'].default_value=.18
coatglass.inputs['Metallic'].default_value=.42
clear=n('ShaderNodeBsdfTransparent')
clear.inputs[0].default_value=(.78,.85,.94,1)
def blend(a,b,t):
 mix=n('ShaderNodeMixShader')
 if isinstance(t,float):mix.inputs[0].default_value=t
 else:link(t,mix.inputs[0])
 link(a,mix.inputs[1]);link(b,mix.inputs[2]);return mix.outputs[0]
pane=blend(coatglass.outputs[0],clear.outputs[0],.56)
link(blend(tree.nodes.get('Principled BSDF').outputs[0],pane,glasszone),tree.nodes.get('Material Output').inputs[0])
# Rounded seats with headrests, dashboard and windscreen pillars.
leather=mat('463d35',.52)
fabric=mat('9b8976',.65)
for side in [-1,1]:
 y=side*.275
 for x in (-.09,-.82):
  box(x,y,1.02,.45,.425,.122,leather,.058)
  back=box(x-.17,y,1.281,.13,.423,.52,leather,.062)
  back.rotation_euler.y=-.135
  box(x-.21,y,1.57,.109,.251,.166,fabric,.048)
  for dy in (-.07,.07):rod((x-.21,y+dy,1.51),(x-.21,y+dy,1.57),.009,chrome)
 rod((.596,side*.567,1.3),(.368,side*.45,1.866),.029,black)
 rod((-.054,side*.642,1.38),(-.084,side*.45,1.861),.022,black)
 box(-.119,side*.648,1.342,.125,.024,.023,chrome,.008)
box(.652,0,1.294,.245,1.03,.343,black,.059)
box(.64,0,1.475,.39,1.024,.062,black,.03)
# Raised landing gear details and wing panel joints.
for side in (-1,1):
 for x,y,z,r in [(-.076,1.14*side,.187,.168),(1.555,0,.158,.146)]:
  ring(x,y+side*.074,z,r,.006,rubber)
  ring(x,y+side*.092,z,r*.67,.005,chrome)
  rod((x,y+.081*side,z),(x,y+.11*side,z),.04,steel)
 for f in [.26,.46,.62,.78,.92]:
  line=[]
  w=min(1,1-(f-.46)*.575)
  for j in range(41):
   t=j/40
   h=.69*(.2969*m.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1015*t**4)
   line.append((-.0616+1.72*(.5-t)*w,side*5*f,.9856+f*.41+1.72*w*(h+.055*t*(1-t))+.002))
  curve(line,.0019,steel)
 for x in (1.014,1.525,2.13):
  y=.5*side
  oval(x,y,1.348,.007,.009,.007,chrome)
rod((-1.392,0,1.821),(-1.565,0,2.054),.012,shell,.004)
rod((1.89,-.251,.967),(1.832,-.292,.72),.037,steel)
# Seams, fasteners and removable cowling.
def hull(u,v):
 for a,b1 in zip(rows,rows[1:]):
  if a[0]<=u<=b1[0]:
   t,d,w=[l+(r-l)*(u-a[0])/(b1[0]-a[0]) for l,r in zip(a[1:],b1[1:])]
   y=w*max(.0001,1-abs((2*v-d-t)/(d-t))**(2/.73))**(.73/2)
   return ((u-306)*.0154,-y-.001,(219-v)*.0154)
for u0,v0,v1 in [(227,130,153),(279,129,154),(343,130,155),(392,115,151),(446,121,150)]:
 curve([hull(u0,v) for v in range(v0,v1)],.0024,steel)
 for v in range(v0+1,v1,5):oval(*hull(u0+1,v),.005,.005,.005,chrome)
curve([hull(u,153) for u in range(279,344)],.0026,steel)
for x in (1.556,-.077):
 for side in [-1,1]:
  for k in range(2):
   y=side*1.14 if x<0 else 0
   z=.41 if x<0 else .378
   rod((x,y,z+k*.043),(x,y,z+k*.043+.011),.092 if x<0 else .049,chrome)
