"""Fleet instrument panels. Blender 5.x, metres, looking down +Y."""
import bpy, bmesh, math, gzip
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
out=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(key,hexcolor,metal=.08,rough=.48):
    m=bpy.data.materials.new(key)
    bs=m.node_tree.nodes.get('Principled BSDF')
    c=[(int(hexcolor[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1]
    m.diffuse_color=c
    for name,value in [('Base Color',c),('Metallic',metal),('Roughness',rough)]:
        bs.inputs[name].default_value=value
    return m
rim=material('Rubber','14191e')
shadow=material('Inlay','070b0e')
alloy=material('Brushed alloy','99a3ae',.52)
ivory=material('Ivory','ddddcc')
red=material('Guard','b12f22')
grey=material('Anthracite','31373d')
rubber=material('Leather','1a1e22')
brass=material('Bronze','987043',.42)
blue=material('Cap','556c7e')
frame=material('Trim','77828b',.15)
groups=[]
current='Shell'
def put(verts,faces,m,bevel=0,round_sides=False):
    key=(current,m,bevel,round_sides)
    v,f=parts.setdefault(key,([],[]))
    n=len(v)
    v.extend(verts);f.extend([[i+n for i in tri] for tri in faces])
def rings(v1,v2,m,b=0,smooth=False):
    n=len(v1)
    put(v1+v2,[list(range(n)),list(reversed(range(n,n*2)))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m,b,smooth)
def panel(p,q,w,d,m,t=.008):
    x,y,z=p;X,Y,Z=q
    A=math.atan2(Y-y,X-x)
    a=sin(A)*w*.5;b=cos(A)*w*.5
    def row(u,v,l):return [(u+a,l-d*.5,v-b),(u-a,l-d*.5,v+b),(u-a,l+d*.5,v+b),(u+a,l+d*.5,v-b)]
    rings(row(x,y,z),row(X,Y,Z),m,t)
def box(x,y,z,w,h,d,m,t=.005):
    panel((x-w/2,y,z),(x+w/2,y,z),h,d,m,min(t,w*.23,h*.23,d*.23))
def dial(x,y,z,r,d,m,n=24,b=.002):
    def row(l):return [(x+cos(i*2*pi/n)*r,l,y+sin(i*2*pi/n)*r) for i in range(n)]
    rings(row(z-d/2),row(z+d/2),m,b,True)
def screw(x,y,z):
    dial(x,y,z,.009,.006,alloy,8,.0006)
    panel((x-.005,y-.003,z-.003),(x+.005,y+.003,z-.003),.0025,.001,shadow,0)
def inset(x,y,w,h):
    box(x,y,2.046,w+.08,h+.088,.098,rim,.018)
    box(x,y,2.005,w+.034,h+.034,.047,grey,.009)
    box(x,y,1.99,w+.013,h+.01,.034,shadow,.006)
    for s in [-1,1]:
        for v in [-1,1]:screw(x+s*(w/2+.018),y+v*(h/2+.019),1.979)
def knob(x,y,z,r=.041,base=alloy):
    dial(x,y,z+.024,r*1.35,.028,shadow,28)
    dial(x,y,z,r*1.12,.04,rim,28)
    dial(x,y,z-.037,r,.067,base,24,.005)
    for i in range(12):
        t=i*pi/6
        dial(x+cos(t)*r,y+sin(t)*r,z-.035,.0035,.05,grey,5,0)
    dial(x,y,z-.072,r*.78,.009,base)
    box(x,y+.42*r,z-.077,.006,r*.68,.003,shadow,0)
def make(kind,name):
    global current,parts,base
    current='Shell';parts={}
    base=material('Panel '+name,['4e6072','303337','8a8374','72594c','435362','53667b','23292f','3c6068'][kind])
    trim=[frame,brass,ivory,brass,frame,frame,alloy,ivory][kind]
    # Dash, lower consoles and non-reflective padded glare shield
    box(0,-1.535,2.29,7,3.04,.39,base,.027)
    box(0,-1.51,2.06,5.9,1.10,.28,grey,.03)
    box(0,-.52,2.106,2.66,.934,.085,base,.02)
    box(0,.01,2.45,5.5,.095,.99,rubber,.03)
    box(0,.043,2.23,2.81,.061,.55,rim,.021)
    box(0,-.016,1.953,2.75,.066,.059,rubber,.018)
    for s in [-1,1]:
        box(s*1.75,-.53,2.113,.825,1,.153,base,.024)
        box(s*1.61,-.565,2.028,.45,.68,.06,grey,.014)
        for k in range(4):
            for j in range(4):
                x=s*(1.46+k*.1);y=-.61-j*.066
                box(x,y,1.96,.084,.052,.09,rim,.007)
                box(x,y+.009,1.91,.052,.006,.003,ivory if (j+k)%4 else red,0)
        for k in range(2):
            knob(s*(1.49+k*.22),-.472,1.962,.055,trim)
        for i in range(9):box(s*1.59,-.267-.012*i,1.983,.31,.007,.021,rim,.001)
        box(s*1.68,-.10,2.056,.56,.14,.12,rim,.014)
        for i in range(15):box(s*(1.45+i*.033),-.10,1.984,.011,.11,.02,grey,.004)
        # Raked pillars, window seals and defrost vents
        top=1.77 if kind==2 else 1.65
        panel((s*1.805,-.1,2.58),(s*top,1.77,1.78),.2,.26,base,.032)
        panel((s*1.702,-.1,2.53),(s*(top-.114),1.77,1.75),.057,.115,rim,.014)
        panel((s*1.738,-.1,2.475),(s*(top-.081),1.7,1.67),.012,.045,trim,.004)
        for i in range(14):box(s*(1.47+.053*i),.065,2.58,.021,.017,.24,shadow,.002)
        for y in [-.94,-.194,-.045]:screw(s*1.287,y,2.039)
        box(s*.73,-1.28,1.934,.84,.44,.17,base,.019)
        for i in range(5):knob(s*(.47+i*.135),-1.19,1.81,.039,red if (s==1 and i==4) else grey)
        for i in range(8):box(s*(.456+i*.089),-1.393,1.8,.062,.105,.108,rim,.008)
    if kind!=2:
        if kind>=6:
            # One-piece fighter canopy arch and frame of the combiner glass
            for j in range(28):
                def bow(k):return (1.69*cos(k*pi/28),.035+1.452*sin(k*pi/28),2.71-.189*sin(k*pi/28))
                panel(bow(j),bow(j+1),.093,.165,rim,.011)
                if j%2==0:
                    x,y,z=bow(j);screw(x,y,z-.087)
            for s in [-1,1]:
                panel((s*.48,.019,2.426),(s*.395,.546,2.584),.027,.058,rim,.003)
                panel((s*.341,.05,2.26),(s*.489,.341,2.48),.035,.051,grey,.006)
                for k in range(6):box(s*(1.412+k*.059),.044,2.175,.039,.037,.122,brass if k%2 else grey,.005)
        else:
            # Windscreen centre post is to the right of the pilot.
            r=.87 if kind==3 else 1.105 if kind==4 else 1.13
            panel((r,.052,2.77),(1.485,2.04,1.94),.148 if kind==3 else .106,.108,rim,.014)
            panel((r+.01,.055,2.72),(1.5,2.04,1.88),.062,.085,base,.012)
            panel((r+.04,.094,2.69),(.31,.15,2.71),.013,.018,rim,.003)
            panel((.06,.116,2.7),(.93,.15,2.702),.018,.016,shadow,.003)
        inset(-.771,-.557,.666,.616)
        inset(.0,-.557,.666,.616)
        inset(.771,-.557,.666,.616)
        for s in [-1,1]:
            for y in [-.40,-.64]:
                knob(s*1.211,y,1.994,.043,trim)
            for i in range(3):dial(s*1.205,-.773-i*.043,2,.014,.028,ivory,12)
        for k in range(3):
            for i in range(7):
                box((k-1)*.771+(i-3)*.082,-.92,1.994,.069,.037,.077,rim,.005)
    else:
        for i in range(3):
            for j in range(2):
                x=-.929+i*.421;y=-.4-j*.378
                box(x,y,2.054,.397,.376,.074,base,.01)
                dial(x,y,2.023,.187,.055,rim,48,.007)
                dial(x,y,1.998,.176,.045,alloy,48,.003)
                dial(x,y,1.981,.17,.037,shadow,48,.004)
                for s in [-1,1]:
                    for k in [-1,1]:screw(x+.155*s,y+.145*k,2.006)
        inset(.478,-.56,.596,.587)
        for j in range(2):
            dial(1.026,-.398-j*.377,2.013,.162,.065,rim,48,.008)
            dial(1.026,-.398-j*.377,1.98,.148,.037,shadow,48,.004)
    # FCU / autopilot head, separate keys and rotary encoders
    box(0,-.118,2.005,2.56,.187,.13,base,.016)
    for i in range(9):
        x=(i-4)*.274
        box(x,-.119,1.932,.258,.141,.04,grey,.007)
        if i in (1,3,5):
            box(x-.044,-.117,1.906,.153,.102,.017,shadow,.005)
            knob(x+.078,-.118,1.883,.039,ivory if kind!=1 else alloy)
        else:
            box(x,-.12,1.909,.226,.122,.043,shadow,.009)
            box(x,-.12,1.889,.209,.113,.034,rim,.008)
    for x in [-1.254,1.254]:
        for y in [-.067,-.17]:screw(x,y,1.94)
    # Lower centre pedestal and thrust levers
    box(0,-1.52,1.95,.62,1.12,.27,rim,.03)
    n=4 if 3<=kind<=5 else 1 if kind in (6,2) else 2
    for j in range(n):
        s=-1 if j<n/2 else 1
        x=(j-(n-1)*.5)*(.129 if n==4 else .166)
        box(x,-1.278,1.818,.113,.478,.093,shadow,.011)
        for i in range(11):box(x+.064,-1.089-i*.038,1.771,.04 if i%5==0 else .024,.006,.007,ivory,0)
        current='Throttle'
        box(x,-1.29,1.689,.027,.063,.21,alloy,.01)
        box(x,-1.295,1.56,.117,.077,.124,rim,.018)
        current='Shell'
    if kind in (1,2,3):
        current='Yoke'
        # Pivot at the origin, positioned in the runtime and saved scene
        box(0,0,0,.26,.09,.13,rubber,.023)
        box(0,.005,-.065,.134,.043,.012,trim,.003)
        for s in [-1,1]:
            panel((s*.074,-.005,0),(s*.232,.032,0),.059,.063,grey,.02)
            panel((s*.233,.02,0),(s*.241,.175,-.027),.064,.076,rubber,.019)
            box(s*.22,.15,-.037,.053,.07,.07,red if s<0 else rim,.009)
    coll=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    bymat={}
    for (part,m,b,sm),(v,f) in parts.items():
        data=bpy.data.meshes.new(m.name);data.from_pydata(v,[],f)
        bm=bmesh.new();bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        if b:
            bmesh.ops.bevel(bm,geom=list(bm.edges),offset=b,segments=2,affect='EDGES',clamp_overlap=True)
        for face in bm.faces:
            face.smooth=sm and len(face.verts)==4
        bm.to_mesh(data);bm.free()
        target=bymat.setdefault((part,m),bmesh.new())
        target.from_mesh(data);bpy.data.meshes.remove(data)
    for (part,m),bm in bymat.items():
        data=bpy.data.meshes.new(part+' '+m.name);bm.to_mesh(data);bm.free()
        data.materials.append(m)
        obj=bpy.data.objects.new(part+'_'+m.name,data)
        coll.objects.link(obj)
        if part=='Yoke':obj.location=(-.525,1.33,-.831)
        obj.select_set(True)
    source=out/'.cache'/f'deck{kind}.glb'
    source.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(source),export_format='GLB',use_selection=True,export_yup=True)
    (out/'public/model'/f'deck{kind}.bin').write_bytes(gzip.compress(source.read_bytes(),mtime=0))
    for ob in coll.objects:
        ob.select_set(False);ob.location.x+=(kind-1)*7.5
for i,name in enumerate(['A320neo','G650','C172','B748','A388','A346','F16C','Su35']):make(i,name)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Cockpits.blend'),compress=True)
