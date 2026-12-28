# SPDX-License-Identifier: GPL-2.0-only
# Render the continuous shot through the right window. Camera coordinates in metres.
out=os.environ['APAM_TRAVEL']
os.makedirs(out,exist_ok=True)
def smooth(t):
 t=max(0,min(1,t))
 return t*t*(3-2*t)
def path(t):
 # Move quickly in the distance, easing to walking speed by the cabin.
 u=smooth(t)
 radius=11.9*(m.exp(-3.65*u)-m.exp(-3.65))/(1-m.exp(-3.65))
 x=.14+8.71*(radius/11.9)**1.75
 y=-radius+.184*smooth((t-.64)/.36)
 z=.565+.92*smooth(t/.56)+.118*smooth((t-.63)/.37)
 look=(-.18+.72*smooth(t/.82)+.232*smooth((t-.68)/.32),.055*smooth((t-.55)/.45),
       1.38+.09*smooth(t/.55)-.136*smooth((t-.55)/.45))
 return (x,y,z),look,51-29.7*smooth((t-.04)/.69)
s.render.resolution_x=1440;s.render.resolution_y=864
s.render.resolution_percentage=100
s.render.image_settings.quality=98
cam.data.clip_start=.008
cam.data.dof.use_dof=False
s.cycles.samples=2
s.cycles.use_adaptive_sampling=False
s.cycles.max_bounces=2
s.cycles.seed=42
for frame in range(80):
 if os.getenv('KEYS') and frame not in map(int,os.environ['KEYS'].split(',')):continue
 pos,target,lens=path(frame/79)
 cam.location=pos;cam.data.lens=lens
 cam.rotation_euler=(V(target)-V(pos)).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=os.path.join(out,'%03d.webp'%frame)
 b.ops.render.render(write_still=True)
