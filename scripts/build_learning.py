"""Build a standalone offline Atlas. Experimental renderer remains opt-in."""
import argparse
from interactions import compile_maps
from branding import brand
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
    refs = model['references']
    refs['DNS'] = ['DNS for Services and Pods','https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/']
    refs['DebugPods'] = ['Debug Pods','https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/']
    supplement = {'AUX-02':'R75','DYN-05':'R56','DYN-08':'DNS','AUX-27':'DebugPods'}
    for v in model['views']:
        if v['id'] in supplement:
            v['refs'] += ' ' + supplement[v['id']]
    topics = model['topics'] = load('content/topics.json')
    if len({t['key'] for t in topics}) != len(topics):
        raise ValueError('duplicate topic')
    if sorted(r for t in topics for r in t['refs']) != sorted(model['order']):
        raise ValueError('each reference must belong to exactly one topic')
    for t in topics:
        if len(t['levels']) != 4 or len({l['title'] for l in t['levels']}) != 4:
            raise ValueError(t['key'])
        for level in t['levels']:
            if not (level['summary'] and level['detail']):
                raise ValueError(t['key'])
    model['paths'] = load('content/paths.json')
    known = {v['id'] for v in model['views']}
    for t in topics:
        path = model['paths'][t['key']]
        if (len(path) != 3 or not set(path) <= known or
                not all(key.startswith(prefix) for key, prefix in zip(path, ('C2-', 'C3-', 'DYN-')))):
            raise ValueError(t['key'])
    chapters = model['chapters'] = load('content/chapters.json')
    for name in ('course','contexts','structures','skills','tasks','basics','exams','storyboards','source_sections'):
        model[name] = load('content/'+name+'.json')
    course = model['course']
    order = list(course)
    if len(order)!=57 or set(order)!={k for k in model['order'] if not k.startswith('ABS-') and k!='DEP-02'}:
        raise ValueError('Invalid curriculum')
    for view in model['views']:
        key = view['id']
        if key in course:
            view.update(title=course[key]['title'],part=course[key]['part'])
            model['atlas']['meta'][key]['question']=chapters[key]['question']
        if key=='C1-01':
            model['atlas']['meta'][key]['question']='누가 Kubernetes를 사용하고 어떤 외부 시스템과 연결할까요?'
            view['summary']='개발자와 배포 도구가 원하는 앱의 상태를 전달하면 Kubernetes가 서버에 앱을 배치하고 실행 상태를 유지합니다. 운영자는 자원과 권한을 관리하고 최종 사용자는 배포된 앱에 접속합니다.'
        if key=='DEP-02':
            view['part']=course['DEP-01']['part']
    from validate_storyboards import validate as validate_stories
    validate_stories(model)
    from validate_training import check
    check(model,labs)
    if list(chapters) != order:
        raise ValueError('Chapter scenes must match the course order')
    for key, item in chapters.items():
        if (item['visual'] not in ('comparison','progression')
                or not (item.get('details') or item.get('insideNote'))
                or item['inputDirection'] not in ('in','out')
                or any(ref not in elements['records'] for ref in item.get('details', []))):
            raise ValueError((key, 'chapter relation'))
        for name, count in [('actor',2),('system',2),('caller',2),('peer',2)]:
            if len(item[name]) != count or not all(item[name]):
                raise ValueError((key, name))
        if (not all(item[name] for name in ('unit','question','answer','experiment'))
                or not all(item['parts']) or not item['parts'] or not item['fields']
                or len(item['states']) < 2 or any(len(row)!=1+len(item['fields']) or not all(row) for row in item['states'])):
            raise ValueError(key)
    model['maps']=compile_maps(model)
    styles = ['style.css','atlas-v3.css','atlas-learning.css','course.css','engine/style.css','chapters.css','practice.css','story.css','plates.css','interactions.css']
    scripts = ['engine/atlas-c4.js','atlas-v3.js','server.js','atlas-topics.js','interactions.js','architecture.js','mechanisms.js','observations.js','chapters.js','atlas-learning.js','practice.js']
    if experimental:
        styles.append('atlas-experimental.css')
        scripts.append('atlas-experimental.js')
    html = brand(read('template.html'))
    for marker,value in [('/*STYLE*/','\n'.join(map(read,styles))),('/*DATA*/',safe(model)),('/*APP*/',read('app.js'))]:
        if html.count(marker)!=1:
            raise ValueError(marker)
        html=html.replace(marker,value,1)
    items = {'cka-data':labs, 'element-data':elements, 'relationship-data':relations}
    tail = ''.join(f'<script type="application/json" id="{k}">{safe(v)}</script>' for k,v in items.items())
    tail += '<!-- React, React DOM and Scheduler\n'+read('engine/LICENSE.react')+'-->'
    tail += ''.join('<script>'+read(name)+'</script>' for name in scripts)
    return html.replace('</body>',tail+'</body>',1)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--experimental',action='store_true')
    experimental=parser.parse_args().experimental
    html=build(experimental)
    (root/'index.html').write_text(html,encoding='utf-8')
    if not experimental:
        (root/'atlas.html').write_text(html,encoding='utf-8')
