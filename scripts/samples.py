"""Fetch the CC0 acoustic samples used by scripts/score.py (development only).

Sources (both CC0-1.0): github.com/sgossner/VSCO-2-CE and github.com/sgossner/VCSL
Usage: python3 scripts/samples.py
"""
import concurrent.futures as cf
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

OUT = Path("output/samples")
WANT = {
    "VSCO-2-CE": {
        "cello": r"Strings/Cello Section/susvib/.*_v[13]_1",
        "cello_trem": r"Strings/Cello Section/trem/.*_v1_1",
        "cello_spic": r"Strings/Cello Section/spic/",
        "viola": r"Strings/Viola Section/susvib/",
        "viola_spic": r"Strings/Viola Section/spic/",
        "violin": r"Strings/Violin Section/susVib/",
        "violin_spic": r"Strings/Violin Section/Spic/",
        "violin_trem": r"Strings/Violin Section/Trem/.*_v1",
        "solo": r"Strings/Solo Violin/Arco Vib/.*(G3|A3|C4|E4|G4|A4|C5|E5|G5|A5|C6)_p",
        "bass": r"Strings/Solo Contrabass/SusVib/.*_v1",
        "harp": r"Strings/Harp/",
        "flute": r"Woodwinds/Flute/(susvib|expvib)/.*_1\.wav",
        "horn": r"Brass/F Horn/sus/.*_v[12]_1",
        "taiko": r"VSCO 1 Percussion/drums/other/ethnic/giant/",
        "gong": r"VSCO 1 Percussion/varMetal/Gong/gong_(hit_(pp|mp|f)|roll_medium_f)\.wav",
        "cymbal": r"VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_(p|roll2_cresc|roll5_long_p)\.wav",
        "bells": r"Miscellania Raw/Misc 2/NepaleseBells/fx[123]_short_r0[1-4]",
        "slit": r"VSCO 1 Percussion/varWood/log_drum/.*_(mp|ppp)_",
        "timpani_roll": r"Percussion/Timpani/Rolls/Timpani[13]_Roll_v3",
    },
    "VCSL": {
        "tranh": r"Chordophones/Zithers/Dan Tranh/Normal/.*_(mf|ff)_",
        "tranh_vib": r"Chordophones/Zithers/Dan Tranh/Vibrato/",
        "tranh_trem": r"Chordophones/Zithers/Dan Tranh/Tremolo/",
        "tranh_gliss": r"Chordophones/Zithers/Dan Tranh/Gliss/",
        "anvil": r"Idiophones/Struck Idiophones/Anvil/",
        "wood": r"Idiophones/Struck Idiophones/Woodblock/",
    },
}


def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


jobs = []
for repo, groups in WANT.items():
    api = f"https://api.github.com/repos/sgossner/{repo}/git/trees/master?recursive=1"
    tree = json.loads(get(api))["tree"]
    for group, pattern in groups.items():
        for item in tree:
            path = item["path"]
            if path.lower().endswith(".wav") and re.match(pattern, path):
                name = Path(path).name.replace(" ", "_").replace("#", "s")
                dest = OUT / group / name
                if not dest.exists() or dest.stat().st_size != item["size"]:
                    raw = f"https://raw.githubusercontent.com/sgossner/{repo}/master/"
                    jobs.append((raw + urllib.parse.quote(path), dest, item["size"]))


def fetch(job):
    url, dest, size = job
    for attempt in range(3):
        try:
            data = get(url)
            assert len(data) == size
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            return
        except Exception as err:  # retried, then surfaced
            last = err
    raise last


print(len(jobs), "files", sum(j[2] for j in jobs) >> 20, "MiB", flush=True)
with cf.ThreadPoolExecutor(4) as pool:
    list(pool.map(fetch, jobs))
print("ready")
