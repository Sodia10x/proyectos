"""Genera datos/Base_Proyectos.xlsx: la base de SODIA para OneDrive (Excel con tablas).
Uso (desde datos/):  python generadores/plantilla_onedrive.py
Las tablas de datos (Proyectos, Pedidos, Visitas, Cierres, Ítems nuevos) quedan vacías;
la configuración (catálogo, kits, tipos, técnicos e historial) sale de base.json y seed.json."""
import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.utils import get_column_letter
T = json.load(open('tablas.json', encoding='utf8'))
B = json.load(open('base.json', encoding='utf8')); S = json.load(open('seed.json', encoding='utf8'))
TIPO = {t['t']: t for t in B['tipos']}; CAT = {m['c']: m for m in B['cat']}
filas = {
 'tCatalogo': [[m['c'], m['n'], m['u'], m['cat'], m['p'], 'Activo'] for m in B['cat']],
 'tKits': [[k['t'], k['c'], k['b'], k['per'], '' if k['desde'] is None else k['desde'], '' if k['hasta'] is None else k['hasta'], 'Sí' if k['olv'] else ''] for k in B['kits']],
 'tTipos': [[t['t'], t['n'], t['u'], t['tip']] for t in B['tipos']],
 'tTecnicos': [[t['id'], t['n'], t.get('zona', ''), t.get('cel', ''), '', 'Sí'] for t in S['tecnicos']],
 'tHistorial': [[h['o'], h['nom'], h['cli'], h['t'], h['tam'], h['mes'], h['c'], CAT.get(h['c'], {}).get('n', ''), h['q'], 'Sí' if h['ad'] else ''] for h in B['hist']],
}
wb = Workbook(); ws = wb.active; ws.title = 'LÉAME'
verde = PatternFill('solid', fgColor='2F7A22'); gris = PatternFill('solid', fgColor='F3F6F1')
txt = [
 ('SODIA · Base de proyectos (OneDrive)', True),
 ('Este Excel es la base de datos de la app SODIA Campo y SODIA Oficina. La app lee y escribe aquí.', False),
 ('', False),
 ('NO cambies los nombres de las tablas (tProyectos, tRequerimientos, …) ni los encabezados.', True),
 ('NO edites la columna "Datos (no editar)": ahí la app guarda el registro completo. Las demás columnas son para leer y filtrar.', False),
 ('', False),
 ('Hojas que escribe la app: Proyectos, Pedidos de material, Visitas, Cierres, Ítems nuevos.', False),
 ('Hojas que mantiene SODIA (la app las recarga cada 10 minutos o con el botón Actualizar):', False),
 ('  · Catálogo: referencias de materiales. Estado "Inactivo" la oculta.', False),
 ('  · Kits: lista sugerida por tipo de trabajo. Cantidad = Cant. fija + Cant. por unidad × tamaño, entre Desde y Hasta.', False),
 ('  · Tipos de trabajo, Técnicos (escribe el correo con el que entra cada técnico) e Historial de obras pasadas.', False),
 ('', False),
 ('Las fotos y firmas quedan como archivos en la carpeta "Evidencias de obra", junto a este Excel.', False),
]
for i, (t, b) in enumerate(txt, 1):
    c = ws.cell(row=i, column=1, value=t); c.font = Font(bold=b, size=14 if i == 1 else 11, color='2F7A22' if i == 1 else '1F242C')
ws.column_dimensions['A'].width = 120
for nombre, d in T.items():
    sh = wb.create_sheet(d['hoja']); cols = d['cols']; rows = filas.get(nombre) or [[''] * len(cols)]
    sh.append(cols); [sh.append(r) for r in rows]
    for j, h in enumerate(cols, 1):
        c = sh.cell(row=1, column=j); c.font = Font(bold=True, color='FFFFFF'); c.fill = verde
        sh.column_dimensions[get_column_letter(j)].width = 14 if h.startswith('Datos') else min(42, max(12, len(h) + 4, *(len(str(r[j-1])) + 2 for r in rows[:200])))
        if h.startswith('Datos'): c.fill = PatternFill('solid', fgColor='8A8F96')
    ref = f'A1:{get_column_letter(len(cols))}{len(rows) + 1}'
    tb = Table(displayName=nombre, ref=ref); tb.tableStyleInfo = TableStyleInfo(name='TableStyleLight1', showRowStripes=True)
    sh.add_table(tb); sh.freeze_panes = 'A2'
wb.save('Base_Proyectos.xlsx'); print('ok Base_Proyectos.xlsx', {k: len(v) for k, v in filas.items()})
