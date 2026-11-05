import hashlib
import json
import struct
from pathlib import Path
from PIL import Image

base=Path(__file__).resolve().parent
manifest=json.loads((base/'manifest.json').read_text(encoding='utf-8'))
assert len(manifest['assets'])==28
assert len({a['id'] for a in manifest['assets']})==28
results=[]
poses={}
for asset in manifest['assets']:
    variants=[]
    for variant in asset['variants']:
        raw=(base/variant['source']).read_bytes()
        magic,count,w,h,depth=struct.unpack_from('<5H',raw,4)
        assert (magic,count,w,h,depth)==(0xA5E0,variant['frames'],32,32,32)
        meta=json.loads((base/variant['metadata']).read_text(encoding='utf-8'))
        frames=list(meta['frames'].values())
        assert len(frames)==count and len(meta['meta']['layers'])==3
        expected=[dict(name=t['name'],**{'from':t['from']-1},to=t['to']-1) for t in variant['tags']]
        actual=[{k:t[k] for k in ['name','from','to']} for t in meta['meta']['frameTags']]
        assert actual==expected
        sheet=Image.open(base/variant['sheet']).convert('RGBA')
        assert sheet.size==(32*count,32)
        unique=set()
        bounds=[]
        for index,frame in enumerate(frames):
            assert not frame['trimmed'] and not frame['rotated'] and frame['duration']==100
            assert frame['frame']==dict(x=index*32,y=0,w=32,h=32)
            image=sheet.crop((index*32,0,index*32+32,32))
            assert image.getchannel('A').getextrema()==(0,255)
            box=image.getbbox();assert box and min(box[:2])>=1 and max(box[2:])<=31,(asset['id'],variant['name'],index,box)
            bounds.append(box)
            unique.add(hashlib.sha256(image.tobytes()).hexdigest())
        static=Image.open(base/variant['static']).convert('RGBA')
        assert static.tobytes()==sheet.crop((0,0,32,32)).tobytes()
        assert len(unique)>1,(asset['id'],'no animation')
        if variant['name']=='on-light':
            digest=hashlib.sha256(static.tobytes()).hexdigest()
            assert digest not in poses,(asset['id'],'duplicate static symbol',poses.get(digest))
            poses[digest]=asset['id']
        variants.append(dict(variant=variant['name'],frames=count,uniquePoses=len(unique),sheetBytes=(base/variant['sheet']).stat().st_size,sha256=hashlib.sha256(raw).hexdigest()))
    assert len(variants)==2
    results.append(dict(id=asset['id'],variants=variants))
report=dict(status='passed',families=len(results),variants=sum(len(a['variants']) for a in results),totalSheetBytes=sum(v['sheetBytes'] for a in results for v in a['variants']),assets=results)
mobile=manifest['mobileTree']
raw=(base/mobile['source']).read_bytes()
assert struct.unpack_from('<5H',raw,4)==(0xA5E0,13,96,80,32)
meta=json.loads((base/mobile['metadata']).read_text())
assert len(meta['frames'])==13 and len(meta['meta']['layers'])==4
assert [(t['name'],t['from'],t['to']) for t in meta['meta']['frameTags']]==[('idle',0,0),('breeze',1,12)]
sheet=Image.open(base/mobile['sheet']).convert('RGBA')
assert sheet.size==(96*13,80)
root=sheet.crop((0,56,96,80)).tobytes()
unique=set()
for index,frame in enumerate(meta['frames'].values()):
    assert frame['duration']==100 and not frame['trimmed'] and not frame['rotated']
    im=sheet.crop((index*96,0,index*96+96,80))
    assert im.getchannel('A').getextrema()==(0,255)
    assert im.crop((0,56,96,80)).tobytes()==root
    unique.add(hashlib.sha256(im.tobytes()).hexdigest())
assert len(unique)>1
assert Image.open(base/mobile['static']).convert('RGBA').tobytes()==sheet.crop((0,0,96,80)).tobytes()
report['mobileTree']=dict(frames=13,width=96,height=80,uniquePoses=len(unique),sheetBytes=(base/mobile['sheet']).stat().st_size,sha256=hashlib.sha256(raw).hexdigest())
(base/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='assets'},indent=2))
