"""Generate color-matched transparent turntable frames for non-WebGL visitors."""
import bpy, math, sys, os
from mathutils import Vector
from math import sin, cos, pi
root=os.path.abspath(sys.argv[sys.argv.index('--')+1])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'razor.glb'))
objects=list(bpy.context.scene.objects)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=False
scene.render.resolution_x=480;scene.render.resolution_y=384;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
world=scene.world or bpy.data.worlds.new('Studio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.26,.30,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5
def area(name,pos,energy,size,sy,col):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='RECTANGLE';d.size=size;d.size_y=sy;d.color=col;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area('Front',(-1.9,.8,5.5),180,3.2,4.5,(1,1,1));area('Top',(-1,4,5),950,7,1.8,(1,.98,.95));area('Edge',(4,1,3),650,2,5,(.88,.94,1));area('Fill',(-4,-2,3),440,3,5,(1,1,1));area('Lower',(1,-4,4),720,6,1,(1,1,1));area('Back',(1,2,-5),430,4,5,(1,1,1))
cam=bpy.data.cameras.new('Product camera');co=bpy.data.objects.new('Product camera',cam);scene.collection.objects.link(co);cam.type='ORTHO';cam.ortho_scale=5.1;scene.camera=co
def linear(h):
    raw=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in raw)
materials=[m for m in bpy.data.materials if m.name.startswith('THEME |')]
assert materials, 'No themed materials'
out=os.path.join(root,'turntable');os.makedirs(out,exist_ok=True)
for name,h in [('chrome','d1d6dc'),('pink','f5c5d6'),('lime','caff32')]:
    rgb=linear(h)
    for m in materials: m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*rgb,1)
    for i in range(48):
        angle=i*2*pi/48
        co.location=(8*sin(angle),.65,8*cos(angle));co.rotation_euler=(-co.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=os.path.join(out,f'{name}-{i:02}.png');bpy.ops.render.render(write_still=True)
