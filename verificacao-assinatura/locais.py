"""Confere topônimos e estabelecimentos públicos usados como referência."""
from urllib.parse import urlencode
from urllib.request import Request, urlopen
import json, time

def conferir():
    for q in ["Atlante Plaza", "Hotel Atlante Plaza, Recife", "Porto de Galinhas", "João Pessoa", "Caruaru"]:
        params = urlencode(dict(q=q, lat="-8.06", lon="-34.88", limit="20"))
        try:
            req = Request("https://photon.komoot.io/api/?"+params,headers={"User-Agent":"NortearTransporte/1.0 (nortearexecutivo@gmail.com)"})
            with urlopen(req,timeout=7) as resp:
                hits=json.load(resp)["features"]
            for hit in hits[:6]:
                p=hit["properties"]
                print("Referência",q,p.get("name"),p.get("city"),p.get("type"),p.get("street"),p.get("housenumber"),hit["geometry"]["coordinates"],flush=True)
        except Exception as exc:
            print("Mapa indisponível",q,type(exc).__name__)
        time.sleep(1.25)
