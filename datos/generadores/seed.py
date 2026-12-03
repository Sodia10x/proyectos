import json, math, io, base64, random
from datetime import datetime, timedelta, timezone
from PIL import Image, ImageDraw, ImageFont
random.seed(3)
B=json.load(open('base.json')); CAT={c['c']:c for c in B['cat']}
NOW=datetime(2026,12,1,19,0,tzinfo=timezone.utc)
def ago(d=0,h=0,m=0): return (NOW-timedelta(days=d,hours=h,minutes=m)).isoformat().replace('+00:00','Z')
def kit(t,tam):
    out=[]
    for k in B['kits']:
        if k['t']!=t: continue
        if k['desde'] is not None and tam<k['desde']: continue
        if k['hasta'] is not None and tam>k['hasta']: continue
        v=k['b']+k['per']*tam
        u=CAT[k['c']]['u']
        v=max(10,round(v/10)*10) if u=='m' else max(1,math.ceil(v-1e-9))
        out.append({'c':k['c'],'q':v})
    return out
def font(s):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        try: return ImageFont.truetype(f,s)
        except: pass
    return ImageFont.load_default()
def thumb(kind,label,seed):
    r=random.Random(seed); W,H=320,240
    bg=(r.randint(150,190),)*3
    im=Image.new('RGB',(W,H),(178,182,176)); d=ImageDraw.Draw(im)
    for y in range(0,H,8): d.line([(0,y),(W,y+r.randint(-3,3))],fill=(170+r.randint(-6,6),174,168))
    if kind=='tablero':
        d.rectangle([90,30,230,215],fill=(205,208,212),outline=(90,90,90),width=3)
        for i in range(7):
            y=50+i*22; d.rectangle([110,y,155,y+14],fill=(40,40,40)); d.rectangle([165,y,210,y+14],fill=(40,40,40))
            if 'después' in label or 'marcado' in label:
                d.rectangle([112,y+15,153,y+20],fill=(250,250,250)); d.rectangle([167,y+15,208,y+20],fill=(250,250,250))
        if 'antes' in label:
            for i in range(9): d.line([(r.randint(80,240),r.randint(20,220)),(r.randint(80,240),r.randint(20,220))],fill=(r.choice([(200,30,30),(30,30,200),(20,20,20)])),width=2)
    elif kind=='rack':
        d.rectangle([110,20,210,225],fill=(30,32,36)); 
        for i in range(8): d.rectangle([118,30+i*24,202,44+i*24],fill=(70,75,80))
        for i in range(8):
            for j in range(10): d.point((122+j*8,37+i*24),fill=(90,200,90))
    elif kind=='ups':
        d.rectangle([120,50,200,220],fill=(40,40,44)); d.rectangle([135,70,185,95],fill=(80,160,220)); d.ellipse([150,110,170,130],fill=(90,200,90))
    elif kind=='acceso':
        d.rectangle([60,20,180,230],fill=(150,110,70)); d.rectangle([190,90,230,150],fill=(30,30,30)); d.rectangle([198,100,222,118],fill=(80,160,220))
    d.rectangle([0,H-30,W,H],fill=(0,0,0)); d.text((8,H-24),label,fill=(255,255,255),font=font(14))
    d.text((W-122,6),'FOTO DE EJEMPLO',fill=(255,255,255),font=font(12))
    b=io.BytesIO(); im.save(b,'JPEG',quality=58); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
def firma():
    im=Image.new('RGB',(300,110),(255,255,255)); d=ImageDraw.Draw(im); pts=[]
    for i in range(60):
        x=20+i*4.3; y=60+25*math.sin(i/4.0)*math.cos(i/9.0)+(i%7)
        pts.append((x,y))
    d.line(pts,fill=(20,40,120),width=3); d.line([(30,92),(270,88)],fill=(20,40,120),width=2)
    b=io.BytesIO(); im.save(b,'PNG',optimize=True); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()

TEC=[dict(id='T01',n='Carlos P.',zona='Barranquilla norte',cel='300 000 0001'),dict(id='T02',n='Luis O.',zona='Barranquilla sur',cel='300 000 0002'),
     dict(id='T03',n='Andrés R.',zona='Soledad / Malambo',cel='300 000 0003'),dict(id='T04',n='Yesid M.',zona='Puerto Colombia',cel='300 000 0004')]
P=[]; R=[]; V=[]; C=[]; N=[]
def proy(id,nom,cli,t,tam,sitio,tecs,estado,creado,restr=''): P.append(dict(id=id,nombre=nom,cliente=cli,tipo=t,tam=tam,sitio=sitio,tecnicos=tecs,estado=estado,creado=creado,restriccion=restr,montadoPor=next(x['n'] for x in TEC if x['id']==tecs[0])))
def req(id,p,estado,items,creado,por,cots=(),urg=False,nota='',adic=False,notaDev='',hist=(),aj=()):
    R.append(dict(id=id,proyecto=p,estado=estado,items=items,creado=creado,por=por,cots=list(cots),urgente=urg,nota=nota,adicional=adic,notaDev=notaDev,hist=list(hist),ajustes=list(aj)))
def h(f,q,t): return dict(f=f,quien=q,txt=t)
# P-015 cerrado
proy('P-2026-015','CCTV recepción y parqueadero','Clínica del Prado (ejemplo)','cctv',6,'Cl. 70 #45-20','T01'.split(),'cerrado',ago(30))
req('R-2026-0046','P-2026-015','recibido',kit('cctv',6),ago(29),'Carlos P.',[dict(prov='Distribuidora Caribe (ejemplo)',valor=4980000),dict(prov='Eléctricos del Norte (ejemplo)',valor=5210000)],hist=[h(ago(29),'Carlos P.','Montó el requerimiento'),h(ago(28),'Ingeniero','Aprobó'),h(ago(26),'Almacén','Despachó'),h(ago(25),'Carlos P.','Confirmó recibido')])
# P-016 entregado
proy('P-2026-016','Cambio de tablero principal','Edificio Altos del Prado (ejemplo)','tablero',12,'Cra. 53 #76-115','T02'.split(),'entregado',ago(12),'Corte de energía solo sábado')
req('R-2026-0049','P-2026-016','recibido',kit('tablero',12),ago(12),'Luis O.',[dict(prov='Eléctricos del Norte (ejemplo)',valor=1890000),dict(prov='Ferretería Industrial (ejemplo)',valor=1985000)],hist=[h(ago(12),'Luis O.','Montó el requerimiento'),h(ago(11),'Ingeniero','Aprobó con 1 ajuste'),h(ago(9),'Almacén','Despachó'),h(ago(8),'Luis O.','Confirmó recibido')])
req('R-2026-0050','P-2026-016','recibido',[{'c':'E14','q':48}],ago(5),'Luis O.',[dict(prov='Eléctricos del Norte (ejemplo)',valor=21600),dict(prov='Ferretería Industrial (ejemplo)',valor=24000)],adic=True,urg=True,nota='Faltaron terminales',hist=[h(ago(5),'Luis O.','Pidió adicional urgente'),h(ago(5,-2),'Ingeniero','Aprobó'),h(ago(4),'Almacén','Despachó'),h(ago(4,-3),'Luis O.','Confirmó recibido')])
V.append(dict(id='V-0101',proyecto='P-2026-016',tecnico='Luis O.',fecha=ago(6),avance=40,nota='Tablero viejo desmontado, tubería lista.',fotos=[dict(thumb=thumb('tablero','Tablero antes',1))]))
V.append(dict(id='V-0104',proyecto='P-2026-016',tecnico='Luis O.',fecha=ago(3),avance=90,nota='Tablero instalado, falta marquillar.',fotos=[]))
C.append(dict(id='P-2026-016',proyecto='P-2026-016',tecnico='Luis O.',fecha=ago(1,3),estado='por_revisar',
  checklist=dict(circuitos=True,pruebas=True,limpieza=True,epp=True,explicacion=True),
  breakers=[dict(n='1',d='Iluminación hall'),dict(n='2-4',d='Aire recepción (2x30 A)'),dict(n='5',d='Tomas portería'),dict(n='6',d='Bombas de agua'),dict(n='7',d='Ascensor – control'),dict(n='8',d='Reserva')],
  recibe=dict(nombre='Administración del edificio (ejemplo)',cargo='Administradora'),nota='Se explicó al vigilante de turno dónde quedan aires y bombas.',
  firma=firma(),fotos=[dict(thumb=thumb('tablero','Tablero después – marcado',2)),dict(thumb=thumb('tablero','Detalle breakers marcados',3))]))
# P-017 acceso, sin reporte 4 días
proy('P-2026-017','Control de acceso oficinas','Constructora Caribe (ejemplo)','acceso',2,'Cra. 51B #79-34 piso 7','T01'.split(),'en_ejecucion',ago(10))
req('R-2026-0052','P-2026-017','recibido',kit('acceso',2),ago(10),'Carlos P.',[dict(prov='Seguridad Total (ejemplo)',valor=3420000),dict(prov='Distribuidora Caribe (ejemplo)',valor=3580000)],hist=[h(ago(10),'Carlos P.','Montó el requerimiento'),h(ago(9),'Ingeniero','Aprobó'),h(ago(7),'Almacén','Despachó'),h(ago(6),'Carlos P.','Confirmó recibido')])
V.append(dict(id='V-0102',proyecto='P-2026-017',tecnico='Carlos P.',fecha=ago(4,2),avance=35,nota='Cableado de lectoras listo; falta instalar cerraduras.',fotos=[dict(thumb=thumb('acceso','Puerta principal',4))]))
# P-018 UPS despachado
proy('P-2026-018','UPS para cuarto de servidores','Colegio La Salle (ejemplo)','ups',8,'Cl. 76 #45-100','T04'.split(),'en_ejecucion',ago(6))
req('R-2026-0055','P-2026-018','despachado',kit('ups',8),ago(6),'Yesid M.',[dict(prov='Energía Segura (ejemplo)',valor=4720000),dict(prov='Eléctricos del Norte (ejemplo)',valor=4890000)],hist=[h(ago(6),'Yesid M.','Montó el requerimiento'),h(ago(5),'Ingeniero','Aprobó'),h(ago(0,20),'Almacén','Compró y despachó')])
V.append(dict(id='V-0103',proyecto='P-2026-018',tecnico='Yesid M.',fecha=ago(1,1),avance=20,nota='Se tendió acometida; esperando UPS.',fotos=[dict(thumb=thumb('ups','Ubicación de la UPS',5))]))
# P-019 red
proy('P-2026-019','Puntos de red sala de juntas','Hotel Puerta del Mar (ejemplo)','red',24,'Cra. 2 #9-35','T03'.split(),'en_ejecucion',ago(4))
req('R-2026-0057','P-2026-019','aprobado',kit('red',24),ago(4),'Andrés R.',[dict(prov='Redes y Datos (ejemplo)',valor=7150000),dict(prov='Distribuidora Caribe (ejemplo)',valor=7390000)],hist=[h(ago(4),'Andrés R.','Montó el requerimiento'),h(ago(3),'Ingeniero','Aprobó con 2 ajustes'),h(ago(2),'Almacén','Registró 2 cotizaciones')],aj=['Patch cord Cat 6A 3 m: 24 → 12','+ Marquillas para puntos (kit)'])
req('R-2026-0060','P-2026-019','devuelto',[{'c':'R08','q':24}],ago(1,4),'Andrés R.',adic=True,notaDev='Ya van 12 patch cord de 3 m en el R-0057. Si hacen falta más, pide de 1 m: el rack queda al lado de la mesa.',hist=[h(ago(1,4),'Andrés R.','Pidió adicional'),h(ago(1,2),'Ingeniero','Devolvió con nota')])
V.append(dict(id='V-0105',proyecto='P-2026-019',tecnico='Andrés R.',fecha=ago(0,5),avance=30,nota='Canaleta instalada en el 60 % del recorrido.',fotos=[dict(thumb=thumb('rack','Gabinete ubicado',6))]))
# P-020 cctv
proy('P-2026-020','CCTV perimetral bodega','Bodega Siapé (ejemplo)','cctv',12,'Vía 40 #73-290','T02 T03'.split(),'planeacion',ago(3))
req('R-2026-0058','P-2026-020','aprobado',kit('cctv',12),ago(3),'Luis O.',[dict(prov='Distribuidora Caribe (ejemplo)',valor=9780000)],hist=[h(ago(3),'Luis O.','Montó el requerimiento'),h(ago(2),'Ingeniero','Aprobó'),h(ago(1),'Almacén','Registró 1 cotización')])
# P-021 tablero 14 por aprobar (se reemplaza creado al sembrar)
proy('P-2026-021','Tablero para aires – piso 3','Clínica del Prado (ejemplo)','tablero',14,'Cl. 70 #45-20 piso 3','T01'.split(),'planeacion',ago(0,1),'Solo de noche, después de las 8 p. m.')
k=[i for i in kit('tablero',14) if i['c'] not in ('E14','E15','E16')]
for i in k:
    if i['c']=='E07': i['q']=80
req('R-2026-0061','P-2026-021','por_aprobar',k,ago(0,0,20),'Carlos P.',nota='Visita hecha hoy. Tablero existente no sirve.',hist=[h(ago(0,0,20),'Carlos P.','Montó el requerimiento')])
# P-022 banco de baterías
proy('P-2026-022','Banco de baterías para UPS existente','Colegio La Salle (ejemplo)','ups',4,'Cl. 76 #45-100 – cuarto técnico','T04'.split(),'planeacion',ago(0,3))
N.append(dict(id='N-001',n='Cable  encauchetado 3x10 awg',u='m',cat='Eléctrico',por='Luis O.',fecha=ago(2),estado='provisional',parecido='U04',proyecto='P-2026-020'))
seed=dict(tecnicos=TEC,proyectos=P,reqs=R,visitas=V,cierres=C,nuevos=N)
json.dump(seed,open('seed.json','w'),ensure_ascii=False)
print(len(json.dumps(seed))//1024,'KB', [ (r['id'],len(r['items'])) for r in R])
