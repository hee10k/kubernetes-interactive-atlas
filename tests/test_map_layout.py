"""Guard direct labels, edge paths and chapter-specific trace references."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / 'scripts'))
from interactions import compile_maps

model = {key: json.loads((root/'content'/f'{key}.json').read_text(encoding='utf8'))
         for key in ('chapters','storyboards','course')}
maps = compile_maps(model)
assert len(maps) == 57
total = 0
for key, layers in maps.items():
    states = layers[0]['trial']['states']
    for depth, layer in enumerate(layers):
        labels = layer['labels']
        assert len(layer['trace']) == len(states)
        assert all(0 <= j < len(labels) for j in layer['trace'])
        for i, path in enumerate(layer['routes']):
            total += 1
            a, verb, b = layer['edges'][i]
            error = key, depth, verb
            x, y, w = labels[i]
            assert w/2 < x < 720-w/2 and 12 < y < 488, error
            assert all(abs(x-u) >= (w+width)/2 or abs(y-v) >= 24
                       for u,v,width in labels[:i]), error
            assert all(abs(x-u) >= w/2+85 or abs(y-v) >= 45 for u,v in layer['xy']), error
            samples = [(ax+(bx-ax)*j/100,ay+(by-ay)*j/100)
                       for (ax,ay),(bx,by) in zip(path,path[1:]) for j in range(101)]
            assert any(abs(xx-x)<w/2+1 and abs(yy-y)<13 for xx,yy in samples), error
            for j,(cx,cy) in enumerate(layer['xy']):
                if j not in (a,b):
                    assert not any(abs(xx-cx)<86 and abs(yy-cy)<34 for xx,yy in samples), error
            for j,(cx,cy,ww) in enumerate(labels):
                if j != i:
                    assert not any(abs(xx-cx)<ww/2 and abs(yy-cy)<11 for xx,yy in samples), error
print(len(maps)*3, 'maps,', total, 'routes and labels checked')
