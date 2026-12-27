"""Decorative web shavette inspired by the supplied photo; not a manufacturing model."""
import bpy, math, os, sys
from mathutils import Vector
from math import sin, cos, pi

out=os.path.abspath(sys.argv[sys.argv.index('--')+1]); bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)

def mat(name,c,rough,metal):
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    return m
chrome=mat('THEME | polished titanium',(0.75,.79,.84),.14,1)
satin=mat('THEME | satin metal',(0.73,.77,.81),.24,.97)
trim=mat('THEME | chamfer and hardware',(.83,.87,.91),.11,1)
steel=mat('Cutting insert | satin steel',(.44,.49,.56),.27,1)
edge_silver=mat('Cutting edge | polished silver',(.89,.93,.97),.095,1)
edge_shadow=mat('Cutting edge | satin facet',(.31,.36,.43),.32,.93)
edge_glint=mat('Cutting edge | narrow specular highlight',(.92,.95,.98),.22,.65)
bs=edge_glint.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(.24,.27,.30,1);bs.inputs['Emission Strength'].default_value=.22
liner=mat('Recess | black oxide',(.025,.027,.03),.36,.65)
mark=mat('Laser etched insignia',(.075,.08,.09),.35,.8)

def bez(p,a,b,q,n=18):
    return [((1-t)**3*p[0]+3*(1-t)**2*t*a[0]+3*(1-t)*t*t*b[0]+t**3*q[0],(1-t)**3*p[1]+3*(1-t)**2*t*a[1]+3*(1-t)*t*t*b[1]+t**3*q[1]) for t in (i/n for i in range(1,n+1))]
def outline(start,segments):
    points=[start];p=start
    for a,b,q in segments:points.extend(bez(p,a,b,q));p=q
    return points[:-1] if (abs(points[-1][0]-start[0])+abs(points[-1][1]-start[1]))<1e-8 else points

def activate(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o

def plate(name,pts,z,depth,material):
    n=len(pts);v=[(x,y,z-depth/2) for x,y in pts]+[(x,y,z+depth/2) for x,y in pts]
    f=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(material)
    activate(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    return o

def bevel(o,width=.025,segments=5):
    b=o.modifiers.new('Precision polished edges','BEVEL');b.width=width;b.segments=segments;b.limit_method='ANGLE';b.angle_limit=.25;b.harden_normals=True
    w=o.modifiers.new('Weighted optical normals','WEIGHTED_NORMAL');w.keep_sharp=True
    return o

def cut_holes(o,holes):
    for x,y,r in holes:
        bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=1.5,location=(x,y,0));tool=bpy.context.object;activate(o)
        mod=o.modifiers.new('Grip opening','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=tool;bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(tool,do_unlink=True)
    return o

def pose(o,angle):o.rotation_euler[2]=math.radians(angle);return o

def disk(name,x,y,z,r,d,material,angle=0):
    a=math.radians(angle);p=(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z);bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=d,location=p);o=bpy.context.object;o.name=name;o.data.materials.append(material);bevel(o,min(.013,d*.28),4)
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return o

# Long tapered carrier, with a round nose, raised retaining plate, and hooked tang.
carrier=outline((-3.25,-.08),[((-3.25,.04),(-3.17,.145),(-3.02,.15)),((-2.48,.18),(-1.95,.18),(-1.46,.17)),((-1.15,.17),(-.78,.11),(-.29,.125)),((.05,.14),(.32,.08),(.54,.18)),((.69,.24),(.77,.37),(.84,.34)),((.89,.32),(.83,.17),(.69,.06)),((.38,-.16),(.05,-.14),(-.25,-.145)),((-.71,-.14),(-1.16,-.16),(-1.39,-.285)),((-1.58,-.38),(-1.75,-.39),(-2.01,-.39)),((-2.45,-.39),(-2.81,-.37),(-3.04,-.35)),((-3.19,-.34),(-3.25,-.25),(-3.25,-.08))])
for side in [-1,1]:
    bevel(plate('Titanium blade retaining shell '+str(side),carrier,side*.063,.10,chrome),.023,6)
# Exposed silver visual insert, separate from the shell; thin polished lower border.
insert=outline((-3.19,-.21),[((-3.19,-.13),(-3.15,-.095),(-3.02,-.095)),((-2.6,-.10),(-1.94,-.09),(-1.53,-.115)),((-1.47,-.12),(-1.49,-.25),(-1.59,-.34)),((-1.66,-.42),(-1.69,-.45),(-1.76,-.47)),((-2.13,-.47),(-2.81,-.47),(-3.08,-.47)),((-3.16,-.45),(-3.19,-.33),(-3.19,-.21))])
bevel(plate('Silver replaceable insert',insert,0,.043,steel),.007,3)
# A distinct decorative edge facet: the polished highlight runs continuously along
# the visible silver insert. The mesh is a visual prop, with no physical specs.
edge_outline=[(-3.14,-.43,-.46),(-3.08,-.445,-.56),(-2.96,-.445,-.58),(-1.81,-.445,-.58),(-1.70,-.445,-.55),(-1.62,-.42,-.45)]
v=[]
for x,upper,lower in edge_outline:
    v.extend([(x,upper,.022),(x,upper+(lower-upper)*.20,.023),(x,upper+(lower-upper)*.88,.006),(x,lower,.0015),(x,upper+(lower-upper)*.88,-.006),(x,upper+(lower-upper)*.20,-.023),(x,upper,-.022)])
f=[];mi=[]
for i in range(len(edge_outline)-1):
    for j in range(7):
        n=(j+1)%7;f.append((i*7+j,i*7+n,(i+1)*7+n,(i+1)*7+j));mi.append(2 if j in (2,3) else 1 if j in (0,5) else 0)
f.extend([tuple(reversed(range(7))),tuple((len(edge_outline)-1)*7+j for j in range(7))]);mi.extend([0,0])
mesh=bpy.data.meshes.new('Visible polished edge facet');mesh.from_pydata(v,[],f);mesh.update();o=bpy.data.objects.new('Visible polished edge facet',mesh);bpy.context.collection.objects.link(o)
for m in (edge_silver,edge_shadow,edge_glint):mesh.materials.append(m)
for i,p in enumerate(mesh.polygons):p.material_index=mi[i]
activate(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
# A thin recessed border accent panel following the carrier curvature.
panel=outline((-3.09,-.064),[((-3.09,.02),(-3.01,.058),(-2.89,.067)),((-2.52,.092),(-1.96,.084),(-1.72,.085)),((-1.61,.079),(-1.54,.008),(-1.6,-.1)),((-1.71,-.25),(-1.98,-.28),(-2.17,-.28)),((-2.49,-.28),(-2.86,-.265),(-2.99,-.237)),((-3.07,-.218),(-3.1,-.148),(-3.09,-.064))])
for side in (-1,1):bevel(plate('Satin recessed carrier panel '+str(side),panel,side*.119,.012,satin),.006,4)

# Slim curving scales, real open perforations visible from both sides.
handle=outline((-.19,.005),[((-.19,.16),(-.09,.235),(.095,.235)),((.54,.235),(.92,.165),(1.4,.15)),((1.93,.13),(2.43,.2),(2.91,.236)),((3.19,.25),(3.36,.11),(3.36,-.045)),((3.36,-.22),(3.19,-.30),(2.94,-.285)),((2.46,-.255),(1.98,-.22),(1.44,-.217)),((.91,-.21),(.39,-.217),(.08,-.216)),((-.1,-.215),(-.19,-.135),(-.19,.005))])
holes=[(1.97,-.035,.10),(2.38,-.033,.125),(2.80,-.034,.143)]
angle=-126
for side in (-1,1):
    o=plate('Perforated titanium handle scale '+str(side),handle,side*.113,.105,chrome);cut_holes(o,holes);bevel(o,.035,6);pose(o,angle)
    # Wide inset liner, sharing the openings to preserve true depth.
    o=plate('Dark internal handle liner '+str(side),handle,side*.057,.018,liner);cut_holes(o,holes);bevel(o,.01,4);pose(o,angle)
# Refined inner metallic rings on each opening, subtly catching light.
for x,y,r in holes:
    for side in (-1,1):
        a=math.radians(angle);p=(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),side*.159)
        bpy.ops.mesh.primitive_torus_add(major_segments=96,minor_segments=16,location=p,major_radius=r+.006,minor_radius=.006)
        o=bpy.context.object;o.name='Polished chamfer ring';o.data.materials.append(trim)
# Pivot, liner spacing, and carefully layered hardware.
for x,y,r in [(0,0,.096),(3.12,-.035,.064)]:
    disk('Inner spacer',x,y,0,r,.24,liner,angle)
    for side in (-1,1):
        disk('Pivot and end washer',x,y,side*.178,r+.027,.033,trim,angle)
        disk('Satin fastener face',x,y,side*.2005,r*.64,.025,satin,angle)
# Front and back carrier fasteners, small dark central slots.
for x,y,r in [(-1.47,.018,.052),(-2.94,-.22,.034)]:
    for side in (-1,1):
        disk('Carrier retaining fastener',x,y,side*.142,r,.028,trim)
        disk('Dark fastener center',x,y,side*.157,r*.35,.006,liner)
# Subtle laser marking on the chrome face, not a copied product brand.
for face in (1,-1):
    bpy.ops.object.text_add();t=bpy.context.object;t.name='Laser etched REZKOD';t.data.body='REZKOD';t.data.align_x='CENTER';t.data.align_y='CENTER';t.data.size=.095;t.data.materials.append(mark);t.location=(-2.33,-.105,face*.127);t.rotation_euler=(0 if face==1 else pi,0,0);bpy.ops.object.convert(target='MESH')
# Entire model centered; rotate slightly to make the shavette look dynamic.
objects=list(bpy.context.scene.objects);bpy.context.view_layer.update()
coords=[o.matrix_world@Vector(v) for o in objects for v in o.bound_box];minimum=Vector(tuple(min(v[i] for v in coords) for i in range(3)));maximum=Vector(tuple(max(v[i] for v in coords) for i in range(3)));center=(minimum+maximum)/2
for o in objects:o.location-=center
bpy.context.view_layer.update();bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')

# Studio product previews, used as the color-matched fallback on devices without WebGL.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=144;scene.cycles.use_denoising=False;scene.render.resolution_x=800;scene.render.resolution_y=640;scene.render.resolution_percentage=100;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
world=scene.world or bpy.data.worlds.new('Studio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.26,.30,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5

def area(name,pos,energy,size,sy,col):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='RECTANGLE';d.size=size;d.size_y=sy;d.color=col;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area('Front product softbox',(-1.9,.8,5.5),180,3.2,4.5,(1,1,1));area('Long softbox',(-1,4,5),950,7,1.8,(1,.98,.95));area('Edge strip',(4,1,3),650,2,5,(.88,.94,1));area('Fill',(-4,-2,3),440,3,5,(1,1,1));area('Lower stripe',(1,-4,4),720,6,1,(1,1,1))
cam=bpy.data.cameras.new('Product camera');co=bpy.data.objects.new('Product camera',cam);scene.collection.objects.link(co);co.location=(0,0,8);co.rotation_euler=(0,0,0);cam.type='ORTHO';cam.ortho_scale=5.1;scene.camera=co

def linear(hex):
    raw=[int(hex[i:i+2],16)/255 for i in (0,2,4)];return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in raw)
for name,hex in [('chrome','d1d6dc'),('pink','f5c5d6'),('lime','caff32')]:
    rgb=linear(hex)
    for m in (chrome,satin,trim):m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*rgb,1)
    scene.render.filepath=os.path.join(os.path.dirname(out),'razor-preview-'+name+'.png');bpy.ops.render.render(write_still=True)
