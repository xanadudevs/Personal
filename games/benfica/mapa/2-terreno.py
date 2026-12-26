import pyarrow.parquet as pq,shapely,shapely.wkb as W,numpy as np,pickle,math,json,gzip,collections as C,struct,sys,random
from shapely.geometry import *; from shapely.ops import unary_union
from shapely.strtree import STRtree; import mapbox_earcut as ec
from multiprocessing import Pool; from PIL import Image,ImageDraw,ImageFilter
from scipy.spatial import cKDTree
exec(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'comum.py')).read())
D=pickle.load(open('geo/p1.pkl','rb'));L=D['lines'];T=D['T'];rng=random.Random(7);nr=np.random.default_rng(7)
road=[l for l in L if l['c']!='rail'];rail=[l for l in L if l['c']=='rail']
def runs(m):
    o=[];i=0
    while i<len(m):
        if m[i]:
            j=i
            while j+1<len(m) and m[j+1]:j+=1
            o.append((i,j));i=j+1
        else:i+=1
    return o
def pieces(l,deck):
    # segment-wise: a segment is deck if both ends deck
    d=l['deck'];sg=d[1:]&d[:-1]
    if not deck:sg=~sg
    return [(a,b+1) for a,b in runs(sg)]
U=lambda g:shapely.union_all(g) if len(g) else Polygon()
asp=[];side=[];cal=[];dirt=[]
for l in road:
    for a,b in pieces(l,False):
        g=LineString(l['P'][a:b+1]);c=l['c'];hw=l['hw']
        if c=='track':dirt.append(g.buffer(hw,quad_segs=3));continue
        (cal if c=='pedestrian' else asp).append(g.buffer(hw,quad_segs=5))
        if c not in('trunk','pedestrian') and not(c=='primary' and l['link']):
            side.append(g.buffer(hw+(1.3 if c=='service' else 2.4),quad_segs=5))
A=U(asp)
A=A.buffer(3.2,quad_segs=5).buffer(-3.2,quad_segs=5) # rounded corners
B=[(b,proj(W.loads(b['geometry'])).simplify(.12)) for b in rd('building')]
B=[(b,g) for b,g in B if g.geom_type=='Polygon' and g.area>6 and world.contains(g.centroid)]
Broof=[b['class']=='roof' for b,_ in B]
BU=U([g for (b,g),r in zip(B,Broof) if not r])
decklines=[(l,a,b) for l in L for a,b in pieces(l,True)]
DU=U([LineString(l['P'][a:b+1]).buffer(l['hw']+.8) for l,a,b in decklines])
A=A.difference(BU.buffer(.4))
A=U([g for g in getattr(A,'geoms',[A]) if g.area>25])
# drop buildings sitting on asphalt/deck mostly
inf=rd('infrastructure');lu=rd('land_use');ld=rd('land')
G_=lambda x:proj(W.loads(x['geometry']))
polys=lambda s,f:[g for g in (G_(x) for x in s if f(x)) if g.geom_type in('Polygon','MultiPolygon')]
park=U(polys(inf,lambda x:x['class'] in('parking','parking_space') and (x['level'] or 0)>=0)).difference(BU).difference(A)
grass=U(polys(lu,lambda x:x['class'] in('grass','park','garden','village_green','meadow','dog_park','recreation_ground','greenfield'))+polys(ld,lambda x:x['subtype'] in('grass',)))
wood=U(polys(ld,lambda x:x['subtype'] in('forest','shrub')));farm=U(polys(lu,lambda x:x['class'] in('farmland','allotments','orchard','construction')))
pitch=U(polys(lu,lambda x:x['class'] in('pitch',)));plaza=U(polys(lu,lambda x:x['class'] in('pedestrian','plaza'))+cal)
play=U(polys(lu,lambda x:x['class'] in('playground','track')))
water=U(polys(rd('water'),lambda x:x['class'] in('swimming_pool','pond','water','reflecting_pool','basin') ))
foot=[]
for x in rd('segment'):
    if x['class'] in('footway','path','cycleway','steps') and not(x['road_flags'] and any(k in str(x['road_flags']) for k in('tunnel','bridge','indoor'))):
        g=G_(x)
        foot.append(g.buffer(1.0 if x['class']!='cycleway' else 1.2,quad_segs=2))
foot=U(foot);side=U(side)
ball=U([LineString(l['P'][a:b+1]).buffer(2.4) for l in rail for a,b in pieces(l,False)])
trk=U([LineString(l['P']).buffer(l['hw']+7) for l in road if l['c']=='trunk' or l['c']=='primary' and l['link']])
order=[(0,A),(4,park),(7,ball),(8,water),(1,plaza),(5,pitch),(10,play),(1,side),(1,foot),(3,U(dirt)),(9,wood),(2,grass),(3,farm),(2,trk)]
done=Polygon();layers=[]
for m,g in order:
    g=g.intersection(world).difference(done).simplify(.06)
    g=U([q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>.6])
    layers.append((m,g));done=done.union(g)
# hidden trees region = default 6 near buildings; default elsewhere far from buildings -> grass
rest=world.difference(done);urb=BU.buffer(14).buffer(-4)
g6=rest.intersection(urb);layers.append((6,g6));layers.append((2,rest.difference(urb)))
print('layers',[(m,round(g.area)) for m,g in layers],flush=True)
CH=220;cx,cz=2*HX//CH,math.ceil(2*HZ/CH)
Lp=[];Lm=[]
for m,g in layers:
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='Polygon' and q.area>.02:Lp.append(q);Lm.append(m)
# split large polygons by chunk first
def chunk(ij):
    i,j=ij;x0=-HX+i*CH;z0=-HZ+j*CH;bx=box(x0,z0,x0+CH,z0+CH);V={};VX=[];VM=[];I=[]
    def vid(x,z,m):
        k=(int(round((x-x0)*250)),int(round((z-z0)*250)),m)
        if k not in V:V[k]=len(VX);VX.append(k[:2]);VM.append(m)
        return V[k]
    q=[(Lp[n],Lm[n]) for n in tr.query(bx,predicate='intersects')]
    q=[(shapely.intersection(p,bx),m) for p,m in q];q=[(r,m) for p,m in q for r in getattr(p,'geoms',[p]) if r.geom_type=='Polygon']
    tris=[]
    for a in range(CH//G):
        for b in range(CH//G):
            X0=x0+a*G;Z0=z0+b*G
            if Z0>=HZ:continue
            tris+=[Polygon([(X0,Z0),(X0+G,Z0),(X0,Z0+G)]),Polygon([(X0+G,Z0+G),(X0,Z0+G),(X0+G,Z0)])]
    tris=np.array(tris)
    for p,m in q:
        shapely.prepare(p);t=tris[shapely.intersects(p,tris)]
        full=shapely.contains_properly(p,t)|shapely.covers(p,t)
        for r in t[full]:
            c=r.exterior.coords;I+=[vid(*c[0],m),vid(*c[2],m),vid(*c[1],m)]
        R=shapely.intersection(p,t[~full])
        for r in R:
            for s in getattr(r,'geoms',[r]):
                if s.geom_type!='Polygon' or s.area<.004:continue
                rs=[np.array(s.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in s.interiors]
                vv=np.concatenate(rs);tt=ec.triangulate_float64(vv,np.cumsum([len(h) for h in rs]).astype(np.uint32)).reshape(-1,3)
                for a,b,c in tt:
                    A_,B_,C_=vv[a],vv[b],vv[c];cr=(B_[0]-A_[0])*(C_[1]-A_[1])-(B_[1]-A_[1])*(C_[0]-A_[0])
                    w=[vid(*A_,m),vid(*B_,m),vid(*C_,m)]
                    if len(set(w))<3:continue
                    I+= [w[0],w[2],w[1]] if cr>0 else w
    return i,j,np.array(VX,np.uint16).reshape(-1,2),np.array(VM,np.uint8),np.array(I,np.uint32)
tr=STRtree(Lp)
if __name__=='__main__':
    with Pool(4) as p:CK=p.map(chunk,[(i,j) for j in range(cz) for i in range(cx)],chunksize=4)
    print('verts',sum(len(c[2]) for c in CK),'tris',sum(len(c[4]) for c in CK)//3,'max',max(len(c[2]) for c in CK),flush=True)
    pickle.dump(dict(CK=CK,A=A,park=park,BU=BU,B=B,Broof=Broof,layers=layers,DU=DU,wood=wood,grass=grass,plaza=plaza,foot=foot,side=side,pitch=pitch,ball=ball,CH=CH,cx=cx,cz=cz,T=T,L=L,portals=D['portals']),open('geo/p2.pkl','wb'))
