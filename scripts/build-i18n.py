"""Build the local language catalog; run after editing locales/*.json."""
from pathlib import Path
import json,hashlib,re,gzip
root=Path(__file__).resolve().parents[1]
messages={}
for name in ['global.json','days-1-3.json','days-4-6.json','dynamic.json','interface.json']:
 for key,value in json.loads((root/'locales'/name).read_text()).items():
  if not all(isinstance(value.get(lang),str) and value[lang] for lang in ['en','vi']):raise ValueError(key)
  messages[key]=value
photos=[]
manifest=root/'place-photos.json'
if manifest.exists():
 data=json.loads(manifest.read_text())
 photos=data.get('photos',[]) if isinstance(data,dict) else data
 for photo in photos:
  alt=photo.get('alt',{})
  zh=alt.get('zh') or alt.get('zh-Hant')
  if zh and alt.get('en') and alt.get('vi'):messages[zh]={'en':alt['en'],'vi':alt['vi']}
content='window.VN_TRANSLATIONS='+json.dumps(messages,ensure_ascii=False,separators=(',',':'))+';\nwindow.VN_PLACE_PHOTOS='+json.dumps(photos,ensure_ascii=False,separators=(',',':'))+';\n'
data=content.encode();name='i18n-data-'+hashlib.sha256(data).hexdigest()[:12]+'.js'
for old in (root/'assets').glob('i18n-data-*.js'):
 if old.name!=name:old.unlink()
(root/'assets'/name).write_bytes(data)
html_path=root/'Vietnam_2027_Mobile_Itinerary.html';html=html_path.read_text()
html=re.sub(r'assets/i18n-data-(?:[a-f0-9]+|PLACEHOLDER)\.js','assets/'+name,html)
sw_path=root/'sw.js';sw=sw_path.read_text()
sw=re.sub(r'assets/i18n-data-(?:[a-f0-9]+|PLACEHOLDER)\.js','assets/'+name,sw)
for script_name in ['i18n.js','place-photos.js']:
 fingerprint=hashlib.sha256((root/script_name).read_bytes()).hexdigest()[:12]
 pattern=re.escape(script_name)+r'(?:\?v=[a-f0-9]+)?'
 html=re.sub(pattern,script_name+'?v='+fingerprint,html)
 sw=re.sub(pattern,script_name+'?v='+fingerprint,sw)
html_path.write_text(html)
sw_path.write_text(sw)
print(f'{len(messages)} messages, {len(photos)} photos; {len(data):,} bytes / {len(gzip.compress(data)):,} gzip bytes → {name}')
