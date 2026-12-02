"""Build the self-contained browser game. Standard Python only."""
from pathlib import Path
import argparse,base64,json,re,shutil
ROOT=Path(__file__).resolve().parent

def inline(value):
    return json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('\u2028','\\u2028').replace('\u2029','\\u2029')

def uri(path):
    mime='image/webp' if path.suffix=='.webp' else 'image/png'
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')

def build(profile='hq',output='index.html',fragment=False):
    target=ROOT/output
    target.parent.mkdir(parents=True,exist_ok=True)
    def payload(path):
        if profile!='web':return uri(path)
        relative=path.relative_to(ROOT)
        destination=target.parent/relative
        destination.parent.mkdir(parents=True,exist_ok=True)
        if path.resolve()!=destination.resolve():shutil.copy2(path,destination)
        return relative.as_posix()
    metadata=json.loads((ROOT/'src/sprite-metadata.json').read_text())
    assets={'version':'1.9.0','profile':profile,'buildScript':(ROOT/'build.py').read_text(),'frameNames':{
        'hands':['highGuard','guardShift','cockBack','extension','contact','hook','followThrough','recovery','block'],
        'fighters':['guard','weaveLeft','weaveRight','windup','counterpunch','hitLeft','hitRight','tightGuard','knockout'],
        'kickers':['martialGuard','weaveLeft','weaveRight','kneeChamber','highKickContact','hitLeft','hitRight','retractGuard','knockout']
    },'prompts':(ROOT/'assets/sprites/generation-prompts.txt').read_text(),'atlases':{},'backgrounds':[]}
    for name,a in metadata.items():
        path=ROOT/'assets/sprites'/a.get('file',f'{name}.png')
        width,height=a['width'],a['height']
        if a.get('hq'):
            candidate=ROOT/'assets/sprites'/a['hq']['file']
            if candidate.exists() and (not path.exists() or candidate.stat().st_mtime>=path.stat().st_mtime): path=candidate
        assets['atlases'][name]={'width':width,'height':height,'columns':a['columns'],'rows':a['rows'],'frameCrop':a.get('frameCrop'),'data':payload(path)}
    for name in ['station','rooftops','warehouse']:
        path=ROOT/'assets'/(name+'.png')
        if (ROOT/'assets'/(name+'-hq.webp')).exists(): path=ROOT/'assets'/(name+'-hq.webp')
        if not path.exists(): path=ROOT/'assets'/(name+'.webp')
        assets['backgrounds'].append({'name':name,'data':payload(path)})
    background=ROOT/'assets/inkside-alley.png'
    if (ROOT/'assets/inkside-alley-hq.webp').exists(): background=ROOT/'assets/inkside-alley-hq.webp'
    if not background.exists(): background=ROOT/'assets/inkside-alley.webp'
    data_code='function createSpriteAssets(){return '+inline(assets)+';}\nconst SpriteAssets=createSpriteAssets();\n'
    app=(ROOT/'src/game.js').read_text()
    app=app.replace('__PACK_JSON__',inline((ROOT/'sentences.txt').read_text()),1)
    app=app.replace('__BG_JSON__',inline(payload(background)),1)
    app=app.replace('__README_JSON__',inline((ROOT/'README.txt').read_text()),1)
    app=app.replace('__COMBAT_JSON__',inline(json.loads((ROOT/'combat.json').read_text())),1)
    code='\n'.join([(ROOT/'src/core.js').read_text(),(ROOT/'src/boxing-controls.js').read_text(),(ROOT/'src/enemy-ai.js').read_text(),(ROOT/'src/fight-camera.js').read_text(),(ROOT/'src/background-art.js').read_text(),data_code,(ROOT/'src/sprite-renderer.js').read_text(),app])
    if '</script' in code.lower(): raise ValueError('Unsafe closing script sequence in source')
    css=(ROOT/'src/style.css').read_text()
    body=(ROOT/'src/ui.html').read_text()
    content='<style id="gs-style">'+css+'</style>\n'+body+'\n<script id="gs-code">'+code+'</script>'
    if not fragment:
        extra='html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#0b101d;display:grid;place-items:center}#gs{max-width:calc(100dvh * 16 / 9);max-height:100dvh}'
        content='<!doctype html>\n<html lang="en" data-grammar-slam="standalone"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101522"><title>Grammar Slam</title><style>'+extra+'</style></head><body>'+content+'</body></html>'
    target.write_text(content)
    if profile=='web' and (ROOT/'sentences.txt').resolve()!=(target.parent/'sentences.txt').resolve():shutil.copy2(ROOT/'sentences.txt',target.parent/'sentences.txt')
    print(json.dumps({'profile':profile,'file':str(target),'bytes':target.stat().st_size,'spriteSheets':len(assets['atlases'])}))
    return code

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--profile',choices=['hq','web'],default='hq')
    p.add_argument('--out',default='index.html')
    p.add_argument('--fragment',action='store_true')
    a=p.parse_args()
    build(a.profile,a.out,a.fragment)
