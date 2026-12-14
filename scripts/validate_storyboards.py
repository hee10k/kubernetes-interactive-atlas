"""Require a per-lesson storyboard and a documented evidence path."""
from collections import Counter

def validate(model):
    course, stories, chapters = (model[k] for k in ('course','storyboards','chapters'))
    if list(course)!=list(stories) or list(stories)!=list(chapters) or len(stories)!=57:
        raise ValueError('Missing or reordered storyboards')
    if Counter(v['part'].split('부')[0] for v in course.values())!=dict(zip('12345678',[4,7,12,11,4,3,11,5])):
        raise ValueError('Incomplete curriculum')
    urls={url for lesson in course.values() for _,url in lesson['links']}
    if urls!=set(model['source_sections']) or not all(s[1] for s in model['source_sections'].values()):
        raise ValueError('Incomplete official section index')
    required='actor action service other interaction edges kind summary predict focus layout'.split()
    for field in ['predict','service','summary']:
        if len({v.get(field) for v in stories.values()})!=len(stories):
            raise ValueError('Duplicate chapter '+field)
    for key, s in stories.items():
        c=chapters[key]
        if not all(s.get(f) for f in required) or s['focus']!=c['unit'] or len(s['edges'])!=len(c['parts'])-1 or not all(s['edges']):
            raise ValueError('Invalid architecture '+key)
        if not all(course[key].get(f) for f in ['focus','change','proof','links']) or len(c['states'])<2:
            raise ValueError('Missing evidence '+key)
        if len(set(row[0] for row in c['states']))!=len(c['states']):
            raise ValueError('Duplicate conditions '+key)
        if c['entry']!={'deployment':'runtime','concept':'runtime','sequence':'experiment'}.get(c['primary'],c['primary']):
            raise ValueError('Invalid entry layer '+key)
        if s['layout'] not in {'pipeline','loop','branches','checkpoint','stack','ledger'}:
            raise ValueError('Unknown component layout '+key)
        if s['kind'] not in {'dual','matrix','steps','gate','fork','layers','nodes','ownership','capacity','filter','meter','lifetime','quorum','replica','backoff','identity','rollout','address','tunnel','endpoints','dns','nat','route','policy','mount','restore','scale','diagnose'}:
            raise ValueError('Unknown scenario type '+key)
        if any(len(row)!=len(c['fields'])+1 for row in c['states']):
            raise ValueError('Missing observation '+key)
        if 'related' in s and (len(s['related'])!=3 or not all(s['related'])):
            raise ValueError('Invalid peer relationship '+key)
