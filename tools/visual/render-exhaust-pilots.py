"""Build original PBR pilot exhausts. Run with Blender, not system Python.

blender -b -t 4 -P tools/visual/render-exhaust-pilots.py -- mt25 /tmp/mt25.png /tmp/mt25.blend
All geometry is in sprite coordinates; lengths are visual estimates.
"""
import math
import runpy
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

kit = runpy.run_path(str(Path(__file__).with_name('render-r25-reference.py')))
point,material,basis,tube,pipe,area,render,mesh = (kit[k] for k in
    ('point','material','basis','tube','pipe','area','render','make_mesh'))
steel, rim, heat, carbon, inside = (kit[k] for k in ('steel','rim','heat','carbon','inside'))
titanium,_ = material('Satin titanium',(.35,.36,.38),.84,.34)
ceramic,coat = material('White ceramic over steel',(.79,.76,.68),.03,.31)
coat.inputs['Coat Weight'].default_value=.28
black,_ = material('CNC black cap',(.023,.026,.030),.46,.31)
red,_ = material('Painted red insignia',(.64,.035,.022),.06,.41)
label_gold,_ = material('Gold lettering',(.72,.57,.25),.04,.47)
label_dark,_ = material('Dark etched lettering',(.025,.026,.029),.15,.54)
label_light,_ = material('Light lettering',(.61,.59,.56),.04,.49)

# Each profile is traced from its product family and a separate mounted pose.
# station,radius across,depth radius. The fit depths project the outlet face
# and link differently for each camera angle.
profiles = {
    'mt25': dict(rear=(144,309,23),nose=(215,346,-12),
                 case=[(14,13.8,10.7),(23,13,10),(52,10,8.7),(77,8.5,7.7),(80,7.5,7)],
                 end=[(0,9,7.3),(4,12.5,9.4),(12,13.8,10.7),(14,13.8,10.7)],
                 material=titanium, cap=black, sides=10, mark='GPR', mark_width=15, band=49, lug=(212,325,-4),
                 link=[(223,355,-15),(243,360,-21),(261,362,-24),(278,362,-25)]),
    'ktm': dict(rear=(151,317,23),nose=(193,352,-11),
                case=[(10,10.8,9.6),(13,10,9),(32,8.1,7.8),(45,6.3,6.3),(49,5.8,5.8)],
                end=[(0,10.4,9.5),(2,11.4,10.1),(8,11,9.8),(10,10.8,9.6)],
                material=titanium, cap=carbon, sides=48, mark='SC', mark_width=13, band=None, lug=(218,321,-8),
                link=[(205,362,-16),(221,372,-20),(241,377,-23),(256,378,-25)]),
    'z900': dict(rear=(135,280,24),nose=(191,326,-15),
                 case=[(13,14,11.6),(18,14,11.5),(46,10.8,9.2),(63,8.3,7.7)],
                 end=[(0,9.8,8),(4,12.5,10),(10,14,11.1),(13,14,11.6)],
                 material=titanium, cap=carbon, sides=8, mark='AKRAPOVIČ', mark_width=20, band=None, lug=(198,302,-5),
                 link=[(201,340,-17),(216,351,-22),(238,358,-24),(262,361,-25)]),
    'cbr11': dict(rear=(97,275,25),nose=(181,318,-16),
                  case=[(11,10.5,10.5),(17,10.7,10.7),(76,10.7,10.7),(85,9.8,9.8),(94,6.4,6.4)],
                  end=[(0,7,7),(4,8.5,8.5),(10,10.5,10.5),(11,10.5,10.5)],
                  material=steel, cap=steel, sides=48, mark='GPR', mark_width=15, band=50, lug=(139,267,-7),
                  link=[(192,334,-18),(201,344,-22),(220,351,-25),(234,357,-26)]),
    'cbr14': dict(rear=(87,275,26),nose=(151,327,-17),
                  case=[(11,10.3,10.3),(16,10.6,10.6),(69,10.6,10.6),(76,9.5,9.5),(84,6.1,6.1)],
                  end=[(0,6.8,6.8),(4,8.7,8.7),(10,10.3,10.3),(11,10.3,10.3)],
                  material=steel, cap=steel, sides=48, mark='GPR', mark_width=15, band=43, lug=(146,273,-8),
                  link=[(163,340,-19),(178,347,-22),(196,352,-25),(213,356,-25)]),
    'rks': dict(rear=(177,329,21),nose=(224,350,-12),
                case=[(11,10.4,8),(16,10.6,8.1),(46,9.2,7.6),(53,7.8,6.8),(57,6,6)],
                end=[(0,6.6,5.8),(4,8.5,7.2),(9,10.4,8),(11,10.4,8)],
                material=ceramic, cap=black, sides=48, mark='GPR', mark_width=14, band=39, lug=(234,337,-5),
                link=[(233,354,-15),(257,361,-23),(287,364,-28),(316,363,-34),(348,346,-39),(378,319,-42)]),
}

def sphere(name,center,radius,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=radius,location=center)
    obj=bpy.context.object
    obj.name=name
    obj.data.materials.append(mat)

def build(profile):
    rear=point(*profile['rear'])
    axis=(point(*profile['nose'])-rear).normalized()
    across,face=basis(axis)
    station=lambda x:rear+axis*x

    def sleeve(name, shape, mat, sides=None, squash=1):
        return tube(name,[station(t) for t,_,_ in shape],[(a,b) for _,a,b in shape],
                    mat,sides=sides or profile['sides'],squareness=squash,fixed_direction=axis)

    shell=profile['case']
    cap=profile['end']
    sleeve('Product sleeve',shell,profile['material'],squash=.90)
    sleeve('Separate outlet cap',cap,profile['cap'],squash=.9)
    radius=cap[0][1]*.77
    sleeve('Machined annular lip',[(-1.6,radius*.7,radius*.7),(-1.9,radius*.92,radius*.92),
           (-1.5,radius,radius),(.7,radius,radius),(2,radius*.86,radius*.86)],rim,48)
    sleeve('Bore inner wall',[(-1.6,radius*.69,radius*.69),(1,radius*.67,radius*.67),(8,radius*.58,radius*.58)],inside,48)
    sphere('Recessed baffle',station(6),radius*.60,inside)

    # Rivet straps meet the sleeve contours. The bracket sits behind the can.
    for t,a,b in [shell[0],shell[-2]]:
        sleeve('Pressed end band',[(t-1.2,a,b),(t-.4,a+.48,b+.48),
              (t+.8,a+.48,b+.48),(t+1.25,a,b)],steel)
        for angle in (.64,1.46,2.20):
            sphere('Band rivet',station(t)+across*(math.cos(angle)*a)+face*(math.sin(angle)*b),.80,rim)
    if profile['band']:
        t=profile['band']
        a,b=min(shell,key=lambda row:abs(t-row[0]))[1:]
        sleeve('Rubber-lined hanger strap',[(t-1.5,a,b),(t-1.4,a+.65,b+.65),
               (t+1.1,a+.65,b+.65),(t+1.4,a,b)],black)
    lug=point(*profile['lug'])
    bracket=station((profile['band'] or shell[-2][0]))+across*5-face*2
    pipe('Welded hanger',[bracket,(bracket+lug)*.5,lug],1.55,steel)
    sphere('Hanger fastener',lug+face*.61,1.25,rim)

    end=shell[-1][0]
    route=[station(end-1),*[point(*p) for p in profile['link']]]
    pipe('Formed stainless link',route,4.85,steel)
    for t in (end+.6,end+2.0):
        sleeve('Heat-tinted weld',[(t-.32,5.05,5.05),(t,5.35,5.35),(t+.38,5.05,5.05)],heat,48)
    for side in (-1,1):
        origin=station(end-1)+across*(side*5.45)+face*2.2
        coils=[origin+axis*(i*.26)+face*(.70*math.sin(i*.65))+across*(.70*math.cos(i*.65)) for i in range(32)]
        tube('Tension spring',coils,[(.32,.32)]*len(coils),rim,8)

    # Draw a small product marking into geometry. No pixels from reference
    # photography enter the model or the release package.
    t=shell[0][0]+3
    depth=shell[1][2]+.64
    width=profile['mark_width']
    if profile['mark']!='SC' and profile['material']!=ceramic:
        corners=[station(t+x)+across*y+face*depth for x,y in [(0,-4),(width,-4),(width,4),(0,4)]]
        mesh('Product badge plate',corners,[(0,1,2,3)],black,False)
        icon=[station(t+x)+across*y+face*(depth+.08) for x,y in [(1,0),(4,3),(8,2.1),(6,.2),(3,-.7)]]
        mesh('Red badge mark',icon,[(0,1,2,3,4)],red,False)
    text=bpy.data.curves.new('Product lettering','FONT')
    text.body=profile['mark']
    text.size=3 if profile['mark']!='AKRAPOVIČ' else 2.25
    text.space_character=.86
    text.materials.append(label_dark if profile['mark']=='SC' or profile['material']==ceramic
                          else label_gold if profile['mark']=='AKRAPOVIČ' else label_light)
    glyph=bpy.data.objects.new('Product marking',text)
    bpy.context.collection.objects.link(glyph)
    glyph.rotation_euler=Matrix((axis,across,face)).transposed().to_euler()
    glyph.location=station(t+1)-across*3.0+face*(depth+.12)

def lights(target):
    focus=point(*target)
    area('Broad upper left',focus+Vector((-95,113,135)),(1,.94,.87),680000,151,107,target)
    area('White reflection card',focus+Vector((95,48,112)),(.92,.96,1),240000,140,48,target)
    area('Low neutral bounce',focus+Vector((95,-71,74)),(1,.96,.89),135000,142,64,target)

args=sys.argv[sys.argv.index('--')+1:]
key=args[0]
if key=='r25':
    kit['build_r25'](pilot=True)
    area('Soft brushed-metal reflection',point(123,236,92),(.89,.95,1),67000,104,27,(140,315))
    # Model the two-to-one transition concealed by the lower fairing.
    for x,y,z in [(373,327,-34),(381,343,-30)]:
        pipe('Primary extension behind fairing',
             [point(x,y,z),point(354,355,-35),point(331,360,-35),point(311,362,-34)],3.5,steel)
else:
    profile=profiles[key]
    build(profile)
    lights(profile['rear'][:2])
render(args[1])
if len(args)>2:
    bpy.context.scene.render.filepath='//'+key+'-render.png'
    bpy.ops.wm.save_as_mainfile(filepath=args[2])
