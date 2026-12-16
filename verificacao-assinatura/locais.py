"""Compara a rota nos provedores públicos. A quilometragem é só para a coordenação."""
import json
import subprocess
import time
from pathlib import Path
from urllib.request import Request, urlopen

def conferir():
    hotel = "-34.9018418,-8.1363075"
    referencias = {
        "Caruaru": "-35.9699,-8.28455",
        "João Pessoa": "-34.8641,-7.11509",
        "Gravatá": "-35.5675,-8.21118",
        "Porto de Galinhas": "-35.0049962,-8.5046818",
        "Olinda": "-34.8545,-8.01017",
    }
    public_key = Path(__file__).with_name("relatorio.pub")
    metros = []
    for local, ponto in referencias.items():
        rotas = []
        for servidor in ("https://router.project-osrm.org", "https://routing.openstreetmap.de/routed-car"):
            time.sleep(1.2)
            url = f"{servidor}/route/v1/driving/{hotel};{ponto}?overview=false&steps=false"
            req = Request(url,headers={"User-Agent":"NortearTransporte/1.0 (nortearexecutivo@gmail.com)"})
            try:
                with urlopen(req,timeout=6) as resp:
                    rotas.append(json.load(resp)["routes"][0]["distance"])
            except Exception as exc:
                print(local, servidor, type(exc).__name__)
                rotas.append(None)
        metros.append(rotas)
    subprocess.run(["openssl","pkeyutl","-encrypt","-pubin","-inkey",str(public_key),
                    "-pkeyopt","rsa_padding_mode:oaep","-out","capturas/rotas.enc"],
                   input=json.dumps(metros).encode(), check=True)
