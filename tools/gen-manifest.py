#!/usr/bin/env python3
"""Reads the Fabric mod's Modules.java and writes renderer/mod-manifest.json (list of settings the launcher can edit).
Usage: gen-manifest.py <path to com/glory/client> <out.json>"""
import re, sys, json, os
src = sys.argv[1]; out = sys.argv[2]
T = open(os.path.join(src, 'module/Modules.java'), encoding='utf-8').read()
M = open(os.path.join(src, 'module/Module.java'), encoding='utf-8').read()
P = open(os.path.join(src, 'Palette.java'), encoding='utf-8').read()
C = open(os.path.join(src, 'Cosmetics.java'), encoding='utf-8').read()
MP = open(os.path.join(src, 'MusicPlayer.java'), encoding='utf-8').read()

def uni(s): return re.sub(r'\\u([0-9A-Fa-f]{4})', lambda m: chr(int(m.group(1), 16)), s)
def strs(line): return [uni(x) for x in re.findall(r'"((?:[^"\\]|\\.)*)"', line)]
def arr(text, name):
    m = re.search(name + r'\s*=\s*\{([^}]*)\}', text); return strs(m.group(1))
PAL = arr(P, 'NAMES'); BADGES = arr(C, 'BADGES'); CAPES = arr(C, 'CAPE_NAMES'); COLS = arr(C, 'COLOR_NAMES'); MODES = arr(MP, 'MODES')
cats = dict(re.findall(r'([A-Z_]+)\("([^"]+)"\)', re.search(r'enum Category \{(.*?);', M, re.S).group(1)))
named = {'Palette.NAMES': PAL, 'Cosmetics.BADGES': BADGES, 'Cosmetics.CAPE_NAMES': CAPES, 'Cosmetics.COLOR_NAMES': COLS, 'MusicPlayer.MODES': MODES,
         'customPalette()': ['Custom RGB'] + PAL, 'dynamicPalette()': ['Dynamic'] + PAL, 'withDefault()': ['Default'] + PAL, 'withRainbow()': ['Rainbow'] + PAL}

def balanced(s, i):
    """s[i] == '(' -> index after matching ')', respecting strings."""
    d = 0; j = i; q = False
    while j < len(s):
        c = s[j]
        if q:
            if c == '\\': j += 1
            elif c == '"': q = False
        else:
            if c == '"': q = True
            elif c == '(': d += 1
            elif c == ')':
                d -= 1
                if d == 0: return j + 1
        j += 1
    raise ValueError('unbalanced')
def split_args(s):
    out = []; d = 0; q = False; cur = ''
    for k, c in enumerate(s):
        if q:
            cur += c
            if c == '\\': pass
            elif c == '"' and s[k - 1] != '\\': q = False
            continue
        if c == '"': q = True; cur += c
        elif c in '(': d += 1; cur += c
        elif c == ')': d -= 1; cur += c
        elif c == ',' and d == 0: out.append(cur.strip()); cur = ''
        else: cur += c
    if cur.strip(): out.append(cur.strip())
    return out
def lit(a):
    a = a.strip()
    m = re.fullmatch(r'"((?:[^"\\]|\\.)*)"', a)
    return uni(m.group(1)) if m else a

mods = []; byfield = {}
for m in re.finditer(r'public static final Module (\w+)\s*=\s*(?:add\()?(?=(?:pct|vol|item|new Module)\b)', T):
    field = m.group(1); st0 = m.end(); pre = T[m.start():st0]
    if pre.rstrip().endswith('add('):
        i = st0 - 1; j = balanced(T, i); body = T[i + 1:j - 1].strip()
    else:
        k0 = T.index('(', st0); j = balanced(T, k0); body = T[st0:j].strip()
    if body.startswith('new Module('):
        k = balanced(body, len('new Module')); args = split_args(body[len('new Module(') :k - 1]); chain = body[k:]
        name, desc, cat, en = lit(args[0]), lit(args[1]), args[2].split('.')[-1], args[3] == 'true'
    else:
        h = re.match(r'(pct|vol|item)\((.*)\)$', body, re.S); fn = h.group(1); a = split_args(h.group(2)); name = lit(a[0]); en = True; chain = ''
        if fn == 'pct': desc, cat, chain = '100% = vanilla.', a[1].split('.')[-1], '.slider(100, 0, 100).noSwitch()'
        elif fn == 'vol': desc, cat, chain = 'Volume for this kind of event (100% = unchanged).', 'SOUND', '.slider(100, 0, 200).noSwitch()'
        else: desc, cat, chain = 'Held ' + name.lower() + ' size.', 'ITEMS', '.slider(100, 25, 300)'
    d = {'f': field, 'n': name, 'd': desc, 'c': cats.get(cat, cat), 'on': en}
    p = 0
    while True:
        mm = re.search(r'\.(\w+)\(', chain[p:])
        if not mm: break
        op = mm.group(1); st = p + mm.end() - 1; e = balanced(chain, st); a = split_args(chain[st + 1:e - 1]); p = e
        if op == 'slider':
            def num(x): return 16.0 if x.startswith('Math.max(1, Math.min(16') else float(x.rstrip('fF'))
            d['v'], d['min'], d['max'] = num(a[0]), num(a[1]), num(a[2])
        elif op == 'unit': d['u'] = lit(a[0])
        elif op == 'noSwitch': d['ns'] = True
        elif op == 'cycle':
            d['i'] = int(a[0]); rest = ', '.join(a[1:])
            d['o'] = named[rest] if rest in named else [lit(x) for x in a[1:]]
        elif op == 'button': d['btn'] = True
        elif op == 'requires': d['rq'] = a[0]
        elif op == 'requiresOff': d['rqo'] = a[0]
    if 'v' in d and d['v'] == int(d['v']): d['v'] = int(d['v'])
    for k in ('min', 'max'):
        if k in d and d[k] == int(d[k]): d[k] = int(d[k])
    mods.append(d); byfield[field] = d
for m in re.finditer(r'\bsec\("([^"]+)",\s*([^;]*?)\);', T):
    for f in re.findall(r'\b([A-Z][A-Z0-9_]*)\b', m.group(2)):
        if f in byfield: byfield[f]['s'] = m.group(1)
for d in mods:
    for k in ('rq', 'rqo'):
        if k in d: d[k] = byfield[d[k]]['n'] if d[k] in byfield else None
    if d.get('btn') and 'o' not in d and 'v' not in d: d['ro'] = True    # action button: launcher cannot run it
json.dump({'v': 1, 'mods': mods}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(mods), 'modules,', sum(1 for d in mods if 'v' in d), 'sliders,', sum(1 for d in mods if 'o' in d), 'cycles,', sum(1 for d in mods if d.get('btn')), 'buttons')
