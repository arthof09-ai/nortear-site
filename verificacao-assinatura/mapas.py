"""Verifica disponibilidade do Photon usando uma via pública, sem dados de visitantes."""
import json,time,urllib.request,urllib.error,urllib.parse
for extra in ['&location_bias_scale=0.8&bbox=-74%2C-34%2C-28%2C6','']:
    url="https://photon.komoot.io/api/?q=Rua+da+Auro&lat=-8.06&lon=-34.88&limit=20"+extra
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'NortearTransporte/1.0 (nortearexecutivo@gmail.com)'})
        with urllib.request.urlopen(req,timeout=8) as r:
            data=json.load(r)
            print('Mapa',r.status,len(data['features']),[f['properties'].get('city') for f in data['features'][:4]])
    except urllib.error.HTTPError as err:
        print('Mapa',err.code,err.read(240))
    except OSError as err:
        print('Mapa',type(err).__name__)
    time.sleep(2)
