import sys,io,re,json,concurrent.futures as cf,requests,pyarrow.parquet as pq,pyarrow as pa,time
B="https://overturemaps-us-west-2.s3.amazonaws.com/"
W,S,E,N=-9.2200,38.7385,-9.1790,38.7625
s=requests.Session(); s.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=64))
def get(k,a,b):
    for i in range(5):
        try:
            r=s.get(B+k,headers={'Range':f'bytes={a}-{b}'},timeout=60)
            if r.status_code==206:return r.content
        except Exception as e: pass
        time.sleep(1+i)
    raise Exception(k)
class F(io.RawIOBase):
    def __init__(z,k,n):z.k,z.n,z.p=k,n,0;z.t=None
    def readable(z):return True
    def seekable(z):return True
    def tell(z):return z.p
    def seek(z,o,w=0):z.p=o if w==0 else z.p+o if w==1 else z.n+o;return z.p
    def read(z,n=-1):
        if n<0:n=z.n-z.p
        if n==0:return b''
        a=z.p;b=min(z.n,a+n);z.p=b
        T=max(0,z.n-1500000)
        if a>=T:
            if z.t is None:z.t=get(z.k,T,z.n-1)
            return z.t[a-T:b-T]
        return get(z.k,a,b-1)
def files(t):
    x=s.get(B+f"?list-type=2&prefix=release/2026-12-16.0/theme={t}/").text
    return [(k,int(n)) for k,n in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>',x)]
def one(a):
    k,n=a;f=pq.ParquetFile(F(k,n));m=f.metadata;c={m.schema.column(i).path:i for i in range(m.num_columns)};g=[]
    for i in range(m.num_row_groups):
        r=m.row_group(i);st=lambda p:r.column(c[p]).statistics
        if st('bbox.xmin').min<=E and st('bbox.xmax').max>=W and st('bbox.ymin').min<=N and st('bbox.ymax').max>=S:g.append(i)
    if not g:return None
    t=f.read_row_groups(g);b=t['bbox'].combine_chunks()
    import pyarrow.compute as pc
    q=lambda n:pc.struct_field(b,n)
    return t.filter(pc.and_(pc.and_(pc.less_equal(q('xmin'),E),pc.greater_equal(q('xmax'),W)),pc.and_(pc.less_equal(q('ymin'),N),pc.greater_equal(q('ymax'),S))))
for t in sys.argv[1:]:
    fs=files(t);o=[]
    with cf.ThreadPoolExecutor(32) as ex:
        for r in ex.map(one,fs):
            if r is not None and r.num_rows:o.append(r)
    t2=pa.concat_tables(o,promote_options='permissive');pq.write_table(t2,'geo/'+t.split('=')[-1]+'.parquet');print(t,t2.num_rows,flush=True)
