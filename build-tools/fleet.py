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
# Extended fleet. Each fuselage is lofted in transverse sections.
# The separate trailing edges rotate about their own hinge in the simulator.
teal=mat('Ocean',(.005,.235,.29))
mint=mat('Seafoam',(.063,.94,.83))
wine=mat('Merlot',(.285,.005,.033))
coral=mat('Vermilion',(.98,.068,.017))
cloud=mat('Dove',(.28,.337,.398))
slate=mat('Flint',(.089,.12,.166))
ice=mat('Ice',(.317,.49,.695))
camo=mat('Slate Blue',(.072,.197,.366))
after=mat('Burner',(.69,.175,.057),.45)
canopy=mat('Tinted',(.069,.129,.19),.54,.12)
def outline(c,rx,rz,m,r=.022):
    x,y,z=c
    pts=[(x,y+rx*cos(i*pi/8),z+rz*sin(i*pi/8)) for i in range(16)]
    for i,a in enumerate(pts):tube(a,pts[(i+1)%16],r,m,4)
def engine(x,y,z,e,paint):
    def core(profile,mat):
        body(x,y,z,[(t*e,r*e,r*e,0) for t,r in profile],mat,28)
    core([(-2.28,.19),(-1.64,.46),(-.28,.48)],slate)
    core([(-1.77,.5),(-1.58,.59),(-.54,.69)],metal)
    core([(-1.06,.87),(-.8,.93),(.34,1.015),(1.2,.976)],paint)
    core([(1.2,.98),(1.35,.938)],metal)
    core([(1.351,.85),(1.366,.85)],dark)
    for i in range(20):
        def p(d,r):
            t=(i+d)*pi/10
            return (x+cos(t)*e*r,y+1.37*e,z+sin(t)*e*r)
        mesh([p(0,.15),p(.83,.79),p(1.59,.827),p(.25,.15)],[(0,1,2,3)],slate,False)
    core([(1.372,.192),(1.46,.163),(1.56,.038)],grey)
    core([(-1.79,.441),(-1.777,.445)],dark)
def strut(x,y,ground,r,axles=1,pair=True):
    global part
    part='Gear'
    z=r-ground
    tube((x,y,-ground*.36),(x,y,z),r*.26,metal,12)
    tube((x,y,-ground*.45),(x,y,z+.45*r),r*.32,grey,12)
    tube((x*.65,y+ground*.3,-ground*.35),(x,y,z+r*.61),r*.14,metal)
    for j in range(axles):
        b=y+(j-(axles-1)*.5)*r*2.35
        tube((x,y,z+.24*r),(x,b,z),r*.18,slate)
        for k in ([-1,1] if pair else [0]):
            a=x+k*r*.507
            tube((a-r*.308,b,z),(a+r*.308,b,z),r,dark,20)
            tube((a-r*.319,b,z),(a+r*.319,b,z),r*.57,metal,16)
            tube((a-r*.33,b,z),(a+r*.33,b,z),r*.31,slate,12)
    part='Airframe'
def hinge(s,a,b,m,kind):
    global part
    part=kind+('R' if s>0 else 'L')
    x,y,z,w=a
    X,Y,Z,W=b
    foil([(s*x,y-w,z,w,.087),(s*X,Y-W,Z,W,.049)],m)
    tube((s*x,y,z),(s*X,Y,Z),.04,slate,6)
    part='Airframe'
def widebody(i):
    B,W,R,H,ground,dress,flash=[
        (38.15,34.2,3.26,3.25,5.46,navy,gold),
        (36.35,39.9,3.57,4.29,6.4,teal,mint),
        (37.68,31.725,2.822,2.85,5.12,wine,coral)
    ][i-3]
    F=B
    # The 747 has a forward raised upper deck and a high flight deck.
    extra=1.95 if i==3 else 0
    key=[(-1,.061,.55,0),(-.959,.167,.51,0),(-.862,.459,.37,0),(-.746,.81,.15,0),(-.658,.981,.017,0),(-.608,1,0,0),(.18,1,0,0),(.25,1,0,.33),(.33,1,0,.89),(.405,1,0,1),(.72,1,0,1),(.788,.99,-.007,1),(.842,.935,-.067,.97),(.874,.85,-.094,.77),(.896,.79,-.139,.38),(.924,.67,-.18,.06),(.953,.519,-.213,0),(.984,.308,-.238,0),(1,.042,-.245,0)]
    sections=[(B*y,R*r,H*r+extra*d/2,H*z+extra*d/2) for y,r,z,d in key]
    body(0,0,0,sections,white,56)
    def radius(y,z):
        for a,b in zip(sections,sections[1:]):
            if a[0]<=y<=b[0]:
                t=(y-a[0])/(b[0]-a[0])
                r,h,c=[a[k]+(b[k]-a[k])*t for k in (1,2,3)]
                return (max(.02,1-((z-c)/h)**2)**.5)*r
        return .01
    fin=[(0,-B+.82,H*.76,14.3,.51),(0,-B-.38,9.3 if i==4 else 8.5,8.35,.31),(0,-B-1.42,[14.1,17.65,12.25][i-3],3.24,.15)]
    foil(fin,dress,True)
    inner=R+5.9
    startZ=-H*.52
    def wing(x):
        k=max(0,(x-inner)/(W-inner))
        return -9.73-k*9.42,startZ+(x-1.4)*.123,(17.4-min(x,inner)*.608)*(1-k)+1.85*k,max(.124,1.038-x*.025)
    def point(x):
        y,z,c,t=wing(x)
        return x,y+.02,z,.18*c
    for s in [-1,1]:
        for q in [.36,.52]:
            z=fin[2][2]*q
            mesh([(s*.348,-B-.13,z+.44),(s*.325,-B-.34,z+1.48),(s*.425,-B+7.61,z-2)],[(0,1,2)],flash,False)
        foil([(0,-B+3.4,1.95,9,.48),(s*W*.27,-B-1,2.95,4.7,.26),(s*W*.363,-B-2.22,3.13,2.53,.129)],white)
        tip=W-(2.75 if i==3 else .96)
        xs=[1.4,inner,W*.62,tip]
        rings=[]
        for x in xs:
            y,z,c,t=wing(x)
            rings.append((s*x,y,z,max(c,1.25),t))
        foil(rings,white)
        if i==3:foil([rings[-1],(s*W,rings[-1][1]-1.51,rings[-1][2]+.71,.56,.05)],white)
        else:
            foil([rings[-1],(s*W,-20.56,rings[-1][2]+2.38,.96,.08)],dress)
            if i==4:foil([rings[-1],(s*W,-20.3,rings[-1][2]-1.06,.81,.06)],dress)
        for x1,x2 in zip(xs,xs[1:]):
            y,z,c,t=wing(x1);Y,Z,C,T=wing(x2)
            tube((x1*s,y+c,z),(x2*s,Y+C,Z),.063,metal,8)
            tube((x1*s,y+c*.246,z+t*.59),(x2*s,Y+C*.246,Z+T*.59),.022,grey,6)
        for x in [inner*.81,inner*1.25,W*.507,W*.68,W*.81]:
            y,z,c,t=wing(x)
            orb((s*x,y-.46,z-.35*t),(.176,2.2,.232),grey,8)
        hinge(s,point(R+.78),point(inner-.07),grey,'FlapInner')
        hinge(s,point(inner+.03),point(W*.625),grey,'FlapOuter')
        hinge(s,point(W*.63),point(tip-.075),white,'Aileron')
        for x in [W*.317,W*.613]:
            y,z,c,t=wing(x)
            e=[1.61,1.78,1.49][i-3]
            y+=c-.13*e
            z-=1.46*e
            engine(s*x,y,z,e,dress)
            foil([(s*x,y-e*1.42,z+e*.49,e*2,.24),(s*x,y-e*2.34,z+e*1.52,e*2.18,.21)],grey,True)
        rows=[(-.645,.874,.18 if i!=4 else -.645,64)]
        if i==3:rows.append((.405,.78,3.23,16))
        if i==4:rows.append((-.598,.756,2.005,58))
        for low,high,z,n in rows:
            for j in range(n):
                y=B*(low+(high-low)*j/(n-1))
                x=s*(radius(y,z)+.011)
                if j%15==1:
                    def side(dy,dz):return (s*(radius(y+dy,z+dz)+.036),y+dy,z+dz)
                    corners=[side(.48,-1.23),side(.48,.78),side(-.48,.78),side(-.48,-1.23)]
                    for a,b in zip(corners,corners[1:]+corners[:1]):tube(a,b,.029,grey,5)
                    continue
                orb((x,y,z),(.039,.147,.206),glass,8)
        # Cockpit glazing conforms to the tapering nose.
        z=[2.92,.74,1.09][i-3]
        y=F*[.81,.842,.834][i-3]
        for j in range(3):
            y1=y+j*1.01
            def pane(dy,dz):
                v=y1+dy-.31*dz
                return (s*(radius(v,z+dz)+.047),v,z+dz)
            mesh([pane(0,-.335),pane(.94,-.32),pane(.94,.39),pane(.02,.445)],[(0,1,2,3)],glass,False)
        for k,m in enumerate([dress,flash]):
            prev=None
            for y,r,h,z in sections[1:-1]:
                a=-.796+k*.041
                pt=(s*(r*cos(a)+.008),y,z+h*sin(a))
                if prev:tube(prev,pt,.088 if k==0 else .046,m,6)
                prev=pt
        strut(s*(5.2 if i==4 else 5.0),-3.1,ground,.642,2)
        if i!=5:strut(s*1.97,-6,ground,.677,3 if i==4 else 2)
    if i==5:strut(0,-5,ground,.615,2)
    strut(0,F*.714,ground,.49)
def fighter(i):
    global part
    heavy=i==7
    W=7.65 if heavy else 4.98
    B=10.6 if heavy else 7.5
    R=1.09 if heavy else .708
    ground=2.04 if heavy else 1.82
    paint=ice if heavy else cloud
    secondary=camo if heavy else slate
    trim=white if heavy else gold
    def line(key):
        return [(y*B,r*R,h*R,z*R) for y,r,h,z in key]
    body(0,0,0,line([(-1,.11,.13,.09),(-.74,.65 if heavy else .99,.74,.02),(-.45,1.42 if heavy else 1.08,.75,0),(.03,1.19,.92,0),(.315,.89,.93,.01),(.65,.73,.756,-.046),(.764,.666,.616,-.041)]),paint,36)
    body(0,0,0,line([(.762,.668,.619,-.04),(.825,.596,.534,-.083),(.951,.245,.224,-.22),(1,.025,.02,-.26)]),white if heavy else slate,32)
    tube((0,B,-.26*R),(0,B+.51,-.26*R),.026,metal,8)
    # Streamlined canopy, rear fairing and hoop.
    orb((0,.348*B,.61*R),(.65*R,.297*B,.39*R),secondary)
    orb((0,.46*B,.82*R),(.64*R,.213*B,.772*R),canopy,26)
    for k in range(13):
        def arc(j):return (.638*R*cos(pi*j/13),.416*B,(.82+.765*sin(pi*j/13))*R)
        tube(arc(k),arc(k+1),.029,paint)
    for s in [-1,1]:
        def scale(points):return [(s*x*W,y*B,z*R,c*B,h*R) for x,y,z,c,h in points]
        foil(scale([(.075,-.488,0,1.07,.418),(.31,-.461,.04,.721,.184),(.53,-.438,.016,.478,.104),(.987,-.443,-.03,.187,.055)]),paint)
        foil(scale([(.095,-.905,.03,.515,.14),(.36,-.868,-.011,.324,.084),(.612,-.931,-.156,.136,.038)]),paint)
        foil(scale([(.102,.144,.09,.476,.152),(.291,.116,.16,.218,.092),(.47,-.021,.096,.139,.034)]),paint)
        hinge(s,(.278*W,-.45*B,0,.1*B),(.628*W,-.44*B,0,.091*B),secondary,'FlapInner')
        hinge(s,(.637*W,-.44*B,0,.09*B),(.98*W,-.443*B,-.03*R,.07*B),paint,'Aileron')
        tube((s*.986*W,-B*.486,-.02*R),(s*.986*W,-B*.23,-.02*R),.067,secondary)
        tube((s*.56*W,0,.08*R),(s*.947*W,-.251*B,.029*R),.027,metal,6)
        if heavy:
            # Twin engines, divergent fins, fairings and blue camouflage panels.
            x=1.59*s
            body(x,0,-.294,line([(-.913,.565,.569,.01),(-.638,.72,.663,0),(-.41,.781,.723,0),(.17,.648,.55,-.19),(.249,.62,.474,-.117)]),paint)
            body(x,0,-.294,line([(.245,.611,.451,-.111),(.251,.588,.424,-.117)]),dark)
            foil([(x,-9,.19,5.83,.29),(s*1.894,-9.6,3.8,2.44,.179),(s*1.973,-9.62,4.066,2.075,.122)],secondary,True)
            foil([(x,-8.84,-.56,2.951,.14),(s*1.91,-8.69,-1.34,.9,.09)],camo,True)
            foil([(s*1.94,-9.583,3.797,2.442,.196),(s*1.989,-9.655,4.14,2.1,.129)],ice,True)
            foil([(s*2.15,-3.6,.126,4,.075),(s*3.5,-4.38,.112,2.9,.05),(s*4.74,-3.74,.078,.2,.04)],camo)
            foil([(s*4.32,-1.52,.092,.5,.065),(s*5.09,-2.68,.083,1.131,.024),(s*6.92,-3.12,.038,.45,.025)],camo)
        else:
            tube((s*.48,-5.195,-.423),(s*.779,-5.92,-1.14),.12,slate,6)
        strut(s*(2.15 if heavy else 1.19),-.119*B,ground,.381 if heavy else .311,1,False)
    if not heavy:
        body(0,0,0,line([(-.78,.76,.62,-.13),(-.1,.843,.67,-.631),(.21,.843,.659,-.668),(.267,.817,.576,-.603)]),cloud)
        body(0,0,0,line([(.268,.78,.505,-.61),(.27,.747,.461,-.601)]),dark)
        foil([(0,-6.754,.31,5.48,.24),(0,-7.42,2.96,2.73,.124),(0,-7.47,3.38,2.33,.115)],slate,True)
        foil([(0,-7.386,2.82,2.916,.148),(0,-7.435,3.04,2.69,.13)],gold,True)
    strut(0,.37*B,ground,.283,1,heavy)
    for x in ([-1.59,1.59] if heavy else [0]):
        z=-.296 if heavy else -.079
        r=.606 if heavy else .516
        y=-.975*B
        body(x,y,z,[(0,.87*r,.87*r,0),(.69,1.114*r,1.114*r,0),(1.83,1.133*r,1.133*r,0)],metal,24)
        for k in range(14):
            a=2*pi*k/14
            tube((x+.86*r*sin(a),y,z+.86*r*cos(a)),(x+1.092*r*sin(a),y+.69,z+1.092*r*cos(a)),.045,slate,5)
        body(x,y,z,[(-.01,.719*r,.719*r,0),(0,.732*r,.732*r,0)],dark,20)
        body(x,y,z,[(-.02,.501*r,.501*r,0),(-.01,.514*r,.514*r,0)],after,20)

for i,name in enumerate(['A320neo','G650','Skyhawk','747-8','A380-800','A340-600','F-16C','Su-35S']):
    parts={}
    part='Airframe'
    if i>=6:fighter(i)
    elif i>=3:widebody(i)
    elif i==2:piston()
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
        o.location.x=[-39,0,39,106,190,268,320,344][i]
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Fleet.blend'),compress=True)
