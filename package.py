"""Run with Python 3.9+ in the app directory. Export only known project assets."""
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
files = set('index.html README.md MODELS.md GITHUB.md CREDITS.md .gitignore .nojekyll package.py apps-script/Code.gs'.split())
config = (root/'js/config.js').read_text('utf8')
if not re.search(r'APPS_SCRIPT_URL\s*:\s*""',config):
    raise ValueError('Remove the classroom endpoint before building a public archive.')
for pattern in ('css/*.css','js/*.js','js/vendor/three*','blender/*.blend','blender/*.py',
                'blender/steps.*','blender/*.webp','blender/*.gif','blender/*.png','blender/export-modules.cjs'):
    files.update(p.relative_to(root).as_posix() for p in root.glob(pattern) if p.name!='explore.js')
data=(root/'js/data.js').read_text('utf8')
photos=json.loads((root/'js/photos.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
files.update(v['src'] for v in photos.values() if not v.get('online'))
files.update(re.findall(r'artwork: "([^"]+)"',data))
for site in ('bridge','valley','midstream','wetland','reeds','nakdong','mouth'):
    files.add('images/trail-'+site+'.webp')
    files.add('images/'+('hwamyeong' if site=='bridge' else site)+'.webp')
for name in ('student-walk.webp','student-look.webp','student-bridge.jpg','student-world.jpg',
             'egret-feet.webp','carp-view.webp','lotus-view.webp','egret-view.webp'):
    files.add('images/'+name)

def package(name,base,entries):
    for entry in entries:
        file=(base/entry).resolve()
        assert file.is_relative_to(base) and file.is_file(), entry
        assert file.stat().st_size < 25*1024*1024, entry
    with ZipFile(root/name,'w',compression=ZIP_DEFLATED,compresslevel=6) as archive:
        for entry in sorted(entries):
            archive.write(base/entry,entry)
    with ZipFile(root/name) as archive:
        assert archive.testzip() is None
        print(name,len(entries),round((root/name).stat().st_size/1048576,2),'MiB')

package('river-eco-map-github.zip',root,files)
models=root/'model-library'
if (models/'catalog.json').exists():
    parts={'index.html','catalog.json','README.md'}
    for item in json.loads((models/'catalog.json').read_text('utf8')):
        parts.update(item[k] for k in ('file','preview','source') if k in item)
    package('river-model-library.zip',models,parts)

