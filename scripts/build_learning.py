"""Build a standalone offline Atlas. Experimental renderer remains opt-in."""
import argparse
import json
from pathlib import Path
from render_abstraction_svgs import merge
from validate_abstractions import validate, validate_result

root = Path(__file__).resolve().parents[1]


def read(name):
    return (root / name).read_text(encoding='utf-8')


def load(name):
    return json.loads(read(name))


def safe(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<',r'\u003c')


def build(experimental=False):
    model = load('data.json')
    elements = load('content/elements-v3.json')
    relations = load('content/relationships.json')
    labs = load('content/cka.json')
    spec = load('content/abstractions.json')
    validate(model,spec,labs)
    merge(model,elements['records'],relations['records'],spec)
    validate_result(model)
    topics = model['topics'] = load('content/topics.json')
    if len({t['key'] for t in topics}) != len(topics):
        raise ValueError('duplicate topic')
    if sorted(r for t in topics for r in t['refs']) != sorted(model['order']):
        raise ValueError('each reference must belong to exactly one topic')
    for t in topics:
        if len(t['levels']) != 4 or len({l['title'] for l in t['levels']}) != 4:
            raise ValueError(t['key'])
        if len(t['levels'][3]['evidence']) != 3 or not t['contrast']['label']:
            raise ValueError(t['key'])
        for level in [*t['levels'], t['contrast']]:
            if not (level['summary'] and (level is t['contrast'] or level['detail']) and len(level['links']) == 2
                    and len(level['nodes']) == 3 and all(len(n) == 2 for n in level['nodes'])):
                raise ValueError(t['key'])
    styles = ['style.css','atlas-v3.css','atlas-learning.css']
    scripts = ['atlas-v3.js','atlas-topics.js','atlas-learning.js']
    if experimental:
        styles.append('atlas-experimental.css')
        scripts.append('atlas-experimental.js')
    html = read('template.html')
    for marker,value in [('/*STYLE*/','\n'.join(map(read,styles))),('/*DATA*/',safe(model)),('/*APP*/',read('app.js'))]:
        if html.count(marker)!=1:
            raise ValueError(marker)
        html=html.replace(marker,value,1)
    items = {'cka-data':labs, 'element-data':elements, 'relationship-data':relations}
    tail = ''.join(f'<script type="application/json" id="{k}">{safe(v)}</script>' for k,v in items.items())
    tail += ''.join('<script>'+read(name)+'</script>' for name in scripts)
    return html.replace('</body>',tail+'</body>',1)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--experimental',action='store_true')
    (root/'index.html').write_text(build(parser.parse_args().experimental),encoding='utf-8')
