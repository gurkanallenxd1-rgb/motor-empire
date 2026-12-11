"""Render original S-Y3R3-APC study geometry in the 640×480 sprite camera.

Usage: blender -b -t 4 -P tools/visual/render-r25-reference.py -- /tmp/r25-reference.png
Requires Blender 4.3+ and its bundled Python.
"""
import math
import sys

import bpy
from mathutils import Matrix, Vector

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def point(x, y, depth=0):
    return Vector((x - 320, 240 - y, depth))

def material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    return mat, bsdf

steel, metal = material('Satin stainless steel', (.36, .34, .30), .96, .27)
heat, _ = material('Heat-darkened weld', (.22, .145, .087), .88, .35)
rim, _ = material('Machined outlet rim', (.58, .57, .53), .96, .22)
inside, _ = material('Sooted bore', (.015, .014, .013), .2, .81)
carbon, fiber = material('Carbon twill', (.021, .024, .027), .38, .32)
fiber.inputs['Coat Weight'].default_value = .3

# With UV mapped along the tube, alternating staggered cells catch light
# across the circumference instead of printing a flat texture in screen space.
nodes = carbon.node_tree.nodes
links = carbon.node_tree.links
uv = nodes.new('ShaderNodeTexCoord')
mapping = nodes.new('ShaderNodeVectorMath')
mapping.operation = 'MULTIPLY'
mapping.inputs[1].default_value = (92, 58, 1)
links.new(uv.outputs['UV'], mapping.inputs[0])
checker = nodes.new('ShaderNodeTexChecker')
checker.inputs['Color1'].default_value = (.042, .047, .052, 1)
checker.inputs['Color2'].default_value = (.016, .018, .021, 1)
checker.inputs['Scale'].default_value = 1
links.new(mapping.outputs[0], checker.inputs['Vector'])
links.new(checker.outputs['Color'], fiber.inputs['Base Color'])
bump = nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = .12
bump.inputs['Distance'].default_value = .08
links.new(checker.outputs['Fac'], bump.inputs['Height'])
links.new(bump.outputs[0], fiber.inputs['Normal'])

# Brushing is physically on the steel surface and affects its roughness.
noise = steel.node_tree.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 105
noise.inputs['Roughness'].default_value = .5
rough = steel.node_tree.nodes.new('ShaderNodeMapRange')
rough.inputs['To Min'].default_value = .23
rough.inputs['To Max'].default_value = .31
steel.node_tree.links.new(noise.outputs['Fac'], rough.inputs[0])
steel.node_tree.links.new(rough.outputs[0], metal.inputs['Roughness'])

def basis(direction):
    across = Vector((-direction.y, direction.x, 0)).normalized()
    return across, direction.cross(across).normalized()

def make_mesh(name, vertices, faces, mat, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for face in data.polygons:
        face.use_smooth = smooth
    return obj

def tube(name, centers, radii, mat, sides=48, squareness=1):
    vertices = []
    faces = []
    for i, center in enumerate(centers):
        tangent = (centers[min(i + 1, len(centers)-1)] - centers[max(i-1, 0)]).normalized()
        u, v = basis(tangent)
        r1, r2 = radii[i]
        for j in range(sides):
            t = j * math.tau / sides
            a, b = math.cos(t), math.sin(t)
            vertices.append(center + u * (math.copysign(abs(a)**squareness,a)*r1)
                            + v * (math.copysign(abs(b)**squareness,b)*r2))
    for i in range(len(centers)-1):
        for j in range(sides):
            k = (j+1) % sides
            faces.append((i*sides+j,i*sides+k,(i+1)*sides+k,(i+1)*sides+j))
    obj = make_mesh(name,vertices,faces,mat)
    uvs = obj.data.uv_layers.new()
    for polygon in obj.data.polygons:
        i,j = divmod(polygon.index,sides)
        for loop, coord in zip(polygon.loop_indices,[(i,j),(i,j+1),(i+1,j+1),(i+1,j)]):
            uvs.data[loop].uv = (coord[0]/(len(centers)-1),coord[1]/sides)
    return obj

# The centerline has real depth. The rear mouth faces the camera at the
# measured oblique angle while the connector recedes under the rearset.
rear = point(109,289,27)
axis = (point(184,333,-18)-rear).normalized()
u,v = basis(axis)
def station(offset):
    return rear+axis*offset

def sleeve(name, profile, mat, squash=.82):
    centers = [station(t) for t,_,_ in profile]
    radii = [(a,b) for _,a,b in profile]
    return tube(name,centers,radii,mat,squareness=squash)

sleeve('Glossy woven oval sleeve',[(13,13.6,11),(17,14.1,11.5),(69,13.4,11.1),
       (78,12.3,10.2),(81,11.4,9.7)],carbon)
sleeve('Rounded carbon outlet cap',[(0,9,8),(2,10.7,9.5),(7,12.5,10.5),
       (13,13.6,11)],carbon)
sleeve('Rear perforated steel band',[(12,13.6,11),(13,14.4,11.7),
       (15,14.4,11.7),(16,14.1,11.4)],steel)
sleeve('Front band',[(75,12.8,10.8),(76,13.3,11.2),(78,12.9,10.9),(79,12.3,10.2)],steel)
sleeve('Formed steel inlet',[(79,11.8,10),(82,10.3,8.5),(87,7.7,7.1),(90,6.2,6.2)],steel,.95)
sleeve('Machined exit and rolled lip',[(-2,6.8,6.8),(-1,7.8,7.8),(1,8.3,8.3),(3,7.5,7.5)],rim,1)
sleeve('Inner outlet wall',[(-2.1,5.8,5.8),(-.7,6.2,6.2),(9,4.8,4.8)],inside,1)
# Close the bore behind the lip, leaving the face recessed at the rear.
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=5, location=station(9))
plug = bpy.context.object
plug.name = 'Recessed outlet terminus'
plug.data.materials.append(inside)

def smooth_route(points, resolution=10):
    padded = [points[0],*points,points[-1]]
    result = []
    for i in range(1,len(padded)-2):
        a,b,c,d=padded[i-1:i+3]
        for step in range(resolution):
            t=step/resolution
            result.append((2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)*.5)
    return [*result,points[-1]]

def pipe(name, nodes, radius, mat=steel):
    route = smooth_route(nodes)
    return tube(name,route,[(radius,radius)]*len(route),mat,32)

pipe('Bent link and shallow underbody collector',
     [station(88),point(200,343,-18),point(225,353,-21),point(250,361,-24),
      point(274,366,-27),point(301,368,-31),point(313,362,-34)],5.45)
for spacing in (98,105):
    sleeve('Rolled slip joint',[(spacing-1,6,6),(spacing,6.4,6.4),(spacing+1.2,6.05,6.05)],heat,1)
# Only the exposed portions of the two primaries are rendered on the sprite.
# Their continuation joins the 2-into-1 collector behind the fairing.
pipe('Far header',[point(379,276,-32),point(387,289,-32),point(382,307,-33),point(373,327,-34)],3.45)
pipe('Near header',[point(392,276,-27),point(401,289,-27),point(394,309,-28),point(384,328,-29),point(381,343,-30)],3.7)

# Rivets, rearset mounting tab and two tension springs.
for position,radius in [(14,13.8),(77,12.8)]:
    for a in (.85,1.65,2.35):
        center=station(position)+u*(math.cos(a)*radius)+v*(math.sin(a)*(radius-2.1))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.98,location=center)
        screw=bpy.context.object
        screw.name='Stainless pop rivet'
        screw.data.materials.append(rim)
tab = make_mesh('Brushed stainless mounting tab',
    [point(175,292,-1),point(181,294,-1),point(174,311,-1),point(166,324,-1),point(161,319,-1)],
    [(0,1,2,3,4)],steel,False)
thickness=tab.modifiers.new('Pressed tab thickness','SOLIDIFY')
thickness.thickness=1.1
for x,y in [(173,313),(177,296)]:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1.2,location=point(x,y,0))
    bpy.context.object.data.materials.append(rim)
for side in (-1,1):
    center=station(89)+u*(side*5.9)+v*4.5
    spring=[center+axis*(i*.22)+v*(.72*math.sin(i*.56))+u*(.72*math.cos(i*.56)) for i in range(42)]
    tube('Tension spring',spring,[(.29,.29)]*len(spring),rim,8)

# Original vector-built insignia and small wordmark positioned on the rearward
# side of the carbon sleeve. Manufacturer photos never enter the render.
red,_=material('Red badge',(.52,.024,.014),.1,.5)
gold,_=material('Gold wordmark',(.60,.46,.14),.1,.5)
black,_=material('Badge substrate',(.009,.010,.010),.1,.47)
def decal(name, mat, vertices):
    frames=[station(22+x)+u*y+v*11.6 for x,y in vertices]
    return make_mesh(name,frames,[tuple(range(len(frames)))],mat,False)

decal('Badge plate',black,[(0,-5),(17,-5),(17,4),(0,4)])
decal('Red enamel insignia',red,[(1,4),(6,4),(9,2),(14,4),(16,3),(12,0),(8,-1),(5,.8),(2,0),(4,2)])
text=bpy.data.curves.new('Wordmark','FONT')
text.body='AKRAPOVIČ'
text.size=2.35
text.space_character=.87
text.materials.append(gold)
letter=bpy.data.objects.new('Small flank wordmark',text)
bpy.context.collection.objects.link(letter)
letter.rotation_euler=Matrix((axis,u,v)).transposed().to_euler()
letter.location=station(23)-u*3.5+v*11.67

# A broad upper-left reflection, a tall softer fill and a low warm return
# match the source bike’s softbox lighting without baking in a photograph.
def area(name, location, color, power, size, size_y):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.color=color
    data.shape='RECTANGLE'
    data.size=size
    data.size_y=size_y
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.location=location
    obj.rotation_euler=(point(180,317)-obj.location).to_track_quat('-Z','Y').to_euler()

area('Top left softbox',(-292,36,137),(1,.94,.86),720000,160,97)
area('Cool front strip',(-133,79,105),(.78,.86,1),156000,146,40)
area('Neutral bounce',(-84,-152,82),(1,.95,.89),126000,148,111)
scene=bpy.context.scene
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.17,.20,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.30

camera_data=bpy.data.cameras.new('Sprite camera')
camera_data.type='ORTHO'
camera_data.ortho_scale=640
camera_data.clip_end=1200
camera=bpy.data.objects.new('Sprite camera',camera_data)
bpy.context.collection.objects.link(camera)
camera.location=(0,0,600)
scene.camera=camera
scene.render.engine='CYCLES'
scene.cycles.samples=64
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.resolution_x=1280
scene.render.resolution_y=960
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=sys.argv[sys.argv.index('--')+1]
bpy.ops.render.render(write_still=True)
