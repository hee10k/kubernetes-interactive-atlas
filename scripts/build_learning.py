"""Build the classic Atlas by default; opt in to the experimental comparison locally."""
from pathlib import Path
import json
import argparse
parser = argparse.ArgumentParser()
parser.add_argument('--experimental', action='store_true', help='Include the experimental Atlas and GNB for local comparison')
args = parser.parse_args()
root=Path(__file__).resolve().parents[1]
read=lambda name:(root/name).read_text(encoding="utf-8")
def safe_json(name):
    value=read(name)
    json.loads(value)
    return value.replace("<",r"\u003c")
def script(name,path):
    return '<script type="application/json" id="'+name+'">'+safe_json(path)+'</script>'
html=read("template.html")
for marker,value in [("/*STYLE*/",read("style.css")+"\n"+read("atlas-v3.css")+("\n"+read("atlas-experimental.css") if args.experimental else "")),("/*DATA*/",safe_json("data.json")),("/*APP*/",read("app.js"))]:
    if html.count(marker)!=1: raise ValueError("invalid template marker: "+marker)
    html=html.replace(marker,value,1)
html=html.replace("</body>",script("cka-data","content/cka.json")+script("element-data","content/elements-v3.json")+script("relationship-data","content/relationships.json")+"<script>"+read("atlas-v3.js")+"</script>"+("<script>"+read("atlas-experimental.js")+"</script>" if args.experimental else "")+"</body>",1)
(root/"index.html").write_text(html,encoding="utf-8")
print("Generated Atlas classic + experimental index.html" if args.experimental else "Generated classic Atlas index.html")
