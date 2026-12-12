from collections import Counter
from xml.etree import ElementTree as ET


def validate(m,spec,labs):
    meta=spec['meta']
    assert len(meta)==68 and len(spec['maps'])==10 and len(spec['extra'])==7
    assert [k for k in meta if k not in spec['maps']]==m['order']
    assert not set(meta).intersection(m['archivedViews'])
    assert Counter(d['level'] for d in meta.values())=={1:6,2:9,3:31,4:22}
    for id,d in meta.items():
        seen=set()
        while id!='ABS-00':
            assert id in meta and id not in seen,id
            seen.add(id)
            id=meta[id]['parent']
        for i,target in enumerate(spec['domains'][d['domain']],1):
            assert meta[target]['level']==i
    assert meta['ABS-00']['parent'] is None
    for k,l in spec['maps'].items():
        assert all(n['to'] in meta for n in l['nodes'])
        assert set(l['portals'])<=set(meta)
        assert set(l['refs'].split())<=set(m['references'])
        assert 2<=len(l['scenes'])<=4
        for scene in l['scenes']:
            assert all(int(i)<len(l['nodes']) for i in list(scene['focus'])+list(scene['changes']))
    for k,scenes in spec['extra'].items():
        v=next(v for v in m['views'] if v['id']==k)
        for _,keys,_ in scenes:
            if k!='DEP-09':
                assert set(keys.split())<=set(v['nodes'])
    assert len(labs)==28 and all(x['view'] in meta and '11번(DYN-03)' not in x['commands'] for x in labs)


def validate_result(m):
    assert len(m['views'])==len(set(v['id'] for v in m['views']))==103
    for v in m['views']:
        if not v['id'].startswith('ABS-'):
            continue
        svg=ET.fromstring(v['svg'])
        assert [x.attrib['data-node'] for x in svg.findall('.//*[@data-node]')]==v['nodes']
        assert len(svg.findall('.//*[@data-edge]'))==len(v['edges'])
        coords=[x.attrib['transform'] for x in svg.findall('.//*[@data-node]')]
        assert len(set(coords))==len(coords)
