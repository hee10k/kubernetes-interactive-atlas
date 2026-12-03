"""Regenerate the standalone learning Atlas from tracked source files."""
from pathlib import Path
import json
import re
root=Path(__file__).resolve().parents[1]
read=lambda name:(root/name).read_text(encoding="utf-8")
def json_script(name, value):
    return '<script type="application/json" id="'+name+'">'+value.replace("<",r"\u003c")+'</script>'
html=read("template.html")
# The original template contains placeholders for the data, style and app.
if not all(x in html for x in ("/*DATA*/","/*CSS*/","/*APP*/")):
    # Rebuild from the current standalone shell while replacing all tracked data and code.
    html=read("index.html")
    html=re.sub(r"<style>[\s\S]*?</style>",lambda m:"<style>"+read("style.css")+"\n"+read("learning.css")+"</style>",html,count=1)
    html=re.sub(r'<script type="application/json" id="atlas-data">[\s\S]*?</script>',lambda m:json_script("atlas-data",read("data.json")),html,count=1)
    html=html.split("</script>",1)[0]+"</script>"+"<script>"+read("app.js")+"</script>"+json_script("learning-data",read("content/learning.json"))+json_script("relationship-data",read("content/relationships.json"))+"<script>"+read("learning.js")+"</script></body></html>\n"
else:
    html=html.replace("/*DATA*/",read("data.json").replace("<",r"\u003c")).replace("/*CSS*/",read("style.css")+"\n"+read("learning.css")).replace("/*APP*/",read("app.js"))
    html=html.replace("</body>",json_script("learning-data",read("content/learning.json"))+json_script("relationship-data",read("content/relationships.json"))+"<script>"+read("learning.js")+"</script></body>",1)
(root/"index.html").write_text(html,encoding="utf-8")
print("Generated index.html")
