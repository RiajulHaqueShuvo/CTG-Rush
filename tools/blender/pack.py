# joins the Blender results into cng-run/models.js : python -I pack.py <folder with json> <models.js>
import json,sys
T,OUT=sys.argv[1:3];M={}
for f in('people','cars','heavy','props','unibus','train'):M.update(json.load(open(f'{T}/{f}.json')))
A=json.load(open(T+'/ao.json'))
js='/* CNG Run models made in Blender by tools/blender/*.py (own work): people, cars, bus, truck, leguna, tomtom. "a" = soft shade per point. The second part adds the soft shade to the CNG, rickshaw and Kenney trucks of kcars.js */\n'
js+='if(window.KCARS){Object.assign(KCARS,'+json.dumps(M,separators=(',',':'))+');\n{const A='+json.dumps(A,separators=(',',':'))+';for(const k in A)if(KCARS[k])KCARS[k].a=A[k];}}\n'
open(OUT,'w').write(js);import gzip;print('bytes',len(js),'gz',len(gzip.compress(js.encode())))
