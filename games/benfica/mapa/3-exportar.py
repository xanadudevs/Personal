import time;t0=time.time()
import pyarrow.parquet as pq,shapely,shapely.wkb as W,numpy as np,pickle,math,json,gzip,collections as C,random,os
from shapely.geometry import *; from shapely.strtree import STRtree; from PIL import Image,ImageDraw,ImageFilter
from scipy.spatial import cKDTree
exec(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'comum.py')).read())
S=pickle.load(open('geo/p2.pkl','rb'));T=S['T'];L=S['L'];CK=S['CK'];CH,cx,cz=S['CH'],S['cx'],S['cz'];A=S['A'];BU=S['BU'];OUT=__import__('os').environ.get('SAIDA') or __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../../public/benfica/dados')
os.makedirs(OUT,exist_ok=True);rng=random.Random(11)
bgs=list(BU.geoms);bkt=STRtree(bgs)
def bdist(p):return bgs[bkt.nearest(p)].distance(p)
road=[l for l in L if l['c']!='rail'];inf=rd('infrastructure');G_=lambda x:proj(W.loads(x['geometry']))
inw=lambda p,m=4:abs(p[0])<HX-m and abs(p[1])<HZ-m
# ---- graph
use=C.Counter()
for l in road:
    for k,i in enumerate(l['id']):use[i]+= 1 if k in(0,len(l['id'])-1) else 2
names=['']; ni={'':0}
def nm(s):
    if s not in ni:ni[s]=len(names);names.append(s)
    return ni[s]
nid={};nodes=[];edges=[];CL=['trunk','primary','secondary','tertiary','residential','unclassified','living_street','service','pedestrian','track']
r1=lambda v:round(float(v),1)
for l in road:
    ids=l['id'];cut=[0]+[k for k in range(1,len(ids)-1) if use[ids[k]]>2]+[len(ids)-1]
    for a,b in zip(cut,cut[1:]):
        P=l['P'][a:b+1]
        for q in(ids[a],ids[b]):
            if q not in nid:nid[q]=len(nodes);nodes.append(q)
        dk=l['deck'][a:b+1]
        pts=[];keep=[0]
        for k in range(1,len(P)-1):keep.append(k)
        keep.append(len(P)-1)
        for k in keep:pts+=[r1(P[k][0]),r1(P[k][1]),round(float(l['y'][a+k]),2)]
        l.setdefault('E',[]).append(len(edges));edges.append([nid[ids[a]],nid[ids[b]],CL.index(l['c']),round(l['hw'],2),l['ow'],nm(l['nm']),1 if l['priv'] else 0,1 if dk.any() else 0,1 if l['link'] else 0,pts,0])
deg=C.Counter()
for e in edges:deg[e[0]]+=1;deg[e[1]]+=1
# ---- decks
def runs(l):
    sg=l['deck'][1:]&l['deck'][:-1];o=[];i=0
    while i<len(sg):
        if sg[i]:
            j=i
            while j+1<len(sg) and sg[j+1]:j+=1
            o.append((i,j+1));i=j+1
        else:i+=1
    return o
decks=[]
for l in L:
    for a,b in runs(l):
        p=[]
        for k in range(a,b+1):p+=[round(float(l['P'][k][0]),2),round(float(l['P'][k][1]),2),round(float(l['y'][k]),2),int(l['br'][k] or l['lv'][k]>=1)]
        decks.append([CL.index(l['c']) if l['c']!='rail' else 20,round(l['hw'],2),l['ow'],p])
rails=[[v for k in range(len(l['P'])) for v in(round(float(l['P'][k][0]),2),round(float(l['P'][k][1]),2),round(float(l['y'][k]),2))] for l in L if l['c']=='rail']
# ---- markings (ground only) quads
Q=[]
def quad(p,d,l_,w):
    n=np.array([-d[1],d[0]]);Q.append(np.array([p-d*l_/2-n*w/2,p+d*l_/2-n*w/2,p+d*l_/2+n*w/2,p-d*l_/2+n*w/2]))
glines=[];gown=[]
for l in road:
    if len(l['P'])>1:glines.append(LineString(l['P']));gown.append(l)
gt=STRtree(glines)
nx_=[ (p,l['id'][k]) for l in road for k,p in enumerate(l['P']) if use[l['id'][k]]>2]
npos=np.array([p for p,_ in nx_]);nkd=cKDTree(npos)
def along(l,off,w,dash,gap,cut=8.5):
    d=l['deck'];sg=~(d[1:]&d[:-1]);P=l['P'];dd=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]);s=0.4
    step=dash if dash else 2.4
    while s+step<dd[-1]:
        m=s+step/2;k=min(np.searchsorted(dd,m)-1,len(P)-2);k=max(k,0);v=(P[k+1]-P[k])/max(.01,dd[k+1]-dd[k]);p=P[k]+v*(m-dd[k])+np.array([-v[1],v[0]])*off
        s+=step+(gap if dash else 0)
        if sg[k] and nkd.query(p)[0]>cut+abs(off)*.4 and inw(p):quad(p,v,step if dash else step+.05,w)
for l in road:
    w=l['hw']*2;c=l['c']
    if c in('service','track','pedestrian','living_street') :continue
    if l['ow']:
        n=max(1,int(w/3.2))
        for k in range(1,n):along(l,-l['hw']+w*k/n,.13,3,4.5,11)
        if c in('trunk','primary'):
            for s in(-1,1):along(l,s*(l['hw']-.3),.16,0,0,7)
    elif w>=6:
        if c in('secondary','primary') and w>8:
            along(l,.12,.11,0,0,12);along(l,-.12,.11,0,0,12)
        else:along(l,0,.12,2.5,3 if c!='residential' else 5,10)
sig=[];sigp=[G_(x).coords[0] for x in inf if x['class']=='traffic_signals'];sigkd=cKDTree(np.array(sigp))
def snap(p,mx=7,ok=lambda l:True):
    c=[k for k in gt.query(Point(p).buffer(mx)) if ok(gown[k])]
    if not c:return None
    k=min(c,key=lambda k:glines[k].distance(Point(p)));g=glines[k]
    if g.distance(Point(p))>mx:return None
    s=g.project(Point(p));a=np.array(g.interpolate(max(0,s-1)).coords[0]);b=np.array(g.interpolate(min(g.length,s+1)).coords[0]);v=b-a
    return gown[k],np.array(g.interpolate(s).coords[0]),v/max(.01,np.hypot(*v)),s
nz_=0;zeb=[]
for x in inf:
    if x['class']!='crossing':continue
    p=G_(x).coords[0]
    if not inw(p):continue
    r=snap(p,5,lambda l:l['c'] not in('track','pedestrian') and not(l['c']=='service'))
    if not r:continue
    l,q,v,s=r
    if any(np.hypot(*(q-z))<3 for z in zeb[-60:]):continue
    k=int(np.argmin(np.hypot(*(l['P']-q).T)))
    if l['deck'][k]:continue
    zeb.append(q);n=np.array([-v[1],v[0]]);m=int(l['hw']*2/1.0);nz_+=1
    for i in range(m):quad(q+n*((i+.5)-m/2)*(l['hw']*2/m),v,3.4,.5)
    if sigkd.query(q)[0]<9:
        if l['ow']!=-1:quad(q-v*3+n*(0 if l['ow'] else l['hw']/2),v,.4,l['hw']*(2 if l['ow'] else 1)-.4)
        if l['ow']!=1:quad(q+v*3-n*(0 if l['ow'] else l['hw']/2),v,.4,l['hw']*(2 if l['ow'] else 1)-.4)
# parking spaces: lines + cars
cars=[];deckt=S['DU'];shapely.prepare(deckt);shapely.prepare(BU);shapely.prepare(A)
PC=C.Counter()
for x in inf:
    if x['class']!='parking_space':continue
    PC['n']+=1
    if (x['level'] or 0)<0:PC['lvl']+=1;continue
    g=G_(x);
    if not world.contains(g):PC['out']+=1;continue
    if BU.intersects(g.centroid):PC['bld']+=1;continue
    if deckt.intersects(g):PC['deck']+=1;continue
    r=np.array(g.minimum_rotated_rectangle.exterior.coords)[:4];a=r[1]-r[0];b=r[2]-r[1];la,lb=np.hypot(*a),np.hypot(*b)
    if la<lb:a,la,lb,r=b,lb,la,np.roll(r,-1,axis=0)
    if lb<1.5 or la<3.8:PC['small']+=1;continue
    v=a/la;c=r.mean(0);n=np.array([-v[1],v[0]]);k=1
    if la>8.5 and lb<3.2:k=int(la//5.6)       # row of parallel spaces
    elif lb>4.3 :
        # row of perpendicular spaces along the long side
        k=max(1,int(la//2.5));u=v
        for i in range(k):
            q=c+u*((i+.5)-k/2)*(la/k)
            if rng.random()<.6:cars.append((q,n*(1 if rng.random()<.5 else -1)))
        for i in range(k+1):quad(c+u*(i-k/2)*(la/k),n,min(lb,5),.09)
        continue
    for i in range(k):
        q=c+v*((i+.5)-k/2)*(la/k)
        if rng.random()<.62:cars.append((q,v*(1 if rng.random()<.5 else -1)))
        for s in(-1,1):quad(q+v*s*(la/k)/2,n,lb,.09)
        quad(q-n*(lb/2),v,la/k,.09);quad(q+n*(lb/2),v,la/k,.09)
# no cars overlapping travel lanes
def lane_ok(q,m=.9):
    for k in gt.query(Point(q).buffer(9)):
        l=gown[k];d=glines[k].distance(Point(q))
        if l['c']!='service' and d<min(l['hw'],2.6)+m:return False
        if l['c']=='service' and d<1.2+m*.6:return False
    return True
PC['cars']=len(cars);cars=[c for c in cars if lane_ok(c[0])];PC['lane']=len(cars);print(PC)
zk=cKDTree(np.array(zeb));shapely.prepare(S['park'])
for l in road:
    l['pk']=0
    if l['c'] not in('residential','tertiary','unclassified') or l['link'] or l['priv'] or l['hw']<2.6 or l['c']=='tertiary' and l['hw']<3.4:continue
    g=LineString(l['P'])
    if g.length<26:continue
    sd=1 if sum(map(ord,l['nm']))%2 else -1
    if l['ow']==1:sd=1
    l['pk']=sd;s=12.
    while s<g.length-12:
        p=np.array(g.interpolate(s).coords[0]);v=np.array(g.interpolate(s+1).coords[0])-p;v/=max(.01,np.hypot(*v));k=int(np.argmin(np.hypot(*(l['P']-p).T)))
        q=p+np.array([-v[1],v[0]])*sd*(l['hw']-1.0)
        if inw(q) and not l['deck'][k] and nkd.query(q)[0]>11 and zk.query(q)[0]>6 and rng.random()<.7:cars.append((q,v*(sd if l['ow']==0 else l['ow'])))
        s+=5.9
for g in getattr(S['park'],'geoms',[S['park']]):
    if g.geom_type!='Polygon' or g.area<140:continue
    r=np.array(g.minimum_rotated_rectangle.exterior.coords)[:4];a=r[1]-r[0];b=r[2]-r[1]
    if np.hypot(*a)<np.hypot(*b):r=np.roll(r,-1,axis=0);a=r[1]-r[0];b=r[2]-r[1]
    la,lb=np.hypot(*a),np.hypot(*b);u=a/la;v=b/lb;shapely.prepare(g)
    o=2.7
    while o<lb-2.4:
        i=1.4
        while i<la-1.4:
            q=r[0]+u*i+v*o;bx=Polygon([q+u*1.2+v*2.4,q-u*1.2+v*2.4,q-u*1.2-v*2.4,q+u*1.2-v*2.4])
            if g.contains(bx) and not deckt.intersects(bx):
                quad(q+u*1.25,v,4.8,.09)
                if rng.random()<.55:cars.append((q,v*rng.choice([1,-1])))
            i+=2.5
        o+=5.3 if int(o/5.3)%2 else 10.8
ck=cKDTree(np.array([c[0] for c in cars]));dead=set()
for a,b in sorted(ck.query_pairs(1.9)):
    if a not in dead:dead.add(b)
cars=[c for i,c in enumerate(cars) if i not in dead]
for l in road:
    for e in l['E']:edges[e][10]=l['pk']
print(round(time.time()-t0),'quads',len(Q),'zebras',nz_,'parked',len(cars))
# ---- signals
from scipy.cluster.hierarchy import fcluster,linkage
rs=[]
for p in sigp:
    if not inw(p,10):continue
    r=snap(p,6,lambda l:l['c'] not in('track','pedestrian','service'))
    if r:rs.append(r)
cl=fcluster(linkage(np.array([r[1] for r in rs]),'single'),38,'distance')
ax={}
for (l,q,v,s),c in zip(rs,cl):
    an=math.atan2(v[1],v[0]);ax.setdefault(c,an);ph=int(abs(math.sin(an-ax[c]))>.7)
    dirs=[1] if l['ow']==1 else [-1] if l['ow']==-1 else None
    if dirs is None:
        g=LineString(l['P']);f=[nkd.query(q+v*8*k)[0] for k in(1,-1)];dirs=[1 if f[0]<f[1] else -1]
    d=dirs[0];h=v*d;n=np.array([-h[1],h[0]]);off=l['hw']+.7
    k=int(np.argmin(np.hypot(*(l['P']-q).T)));y=float(l['y'][k]) if l['deck'][k] else None
    sig.append([r1(q[0]),r1(q[1]),round(math.atan2(h[0],h[1]),2),round(off,1),int(c),ph,y])
print(round(time.time()-t0),'signals',len(sig))
# ---- buildings
B=[];recs=[]
for (b,g),rf in zip(S['B'],S['Broof']):
    if deckt.intersects(g) and g.intersection(deckt).area>.25*g.area and not rf:
        if g.area<4000:continue
    recs.append((b,g,rf))
cen=np.array([g.centroid.coords[0] for _,g,_ in recs]);ar=np.array([g.area for _,g,_ in recs])
kh=np.array([b['height'] or (b['num_floors'] and b['num_floors']*3.05+1.2) or np.nan for b,_,_ in recs],float)
isap=np.array([b['class']=='apartments' for b,_,_ in recs]);ok=~np.isnan(kh)&(ar>50);bkd=cKDTree(cen[ok]);kk=kh[ok];ka=ar[ok];kp=isap[ok]
for i,(b,g,rf) in enumerate(recs):
    c=b['class'];h=kh[i];n=b['names'] and b['names']['primary'] or ''
    if np.isnan(h):
        if rf:h=5
        elif ar[i]<38:h=3
        elif c in('house','semidetached_house','detached'):h=6.6
        elif ar[i]>5000:h=16
        else:
            d,j=bkd.query(cen[i],k=8);m=(d<130)
            if m.any():
                w=np.exp(-d[m]/40)*np.exp(-abs(np.log(ka[j[m]]/ar[i])))*(1+(kp[j[m]]==isap[i]));h=float((w*kk[j[m]]).sum()/w.sum())*(.92+.16*rng.random())
            else:h=6.5 if ar[i]<200 else 9
            if c is None and not b['subtype'] and ar[i]<90:h=min(h,6.5)
            if c in('school','university','kindergarten','industrial','retail','hospital','service','warehouse'):h=min(h,{'hospital':26,'university':14}.get(c,8.5))
            if c=='church':h=13
    h=max(2.6,float(h))
    st=0
    if rf:st=7
    elif c in('school','university','kindergarten','hospital','college','public','fire_station','government'):st=5
    elif c in('church','chapel','monastery'):st=6
    elif c in('industrial','warehouse') or (ar[i]>1500 and h<11):st=4
    elif c in('office','commercial','retail') and h>9:st=3
    elif h<8.2 :st=2 if ar[i]>45 else 8
    elif h<15:st=1
    if n=='Centro Comercial Colombo':st,h=3,24
    r=g.minimum_rotated_rectangle;tile=0
    if st in(1,2,6) and r.area>0 and g.area/r.area>.8 and len(g.interiors)==0:tile=1
    ex=[[v for q in shapely.get_coordinates(k)[:-1] for v in(int(round(q[0]*16)),int(round(q[1]*16)))] for k in[g.exterior.normalize()]+list(g.interiors)]
    sp=1 if c=='stadium' else 2 if n=='Portas de Benfica' else 3 if 'Igreja' in n else 0
    z=hat(T,*np.array(g.exterior.coords).T)
    rr=None
    if tile:
        q=np.array(r.exterior.coords)[:4];rr=[int(round(v*16)) for p in q for v in p]
    B.append([round(h,1),st,tile,sp,round(float(z.min()),2),round(float(z.max()),2),ex,rr,nm(n) if n else 0])
print(round(time.time()-t0),'bld',len(B),C.Counter(b[1] for b in B),sum(b[2] for b in B))
# ---- trees
occ=shapely.union_all([A.buffer(.8),BU.buffer(1.6),S['park'],S['ball'].buffer(3),deckt.buffer(1.5),S['pitch'],shapely.simplify(S['foot'],.3)]);shapely.prepare(occ)
trees=[]
def tree(p,k,s,force=False):
    if inw(p) and (force and not BU.intersects(Point(p)) and not A.intersects(Point(p)) and not deckt.intersects(Point(p)) or not force and not occ.intersects(Point(p))):trees.append((p[0],p[1],k,s))
for x in rd('land'):
    g=G_(x)
    if x['class']=='tree' and g.geom_type=='Point':tree(g.coords[0],rng.choice([0,0,1]),.8+.4*rng.random(),True)
    if x['class']=='tree_row':
        n=int(g.length//7.5)
        for i in range(n+1):tree(g.interpolate(i*7.5).coords[0],0,.85+.3*rng.random(),True)
def scatter(poly,step,kinds,smin,smax):
    a,b,c,d=poly.bounds;X,Z=np.meshgrid(np.arange(a,c,step),np.arange(b,d,step));p=np.column_stack([X.ravel(),Z.ravel()]);p+=np.random.default_rng(3).uniform(-step*.42,step*.42,p.shape)
    shapely.prepare(poly);p=p[shapely.contains_xy(poly,p[:,0],p[:,1])&~shapely.contains_xy(occ,p[:,0],p[:,1])]
    for q in p:trees.append((q[0],q[1],rng.choice(kinds),smin+(smax-smin)*rng.random()))
scatter(S['wood'],8.2,[2,2,2,1,0],.8,1.35);mata=[G_(x) for x in rd('land_use') if x['names'] and x['names']['primary']=='Parque Silva Porto'][0];scatter(mata,7.5,[2,1,0],.9,1.4);scatter(S['grass'].difference(mata),21,[0,0,1,2],.7,1.2)
n0=len(trees)
for l in road:
    if l['c'] not in('secondary','tertiary','residential','primary') or l['nm']=='' or l['link']:continue
    h=sum(map(ord,l['nm']))%10
    if l['c']=='residential' and h>4 or l['c']=='tertiary' and h>7:continue
    g=LineString(l['P']);s=5
    while s<g.length-4:
        p=np.array(g.interpolate(s).coords[0]);q=np.array(g.interpolate(s+1).coords[0]);v=q-p;v/=max(.01,np.hypot(*v))
        for k in(-1,1):
            t=p+np.array([-v[1],v[0]])*k*(l['hw']+1.0)
            if bdist(Point(t))>2.6 and not A.intersects(Point(t)) and not deckt.intersects(Point(t)) and nkd.query(t)[0]>9:trees.append((t[0],t[1],h%2,.6+.25*rng.random()))
        s+=11
tk=cKDTree(np.array([t[:2] for t in trees]));dead=set()
for a,b in sorted(tk.query_pairs(3.2)):
    if a not in dead:dead.add(b)
trees=[t for i,t in enumerate(trees) if i not in dead and inw(t)]
print(round(time.time()-t0),'trees',len(trees),'street',len(trees)-n0)
# ---- lamps
lamps=[]
for l in road:
    if l['c'] in('track','pedestrian') or l['sub'] in('driveway','parking_aisle'):continue
    big=l['c'] in('trunk','primary');st=36 if big else 27 if l['c']!='service' else 40
    g=LineString(l['P']);s=st/2;k=1
    if g.length<14:continue
    while s<g.length:
        p=np.array(g.interpolate(s).coords[0]);q=np.array(g.interpolate(min(g.length,s+1)).coords[0]) if s+1<g.length else p*2-np.array(g.interpolate(s-1).coords[0]);v=q-p;v/=max(.01,np.hypot(*v))
        i=int(np.argmin(np.hypot(*(l['P']-p).T)));dk=l['deck'][i]
        n=np.array([-v[1],v[0]])*k;t=p+n*(l['hw']+(.55 if not dk else .2))
        if inw(t) and (dk or not A.intersects(Point(t)) and not deckt.intersects(Point(t))) and not BU.intersects(Point(t)):
            lamps.append((t[0],t[1],math.atan2(-n[0],-n[1]),int(big),float(l['y'][i]) if dk else -99))
        s+=st;k=-k
lk=cKDTree(np.array([t[:2] for t in lamps]));dead=set()
for a,b in sorted(lk.query_pairs(13)):
    if a not in dead:dead.add(b)
lamps=[t for i,t in enumerate(lamps) if i not in dead]
print(round(time.time()-t0),'lamps',len(lamps))
# ---- bus stops, recycling, benches
bus=[];eco=[];ben=[]
for x in inf:
    if x['class'] not in('bus_stop','recycling','bench'):continue
    g=G_(x).centroid;p=(g.x,g.y)
    if not inw(p) or BU.intersects(g) or deckt.intersects(g):continue
    r=snap(p,14,lambda l:l['c'] not in('track',));a=0
    if r:
        d=r[1]-np.array(p);v=r[2];n=np.array([-v[1],v[0]]);sd=1 if np.dot(d,n)>0 else -1;a=math.atan2(n[0]*sd,n[1]*sd)
        if A.intersects(g) :p=tuple(r[1]-n*sd*(r[0]['hw']+1.4))
        if bdist(Point(p))<1 and x['class']=='bus_stop':continue
    (bus if x['class']=='bus_stop' else eco if x['class']=='recycling' else ben).append([r1(p[0]),r1(p[1]),round(a,2)]+([nm(x['names'] and x['names']['primary'] or '')] if x['class']=='bus_stop' else []))
# ---- rasters
def pil(poly,img,val,sc,dr):
    for q in getattr(poly,'geoms',[poly]):
        if q.geom_type!='Polygon':continue
        dr.polygon([((x+HX)*sc,(z+HZ)*sc) for x,z in q.exterior.coords],fill=val)
def ras(layers,sc):
    im=Image.new('L',(int(2*HX*sc),int(2*HZ*sc)),6);a=np.array(im)
    for m,g in layers:
        t=Image.new('L',im.size,0);d=ImageDraw.Draw(t)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type!='Polygon' or q.area<.5:continue
            # draw exterior then punch holes locally
            x0,z0,x1,z1=q.bounds;w=int((x1-x0)*sc)+3;h=int((z1-z0)*sc)+3
            if q.interiors:
                s=Image.new('L',(w,h),0);e=ImageDraw.Draw(s);ox,oz=int((x0+HX)*sc),int((z0+HZ)*sc)
                f=lambda r:[((x+HX)*sc-ox,(z+HZ)*sc-oz) for x,z in r.coords]
                e.polygon(f(q.exterior),fill=255)
                for r in q.interiors:e.polygon(f(r),fill=0)
                t.paste(255,(ox,oz),s)
            else:d.polygon([((x+HX)*sc,(z+HZ)*sc) for x,z in q.exterior.coords],fill=255)
        a[np.array(t)>0]=m
    return a
mat=ras(S['layers'],1)
bim=ras([(1,BU)],1);bim=(bim==1)
sz=(HX,HZ) # 2 m/px
bi=Image.fromarray((bim*255).astype(np.uint8))
ao=np.array(bi.filter(ImageFilter.GaussianBlur(5)).resize(sz,Image.BOX)).astype(float)
gl=np.zeros((HZ,HX),float);yy,xx=np.mgrid[-14:15,-14:15]
for t in lamps:
    s=2.2 if t[3] else 1.5;x=t[0]+math.sin(t[2])*s;z=t[1]+math.cos(t[2])*s;px=(x+HX)/2;pz=(z+HZ)/2;i,j=int(px),int(pz)
    if 14<=i<HX-15 and 14<=j<HZ-15:
        r=7.5 if t[3] else 5.2;d2=((xx+i-px)**2+(yy+j-pz)**2)*4;gl[j-14:j+15,i-14:i+15]+=1/(1+d2/r**2)**1.8
tr=np.zeros((HZ,HX),float)
yy,xx=np.mgrid[-4:5,-4:5]
for t in trees:
    i,j=int((t[0]+HX)/2),int((t[1]+HZ)/2)
    if 4<=i<HX-5 and 4<=j<HZ-5:tr[j-4:j+5,i-4:i+5]=np.maximum(tr[j-4:j+5,i-4:i+5],np.exp(-(xx**2+yy**2)/4.5))
rgb=np.dstack([ao,np.clip(gl*150,0,255),tr*200]).astype(np.uint8)
Image.fromarray(rgb).save(OUT+'/luz.jpg',quality=88,subsampling=0)
# ---- places
def cenof(n,src='building',c=None):
    for x in rd(src):
        if x['names'] and x['names']['primary']==n:
            g=G_(x).centroid;return[r1(g.x),r1(g.y)]
P_=[('Estádio da Luz','land_use'),('Centro Comercial Colombo','building'),('Fonte Nova','building'),('Mercado de Benfica','building'),('Igreja de Nossa Senhora do Amparo','building'),('Portas de Benfica','building'),('Palácio Baldaya','building'),('Parque Silva Porto','land_use'),('Estação Ferroviária de Benfica','building'),('Escola Superior de Comunicação Social','building'),('Estádio Francisco Lázaro','land_use'),('Vila Ventura','building'),('Palácio do Beau Séjour','building'),('Chafariz de Benfica','building'),('Centro de Interpretação de Monsanto','building'),('Junta de Freguesia de Benfica','building'),('Convento da Immaculada Conceição','building'),('Teatro de Carnide','building')]
lm=[[n]+cenof(n,s) for n,s in P_ if cenof(n,s)]
print([a for a in lm])
# ---- write
buf=[];off=0
def put(a):
    global off
    b=a.tobytes();b+=b'\0'*(-len(b)%4);o=off;buf.append(b);off+=len(b);return o
QC=C.defaultdict(list)
for q in Q:
    c=q.mean(0);i=min(cx-1,max(0,int((c[0]+HX)//CH)));j=min(cz-1,max(0,int((c[1]+HZ)//CH)));QC[i,j].append(np.clip((q-np.array([-HX+i*CH,-HZ+j*CH]))*250+500,0,65535))
chs=[]
for i,j,v,m,ix in CK:
    q=QC.get((i,j));qa=np.array(q).round().astype(np.uint16).reshape(-1,2) if q else np.zeros((0,2),np.uint16)
    dz=lambda a:np.diff(a.astype(np.int64),axis=0,prepend=np.zeros((1,)+a.shape[1:],np.int64)).astype(np.uint16)
    spl=lambda a:np.concatenate([(a&255).astype(np.uint8).ravel('F'),(a>>8).astype(np.uint8).ravel('F')])
    chs.append([i,j,len(v),put(spl(dz(v))),put(m),len(ix),put(spl(dz(ix))),len(qa),put(spl(dz(qa)))])
inst=lambda r,f:(len(r),put(np.array(r,np.float32).reshape(-1,f)))
hd=dict(HX=HX,HZ=HZ,G=G,CH=CH,nx=nx,nz=nz,alt=put(np.round((T-60)*400).clip(0,65535).astype(np.uint16)),mat=put(mat),chunks=chs,
 trees=inst(trees,4),lamps=inst(lamps,5),cars=inst([(c[0][0],c[0][1],math.atan2(c[1][0],c[1][1])) for c in cars],3),
 names=names,edges=edges,nodes=len(nodes),decks=decks,rails=rails,signals=sig,bus=bus,eco=eco,bench=ben,bld=B,marks=lm,portals=[[r1(v) for v in p[:5]]+[p[5]] for p in S['portals'] if p[6] and inw(p,8) and p[5] not in('path','track')])
j=json.dumps(hd,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
raw=np.uint32(len(j)).tobytes()+j+b''.join(buf);open(OUT+'/mundo.bin','wb').write(gzip.compress(raw,9,mtime=0));print(round(time.time()-t0),'json',len(j),'raw',len(raw),'gz',os.path.getsize(OUT+'/mundo.bin'),'luz',os.path.getsize(OUT+'/luz.jpg'),'edges',len(edges),'decks',len(decks),'portals',len(hd['portals']))
pal=np.array([[60,60,64],[200,195,180],[90,140,60],[150,130,80],[90,90,96],[60,150,80],[160,155,145],[120,105,95],[60,130,190],[50,95,45],[200,110,70]],np.uint8);v=pal[mat]
v[bim]=[190,90,60];im=Image.fromarray(v);d=ImageDraw.Draw(im)
for k,h,_,p in decks:d.line([(p[q]+HX,p[q+1]+HZ) for q in range(0,len(p),4)],fill=(240,200,40) if k<20 else (120,60,160),width=int(h*2))
for t in lamps:d.point((t[0]+HX,t[1]+HZ),fill=(255,255,0))
im.save('mapa.png')
