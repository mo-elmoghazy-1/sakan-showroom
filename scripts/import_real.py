import json, os, re, sys
from PIL import Image
SRC='/mnt/project-files/furniture-shopify'; OUT='/home/user/sakan/public/photos/real'; DATA='/home/user/sakan/src/data/seed/real-products.json'
os.makedirs(OUT, exist_ok=True)
d=json.load(open(f'{SRC}/products.json'))
SW={'أبيض':'#f1efe9','أبيض مغسول':'#e6e1d6','أحمر':'#9e2b25','أخضر':'#3f6b4e','أرو طبيعي':'#b98e5f','أرو فاتح':'#d2b48c','أزرق':'#2f5f9e','أسود':'#1d1c1b','أصفر':'#d9a92e','برتقالي':'#d46a2a','بيج غامق':'#a48b6c','جوز':'#6b4528','جوز لامع':'#5a3820','رخام أبيض':'#e9e6e0','رخام بيج':'#d8c8b0','رخام رمادي':'#a6a29c','رمادي':'#8a8784','رمادي ريفي':'#7d746a','رمادي فاتح':'#bdbab5','رمادي معتّق':'#6e6a65','فيميه':'#4a4540','كاميل':'#b07a46','كحلي':'#1f2a44','موف':'#8a6c9e','وردي':'#e0a0b0'}
EN={'أبيض':'White','أبيض مغسول':'Washed white','أحمر':'Red','أخضر':'Green','أرو طبيعي':'Natural ash','أرو فاتح':'Light ash','أزرق':'Blue','أسود':'Black','أصفر':'Yellow','برتقالي':'Orange','بيج غامق':'Dark beige','جوز':'Walnut','جوز لامع':'Glossy walnut','رخام أبيض':'White marble','رخام بيج':'Beige marble','رخام رمادي':'Grey marble','رمادي':'Grey','رمادي ريفي':'Rustic grey','رمادي فاتح':'Light grey','رمادي معتّق':'Aged grey','فيميه':'Smoked','كاميل':'Camel','كحلي':'Navy','موف':'Mauve','وردي':'Pink'}
CAT={'كراسي':'chairs','كراسي مكتب':'office-chairs','كراسي بار':'bar-stools','طقم ترابيزات':'nesting-tables'}
PRICE={'shell-armchair-wood-legs':3200,'transparent-chair-wood-legs':2900,'tufted-chair-wood-legs':4200,'tufted-swivel-chair':4800,'folding-chair':1850,'upholstered-swivel-chair':4500,'upholstered-chair-wood-legs':3900,'executive-office-chair-quilted':9800,'ergonomic-office-chair-headrest':7600,'mesh-office-chair-midback':4300,'mesh-office-chair-lumbar':5200,'mesh-office-chair-ladder':4600,'bar-stool-gas-lift-chrome':2600,'bar-stool-shell-wood-legs':3100,'bar-stool-upholstered-wood-legs':3400}
slugc=lambda s: re.sub(r'[^a-z0-9]+','-',EN.get(s,s).lower()).strip('-')
def conv(src, base):
    if os.path.exists(f'{OUT}/{base}.webp') and os.path.getmtime(f'{OUT}/{base}.webp')>os.path.getmtime(src): return
    im=Image.open(src).convert('RGB')
    im.resize((800,800),Image.LANCZOS).save(f'{OUT}/{base}.webp','WEBP',quality=80,method=6)
    im.resize((400,400),Image.LANCZOS).save(f'{OUT}/{base}-400.webp','WEBP',quality=76,method=6)
prods=[]; keep=set()
for i,p in enumerate(d):
    h=p['handle']; colors=[]; allimgs=[]
    for cname,_n in p['variants']:
        imgs=[x for x in p['images'] if x['color']==cname]
        imgs.sort(key=lambda x:(not x.get('first'),x['file']))
        paths=[]
        for x in imgs:
            base=x['file'][:-4]; conv(f"{SRC}/products/{h}/{x['file']}", base); keep.add(base); paths.append(f'photos/real/{base}.webp')
        colors.append({'id':slugc(cname) or f'c{len(colors)}','name':{'ar':cname,'en':EN.get(cname,cname)},'swatch':SW.get(cname,'#88837c'),'images':paths})
        allimgs+=paths
    for x in p['images']:
        if x['color'] is None or x['color'] not in [v[0] for v in p['variants']]:
            base=x['file'][:-4]; conv(f"{SRC}/products/{h}/{x['file']}", base); keep.add(base); allimgs.append(f'photos/real/{base}.webp')
            for c in colors: c['images'].append(f'photos/real/{base}.webp')
    cat=CAT.get(p['type'],'chairs')
    price=PRICE.get(h, 9500 if 'marble' in h else 6500)
    desc=p.get('desc','')
    short=re.split(r'[،.]',desc)[0].strip()
    en=h.replace('-',' ').capitalize()
    prods.append({'id':f'r{i+1:02d}','slug':h,'name':p['title'],'category':cat,'price':price,'currency':'EGP',
      'description':{'ar':desc,'en':f'{en}. Full details, sizes and materials will come from the showroom.'},
      'short':{'ar':short,'en':en},'materials':[],'dimensions':{'w':0,'d':0,'h':0,'unit':'cm'},
      'colors':colors,'stock':6,'images':colors[0]['images'][:1]+[x for x in allimgs if x!=colors[0]['images'][0]][:5],
      'tags':[t.strip() for t in p.get('tags','').split(',') if t.strip()],'sample':True,'visible':True,'createdAt':f'2026-12-{(i%20)+1:02d}T10:00:00.000Z'})
# drop stale files
for f in os.listdir(OUT):
    b=f[:-5].removesuffix('-400')
    if b not in keep: os.remove(f'{OUT}/{f}')
json.dump(prods,open(DATA,'w'),ensure_ascii=False,indent=1)
print(len(prods), len(keep), 'images')
