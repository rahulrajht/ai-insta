import bpy, math, random, os
from mathutils import Vector
random.seed(7)  # deterministic Blender scene for repeatable QA; bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=True;s.render.resolution_x=540;s.render.resolution_y=960;s.render.fps=18;s.frame_end=360
def M(n,c):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1);return m
grass=M('grass',(.15,.28,.09));earth=M('dusty earth',(.38,.23,.12));walls=[M('ochre plaster',(.72,.46,.25)),M('cream plaster',(.82,.68,.47)),M('clay plaster',(.54,.25,.17))];roof=M('terracotta',(.3,.075,.035));wood=M('old timber',(.16,.075,.03));fol=[M('deep foliage',(.07,.22,.035)),M('sunlit foliage',(.2,.36,.07)),M('olive foliage',(.32,.34,.08))];skin=M('skin',(.62,.34,.2));shirt=M('blue cotton',(.08,.19,.42));pants=M('trousers',(.16,.13,.1));dark=M('hair',(.025,.015,.009))
def cube(n,loc,dim,ma):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(ma);b=o.modifiers.new('worn edges','BEVEL');b.width=.05;b.segments=2;o.modifiers.new('weighted normals','WEIGHTED_NORMAL');return o
def ball(n,loc,sc,ma):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=10,location=loc);o=bpy.context.object;o.name=n;o.scale=sc;o.data.materials.append(ma);bpy.ops.object.shade_smooth();return o
def rod(n,a,b,r,ma):
 d=Vector(b)-Vector(a);bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=d.length,location=(Vector(a)+Vector(b))/2);o=bpy.context.object;o.name=n;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');o.data.materials.append(ma);return o
cube('village meadow',(0,-.25,0),(44,.4,44),grass);cube('dusty village lane',(0,0,0),(5,.08,40),earth)
def house(x,z,k,i):
 w=3.6*k;d=3*k;h=2.5*k;cube('plastered village home',(x,h/2,z),(w,h,d),walls[i%3])
 for zz in [z-d/2,z+d/2]:
  me=bpy.data.meshes.new('gable');me.from_pydata([(x-w/2,h,zz),(x+w/2,h,zz),(x,h+1.3*k,zz)],[],[(0,1,2)]);ob=bpy.data.objects.new('gable wall',me);bpy.context.collection.objects.link(ob);ob.data.materials.append(walls[i%3])
 for side in [-1,1]:
  r=cube('sloping tiled roof',(x+side*w*.24,h+.7*k,z),(w*.62,.18*k,d+.45*k),roof);r.rotation_euler[1]=side*.58
 cube('wooden front door',(x,.72*k,z-d/2-.08),(.72*k,1.44*k,.1),wood)
 for xx in [x-w*.28,x+w*.28]:
  cube('window frame',(xx,1.55*k,z-d/2-.07),(.62*k,.72*k,.1),wood)
  cube('blue window',(xx,1.55*k,z-d/2-.13),(.43*k,.53*k,.04),M('blue glass',(.12,.25,.29)))
house(-6,-5,1.15,0);house(6,-8,1.25,1);house(-8,5,.9,2);house(8,7,1,0)
def tree(x,z,k):
 rod('tree trunk',(x,0,z),(x,3*k,z),.24*k,wood)
 ends=[(x-1.3*k,3.6*k,z),(x+1.25*k,3.5*k,z),(x-.4*k,4.6*k,z),(x+1.5*k,2.8*k,z+.3*k),(x-1.4*k,2.8*k,z-.3*k)]
 for ex,ey,ez in ends:
  rod('tree branch',(x,1.4*k,z),(ex,ey,ez),.09*k,wood)
  for j in range(5):
   t=j/5;ball('leafy branch cluster',(x+(ex-x)*t,1.4*k+(ey-1.4*k)*t,ez+random.uniform(-.4,.4)),(.45*k,.4*k,.48*k),random.choice(fol))
 for j in range(30):
  a=random.random()*math.tau;r=random.random()*1.6*k;ball('foliage cluster',(x+math.cos(a)*r,3.5*k+random.uniform(-.7,1)*k,z+math.sin(a)*r*.65),(.28*k,.24*k,.3*k),random.choice(fol))
tree(-10,-1,1.3);tree(10,2,1.45);tree(-4,13,1);tree(4,-14,1)
rod('stone well',(-3,.05,3),(-3,.7,3),.65,M('well stone',(.32,.29,.23)))
for x in [-3.7,-2.3]:rod('well support',(x,.5,3),(x,2.1,3),.06,wood)
rod('well crossbar',(-3.7,2.05,3),(-2.3,2.05,3),.06,wood)
root=bpy.data.objects.new('Chotu character root',None);bpy.context.collection.objects.link(root)
def child(o):o.parent=root;return o
child(ball('blue shirt torso',(0,1.35,0),(.42,.57,.28),shirt));child(ball('head',(0,2.15,0),(.34,.4,.3),skin));child(ball('hair',(0,2.43,-.02),(.36,.2,.32),dark))
for x in [-.13,.13]:child(ball('eye',(x,2.2,.27),(.065,.08,.04),M('eye white',(.9,.83,.67))))
for side in [-1,1]:
 for typ,y,ma in [('leg',.9,pants),('arm',1.7,shirt)]:
  p=bpy.data.objects.new(typ+' joint',None);bpy.context.collection.objects.link(p);p.location=(side*.22,y,0);p.parent=root
  limb=ball(typ+' limb',(0,-.27,0),((.14 if typ=='leg' else .12),.34,.14),ma);limb.parent=p;limb.location=(0,-.27,0)
  if typ=='leg':
   foot=ball('shoe',(0,-.55,.1),(.16,.12,.24),wood);foot.parent=p;foot.location=(0,-.55,.1)
  for f in range(1,361,9):
   p.rotation_euler.x=math.sin(f/18*math.tau+(math.pi if side<0 else 0)+(math.pi if typ=='arm' else 0))*(.62 if typ=='leg' else .4);p.keyframe_insert(data_path='rotation_euler',frame=f)
for f,x in [(1,-1.4),(120,-.4),(240,.7),(360,1)]:
 root.location=(x,0,3-f/360*2);root.keyframe_insert(data_path='location',frame=f)
world=bpy.data.worlds.new('morning sky');s.world=world;world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.34,.48,.62,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.5
ld=bpy.data.lights.new('golden morning sun','AREA');lo=bpy.data.objects.new('golden morning sun',ld);bpy.context.collection.objects.link(lo);lo.location=(-8,14,8);ld.energy=1700;ld.shape='DISK';ld.size=9
cd=bpy.data.cameras.new('cinema camera');cam=bpy.data.objects.new('cinema camera',cd);bpy.context.collection.objects.link(cam);s.camera=cam;cd.lens=42
for f,loc,target in [(1,(10,7,15),(0,2,0)),(120,(7,5,10),(0,1,2)),(240,(5,4,8),(0,1,1)),(360,(4,3,6),(1,1,1))]:
 cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_euler',frame=f)
s.render.image_settings.file_format='PNG';s.render.filepath=os.environ['FRAME_DIR']+'f_';s.frame_set(1);os.makedirs(os.environ['FRAME_DIR'],exist_ok=True);bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND_OUT']);bpy.ops.render.render(animation=True)
