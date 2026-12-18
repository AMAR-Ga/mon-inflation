"""Télécharge les indices de prix à la consommation de l'INSEE (base 2025)
et écrit data/ipc.json, le fichier lu par le site.

Source : Banque de données macroéconomiques (BDM) de l'INSEE, API SDMX publique.
Aucune clé n'est nécessaire. Utilise uniquement la bibliothèque standard.

Usage : python scripts/fetch_insee.py
"""
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

API = "https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/{}"
FIRST_MONTH = "2015-01"
OUT = Path(__file__).resolve().parent.parent / "data" / "ipc.json"

# Indice d'ensemble : la référence officielle de l'inflation en France.
OFFICIAL = {"idbank": "011814630", "weight_idbank": None}

# Postes de la nomenclature COICOP 2018 : identifiant de l'indice mensuel
# et identifiant de sa pondération annuelle (sur 10 000).
# Ensemble, ces postes couvrent 100 % du panier de l'INSEE.
COMPONENTS = {
    "01":   ("011814667", "011814672", "Produits alimentaires et boissons non alcoolisées"),
    "02":   ("011815332", "011815337", "Boissons alcoolisées et tabac"),
    "03":   ("011815448", "011815454", "Articles d'habillement et chaussures"),
    "041":  ("011815633", "011815638", "Loyers d'habitation"),
    "043":  ("011815656", "011815661", "Entretien et réparation des logements"),
    "044":  ("011815721", "011815726", "Eau, ordures et autres services du logement"),
    "045":  ("011815799", "011815804", "Électricité, gaz et autres combustibles"),
    "05":   ("011815894", "011815899", "Meubles, équipement et entretien du foyer"),
    "06":   ("011816281", "011816286", "Santé"),
    "071":  ("011816526", "011816532", "Achats de véhicules"),
    "0721": ("011816595", None,        "Pièces et accessoires pour véhicules"),
    "0722": ("011816628", None,        "Carburants et lubrifiants"),
    "0723": ("011816667", None,        "Entretien et réparation de véhicules"),
    "0724": ("011816682", None,        "Autres services liés aux véhicules"),
    "073":  ("011816722", "011816728", "Services de transport de passagers"),
    "074":  ("011816832", "011816837", "Services de transport de marchandises"),
    "08":   ("011816877", "011816882", "Information et communication"),
    "09":   ("011817099", "011817104", "Loisirs, sport et culture"),
    "10":   ("011817585", "011817590", "Enseignement"),
    "11":   ("011817697", "011817703", "Restauration et hébergement"),
    "12":   ("011817810", "011817816", "Assurance et services financiers"),
    "13":   ("011817921", "011817926", "Soins corporels et services divers"),
}

# Les pondérations des postes 07.2.x ne sont publiées qu'au niveau le plus fin :
# on les lit dans le jeu de pondérations complet.
WEIGHTS_QUERY = "https://bdm.insee.fr/series/sdmx/data/IPC-2025/A..SO...POND....BRUT..FALSE?lastNObservations=1"


def get(url: str) -> str:
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "mon-inflation/1.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode("utf-8")
        except Exception as exc:  # réseau capricieux : on réessaie
            if attempt == 3:
                raise
            print(f"  nouvelle tentative ({exc})", file=sys.stderr)
            time.sleep(2 ** attempt)


def observations(xml: str) -> dict:
    pairs = re.findall(r'TIME_PERIOD="([^"]+)" OBS_VALUE="([^"]+)"', xml)
    return {period: float(value) for period, value in pairs if value != "NaN"}


def fetch_series(idbank: str) -> dict:
    return observations(get(API.format(idbank)))


def fetch_weights() -> tuple[dict, str]:
    xml = get(WEIGHTS_QUERY)
    weights, year = {}, None
    for attrs, body in re.findall(r"<Series ([^>]*)>(.*?)</Series>", xml, re.S):
        meta = dict(re.findall(r'(\S+?)="([^"]*)"', attrs))
        if meta.get("MENAGES_IPC") != "ENSEMBLE" or meta.get("REF_AREA") != "FE":
            continue
        code = meta.get("COICOP2018")
        if code in COMPONENTS:
            obs = observations(body)
            year = max(obs)
            weights[code] = obs[year]
    return weights, year


def main() -> None:
    print("Téléchargement des pondérations…")
    weights, weight_year = fetch_weights()
    missing = set(COMPONENTS) - set(weights)
    if missing:
        sys.exit(f"Pondérations manquantes : {sorted(missing)}")
    total = sum(weights.values())
    if abs(total - 10000) > 5:
        sys.exit(f"Les pondérations ne couvrent pas tout le panier (total {total})")

    print("Téléchargement de l'indice d'ensemble…")
    official = fetch_series(OFFICIAL["idbank"])
    months = sorted(m for m in official if m >= FIRST_MONTH)

    series = {}
    for code, (idbank, _, label) in COMPONENTS.items():
        print(f"  {code} {label}")
        obs = fetch_series(idbank)
        gaps = [m for m in months if m not in obs]
        if gaps:
            sys.exit(f"Série {code} incomplète : {gaps[:3]}…")
        series[code] = {"label": label, "idbank": idbank, "weight": weights[code],
                        "values": [obs[m] for m in months]}

    data = {
        "source": "INSEE, indices des prix à la consommation, base 2025, ensemble des ménages, France",
        "source_url": "https://www.insee.fr/fr/statistiques/serie/011814630",
        "weights_year": weight_year,
        "months": months,
        "official": {"idbank": OFFICIAL["idbank"], "values": [official[m] for m in months]},
        "series": series,
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"OK : {len(months)} mois ({months[0]} → {months[-1]}), écrit dans {OUT.name}")


if __name__ == "__main__":
    main()
