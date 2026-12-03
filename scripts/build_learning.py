"""Build classic and experimental Atlas as a single offline HTML file."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
read=lambda name:(root/name).read_text(encoding="utf-8")
def safe_json(name):
    value=read(name)
    json.loads(value)
    return value.replace("<",r"\u003c")
def script(name,path):
    return '<script type="application/json" id="'+name+'">'+safe_json(path)+'</script>'
html=read("template.html")
for marker,value in [("/*STYLE*/",read("style.css")+"\n"+read("atlas-v3.css")+"\n"+read("atlas-experimental.css")),("/*DATA*/",safe_json("data.json")),("/*APP*/",read("app.js"))]:
    if html.count(marker)!=1: raise ValueError("invalid template marker: "+marker)
    html=html.replace(marker,value,1)
html=html.replace("</body>",script("element-data","content/elements-v3.json")+script("relationship-data","content/relationships.json")+"<script>"+read("atlas-v3.js")+"</script><script>"+read("atlas-experimental.js")+"</script></body>",1)
(root/"index.html").write_text(html,encoding="utf-8")
print("Generated Atlas classic + experimental index.html")
