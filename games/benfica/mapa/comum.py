LA0,LO0=38.7505,-9.1995;KX=111320*math.cos(math.radians(LA0));KZ=111000
HX,HZ=1760,1310;G=10;nx,nz=2*HX//G+1,2*HZ//G+1
def proj(g):return shapely.transform(g,lambda a:np.column_stack([(a[:,0]-LO0)*KX,(LA0-a[:,1])*KZ]))
rd=lambda n:pq.read_table(f'geo/{n}.parquet').to_pylist()
world=box(-HX,-HZ,HX,HZ)
def hat(T,x,z):
    x=np.asarray(x,float);z=np.asarray(z,float)
    fx=np.clip((x+HX)/G,0,nx-1.001);fz=np.clip((z+HZ)/G,0,nz-1.001);i=fx.astype(int);j=fz.astype(int);u=fx-i;v=fz-j
    a,b,c,d=T[j,i],T[j,i+1],T[j+1,i],T[j+1,i+1]
    return np.where(u+v<=1,a+(b-a)*u+(c-a)*v,d+(c-d)*(1-u)+(b-d)*(1-v))
