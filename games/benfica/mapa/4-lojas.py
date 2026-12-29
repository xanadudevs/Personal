# Lojas verdadeiras (Overture Maps, tema "places"): rua, Centro Colombo e Fonte Nova. Só nomes em texto, sem logótipos.
# uso: python3 4-lojas.py place.parquet saida.json
import sys,re,json,math,unicodedata,pyarrow.parquet as pq
from shapely import wkb
LA0,LO0=38.7505,-9.1995;KX=111320*math.cos(math.radians(LA0));KZ=111000
GR=dict(c='fashion_and_apparel_store second_hand_store',d='sporting_goods_store',r='restaurant fast_food_restaurant bar',k='casual_eatery cafe coffee_shop smoothie_juice_bar non_alcoholic_beverage_venue',s='food_and_beverage_store superstore convenience_store warehouse_club_store discount_store',
 f='pharmacy_and_drug_store',e='electronics_store',b='personal_care_and_beauty_store wellness_service',h='personal_or_beauty_service',l='books_music_and_video_store toys_and_games_store flowers_and_gifts_store arts_crafts_and_hobby_store specialty_store',
 x='hardware_home_and_garden_store',j='vision_or_eye_care_clinic',v='bank_or_credit_union shipping_or_delivery_service laundry_service travel_service printing_service animal_and_pet_store telecommunications_service',g='gym movie_theater')
CAT={k:g for g,l in GR.items() for k in l.split()}
sem=lambda s:unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()
def limpa(n):
    n=re.sub(r'\s*[|(–].*$','',n);n=re.split(r'\s+[-/]+\s+|\s*,\s*',n)[0]
    n=re.sub(r"\s+(C\.? ?C\.? ?)?(Centro Comercial |Centro )?(Colombo|Fonte Nova|(?<!de )Benfica)( Lisboa)?$|\s+(Lisboa|Lisbon)( Centro)?( Colombo)?$|\s+C\.?C\.?( Colombo)?$|^Lojas? (?=Mr|MEO|NOS|Huawei|Dyson|IQOS|CTT)|\s+(Kidstore|Portugal|Store|Store Lisbon|Official Store|Shop)$",'',n.strip(),flags=re.I)
    return n.strip(' -')
FORA=re.compile(r'century|c21|torre |fujitsu|capgemini|majorel|servier|bnp|cetelem|sonae|advancecare|barclay|nickel|estaciona|zona de fum|praca|metropolit|squash|capoeira|starwash|verificar|myforce|midas|auto sesimbra|geostar|photo-me|agencia|hospital|centro (colombo|comercial)|colombo mall|^colombo$|sat colombo|lisboa(n)? |^lisb|macmoda|restaurant$|worten c|carpark|parque|imax|estadio|western|escola|charcutaria|estudio solar|perrutte|kaizer|quiosque da cox|obey|dental|dentario|clinica|laboratorio|centros unico|acp|cacifo|nickel|gas_|pc.?clinic|widex|dr\. well|hubside|farturas|liberjoia|marques|it market|era |e\.s\.|amazon|espaco tv|make it|jeep|onitsuka|sushicorner|desconhec|pluricos|findor|taste of india iii|fernanda|dji|cortes de l|sanja|galeria com|a brincar|celditor|oriente-se|cross col|fabrica de ch|mi store port|capadocia|redken|brown bar|dupe|restaurante$|triumph fonte|zuky|jogo')
# nomes corrigidos e lojas grandes (A.xxx na numeração do Colombo)
NOME={'fnac':('FNAC','l'),'mais optica':('MaisOptica','j'),'multiopticas':('MultiOpticas','j'),'grandoptical':('GrandOptical','j'),'pandora':('Pandora','j'),'swarovski':('Swarovski','j'),'montblanc':('Montblanc','j'),'torres joalheiros':('Torres Joalheiros','j'),'oro vivo':('Oro Vivo','j'),'swatch':('Swatch','j'),'one watch company':('One Watch Company','j'),'tous':('TOUS','j'),'claire':("Claire's",'j'),'worten':('Worten','e'),'gleba':('Gleba','k'),'solinca':('Solinca','g'),'colomboland':('ColomboLand','g'),'cinemas nos':('Cinemas NOS','g'),'bowling city':('Bowling City','g'),'loja iqos':('IQOS','v'),'wells':('Wells','f'),"well's":("Well's",'f'),'samsung':('Samsung','e'),'iservices':('iServices','e'),'microsoft':('Microsoft','e'),'mi store':('Mi Store','e'),'gms':('GMS','e'),'la casa de las c':('La Casa de las Carcasas','e'),'oakberry':('Oakberry','k'),'fc porto':('FC Porto Store','d'),'loja verde':('Loja Verde Sporting','d'),'ericeira':('Ericeira Surf & Skate','d'),'nike':('Nike','d'),'jd sports':('JD Sports','d'),'adidas':('adidas Originals','d'),'foot locker':('Foot Locker','d'),'skechers':('Skechers','d'),'new balance':('New Balance','d'),'vans':('Vans','d'),'merrell':('Merrell','d'),'asics':('ASICS','d'),'geox':('Geox','d'),'clarks':('Clarks','d'),'ecco':('ECCO','d'),'bata':('Bata','d'),'timberland':('Timberland','d'),'primark':('Primark','c'),'wink':('Wink','h'),'the barber':('The Barber Company','h'),'american tour':('American Tourister','c'),'lacoste':('Lacoste','c'),"l'occitane":("L'Occitane",'b'),'nespresso':('Nespresso','k'),'nosso cafe':('Nosso Café','k'),'pastelaria versailles':('Pastelaria Versailles','k'),'passe partout':('Passe Partout','x'),'aki':('AKI','x'),'area':('Área','x'),'bstrong':('BStrong','d'),'jean louis':('Jean Louis David','h'),'boutique lindt':('Lindt','k'),'giovanni galli':('Giovanni Galli','c'),'hugo boss':('BOSS','c'),'boss':('BOSS','c'),'quatro patas':('Quatro Patas','v'),'intimissimi':('Intimissimi','c'),'mr. blue':('Mr. Blue','c'),'lojas mr':('Mr. Blue','c'),'le creuset':('Le Creuset','x'),'praca':('',''),'perfumaria equ':('Equivalenza','b'),'perfumes':('Perfumes & Companhia','b'),'perfumaria dou':('Douglas','b'),'douglas':('Douglas','b'),'lush':('Lush','b'),'zu':('ZU','v'),'pretam':('',''),'united col':('Benetton','c'),'mcdonald':("McDonald's",'r'),'cervejaria portug':('Portugália','r'),'primor':('Primor','b'),'pimkie':('PIMKIE','c'),'lojas ctt':('CTT','v'),'ctt':('CTT','v'),'ponto ctt':('CTT','v'),'note':('note!','l'),'pedro del':('Pedro del Hierro','c'),'mayoral':('Mayoral','c'),'celeiro':('Celeiro','s'),'terra pura':('Terra Pura','s'),'casa havan':('Casa Havaneza','v'),'joshua':("Joshua's",'r'),'poke house':('Poke House','r'),'italian burg':('Italian Burger House','r'),'la brasserie':("L'Entrecôte",'r'),'foster':("Foster's Hollywood",'r'),'mais ':('',''),'pepe jeans':('Pepe Jeans','c'),'samsonite':('Samsonite','c'),'vista alegre':('Vista Alegre','x'),'kiko':('KIKO Milano','b'),'mac cos':('MAC Cosmetics','b'),'rituals':('Rituals','b'),'sr. frango':('Sr. Frango da Guia','r'),'guacamole':('Guacamole','r'),'charme':('Charme','k'),'pastelaria charme':('Charme','k'),'cupido':('Cupido Café','k'),'vitaminas & c':('Vitaminas','r'),'vitaminas':('Vitaminas','r'),'burger king':('Burger King','r'),'h3':('h3','r'),'pingo doce':('Pingo Doce','s'),'opticalia':('Opticalia','j'),'kimura':('Kimura','r'),'the body shop':('The Body Shop','b'),'leroy':('Leroy Merlin','x'),'chimarrao':('Chimarrão','r'),'farmacia colombo':('Farmácia Colombo','f'),'viva':('Viva','x'),'fitness hut':('Fitness Hut','g'),'triumph':('Triumph','c'),'springfield':('Springfield','c'),'moldura':('Moldura Minuto','x'),'millennium':('Millennium bcp','v'),'activobank':('ActivoBank','v'),'natura sel':('Natura Selection','l'),'magnolia':('Magnolia','c'),'clic clac':('Clic Clac','d'),'galeria arte':('Galeria Arte','x')}
ANC='FNAC|Primark|Continente|Worten|Sport Zone|Zara|C&A|H&M|Cinemas NOS|Bowling City|ColomboLand|Solinca|AKI|Leroy Merlin|Pingo Doce|Toys R Us'.split('|')
PISO={'Cinemas NOS':2,'Bowling City':2,'Continente':0,'Leroy Merlin':0,'Worten':0,'Solinca':1,'note!':0,'IQOS':0,'Zara':1,'FNAC':1,'Primark':1}
def piso(a,n,g):
    if n in PISO:return PISO[n],1
    if re.search(r'piso\s*-\s*1|0\.5\d\d|quiosque',a,re.I):return -1,1
    m=re.search(r'\b([012])[.,]\s?\d{2,3}',a) or re.search(r'(?:loja|lj\.?|unit|local|colombo|n[ºo°]|q\.?)\s*(?:n[ºo°])?\s*([012])\d{3}\b',a,re.I) or re.search(r'piso\s*\+?0?([012])\b',a,re.I) or re.search(r'A[ .-]*([012])\s?\d\d\b',a)
    if m:return int(m.group(1)),1
    if re.search(r'first,? floor',a,re.I):return 1,1
    if re.search(r'\b(loja|lj|local)\.?\s*(n[ºo°])?\s*\d{2,3}\b',a,re.I):return 0,1
    return (2 if g=='r' else None),0
L=[]
for q in pq.read_table(sys.argv[1]).to_pylist():
    g=wkb.loads(q['geometry']) if isinstance(q['geometry'],bytes) else q['geometry'];a=((q['addresses'] or [{}])[0] or {}).get('freeform') or ''
    if q['operating_status']=='permanently_closed':continue
    L.append(dict(n0=q['names']['primary'],c=CAT.get(q['basic_category']),a=a,x=(g.x-LO0)*KX,z=(LA0-g.y)*KZ,k=q['confidence']))
def nome(o):
    s=sem(o['n0'])
    for k,(n,g) in NOME.items():
        if n and s.startswith(k):return n,g
    if s.startswith('zara home'):return 'Zara Home','x'
    return limpa(o['n0']),o['c']
def centro(teste,cx,cz,pisos):
    r={}
    for o in sorted(L,key=lambda o:-o['k']):
        if not teste(o) or FORA.search(sem(o['n0'])):continue
        n,g=nome(o)
        if not g or o['k']<.3 or len(n)<2:continue
        p,certo=piso(o['a'],n,g) if pisos>1 else (0,1)
        if p==-1:continue
        k=re.sub(r'[^a-z0-9]','',sem(n));v=r.get(k)
        if v:
            if certo and not v[5]:v[2],v[5]=p,1
            continue
        r[k]=[n,g,p,round(o['x']),round(o['z']),certo,1 if n in ANC else 0]
    l=list(r.values())
    for v in l:
        if v[2] is None: # sem número: vai para o piso 0 ou 1 com menos lojas
            v[2]=min((0,1),key=lambda f:sum((1+2*w[6]) for w in l if w[2]==f))
    for v in l:v[3]=min(cx+190,max(cx-190,v[3]));v[4]=min(cz+190,max(cz-190,v[4]))
    return l
col=centro(lambda o:'olombo' in o['a']+o['n0'] and not('Loures' in o['a']) or 720<o['x']<1160 and -605<o['z']<-340,885,-495,3)
fn=centro(lambda o:('503' in o['a'] or 'onte Nova' in o['a']+o['n0']) and 690<o['x']<830 and 150<o['z']<280,763,227,1)
rua=[];visto=set()
for o in sorted(L,key=lambda o:-o['k']):
    if 'olombo' in o['a'] or 720<o['x']<1160 and -605<o['z']<-340 or 'onte Nova' in o['a'] or o['k']<.5:continue
    n,g=nome(o)
    if not g or g=='g' or not 2<len(n)<27 or re.search(r'century|c21|parque|estacion|dr\.|dra\.',sem(n)):continue
    k=(sem(n),round(o['x']/30),round(o['z']/30))
    if k in visto:continue
    visto.add(k);rua.append([n,g,round(o['x'],1),round(o['z'],1)])
# oficinas, lavagens e bombas: onde se repara, pinta e lava o carro
OF=[]
for q in sorted(pq.read_table(sys.argv[1]).to_pylist(),key=lambda q:-q['confidence']):
    t=(q['taxonomy'] or {}).get('primary');k={'automotive_repair':'o','tire_dealer_and_repair':'o','auto_glass_service':'o','gas_station':'b'}.get(t);n=q['names']['primary']
    if not k or q['operating_status']=='permanently_closed' or q['confidence']<.6 or re.search('midas|teka|colombo|topcar|top car',sem(n)):continue
    g=wkb.loads(q['geometry']) if isinstance(q['geometry'],bytes) else q['geometry'];a=((q['addresses'] or [{}])[0] or {}).get('freeform') or ''
    x,z=(g.x-LO0)*KX,(LA0-g.y)*KZ
    if 'olombo' in a or abs(x)>1650 or abs(z)>1200 or any(math.hypot(o[2]-x,o[3]-z)<60 for o in OF):continue
    n=re.sub(r'^Estação de Serviço |^E\.S\. .*(?=Repsol)','',re.split(r' [-|] |, ',n)[0]);n=n.strip()
    while len(n)>26:n=re.sub(r'( de| &)?$','',n.rsplit(' ',1)[0])
    OF.append([n,k,round(x,1),round(z,1)])
json.dump({'oficinas':OF,'fonte':'Overture Maps Foundation, places','colombo':col,'fontenova':fn,'rua':rua},open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
for f in (0,1,2):print(f,sum(v[2]==f for v in col),' '.join(v[0]+('' if v[5] else '?')+':'+v[1]+',' for v in col if v[2]==f))
print('FN',len(fn),[v[0]+':'+v[1] for v in fn]);print(len(rua),[r[0] for r in rua[:60]])
print(len(OF),[o[:2] for o in OF])
