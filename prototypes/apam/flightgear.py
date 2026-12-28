# SPDX-License-Identifier: GPL-2.0-only
# Static AC3D importer for awall086/c152, revision in docs/15-prototype-site.md.
from pathlib import Path
import xml.etree.ElementTree as ET
skyhawk=os.getenv('APAM_AIRCRAFT')=='172'
root=Path(os.environ['C172' if skyhawk else 'C152'])
materials={}
def material(path,interior):
 key=(path,interior)
 if key in materials:return materials[key]
 c=mat('343436')
 materials[key]=c
 if not path or not path.is_file():return c
 nt=c.node_tree
 n=nt.nodes.new
 link=nt.links.new
 tex=n('ShaderNodeTexImage')
 tex.image=b.data.images.load(str(path),check_existing=True)
 p=surface(c)
 link(tex.outputs[0],p['Base Color'])
 link(tex.outputs[1],p['Alpha'])
 if not interior and path.name in ('c152.png','c152-1.png'):
  coat(c,.035,.39)
  p['Coat Weight'].default_value=.12
  p['Coat Roughness'].default_value=.32
  # Replace the original warm accent colours only on the exterior UV islands.
  rgb=n('ShaderNodeSeparateColor');link(tex.outputs[0],rgb.inputs[0])
  uv=n('ShaderNodeSeparateXYZ');link(n('ShaderNodeTexCoord').outputs['UV'],uv.inputs[0])
  def calc(op,a,b):
   node=n('ShaderNodeMath');node.operation=op
   link(a,node.inputs[0])
   if isinstance(b,float):node.inputs[1].default_value=b
   else:link(b,node.inputs[1])
   return node.outputs[0]
  def mix(src,mask,color):
   node=n('ShaderNodeMixRGB')
   link(mask,node.inputs[0]);link(src,node.inputs[1])
   if isinstance(color,tuple):node.inputs[2].default_value=color
   else:link(color,node.inputs[2])
   return node.outputs[0]
  mask=calc('GREATER_THAN',calc('SUBTRACT',rgb.outputs[0],rgb.outputs[2]),.16)
  mask=calc('MULTIPLY',mask,calc('GREATER_THAN',uv.outputs[1],.255))
  color=mix(tex.outputs[0],mask,(.008,.068,.38,1))
  if path.name=='c152-1.png':
   decal=n('ShaderNodeTexImage');decal.image=b.data.images.load(os.environ['APAM_MARKINGS'])
   color=mix(color,decal.outputs[1],decal.outputs[0])
  else:
   for x,y in [(.866,.537),(.876,.425)]:
    u=calc('LESS_THAN',calc('ABSOLUTE',calc('SUBTRACT',uv.outputs[0],x),0.),.014)
    v=calc('LESS_THAN',calc('ABSOLUTE',calc('SUBTRACT',uv.outputs[1],y),0.),.009)
    color=mix(color,calc('MULTIPLY',u,v),(.81,.8,.78,1))
  link(color,p['Base Color'])
  bump=n('ShaderNodeTexImage')
  bump.image=b.data.images.load(str(path.with_name(path.stem+'-normal.png')))
  bump.image.colorspace_settings.name='Non-Color'
  normal=n('ShaderNodeNormalMap')
  normal.inputs['Strength'].default_value=.68
  link(bump.outputs[0],normal.inputs['Color'])
  link(normal.outputs[0],p['Normal'])
 if skyhawk and path.name in ('fuselage.png','tail.png','wing.png'):
  coat(c,.025,.40)
  p['Coat Weight'].default_value=.09
  p['Coat Roughness'].default_value=.36
  if path.name=='fuselage.png':
   decal=n('ShaderNodeTexImage')
   decal.image=b.data.images.load(os.environ['APAM_SKY_MARKINGS'])
   blend=n('ShaderNodeMixRGB')
   link(decal.outputs[1],blend.inputs[0])
   link(tex.outputs[0],blend.inputs[1]);link(decal.outputs[0],blend.inputs[2])
   link(blend.outputs[0],p['Base Color'])
  if path.name=='wing.png':
   # No legacy registration on the wing underside.
   nt.links.remove(p['Base Color'].links[0])
   p['Base Color'].default_value=(.77,.79,.83,1)
  normal=n('ShaderNodeNormalMap')
  normal.inputs['Strength'].default_value=.43
  bump=n('ShaderNodeTexImage')
  bump.image=b.data.images.load(str(path.with_name(path.stem+'-normal.png')))
  bump.image.colorspace_settings.name='Non-Color'
  link(bump.outputs[0],normal.inputs['Color']);link(normal.outputs[0],p['Normal'])
 if path.name in ('glass.png','glass-alpha.png'):
  # Grazing reflections on curved acrylic.
  p['Alpha'].default_value=.15
  nt.links.remove(p['Alpha'].links[0])
  p['Roughness'].default_value=.19
  p['IOR'].default_value=1.49
  nt.links.remove(p['Base Color'].links[0])
  p['Base Color'].default_value=(.035,.066,.093,1)
  edge=n('ShaderNodeFresnel')
  edge.inputs['IOR'].default_value=1.49
  ramp=n('ShaderNodeMapRange')
  ramp.inputs[3].default_value=.22;ramp.inputs[4].default_value=.53
  link(edge.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],p['Alpha'])
 if 'Instruments' in str(path):
  p['Roughness'].default_value=.37
  link(tex.outputs[0],p['Emission Color'])
  p['Emission Strength'].default_value=.095
 return c

def ac(path,offset):
 for block in path.read_text(errors='replace').split('OBJECT poly')[1:]:
  name=block.split('"')[1]
  if name in ('propellerF','cone','cover','cover2') or 'glass_instr.png' in block:continue
  tex=path.parent/block.split('texture "')[1].split('"')[0] if 'texture "' in block else None
  # FlightGear uses separate inside and outside panes. Cycles sees both sides.
  if tex and tex.name=='glass.png' and name.endswith('_int'):continue
  if skyhawk:
   if 'hotspot' in name.lower() or name in ('Propeller.Fast','PropellerCowlPlugs','panel_blocker','sun_and_view_blocker','glass_panel'):continue
   if tex and tex.name=='glass-alpha.png' and 'interior' in name:continue
   if tex:tex=root/tex.name
  if 'numvert ' not in block:continue
  lines=iter(block.split('numvert ')[1].splitlines())
  vs=[]
  for j in range(int(next(lines))):
   x,y,z=map(float,next(lines).split())
   if name=="propeller_slow":
    z,y=.36*z-.933*(y-.069),.069+.933*z+.36*(y-.069)
   vs.append(V((.51-x,z,y+1.357)) if skyhawk else V((2.43-x,z,y+1.1949))+offset)
  faces=[];uvs=[]
  for line in lines:
   if not line.startswith('refs '):continue
   face=[next(lines).split() for j in range(int(line.split()[1]))]
   if len(face)<3:continue
   faces.append([int(q[0]) for q in face])
   uvs.extend([(float(q[1]),float(q[2])) for q in face])
  if not faces:continue
  mesh=b.data.meshes.new(name)
  mesh.from_pydata(vs,[],faces)
  layer=mesh.uv_layers.new()
  for loop,uv in zip(layer.data,uvs):loop.uv=uv
  mesh.update()
  o=b.data.objects.new(name,mesh);s.collection.objects.link(o)
  c=material(tex,name.startswith(("cabin","Door-int","pilotseat","panel","CarbHeatMount")) or path.parent!=root)
  if name.endswith('_Wheel') or name in ('Nose_Wheel_Strut','propeller_slow'):
   c=c.copy()
   spec=surface(c)
   spec['Coat Weight'].default_value=.045
   spec['Roughness'].default_value=.71 if name.endswith('_Wheel') else .33
   if name=='Nose_Wheel_Strut':spec['Metallic'].default_value=.8
  if name=="pilotseat_left":
   c=mat("886e56",.56)
   grain(c,190,.09,.00045)
  if skyhawk and name=="Spinner":c=mat("173879",.32)
  finish(o,c)
  mesh.set_sharp_from_angle(angle=m.radians(38))
  for f in mesh.polygons:f.use_smooth=True
  if name in ("WindShield","glas"):
   for edge in mesh.edges:edge.use_edge_sharp=False
   mod=o.modifiers.new("Pare-brise","SUBSURF")
   mod.boundary_smooth="PRESERVE_CORNERS"
   mod.render_levels=2

if skyhawk:
 ac(root/'c172-common.ac',V())
 ac(root/'Interior/Panel/c172p-panel/c172p-interior.ac',V())
else:
 ac(root/'c152.ac',V((0,0,0)))
 for model in ET.parse(root/'c152.xml').findall('model'):
  filename=model.findtext('path','').strip()
  if not filename.startswith('Interior/') or 'garmin196' in filename:continue
  xml=root/filename
  acfile=xml.parent/ET.parse(xml).findtext('path').strip()
  x,y,z=[float(model.findtext('offsets/'+axis+'-m','0')) for axis in 'xyz']
  ac(acfile,V((-x,-y,z)))
