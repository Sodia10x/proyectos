import json, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
B=json.load(open('base.json')); S=json.load(open('seed.json'))
CAT={c['c']:c for c in B['cat']}; PRO={p['id']:p for p in S['proyectos']}
TIP={t['t']:t for t in B['tipos']}
wb=openpyxl.Workbook(); wb.remove(wb.active)
F='Arial'
COL={'LEAME':'565656','CONFIG':'9E9E9E','CAMPO':'3D8E2A','OFICINA':'11539C','HISTORIAL':'7A5C2E'}
def sheet(name,grp,headers,rows,widths=None,note=None):
    ws=wb.create_sheet(name); ws.sheet_properties.tabColor=COL[grp]
    r0=1
    if note:
        ws.cell(1,1,note).font=Font(name=F,italic=True,color='565656',size=9); r0=2
    hf=PatternFill('solid',fgColor=COL[grp])
    for j,hd in enumerate(headers,1):
        c=ws.cell(r0,j,hd); c.font=Font(name=F,bold=True,color='FFFFFF'); c.fill=hf; c.alignment=Alignment(vertical='center',wrap_text=True)
    for i,row in enumerate(rows,r0+1):
        for j,v in enumerate(row,1):
            c=ws.cell(i,j,v); c.font=Font(name=F,size=10)
    ws.freeze_panes=ws.cell(r0+1,1)
    for j,w in enumerate(widths or [16]*len(headers),1): ws.column_dimensions[openpyxl.utils.get_column_letter(j)].width=w
    return ws
# LEAME
ws=wb.create_sheet('LEAME'); ws.sheet_properties.tabColor=COL['LEAME']
L=[('SODIA · Base del prototipo de control de proyectos',True),
('Consultorio Intermedio CCB Barranquilla · 10X Thinking · Datos de EJEMPLO (inventados)',False),('',False),
('Cómo está organizado',True),
('CONFIG (gris): lo que SODIA mantiene. El prototipo lee estas hojas con el botón "Sincronizar desde Google Sheets" (Oficina → Catálogo).',False),
('   • CONFIG · Catálogo: hasta 1.000 referencias. Columna Estado: Validado / Provisional / Inactivo.',False),
('   • CONFIG · Kits por tipo: qué lleva cada tipo de trabajo según su tamaño. De aquí sale la lista sugerida.',False),
('   • CONFIG · Tipos de trabajo y CONFIG · Técnicos.',False),
('CAMPO (verde): lo que registra el técnico desde el celular: proyectos montados, requerimientos, visitas con fotos, cierres de obra e ítems nuevos.',False),
('OFICINA (azul): lo que registra la oficina: aprobaciones del ingeniero, cotizaciones y despachos de almacén, revisión de cierres y carga por técnico.',False),
('HISTORIAL (café): obras pasadas. De aquí aprende la revisión automática qué se usa casi siempre y qué se suele olvidar.',False),('',False),
('Cómo se actualiza',True),
('El prototipo guarda el día a día en su propia base de datos. Desde Oficina → Gerencia, el botón "Exportar corte a Google Sheets" crea en la carpeta "03 Reportes" un Sheet nuevo con estas mismas hojas CAMPO y OFICINA.',False),
('Las fotos que toma el técnico se guardan en la carpeta "02 Evidencias de obra".',False),
('Esta hoja es una foto inicial: en producción las tablas viven en la base de datos (Supabase) y el Sheet queda como plantilla de carga y reporte.',False)]
for i,(t,b) in enumerate(L,1):
    c=ws.cell(i,2,t); c.font=Font(name=F,bold=b,size=13 if i==1 else 10,color='1F242C')
ws.column_dimensions['A'].width=3; ws.column_dimensions['B'].width=130
# CONFIG
sheet('CONFIG · Catálogo','CONFIG',['Código','Material','Unidad','Categoría','Precio ref. (COP)','Estado'],
      [[c['c'],c['n'],c['u'],c['cat'],c['p'],'Validado'] for c in B['cat']],[10,52,9,18,16,12])
dv=DataValidation(type='list',formula1='"Validado,Provisional,Inactivo"'); wb['CONFIG · Catálogo'].add_data_validation(dv); dv.add('F2:F1200')
for r in wb['CONFIG · Catálogo'].iter_rows(min_row=2,min_col=5,max_col=5):
    for c in r: c.number_format='$#,##0'
sheet('CONFIG · Kits por tipo','CONFIG',['Tipo','Código','Material','Cant. fija','Cant. por unidad de tamaño','Desde tamaño','Hasta tamaño','Se suele olvidar'],
      [[k['t'],k['c'],CAT[k['c']]['n'],k['b'],k['per'],k['desde'],k['hasta'],'Sí' if k['olv'] else 'No'] for k in B['kits']],[10,10,44,10,14,11,11,14])
sheet('CONFIG · Tipos de trabajo','CONFIG',['Código','Tipo de trabajo','Unidad de tamaño','Tamaño típico'],[[t['t'],t['n'],t['u'],t['tip']] for t in B['tipos']],[12,26,18,14])
sheet('CONFIG · Técnicos','CONFIG',['Código','Nombre','Zona','Celular (ejemplo)','Activo'],[[t['id'],t['n'],t['zona'],t['cel'],'Sí'] for t in S['tecnicos']],[10,16,22,18,8])
# CAMPO
def tipotxt(p): return f"{TIP[p['tipo']]['n']} · {p['tam']} {TIP[p['tipo']]['u']}"
sheet('CAMPO · Proyectos montados','CAMPO',['Proyecto','Nombre','Cliente','Tipo y tamaño','Sitio','Técnicos','Montado por','Fecha','Condiciones del sitio','Estado'],
      [[p['id'],p['nombre'],p['cliente'],tipotxt(p),p['sitio'],', '.join(next(t['n'] for t in S['tecnicos'] if t['id']==x) for x in p['tecnicos']),p['montadoPor'],p['creado'][:10],p['restriccion'],p['estado']] for p in S['proyectos']],[12,30,30,24,26,18,12,11,28,13])
sheet('CAMPO · Requerimientos','CAMPO',['Requerimiento','Proyecto','Pedido por','Fecha','Urgente','Adicional','N.º ítems','Nota del técnico','Estado actual'],
      [[r['id'],r['proyecto'],r['por'],r['creado'][:10],'Sí' if r['urgente'] else '','Sí' if r['adicional'] else '',len(r['items']),r['nota'],r['estado']] for r in S['reqs']],[14,12,12,11,8,9,9,40,13])
sheet('CAMPO · Ítems pedidos','CAMPO',['Requerimiento','Código','Material','Cantidad','Unidad'],
      [[r['id'],i['c'],CAT[i['c']]['n'],i['q'],CAT[i['c']]['u']] for r in S['reqs'] for i in r['items']],[14,10,46,10,8])
sheet('CAMPO · Visitas y fotos','CAMPO',['Visita','Proyecto','Técnico','Fecha','Avance %','Nota','Fotos'],
      [[v['id'],v['proyecto'],v['tecnico'],v['fecha'][:16].replace('T',' '),v['avance'],v['nota'],len(v['fotos'])] for v in S['visitas']],[9,12,12,16,9,46,7])
sheet('CAMPO · Cierres de obra','CAMPO',['Proyecto','Técnico','Fecha','Quién recibe','Breakers identificados','Chequeo completo','Fotos','Firma','Estado'],
      [[c['proyecto'],c['tecnico'],c['fecha'][:10],c['recibe']['nombre']+' – '+c['recibe']['cargo'],'; '.join(b['n']+': '+b['d'] for b in c['breakers']),'Sí' if all(c['checklist'].values()) else 'No',len(c['fotos']),'Sí','Por revisar'] for c in S['cierres']],[12,12,11,36,60,10,7,7,12])
sheet('CAMPO · Ítems nuevos','CAMPO',['ID','Como lo escribió el técnico','Unidad','Categoría','Pedido por','Proyecto','Parecido en catálogo','Estado'],
      [[n['id'],n['n'],n['u'],n['cat'],n['por'],n['proyecto'],n['parecido']+' – '+CAT[n['parecido']]['n'],n['estado']] for n in S['nuevos']],[8,32,8,12,12,12,40,12])
# OFICINA
ap=[]
for r in S['reqs']:
    for x in r['hist']:
        if x['quien']=='Ingeniero': ap.append([r['id'],r['proyecto'],x['f'][:10],x['txt'],'; '.join(r['ajustes']),r['notaDev']])
sheet('OFICINA · Aprobaciones','OFICINA',['Requerimiento','Proyecto','Fecha','Decisión del ingeniero','Ajustes hechos','Nota de devolución'],ap,[14,12,11,26,40,50])
cot=[]
for r in S['reqs']:
    for c in r['cots']: cot.append([r['id'],r['proyecto'],c['prov'],c['valor'],r['estado']])
ws=sheet('OFICINA · Compras y despachos','OFICINA',['Requerimiento','Proyecto','Proveedor','Valor cotizado (COP)','Estado del requerimiento'],cot,[14,12,32,18,18])
for r in ws.iter_rows(min_row=2,min_col=4,max_col=4):
    for c in r: c.number_format='$#,##0'
carga=[]
for t in S['tecnicos']:
    ps=[p for p in S['proyectos'] if t['id'] in p['tecnicos'] and p['estado'] in ('planeacion','en_ejecucion','entregado')]
    vs=[v for v in S['visitas'] if v['tecnico']==t['n']]
    carga.append([t['n'],len(ps),', '.join(p['id'] for p in ps),max((v['fecha'][:10] for v in vs),default='—')])
sheet('OFICINA · Carga por técnico','OFICINA',['Técnico','Proyectos activos','Cuáles','Último reporte'],carga,[14,16,40,14])
# HISTORIAL
sheet('HISTORIAL · Obras pasadas','HISTORIAL',['Obra','Nombre','Cliente','Tipo','Tamaño','Mes','Código','Material','Cantidad','Pedido adicional'],
      [[x['o'],x['nom'],x['cli'],x['t'],x['tam'],x['mes'],x['c'],CAT[x['c']]['n'],x['q'],'Sí' if x['ad'] else 'No'] for x in B['hist']],[11,24,28,9,8,9,8,44,9,10])
wb.save('SODIA_Base_Proyectos.xlsx'); print(wb.sheetnames)
