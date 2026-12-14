"""Prove that removing one lesson or one of its structural links breaks the build."""
import json
from copy import deepcopy
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from validate_storyboards import validate

data={key:json.loads((root/'content'/f'{key}.json').read_text(encoding='utf8'))
      for key in ['course','chapters','storyboards','source_sections']}
validate(data)
def reject(model):
    try:
        validate(model)
    except ValueError:
        return
    raise AssertionError('Missing field did not fail validation')

for k in data['course']:
    for field in ['actor','focus','edges','kind','predict']:
        copy=deepcopy(data)
        del copy['storyboards'][k][field]
        reject(copy)
    copy=deepcopy(data)
    del copy['storyboards'][k]
    reject(copy)
    copy=deepcopy(data)
    del copy['course'][k]['proof']
    reject(copy)
for url in data['source_sections']:
    copy=deepcopy(data)
    del copy['source_sections'][url]
    reject(copy)
print('Missing records rejected for all lessons and all official source entries')
