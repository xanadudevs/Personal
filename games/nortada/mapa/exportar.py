# Gera public/nortada/mapa.js a partir do OpenStreetMap/Overture (ODbL) e das Terrain Tiles.
# Ver refazer.sh. Metros; x para leste, z para sul; origem na avenida.
import math,json,sys,os,numpy as np,pyarrow.parquet as pq,shapely
from shapely.geometry import box
from shapely.ops import unary_union
from PIL import Image
LA0,LO0=38.6923,-9.3048;KX=111320*math.cos(math.radians(LA0));KZ=111000
P=lambda b:shapely.transform(shapely.from_wkb(b),lambda a:np.column_stack([(a[:,0]-LO0)*KX,(LA0-a[:,1])*KZ]))
rd=lambda n:pq.read_table(f'geo/{n}.parquet').to_pylist()
R=260;perto=box(-R,-R,R,R);L=900;longe=box(-L,-L,L,L)
r1=lambda v:round(float(v),1)
pts=lambda c:[r1(v) for p in c for v in p[:2]]
# Relevo: grelha de 20 m, suavizada (os dados têm cerca de 30 m de resolução)
n=2**15;G=20;N=2*L//G+1;X0=(LO0+180)/360*n;Y0=(1-math.asinh(math.tan(math.radians(LA0)))/math.pi)/2*n
m=40075016.7/n*math.cos(math.radians(LA0));T={}
def alt(x,z):
    x,y=X0+x/m,Y0+z/m;k=(int(x),int(y))
    if k not in T:
        f=f'dem/{k[0]}-{k[1]}.png';T[k]=np.asarray(Image.open(f).convert('RGB')).astype(float) if os.path.exists(f) else None
    if T[k] is None:return None
    r,g,b=T[k][int(y%1*256),int(x%1*256)];return r*256+g+b/256-32768
H=np.zeros((N,N))
for j in range(N):
    for i in range(N):
        v=[alt(-L+i*G+a,-L+j*G+b) for a in(-12,0,12) for b in(-12,0,12)];v=[q for q in v if q is not None]
        H[j,i]=np.mean(v) if v else np.nan
H=np.where(np.isnan(H),np.nanmean(H),H)
for _ in range(3):
    q=np.pad(H,1,'edge');H=(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:]+4*q[1:-1,1:-1])/8
pred,fundo=[],[]
for r in rd('building'):
    g=P(r['geometry'])
    if not g.intersects(longe):continue
    for q in getattr(g,'geoms',[g]):
        a=q.area;c=q.centroid
        if a<6:continue
        k=int(abs(c.x*7+c.y*13))
        f=r['num_floors'] or (r['height'] and max(1,round(r['height']/3))) or (6+k%2 if a>420 else 4+k%2 if a>260 else 2+k%2 if a>60 else 1)
        if q.intersects(perto):
            s=shapely.geometry.polygon.orient(q.simplify(.25),1);pred.append([int(f),k%97,pts(s.exterior.coords[:-1])])
        else:
            o=q.minimum_rotated_rectangle;e=list(o.exterior.coords);fundo.append([r1(c.x),r1(c.y),r1(math.dist(e[0],e[1])),r1(math.dist(e[1],e[2])),round(math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0]),2),int(f)])
LG={'primary':10,'secondary':9,'tertiary':6.6,'residential':6.4,'unclassified':6,'service':4.6}
ruas,passeios=[],[]
for r in rd('segment'):
    g=P(r['geometry'])
    if not g.intersects(perto):continue
    c=r['class'];nome=(r['names'] or {}).get('primary') or ''
    if c in LG:ruas.append([LG[c],nome.replace('Francisco Sá','Francisco de Sá'),pts(g.simplify(.15).coords)])
    elif c in('footway','path','steps','pedestrian'):passeios.append([1 if c=='steps' else 0,pts(g.simplify(.2).coords)])
verde=[]
for r in rd('land_use'):
    if r['class'] not in('park','garden','pitch','grass'):continue
    g=P(r['geometry'])
    if g.geom_type in('Polygon','MultiPolygon') and g.intersects(perto):
        for q in getattr(g,'geoms',[g]):verde.append(pts(q.simplify(.4).exterior.coords[:-1]))
D=dict(R=R,L=L,G=G,N=N,H=[r1(v) for v in H.ravel()],predios=pred,fundo=fundo,ruas=ruas,passeios=passeios,verde=verde)
open(sys.argv[1],'w').write('// Gerado por games/nortada/mapa/exportar.py. © OpenStreetMap contributors (ODbL), Overture Maps, Terrain Tiles.\nexport default '+json.dumps(D,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(pred),len(fundo),len(ruas),len(passeios),len(verde))
