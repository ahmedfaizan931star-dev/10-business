"""Download the specifically credited Unsplash demo photographs. Run from any directory."""
from pathlib import Path
import json, urllib.request, concurrent.futures, hashlib, io
from PIL import Image

ROOT=Path(__file__).resolve().parent.parent
SOURCES=[
 ('workspace','1686100510118-207f1434d807','a-room-with-a-lot-of-windows-and-chairs-JjU68ibiBMs','JIRAN FAMILY','jiranfamily','Bright meeting area with chairs, large windows, and an open office beyond'),
 ('agency','1752223638233-4c9545333f89','a-minimal-desk-setup-with-a-laptop-and-accessories-btVTuAIhvk8','Dhony Koswara',None,'Minimal creative desk with a laptop and carefully arranged accessories'),
 ('portfolio','1617076678835-82040043ce2f','white-ceramic-vase-on-white-textile-fHRzBCC3CzI','Priscilla Du Preez','priscilladupreez','Sculptural white ceramic vase on a light textile surface'),
 ('objects','1651474003593-65baf54d3287','a-wooden-chair-in-a-room-caWcpAWoEk0','Aleksandar Manasiev','aleksandar_akr','Warm wooden chair in a quiet interior'),
 ('restaurant','1645348210093-42dcad20c2e4','a-restaurant-with-tables-and-chairs-and-a-large-window-ehZ5cZZWrDg','Mudassir Zaheer','mudassirzaheer','Restaurant dining room in Islamabad with tables, chairs, and warm lighting'),
 ('coffee','1575999918061-10774a495539','coffee-cup-E4reh7U7u1k','Alisa Anton','alisaanton','Ceramic cup of coffee with latte art on a café table'),
 ('hotel','1778166143797-e4bf16d60226','infinity-pool-overlooking-a-coastal-town-and-ocean-wwdupTiWZ8o','Valentin Lacoste','valentinlacoste','Infinity pool overlooking a coastal town and the ocean'),
 ('mountains','1727234701846-7d67852cba6c','a-mountain-with-a-lake-in-front-of-it-MPerDBObIpE','Chris Turgeon','cturgeon','Mountain landscape reflected in a lake in Glacier National Park'),
 ('home','1774685109541-0bb9f759f880','modern-house-with-a-driveway-and-trees-l8JnaURsGwM','Hardik Panchal','hardik0507','Architectural visualization of a contemporary home with a driveway and trees'),
 ('architecture','1745611473864-d6ef5f53afbd','modern-architecture-showcases-a-buildings-exterior-detail-6_ntOYVCQgA','Slipscape','slipscape','Modern building facade with strong architectural lines in Belgrade'),
 ('wellness','1571742143247-c99e00c72e3c','green-leaves-TMAmQlA8tCQ','okeykat','okeykat','Close-up of green tropical leaves with delicate veins'),
 ('fitness','1767552273968-da3464e2986c','gym-equipment-with-weights-and-machines-UpJkZIv4fM4','George Pagan III','gpthree','Training space with weights, machines, and a barbell'),
 ('library','1718327453695-4d32b94c90a4','a-large-library-filled-with-lots-of-books-vjprN8SZq14','Dominic Kurniawan Suryaputra','d_ks11','Reading room and bookshelves at the State Library of New South Wales'),
 ('event','1470229722913-7c0e2dbbafd3','stage-light-front-of-audience-NYrVisodQ2M','Yvette de Wit','yvettedewit','Stage lighting and an audience during a live music event'),
 ('forest','1448375240586-882707db888b','trees-on-forest-with-sun-rays-sp-p7uuT0tw','Sebastian Unrau','sebastian_unrau','Sun rays filtering between tall trees in a forest'),
 ('skyline','1453284441168-8780c9f52097','city-skyline-during-daytime-aRTjFXs6HNc','Lucas Franco','lucasfranco','New York skyline with One World Trade Center during daytime'),
 ('technology','1742811631376-6e6a72f29181','a-close-up-shot-of-a-circuit-board-ma3ypTuD88Y','Sven Alleblas','svenalleblas','Macro photograph of a circuit board and electronic components'),
 ('editorial','1513127696622-593a20aec127','a-magazine-with-a-marble-cover-and-a-pen-on-top-of-it-gzuk1Onzdw4','Marissa Grootes',None,'Printed magazine, a pen, and a marble-patterned phone on a light desk'),
 ('photography','1637781593439-c8571c106222','a-camera-on-a-table-s2E0QEZiuOU','Nagy Arnold','arnold_nagy','Analog photography equipment and a camera arranged on a table'),
 ('garden','1637032195106-539f5addafa9','a-garden-filled-with-lots-of-plants-and-flowers-TW6sBJnZqOw','Roxana Crusemire','catt_titude','Green garden plants and flowers surrounding a sheltered patio')
]

def download(s):
 name,photo,slug,author,username,alt=s
 url=f'https://images.unsplash.com/photo-{photo}?fm=jpg&fit=crop&w=1200&h=900&q=78'
 p=ROOT/'public'/'images'/f'{name}.jpg'
 # Download is explicit and repeatable; no runtime image dependency or API key.
 req=urllib.request.Request(url,headers={'User-Agent':'ArtifactLoop-template-demo-assets/1.0'})
 with urllib.request.urlopen(req,timeout=45) as response:
  data=response.read()
  assert response.headers.get_content_type()=='image/jpeg',name
 im=Image.open(io.BytesIO(data))
 assert im.format=='JPEG' and im.width==1200 and im.height==900,name
 p.write_bytes(data)
 item={'id':name,'file':f'images/{name}.jpg','sourceUrl':f'https://unsplash.com/photos/{slug}',
       'downloadUrl':url,'photographer':author,'photographerUrl':f'https://unsplash.com/@{username}' if username else None,
       'license':'Unsplash License','licenseUrl':'https://unsplash.com/license','verifiedOn':'2026-12-06',
       'width':im.width,'height':im.height,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'alt':alt}
 print(f'{name}: {len(data):,} bytes',flush=True)
 return item

if __name__=='__main__':
 (ROOT/'public'/'images').mkdir(parents=True,exist_ok=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
  images=list(ex.map(download,SOURCES))
 (ROOT/'data'/'images.json').write_text(json.dumps(images,indent=2,ensure_ascii=False)+'\n')
 templates=json.loads((ROOT/'data'/'templates.json').read_text())
 lookup={i['file']:i for i in images}
 for t in templates:
  t['imageAlt']=lookup[t['image']]['alt']
  t['imageCredit']={'name':lookup[t['image']]['photographer'],'url':lookup[t['image']]['sourceUrl']}
 (ROOT/'data'/'templates.json').write_text(json.dumps(templates,indent=2,ensure_ascii=False)+'\n')
 credits=['# Photograph credits','',
 'The 20 photographs below are included as local, optimized JPEG assets in the fictional website demonstrations. Each source page was checked for the standard **Unsplash License** on 6 December 2026. No Unsplash+ subscription images are included.','',
 'Code and design are separate from these photographs. The photographs remain subject to the [Unsplash License](https://unsplash.com/license), not the code license. The license permits downloading, copying, modifying, distributing, and using images, including commercially; it does not permit selling unmodified images or compiling them into a competing image service. These photographs are integrated into website layouts, not offered as a stock-photo product.','',
 'Names, prices, testimonials, offerings, and schedules in the website demonstrations are fictional examples. The people, places, products, and photographers shown do not endorse those fictional brands. Replace demonstration photography when a real project requires brand-specific images, permissions, or releases.','',
 'Assets are 1,200 × 900 pixels and are served from this repository. They do not make runtime requests to Unsplash. SHA-256 hashes and byte sizes are recorded in `data/images.json`.','',
 '| Local file | Photographer | Source photograph | License |','|---|---|---|---|']
 for i in images:
  credits.append(f"| `{i['file']}` | {i['photographer']} | [{i['alt']}]({i['sourceUrl']}) | [Unsplash]({i['licenseUrl']}) |")
 credits+=['',f"Total image assets: **{len(images)}**. Combined size: **{sum(i['bytes'] for i in images):,} bytes**.",'',
 'To refresh the exact source assets, run `python data/prepare-images.py` with Pillow installed. Routine builds use the checked-in images and require no image-service credentials or network access.','',
 '## Supplementary signage assets','',
 "Two additional signage-focused photographs—a hanging storefront open sign by Tim Mossholder and a coffee neon sign by Nick Fewings—are available in [`public/signage/`](../public/signage/README.md). The pack's README records original source and photographer links, the standard Unsplash License, local image links, alt text, dimensions, byte sizes, and SHA-256 hashes. These optional assets total **213,868 bytes** and supplement the 20 catalogue photographs above.",'']
 (ROOT/'docs'/'image-credits.md').write_text('\n'.join(credits))
 print(f"Saved {len(images)} images; {sum(i['bytes'] for i in images):,} bytes total.")
