import openpyxl, json, random, unicodedata, re
random.seed(7)
src=openpyxl.load_workbook('SODIA_catalogo_y_kits.xlsx',data_only=True)
def rows(ws): return [r for r in src[ws].iter_rows(min_row=2,values_only=True) if r[0]]
base=[dict(c=r[0],n=r[1],u=r[2],cat=r[3],p=r[4]) for r in rows('Catalogo')]
kits=[dict(t=r[0],c=r[1],b=r[4],per=r[5],desde=r[6],hasta=r[7],olv=(r[8]=='Sí')) for r in rows('Kits por tipo')]
tipos=[dict(t=r[0],n=r[1],u=r[2],tip=r[3]) for r in rows('Tipos de trabajo')]
hist=[dict(o=r[0],nom=r[1],cli=r[2],t=r[3],tam=r[4],mes=r[5],c=r[6],q=r[9],ad=(r[10]=='Sí')) for r in rows('Obras pasadas')]
def norm(s): s=unicodedata.normalize('NFD',s.lower()); s=''.join(ch for ch in s if unicodedata.category(ch)!='Mn'); return re.sub(r'\s+',' ',re.sub(r'[^a-z0-9/"., x-]',' ',s)).strip()
seen={norm(b['n']) for b in base}
cat=list(base); cnt={}
def add(pref,n,u,c,p):
    k=norm(n)
    if k in seen: return
    seen.add(k); cnt[pref]=cnt.get(pref,{'E':19,'C':10,'R':10,'U':6,'A':5}.get(pref,0))+1
    cat.append(dict(c=f"{pref}{cnt[pref]:02d}" if cnt[pref]<100 else f"{pref}{cnt[pref]}",n=n,u=u,cat=c,p=int(round(p,-2))))
for g,pr in [('14',2300),('12',3100),('10',4800),('8',7900),('6',12500),('4',19800),('2',31000),('1/0',52000)]:
    add('E',f'Cable THHN/THWN-2 No. {g} AWG','m','Eléctrico',pr)
for c,pr in [('2x12',7800),('3x12',10200),('3x10',14500),('3x8',22500),('4x8',29500),('4x6',43000)]:
    add('E',f'Cable encauchetado {c} AWG','m','Eléctrico',pr)
for a in [15,20,30,40,50]: add('E',f'Breaker enchufable 1x{a} A','und','Eléctrico',22000+ (a>30)*6000)
for a in [20,30,40,50,60,70]: add('E',f'Breaker enchufable 2x{a} A','und','Eléctrico',68000+(a-20)*900)
for a in [20,30,40,50,60,80,100]: add('E',f'Breaker enchufable 3x{a} A','und','Eléctrico',145000+(a-20)*2100)
for a in [6,10,16,20,25,32,40,63]:
    add('E',f'Breaker riel DIN 1P {a} A','und','Eléctrico',18000+a*250); add('E',f'Breaker riel DIN 2P {a} A','und','Eléctrico',52000+a*600)
for n in [4,8,12,18,24]: add('E',f'Tablero monofásico {n} circuitos con puerta','und','Eléctrico',120000+n*14000)
for n in [12,18,24,30,36,42]: add('E',f'Tablero trifásico {n} circuitos con puerta','und','Eléctrico',380000+n*17000)
for a in [100,150,225]: add('E',f'Totalizador trifásico {a} A','und','Eléctrico',420000+a*2600)
for a in [9,18,25,32]: add('E',f'Contactor tripolar {a} A bobina 220 V','und','Eléctrico',95000+a*3200)
for n,pr in [('DPS monofásico 40 kA',165000),('DPS trifásico 40 kA',420000),('Barraje de neutro 12 puntos',32000),('Barraje de tierra 24 puntos',58000),
             ('Tomacorriente doble con polo a tierra 15 A',9500),('Tomacorriente doble GFCI 20 A',78000),('Tomacorriente 220 V 30 A',42000),
             ('Interruptor sencillo',8500),('Interruptor doble',12500),('Interruptor conmutable',14000),('Panel LED 60x60 40 W',96000),
             ('Bala LED 12 W',23000),('Reflector LED 50 W',85000),('Reflector LED 100 W',145000),('Reflector LED 150 W',210000),
             ('Fotocelda 220 V',38000),('Timer digital riel DIN',89000),('Bornera riel DIN 4 mm',2600),('Riel DIN perforado 1 m',9000),
             ('Medidor trifásico electrónico',380000),('Varilla de cobre para puesta a tierra 2,4 m',98000),('Soldadura exotérmica (carga 90)',42000),
             ('Cable de cobre desnudo No. 2 AWG','m'),]:
    if isinstance(pr,str): add('E',n,pr,'Eléctrico',24000)
    else: add('E',n,'und','Eléctrico',pr)
for t,pr in [('Terminal de ojo para cable 14-16 AWG',380),('Terminal de pin para cable 12-10 AWG',420),('Terminal de ojo para cable 8 AWG',1900),
             ('Terminal de ojo para cable 6 AWG',2600),('Terminal de ponchar para cable 2 AWG',6800),('Empalme de resorte (capuchón) mediano',350)]:
    add('E',t,'und','Consumibles',pr)
for d,pr in [('1/2"',15000),('3/4"',21000),('1"',32000),('1 1/4"',46000),('1 1/2"',58000),('2"',76000)]:
    add('E',f'Tubería EMT {d} x 3 m','tramo','Canalización',pr); add('E',f'Curva EMT {d}','und','Canalización',pr*0.3)
    add('E',f'Unión EMT {d}','und','Canalización',pr*0.09); add('E',f'Conector EMT {d}','und','Canalización',pr*0.08)
    add('E',f'Tubería PVC conduit {d} x 3 m','tramo','Canalización',pr*0.55); add('E',f'Coraza flexible {d}','m','Canalización',pr*0.25)
for n,pr in [('Caja 2x4 metálica',2200),('Caja 4x4 metálica',4200),('Caja 5800 metálica',5200),('Caja de paso 20x20x10 cm',32000),('Caja de paso 30x30x15 cm',56000),
             ('Bandeja portacables tipo malla 10 cm (3 m)',62000),('Bandeja portacables tipo malla 20 cm (3 m)',88000),('Bandeja portacables tipo malla 30 cm (3 m)',115000),
             ('Abrazadera tipo omega 3/4"',900),('Abrazadera tipo omega 1"',1200),('Varilla roscada 3/8" x 1 m',6500),('Canaleta 20x12 (2 m)',6500),('Canaleta 60x40 con división (2 m)',29000),('Canaleta 100x45 con división (2 m)',46000)]:
    add('E',n,'und' if 'Bandeja' not in n and 'Canaleta' not in n else 'tramo','Canalización',pr)
for cat_,pr in [('5e',1500),('6',2100),('6A',4200)]:
    add('R',f'Cable UTP Cat {cat_} interior','m','Redes',pr)
add('R','Cable UTP Cat 6 exterior doble chaqueta','m','Redes',3200)
for cat_,pr in [('5e',9000),('6',16000)]: add('R',f'Jack Cat {cat_}','und','Redes',pr)
for n,pr in [('Face plate sencillo',4500),('Face plate cuádruple',9500)]: add('R',n,'und','Redes',pr)
for p_,pr in [(24,240000),(48,480000)]:
    add('R',f'Patch panel {p_} puertos Cat 6','und','Redes',pr)
add('R','Patch panel 48 puertos Cat 6A','und','Redes',820000)
for l in ['1','2','3','5']:
    add('R',f'Patch cord Cat 6 {l} m','und','Redes',7000+int(l)*1800); add('R',f'Patch cord Cat 6A {l} m','und','Redes',12000+int(l)*3000)
for u_,pr in [(6,380000),(12,690000),(18,980000)]: add('R',f'Gabinete de pared {u_}U','und','Redes',pr)
add('R','Rack de piso 42U 19" con puerta','und','Redes',2650000); add('R','Organizador vertical 42U','und','Redes',310000)
add('R','Multitoma horizontal para rack 8 salidas','und','Redes',125000); add('R','Bandeja fija para rack 1U','und','Redes',68000)
for p_,pr in [(8,180000),(24,620000),(48,1450000)]: add('R',f'Switch administrable {p_} puertos','und','Redes',pr)
for p_,pr in [(8,420000),(24,1850000)]: add('R',f'Switch PoE {p_} puertos','und','Redes',pr)
for n,pr in [('Access point Wi-Fi 6 de techo',520000),('Access point Wi-Fi 6 exterior',890000),('ODF 12 puertos SC',340000),
             ('Cable fibra óptica monomodo 12 hilos','m'),('Pigtail SC monomodo',9000),('Patch cord fibra SC-LC 3 m',32000),
             ('Bandeja de empalme fibra',58000),('Router empresarial doble WAN',780000),('Convertidor de medios fibra/cobre',210000)]:
    if isinstance(pr,str): add('R',n,pr,'Redes',5200)
    else: add('R',n,'und','Redes',pr)
for mp,d,b in [(2,180000,195000),(8,520000,560000)]:
    add('C',f'Cámara IP domo {mp} MP PoE','und','CCTV',d); add('C',f'Cámara IP bala {mp} MP PoE exterior','und','CCTV',b)
add('C','Cámara IP PTZ 4 MP 25x','und','CCTV',3200000); add('C','Cámara IP fisheye 12 MP','und','CCTV',1350000)
add('C','Cámara análoga domo 2 MP','und','CCTV',98000); add('C','Cámara análoga bala 2 MP','und','CCTV',105000)
for ch,pr in [(4,420000),(8,760000),(32,3100000)]: add('C',f'NVR {ch} canales PoE','und','CCTV',pr)
for ch,pr in [(8,520000),(16,890000)]: add('C',f'DVR {ch} canales','und','CCTV',pr)
for tb,pr in [(1,240000),(2,320000),(6,760000),(8,980000)]: add('C',f'Disco duro {tb} TB videovigilancia','und','CCTV',pr)
for n,pr in [('Balun de video pasivo (par)',18000),('Fuente 12 V 10 A para cámaras',95000),('Brazo de pared para cámara domo',42000),
             ('Monitor 24" para CCTV',540000),('Monitor 32" para CCTV',890000),('Inyector PoE 30 W',75000),('Conector BNC de presión',2500),('Cable coaxial RG59 + poder','m')]:
    if isinstance(pr,str): add('C',n,pr,'CCTV',1900)
    else: add('C',n,'und','CCTV',pr)
for n,pr in [('Panel de alarma 8 zonas',420000),('Panel de alarma 16 zonas',690000),('Teclado LCD para alarma',260000),('Sensor de movimiento PIR',58000),
             ('Sensor PIR doble tecnología exterior',240000),('Contacto magnético de superficie',12000),('Contacto magnético industrial',48000),
             ('Sirena exterior con estrobo',145000),('Sirena interior 15 W',38000),('Detector de humo fotoeléctrico',85000),('Pulsador de pánico',32000),
             ('Comunicador GSM/IP para alarma',480000),('Cable de alarma 4x22 AWG','m'),('Cable de alarma 2x18 AWG','m')]:
    if isinstance(pr,str): add('A',n,pr,'Alarmas',1600 if '4x22' in n else 1900)
    else: add('A',n,'und','Alarmas',pr)
for n,pr in [('Controladora de acceso 1 puerta',520000),('Controladora de acceso 4 puertas',1650000),('Lectora biométrica de huella',690000),
             ('Lectora de proximidad con teclado',340000),('Cerradura electromagnética 300 lb',150000),('Cerradura electromagnética 1200 lb',420000),
             ('Cerradura eléctrica de sobreponer',260000),('Soporte en L para cerradura 600 lb',48000),('Botón de salida sin contacto',68000),
             ('Pulsador de emergencia rompe vidrio',72000),('Tarjeta de proximidad 125 kHz',4500),('Llavero de proximidad 125 kHz',5500),
             ('Brazo hidráulico para puerta',185000),('Torniquete trípode',6800000),('Barrera vehicular 3 m',5200000),('Video portero IP',980000)]:
    add('A',n,'und','Control de acceso',pr)
for k,pr in [(1,1350000),(2,2600000),(10,14800000)]: add('U',f'UPS online {k} kVA','und','Energía regulada',pr)
add('U','UPS interactiva 1,5 kVA rack 2U','und','Energía regulada',1650000)
for ah,pr in [(7,68000),(9,82000),(18,165000)]: add('U',f'Batería sellada 12 V {ah} Ah','und','Energía regulada',pr)
for n,pr in [('Transformador de aislamiento 3 kVA',2450000),('Tomacorriente sencillo tierra aislada (naranja)',11000),('PDU vertical 20 A',380000),
             ('Regulador de voltaje 2 kVA',420000),('Cable de batería No. 6 AWG rojo','m'),('Cable de batería No. 6 AWG negro','m')]:
    if isinstance(pr,str): add('U',n,pr,'Energía regulada',12500)
    else: add('U',n,'und','Energía regulada',pr)
for n,u_,pr in [('Amarres plásticos 10 cm (bolsa x100)','bolsa',4500),('Amarres plásticos 30 cm (bolsa x100)','bolsa',15000),('Amarres de velcro (rollo 5 m)','rollo',24000),
                ('Cinta autofundente (rollo)','rollo',26000),('Cinta aislante de colores (kit x5)','kit',28000),('Termoencogible surtido (kit)','kit',32000),
                ('Marquillas para breakers (kit)','paq',22000),('Etiquetas adhesivas para rotuladora','rollo',48000),('Chazos plásticos 1/4" (bolsa x100)','bolsa',7000),
                ('Tornillos drywall 1" (bolsa x100)','bolsa',8000),('Tornillo autoperforante 1/2" (bolsa x100)','bolsa',9500),('Silicona transparente (tubo)','und',14000),
                ('Espuma expansiva (tarro)','und',26000),('Broca para concreto 1/4"','und',9000),('Disco de corte 4 1/2"','und',5500),('Grasa dieléctrica (tubo)','und',22000),
                ('Guía para cable 30 m','und',78000),('Lubricante para cableado (galón)','und',62000),('Sellante cortafuego (tubo)','und',58000)]:
    add('E',n,u_,'Consumibles',pr)
print(len(cat))
# tipos & kits
json.dump(dict(cat=cat,kits=kits,tipos=tipos,hist=hist),open('base.json','w'),ensure_ascii=False)
