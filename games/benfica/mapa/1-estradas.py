# roads, elevations, terrain
import pyarrow.parquet as pq,shapely,shapely.wkb as W,numpy as np,pickle,math,collections as C
from shapely.geometry import *; from shapely.strtree import STRtree
from scipy import sparse as sp; from scipy.sparse.linalg import spsolve; from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.spatial import cKDTree
from PIL import Image
LA0,LO0=38.7505,-9.1995;KX=111320*math.cos(math.radians(LA0));KZ=111000
HX,HZ=1760,1310;G=10
def proj(g):return shapely.transform(g,lambda a:np.column_stack([(a[:,0]-LO0)*KX,(LA0-a[:,1])*KZ]))
rd=lambda n:pq.read_table(f'geo/{n}.parquet').to_pylist()
world=box(-HX,-HZ,HX,HZ);big=box(-HX-60,-HZ-60,HX+60,HZ+60)
im=np.vstack([np.hstack([np.asarray(Image.open(f'dem/{x}-{y}.png').convert('RGB')).astype(float) for x in range(15544,15549)]) for y in range(12551,12554)])
H=im[...,0]*256+im[...,1]+im[...,2]/256-32768
nx,nz=2*HX//G+1,2*HZ//G+1
X,Z=np.meshgrid(np.arange(nx)*G-HX,np.arange(nz)*G-HZ)
def dem(x,z):
    lo=x/KX+LO0;la=LA0-z/KZ
    px=((lo+180)/360*2**15-15544)*256-.5;py=((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*2**15-12551)*256-.5
    return px,py
Hs=gaussian_filter(H,7)
px,py=dem(X,Z);T=map_coordinates(Hs,[py,px],order=1,mode='nearest')
def hat(T,x,z):
    x=np.asarray(x,float);z=np.asarray(z,float)
    fx=np.clip((x+HX)/G,0,nx-1.001);fz=np.clip((z+HZ)/G,0,nz-1.001);i=fx.astype(int);j=fz.astype(int);u=fx-i;v=fz-j
    a,b,c,d=T[j,i],T[j,i+1],T[j+1,i],T[j+1,i+1]
    # triangles split along (i+1,j)-(i,j+1)
    return np.where(u+v<=1,a+(b-a)*u+(c-a)*v,d+(c-d)*(1-u)+(b-d)*(1-v))
WID={'trunk':(11,14),'primary':(10,12),'secondary':(7.4,9.6),'tertiary':(6.2,8),'residential':(5.4,6.8),'unclassified':(5.4,6.6),'living_street':(4.4,5.2),'service':(3.8,5),'pedestrian':(4,5),'track':(3,3.2)}
segs=rd('segment');bld=[W.loads(b['geometry']) for b in rd('building')];bld=[proj(b) for b in bld]
bt=STRtree(bld)
def flags(x,k,L):
    o=[]
    for f in (x['road_flags'] or x['rail_flags'] or []):
        if k in f['values']:
            b=f['between'] or [0,1];o.append((b[0]*L,b[1]*L))
    return o
lines=[];names=[];portals=[]
for x in segs:
    g=proj(W.loads(x['geometry']));c=x['class']
    rail=x['subtype']=='rail'
    if rail and c!='standard_gauge':continue
    if not rail and c not in WID:continue
    if flags(x,'is_under_construction',1) or flags(x,'is_abandoned',1) or flags(x,'is_disused',1) or flags(x,'is_indoor',1):continue
    if not g.intersects(world):continue
    L=g.length
    if L<.5:continue
    cons=sorted((k['at']*L,k['connector_id']) for k in x['connectors'])
    tun=[t for t in flags(x,'is_tunnel',L) if t[1]-t[0]>70 or c in('trunk','service') and t[1]-t[0]>25];br=flags(x,'is_bridge',L)
    lev=[]
    for r in x['level_rules'] or []:
        b=r['between'] or [0,1];lev.append((b[0]*L,b[1]*L,r['value']))
    if c in('service','track') and any(v<0 for _,_,v in lev):continue
    ow=0;priv=False
    for a in x['access_restrictions'] or []:
        w=a['when'] or {}
        if a['access_type']=='denied':
            h=w.get('heading')
            if w.get('mode') or w.get('using') or w.get('during') :continue
            if h=='backward':ow=1
            elif h=='forward':ow=-1
            else:priv=True
    link=bool(flags(x,'is_link',1));sub=x['subclass']
    if rail:w=3.6
    else:
        w=WID[c][0 if ow else 1]
        if link:w=5 if ow else 7
        if sub=='driveway' or sub=='alley':w=3.4
        if sub=='parking_aisle':w=5
    # keep intervals = complement of tunnels
    cuts=[0.];keep=[];p=0.
    for a,b in sorted(tun):
        if a-p>1:keep.append((p,a))
        p=max(p,b)
        for q in(a,b):
            if 1<q<L-1 or True:
                pt=g.interpolate(q);e=g.interpolate(q+(-6 if q==a else 6) if 0<=q+(-6 if q==a else 6)<=L else q+(6 if q==a else -6))
                portals.append((pt.x,pt.y,e.x,e.y,w,c,0<q<L))
    if L-p>1:keep.append((p,L))
    if x['names']:nm=x['names']['primary']
    else:nm=''
    cs=np.array([0]+[g.project(Point(q)) for q in g.coords[1:-1]]+[L]) if 0 else None
    dv=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(np.array(g.coords),axis=0).T))])
    for a,b in keep:
        st=set([a,b])|{d for d in dv if a<d<b}
        kn=[(max(a,min(b,d)),i) for d,i in cons if a-.01<=d<=b+.01]
        st|={d for d,_ in kn}
        s=sorted(st);o=[s[0]]
        for q in s[1:]:
            if q-o[-1]<.02:
                continue
            n=int((q-o[-1])//8)+1;p0=o[-1];o+=[p0+(q-p0)*i/n for i in range(1,n+1)]
        o=np.array(o);P=np.array([g.interpolate(d).coords[0] for d in o])
        cn={}
        for d,i in kn:cn[int(np.argmin(abs(o-d)))]=i
        lv=np.zeros(len(o))
        for q,r,v in lev:lv[(o>=q-.05)&(o<=r+.05)]=v
        bf=np.zeros(len(o),bool)
        for q,r in br:bf[(o>=q-.05)&(o<=r+.05)]=1
        lv=np.where(bf&(lv<1),1,lv)
        hw=w/2
        if not rail and not bf.any():
            d=np.array([shapely.distance(Point(p),bld[bt.nearest(Point(p))]) for p in P[::max(1,len(P)//12)]])
            q=np.percentile(d,20)
            if q>.5:hw=max(1.6,min(hw,q-.7))
        lines.append(dict(P=P,lv=lv,br=bf,cn=cn,hw=hw,c='rail' if rail else c,ow=ow,nm=nm,link=link,priv=priv,sub=sub))
print(len(lines),'lines',sum(LineString(l['P']).length for l in lines)/1000,'km')
# global vertex ids
vid={};N=0;pos=[]
for l in lines:
    ids=[]
    for i,p in enumerate(l['P']):
        k=l['cn'].get(i)
        if k is not None and l['c']!='rail' :
            if k not in vid:vid[k]=N;N+=1;pos.append(p)
            ids.append(vid[k])
        else:ids.append(N);N+=1;pos.append(p)
    l['id']=np.array(ids)
pos=np.array(pos);t=hat(T,pos[:,0],pos[:,1])
R=[];Cc=[];V=[];k=0
def add(cs,vs):
    global k
    R.extend([k]*len(cs));Cc.extend(cs);V.extend(vs);k+=1
for l in lines:
    i=l['id'];P=l['P'];s={'trunk':14,'rail':22,'primary':9}.get(l['c'],5)
    for a in range(1,len(i)-1):
        d1=max(1,np.hypot(*(P[a]-P[a-1])));d2=max(1,np.hypot(*(P[a+1]-P[a])))
        m=8*s/ (d1+d2)*2
        add([i[a-1],i[a],i[a+1]],[m/d1*4,-m*(1/d1+1/d2)*4,m/d2*4])
    for a in range(len(i)-1):add([i[a],i[a+1]],[.25,-.25])
S=sp.csr_matrix((V,(R,Cc)),shape=(k,N));A0=S.T@S+sp.identity(N)*.06
geoms=[LineString(l['P']) for l in lines];tr=STRtree(geoms)
con=[]
qa,qb=tr.query(geoms,predicate='intersects')
for a,b in zip(qa,qb):
    if a>=b:continue
    la,lb=lines[a],lines[b]
    I=geoms[a].intersection(geoms[b])
    for p in getattr(I,'geoms',[I]):
        if p.geom_type!='Point':continue
        q=np.array(p.coords[0]);sa=[];
        def near(l,gm):
            d=gm.project(p);dd=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(l['P'],axis=0).T))]);j=min(max(np.searchsorted(dd,d)-1,0),len(dd)-2);u=(d-dd[j])/(dd[j+1]-dd[j])
            return j,u
        ja,ua=near(la,geoms[a]);jb,ub=near(lb,geoms[b])
        ia,ib=la['id'],lb['id']
        if set(ia[[ja,ja+1]])&set(ib[[jb,jb+1]]):continue
        va=la['lv'][ja] if ua<.5 else la['lv'][ja+1];va=max(la['lv'][ja],la['lv'][ja+1]) if max(la['br'][ja],la['br'][ja+1]) else va
        vb=max(lb['lv'][jb],lb['lv'][jb+1]) if max(lb['br'][jb],lb['br'][jb+1]) else (lb['lv'][jb] if ub<.5 else lb['lv'][jb+1])
        if va==vb:continue
        if (la if va>vb else lb)['c']=='service' and max(va,vb)<1:continue
        if va>vb:con.append((ia[ja],ia[ja+1],ua,ib[jb],ib[jb+1],ub))
        else:con.append((ib[jb],ib[jb+1],ub,ia[ja],ia[ja+1],ua))
print('crossings',len(con))
own={}
for n,l in enumerate(lines):
    for i in l['id']:own.setdefault(i,n)
for q in con:
    p=pos[q[0]]
    if abs(p[0]-1120)<110 and abs(p[1]+610)<60:print([int(v) for v in p],[(lines[own[i]]['c'],lines[own[i]]['nm'],lines[own[i]]['lv'].min(),lines[own[i]]['lv'].max(),round(float(t[i]))) for i in(q[0],q[3])])
z=t.copy()
CR=6.0
rows=[];
for n,(a,b,u,c_,d,v) in enumerate(con):rows+=[(n,a,1-u),(n,b,u),(n,c_,-(1-v)),(n,d,-v)]
r_=np.array(rows);CM=sp.csr_matrix((r_[:,2],(r_[:,0].astype(int),r_[:,1].astype(int))),shape=(len(con),N))
for it in range(14):
    gap=CM@z;act=gap<CR+.02 if it==0 else act|(gap<CR-.02)
    D=sp.diags(act*60.);z=spsolve((A0+CM.T@D@CM).tocsc(),.06*t+CM.T@(D@np.full(len(con),CR)))
print('min gap',(CM@z).min(),'max dev',abs(z-t).max(),np.percentile(abs(z-t),[50,90,99]))
# terrain conform
sam=[];
for l in lines:
    zz=z[l['id']];l['y']=zz
    for i in range(len(zz)):
        if l['lv'][i]>=1:continue
        sam.append((l['P'][i][0],l['P'][i][1],zz[i],l['hw']))
        if i+1<len(zz) and l['lv'][i+1]<1:
            m=(l['P'][i]+l['P'][i+1])/2;sam.append((m[0],m[1],(zz[i]+zz[i+1])/2,l['hw']))
sam=np.array(sam);kd=cKDTree(sam[:,:2]);gp=np.column_stack([X.ravel(),Z.ravel()]);T1=T.ravel().copy();st=hat(T,sam[:,0],sam[:,1])
nb=kd.query_ball_point(gp,46)
for i,q in enumerate(nb):
    if not q:continue
    q=np.array(q);d=np.hypot(sam[q,0]-gp[i,0],sam[q,1]-gp[i,1]);e=np.maximum(d-sam[q,3],0)
    n=e<13
    if n.any():
        lo=sam[q[n],2].min();hi=sam[q[n],2]>lo+2.2
        bad=np.zeros(len(q),bool);bad[np.where(n)[0][hi]]=1
        if bad.any():
            keep=~(bad|(sam[q,2]>lo+2.2));q=q[keep];e=e[keep]
    w=1/(e+1.2)**3;dl=(w*(sam[q,2]-st[q])).sum()/w.sum();m=e.min();f=1 if m<14 else max(0,1-(m-14)/32);f=f*f*(3-2*f)
    T1[i]+=dl*f
T1=T1.reshape(T.shape)
dk=0
for l in lines:
    P=l['P'];g=hat(T1,P[:,0],P[:,1]);d=l['y']-g
    deck=(d>.45)|(l['lv']>=1)
    # grow: include neighbours so it lands on ground
    e=deck.copy();e[1:]|=deck[:-1];e[:-1]|=deck[1:]
    l['g']=g;l['deck']=e;l['y']=np.where(e,np.where(deck,np.maximum(l['y'],g+.05),g+.02),g);dk+=e.sum()*8
print('deck km',dk/1000)
pickle.dump(dict(lines=lines,T=T1,portals=portals,HX=HX,HZ=HZ,G=G),open('geo/p1.pkl','wb'))
