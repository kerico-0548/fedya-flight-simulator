"""Run in Blender background mode. Lengths in metres, nose along +Y."""
import bpy, bmesh, math, os
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,rgb,metal=.12,rough=.32):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.metallic=metal
    m.roughness=rough
    m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(*rgb,1)
    node.inputs['Metallic'].default_value=metal
    node.inputs['Roughness'].default_value=rough
    return m
white=mat('Pearl',(.88,.9,.95))
navy=mat('Midnight',(.008,.04,.145))
blue=mat('Glacier',(.008,.6,.98))
glass=mat('Windows',(.012,.036,.063),.48,.14)
metal=mat('Aluminium',(.53,.58,.67),.65,.29)
gold=mat('Champagne',(.81,.48,.12),.5)
dark=mat('Graphite',(.016,.017,.024))
red=mat('Crimson',(.67,.018,.036))
green=mat('Port green',(.01,.97,.18))
grey=mat('Panels',(.48,.53,.62))
def mesh(v,f,m,smooth=True):
    vs,fs=parts.setdefault((part,m,smooth),([],[]))
    n=len(vs)
    vs.extend(v)
    fs.extend([[n+i for i in face] for face in f])
def shell(rings,material,smooth=True):
    N=len(rings[0]); end=N*(len(rings)-1)
    faces=[[i for i in range(N)],[end+i for i in reversed(range(N))]]
    for i in range(end):
        j=i+1 if (i+1)%N else i+1-N
        faces.append((i,j,j+N,i+N))
    mesh(sum(rings,[]),faces,material,smooth)
def body(x,y,z,sections,m,n=32):
    shell([[(x+rx*cos(i*pi*2/n),y+dy,z+cz+rz*sin(i*pi*2/n)) for i in range(n)] for dy,rx,rz,cz in sections],m)
def orb(c,r,m,n=14):
    x,y,z=c;a,b,d=r
    body(x,y,z,[(b*sin(t),a*cos(t),d*cos(t),0) for t in [(j-4)*.39 for j in range(9)]],m,n)
def tube(p,q,r,m,n=10):
    a=Vector(p);b=Vector(q);u=(b-a).orthogonal().normalized()*r;v=(b-a).normalized().cross(u)
    shell([[tuple(c+u*cos(2*pi*i/n)+v*sin(2*pi*i/n)) for i in range(n)] for c in [a,b]],m)
def foil(span,m,vertical=False):
    rings=[]
    for x,y,z,w,h in span:
        ring=[]
        for t,k in [(0,.02),(.24,.57),(.64,.98),(.89,.71),(1,0),(.9,-.47),(.59,-.57),(.23,-.27),(0,-.02)]:
            ring.append((x+(k*h if vertical else 0),y+t*w,z+(0 if vertical else k*h)))
        rings.append(ring)
    shell(rings,m,False)
def jet(kind):
    global part
    small=kind==1
    R=1.22 if small else 1.98
    F=14.9 if small else 18.8
    B=15.4 if small else 18.8
    W=15.2 if small else 17.9
    accent=gold if small else blue
    sections=[(-B,.04,.56),(-B+.65,.21,.53),(-B*.88,.37,.45),(-B*.71,.79,.18),(-B*.54,.98,.02),(-B*.47,1,0),(F*.69,1,0),(F*.77,.98,-.015),(F*.83,.91,-.085),(F*.89,.72,-.21),(F*.95,.48,-.29),(F*.986,.26,-.32),(F,.03,-.33)]
    body(0,0,0,[(y,r*R,r*R,z*R) for y,r,z in sections],white,48)
    fin=[(0,-B+.93,.69*R,B*.35,.27),(0,-B+.2,4.2 if small else 5.3,B*.224,.18),(0,-B-.38,6.1 if small else 8.45,B*.115,.105)]
    foil(fin,navy,True)
    for s in (-1,1):
        for j in [0,1]:
            z=fin[2][2]*.55+j*1.25
            x=s*(.21-j*.03)
            mesh([(x,-B+.28,z+.4),(x,-B+.4,z+1.12),(x,-B+3.45,z-.9)],[(0,1,2)],accent,False)
        z=5.91 if small else 1
        foil([(0,-B+1.5,z,4.3,.24),(s*5.7,-B-.36,z+.57,1.81,.1),(s*6.25,-B-.55,z+.68,1.35,.055)],white)
        wing=[(.52,-5.7,-.54*R,8,.49),(5,-5.53,-.44*R,5.5,.35),(W*.92,-9,.5,2,.13),(W-.8,-9.6,.79,1.6,.088)]
        foil([(s*x,y,z,c,t) for x,y,z,c,t in wing],white)
        foil([(s*(W-.8),-9.6,.79,1.6,.09),(s*(W-.42),-9.9,1.1,1.38,.066),(s*W,-10.65,2.95,.58,.038)],navy)
        tube((s*5,-.05,-.44*R),(s*(W-.8),-8.03,.79),.048,metal)
        for q in [.26,.54,.79]:
            x=5+q*(W-5.8)
            y=-5.53-3.85*q
            z=-.44*R+q*(.79+.44*R)
            orb((s*x,y+.53,z-.12),(.115,1.15,.16),grey)
        tube((s*4.8,-4.75,-.44*R+.18),(s*(W-1.6),-8.95,.8),.025,grey)
        orb((s*(W-.65),-8,.85),(.115,.17,.1),green if s>0 else red)
        x=s*(R+.7) if small else s*5.92
        y=-8.55 if small else .7
        z=.57 if small else -2.01
        E=.94 if small else 1.39
        if small: tube((s*.44,y,0),(x,y,z),.38,grey)
        else: foil([(x,-2.62,-2.16,4.2,.23),(x,-3.04,-.6,3,.13)],grey,True)
        def pod(a,b,r1,r2,m):
            body(x,y,z,[(a*E,r1*E,r1*E,0),(b*E,r2*E,r2*E,0)],m)
        pod(-2.2,-1,.34,.65,dark)
        pod(-1.72,-.81,.68,.77,metal)
        pod(-1.2,.12,.87,1.03,white if small else navy)
        pod(.115,1.18,1.03,.98,white if small else navy)
        pod(1.17,1.32,.985,.945,metal)
        pod(1.32,1.325,.875,.875,dark)
        pod(1.33,1.55,.18,.04,metal)
        for i in range(8 if small else 32):
            cy=(i-3.5)*1.74 if small else (i-15.5)*.62+1.08
            orb((s*R*.984,cy,.16*R),(.042,.368 if small else .137,.323 if small else .211),glass,10)
        for i,y in enumerate([F*.813,F*.857,F*.898]):
            orb((s*R*[.757,.56,.27][i],y,[.363,.352,.33][i]*R),(.16*R,.03*F,.185*R),glass)
        for k,m in enumerate([accent,navy]):
            prev=None
            for y,r,cz in sections[1:-1]:
                p=(s*r*R*.814,y,(cz-r*.58)*R-.078*k)
                if prev:tube(prev,p,.053+k*.023,m)
                prev=p
    part='Gear'
    clearance=2.61 if small else 3.8
    for x,y in [(-3.2,-2.4),(3.2,-2.4),(0,F*.682)]:
        r=(.41 if small else .57) if x else .36
        z=r-clearance
        tube((x,y,-.6),(x,y,z),.133,metal)
        tube((x*.65,y+1,-.72),(x,y,z+.25),.075,metal)
        for d in (-1,1):
            c=x+d*r*.417
            tube((c-r*.31,y,z),(c+r*.31,y,z),r,dark,22)
            tube((c-r*.327,y,z),(c+r*.327,y,z),r*.5,metal,18)
def piston():
    global part
    body(0,0,0,[(-5.84,.12,.11,.14),(-4.3,.22,.21,.09),(-1.6,.56,.54,.03),(-.78,.682,.67,.056),(.64,.682,.7,.06),(1.2,.57,.45,-.08),(2.15,.48,.37,-.06),(2.32,.29,.26,-.06)],white)
    foil([(0,-5.75,.09,2.04,.074),(0,-6,1.83,.56,.043)],red,True)
    body(0,0,0,[(1.18,.567,.26,.13),(2.16,.47,.23,.06),(2.33,.32,.195,.02)],red)
    body(0,0,0,[(2.34,.235,.235,-.05),(2.7,.015,.015,-.05)],metal)
    for s in (-1,1):
        for y in [-.58,.27]:orb((s*.59,y,.275),(.085,.42,.31),glass)
        orb((s*.234,.904,.325),(.303,.305,.263),glass)
        tube((s*.685,.94,-.095),(s*.655,-1.06,-.12),.055,red)
        tube((s*.655,-1.06,-.12),(s*.13,-5.85,.141),.043,red)
        foil([(0,-.83,.72,1.62,.12),(s*3,-.84,.8,1.65,.092),(s*5.37,-.61,.948,1.1,.053)],white)
        foil([(s*5.36,-.61,.948,1.1,.053),(s*5.55,-.56,.95,.98,.036)],red)
        foil([(0,-5.64,.15,1.34,.074),(s*2.08,-5.7,.19,.78,.044)],white)
        tube((s*.53,.42,-.45),(s*3.16,.216,.79),.047,white)
    part='Gear'
    for x,y in [(-1.2,-.4),(1.2,-.4),(0,1.72)]:
        tube((x*.34,y,-.27),(x,y,-1.12),.055,grey)
        orb((x,y,-1.04),(.157,.36,.15),white)
        tube((x-.11,y,-1.165),(x+.11,y,-1.165),.205,dark,18)
    part='Prop'
    for s in (-1,1):
        orb((0,2.378,s*.56),(.078,.038,.548),dark)
        orb((0,2.378,s*1.04),(.065,.039,.08),white)
for i,name in enumerate(['A320neo','G650','Skyhawk']):
    parts={}
    part='Airframe'
    if i==2:piston()
    else:jet(i)
    objs=[]
    coll=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    for (p,m,smooth),(v,f) in parts.items():
        data=bpy.data.meshes.new(p+m.name)
        data.from_pydata(v,[],f)
        bm=bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        data.materials.append(m)
        if smooth:
            for poly in data.polygons:poly.use_smooth=True
        ob=bpy.data.objects.new(p+'_'+m.name,data)
        coll.objects.link(ob)
        objs.append(ob)
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/'public/model'/f'{i}.glb'),export_format='GLB',use_selection=True,export_yup=True)
    for o in objs:
        o.select_set(False)
        o.location.x=(i-1)*39
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Fleet.blend'),compress=True)
