"""Reproducible, hand-written content catalogue for fictional demonstration brands."""
from pathlib import Path
import json, re

ROOT = Path(__file__).resolve().parent
STACKS = ['HTML', 'React', 'Vue', 'Svelte', 'Astro']
# Each category has five distinct brand concepts, not generated lorem ipsum.
ROWS = {
 'saas': [
  ('Folium Workspace','Room for your best work.','A calm home for projects, notes, and the people moving them forward.','Projects without the noise','Start a workspace'),
  ('Threadline','Keep the whole story together.','Bring conversations, decisions, and next steps into one beautifully simple project space.','A little less scattered','Explore Threadline'),
  ('Tempo Desk','Make space for meaningful work.','Plan the week around what matters, with thoughtful tools for small, ambitious teams.','Work at your own rhythm','Plan your week'),
  ('Northnote','A clearer direction, every day.','Turn a long list of ideas into focused roadmaps your whole team can follow.','From intention to progress','Build your roadmap'),
  ('Gatherly Studio','Good work starts in one place.','A shared workspace for creative teams to collect references, exchange feedback, and ship.','Your next idea lives here','Open your studio')],
 'agency': [
  ('Driftmark Studio','Distinct by design.','We help independent brands find their voice and make their presence felt.','Strategy, identity, digital','See selected work'),
  ('Common Ground','Thoughtful brands. Lasting impressions.','A small design practice bringing sharp thinking and quiet confidence to ambitious businesses.','Independent creative practice','Explore our projects'),
  ('Soft Signal','A little unexpected. Entirely you.','Brand identities and digital experiences for people building something different.','Make a meaningful mark','View our work'),
  ('Matter & Motion','Ideas with somewhere to go.','From first conversation to final frame, we turn clear strategy into expressive design.','Design that moves forward','Meet the studio'),
  ('Fieldwork Bureau','Great things begin with curiosity.','We connect research, storytelling, and design to help worthwhile ideas grow.','A collaborative design bureau','Discover our approach')],
 'portfolio': [
  ('Mira Vale','Designing a softer digital world.','Independent product designer exploring the space between clear systems and human feeling.','Selected work / 2026','Explore my work'),
  ('Eli North','Simple ideas. Carefully made.','A multidisciplinary designer shaping identities, interfaces, and everyday experiences.','Designer & curious observer','View selected projects'),
  ('Sana Field','Where clarity meets character.','I partner with thoughtful teams to make useful products feel unmistakably themselves.','Digital designer / Available for projects','See what I make'),
  ('Noah Paper','Work with a point of view.','Design, art direction, and a healthy obsession with getting the details right.','Independent creative / Working everywhere','Browse the archive'),
  ('Ari Moss','Small details. A bigger feeling.','A collection of digital experiences, identities, and experiments built with intention.','Design notes & selected work','View the collection')],
 'ecommerce': [
  ('Still Objects','Everyday, considered.','Well-made objects for the moments that make a home your own.','Objects worth keeping','Shop the collection'),
  ('Form & Grain','Made slowly. Lived with daily.','Quiet furniture and tactile home pieces, inspired by honest materials and familiar rituals.','A collection for living','Discover the edit'),
  ('Kindred Supply','Less, but a little lovelier.','Useful essentials chosen for their shape, texture, and place in everyday life.','Thoughtful things for your space','Explore essentials'),
  ('Sunday Archive','A home with its own story.','Find distinctive pieces that bring warmth, personality, and a slower pace to your rooms.','The new living collection','Find your favorite'),
  ('Oat & Earth','Natural by nature.','Soft textures, grounding colors, and beautifully useful objects for modern homes.','Live a little more naturally','Shop the latest')],
 'restaurant': [
  ('Ember Table','Come hungry. Stay a while.','Seasonal plates, a warm welcome, and the simple pleasure of a meal shared.','A neighborhood table','Explore the menu'),
  ('Olive Room','Good food. Better company.','A contemporary kitchen inspired by market mornings and long Mediterranean evenings.','Fresh from our kitchen','Find your table'),
  ('Salt & Season','A fresh take on gathering.','Honest ingredients and inventive little touches, served in the heart of the neighborhood.','Something good is cooking','See what is cooking'),
  ('Juniper Kitchen','Thoughtful food, warmly served.','A welcoming dining room for slow lunches, spontaneous evenings, and everything between.','Seasonal kitchen & dining room','Discover the menu'),
  ('The Quiet Supper','An evening worth making time for.','An intimate supper house where a changing menu follows the best of the season.','A small room. A generous table.','Plan your evening')],
 'cafe': [
  ('Morrow Coffee','A better kind of morning.','Thoughtful coffee, warm pastries, and a familiar place to ease into your day.','Coffee & little rituals','Meet your next cup'),
  ('Daybreak Roasters','Good days begin here.','A neighborhood coffee bar celebrating great beans, friendly faces, and fresh starts.','Roasted with care','Explore our coffees'),
  ('Common Cup','Your usual, only better.','Seasonal coffee and simple good things, made for catch-ups and quiet moments.','Make yourself at home','Take a look inside'),
  ('Little Ritual','Slow down. Sip something good.','A small coffee house with a soft spot for carefully brewed cups and unhurried days.','Coffee worth pausing for','Find your ritual'),
  ('Warm Hours','Stay for another cup.','Come for a beautifully made coffee. Stay for the sunlight, the conversation, and the pastry.','Your neighborhood living room','View the coffee menu')],
 'hotel': [
  ('Aster House','Somewhere to exhale.','A quiet boutique stay shaped around beautiful spaces and days without a rush.','A thoughtful place to stay','Explore the rooms'),
  ('The Solenne','Make room for a little wonder.','Discover considered rooms, a slower rhythm, and a warm welcome at every turn.','A stay to remember','Find your escape'),
  ('Dune & Still','Far from the ordinary.','A sunlit hideaway where natural textures meet easy, understated comfort.','A coastal state of mind','Discover the house'),
  ('Willow Stay','A different pace of place.','Restful rooms and personal touches for travelers who prefer the scenic route.','Stay a little longer','Plan a quiet getaway'),
  ('Casa Lento','Let the day unfold.','An intimate retreat for long mornings, open windows, and the simple art of being here.','A place for slower days','Discover your room')],
 'travel': [
  ('Roamwell','Go where you feel more alive.','Considered journeys for curious travelers who want a little more from getting away.','Leave room for discovery','Find your next journey'),
  ('Open Atlas','There is more out there.','Small-group adventures that leave space for local stories, unexpected turns, and connection.','Travel with a wider view','Explore destinations'),
  ('Wanderkind','Collect moments, gently.','Thoughtful escapes that bring you closer to the landscapes and communities you visit.','Curious by nature','Start exploring'),
  ('North & Now','Your next chapter starts outside.','Unhurried itineraries for mountain air, open trails, and stories that stay with you.','Adventure, at your own pace','Browse the journeys'),
  ('Elsewhere Days','A fresh perspective is waiting.','Distinctive trips for people who love a good story as much as a beautiful view.','Choose a different direction','Plan something memorable')],
 'real-estate': [
  ('Habitat & Co.','Find a place that feels like you.','Thoughtfully selected homes and straightforward guidance for your next move.','Homes with a sense of place','Explore the homes'),
  ('Goodspace Living','Your next chapter, beautifully placed.','Discover distinctive spaces for living, working, and making new memories.','A considered property collection','Find your space'),
  ('Nestward','A move in the right direction.','A personal approach to finding a home, from first viewing to a fresh set of keys.','Thoughtful homes. Clear advice.','Browse the collection'),
  ('Terrace House','Live somewhere inspiring.','A curated collection of homes defined by natural light, honest materials, and good design.','Spaces with character','See available homes'),
  ('Quiet Address','More than an address.','Find a home that fits the way you live, with a team that listens before it looks.','A home for what comes next','Begin your search')],
 'architecture': [
  ('Contour Practice','Spaces that feel considered.','An architecture practice exploring how light, material, and proportion shape daily life.','Architecture / Interiors / Place','Explore our work'),
  ('Stone & Line','Built around the way we live.','We create thoughtful buildings with clear purpose and a lasting connection to place.','Architecture with intention','View selected projects'),
  ('Atelier Forma','A dialogue with place.','Quiet, expressive spaces designed through close attention to people and their surroundings.','An independent architecture atelier','Enter the portfolio'),
  ('Plainform','Honest spaces. Open possibilities.','A design studio working at the intersection of practical thinking and poetic detail.','Buildings for everyday life','Discover the practice'),
  ('Grounded Works','Good architecture begins by listening.','We shape responsive homes and shared spaces through a collaborative, curious process.','People. Place. Possibility.','See our approach')],
 'wellness': [
  ('Softly Studio','A little space for yourself.','Gentle movement, quiet rituals, and an inviting place to reconnect with your own pace.','Make room for everyday wellbeing','Explore the studio'),
  ('Stillwater Rituals','Feel more present in your day.','A calm setting for restorative experiences and thoughtful moments of self-care.','Pause. Breathe. Begin again.','Discover the rituals'),
  ('Moss & Moon','Come back to your own rhythm.','A welcoming studio for movement, reflection, and the everyday practice of slowing down.','A gentler way to make space','Find your practice'),
  ('Daylight Well','Good things begin with a pause.','Explore mindful classes and simple rituals designed around your comfort and curiosity.','Your time, thoughtfully held','View the offerings'),
  ('Quiet Form','Move gently. Be here.','Small-group classes, spacious surroundings, and encouragement to meet yourself where you are.','Movement without the rush','Meet the studio')],
 'fitness': [
  ('Form Club','Show up for yourself.','Thoughtful coaching, energizing classes, and a welcoming space to build your own routine.','Your next good habit','Explore the classes'),
  ('Pace Society','Find your pace. Keep going.','A community-first training studio for people who want to move with purpose.','Strength in showing up','Find your session'),
  ('Motion Yard','A little stronger, together.','Small-group training that meets you where you are and gives you room to grow.','Make movement part of your day','Meet the coaches'),
  ('Everyday Strong','Built for your kind of progress.','Clear coaching and flexible sessions to help make movement a lasting part of life.','Progress is personal','Start with a class'),
  ('The Movement Room','Move well. Feel at home.','An inclusive studio where quality coaching meets a genuinely friendly atmosphere.','A place for every starting point','Browse the schedule')],
 'education': [
  ('Open Chapter','Learn something worth keeping.','Practical, thoughtfully structured courses for curious people and meaningful next steps.','A new chapter in learning','Explore the courses'),
  ('Brightfield Academy','Make room for what is next.','Build useful skills through focused lessons, hands-on projects, and a supportive community.','Learning with a clear purpose','Find your course'),
  ('Curio School','Follow your curiosity further.','Approachable courses for creative thinkers, new makers, and lifelong learners.','Stay curious. Keep creating.','Discover a new skill'),
  ('Nextleaf','Small lessons. New possibilities.','A fresh approach to learning with clear paths, practical exercises, and your own pace.','Start where you are','Browse learning paths'),
  ('Practice House','The best way to learn is to make.','Project-led classes that turn interesting ideas into something you can actually use.','Less watching. More making.','Choose your next project')],
 'event': [
  ('OFFSCRIPT','Good ideas need a gathering.','A design and culture meetup for interesting conversations, fresh perspectives, and new friends.','A meeting of curious minds','Explore the program'),
  ('Common Futures','What could we make possible?','A day of talks, workshops, and shared imagination for people shaping what comes next.','Ideas / People / Possibility','See the program'),
  ('Studio Assembly','Come for ideas. Leave inspired.','An independent creative gathering bringing makers and thinkers into the same room.','A day for the creative community','Meet the speakers'),
  ('Afterhours Festival','Make time for a different frequency.','An intimate music and arts program built for discovery, good company, and unforgettable evenings.','A celebration of what moves us','Discover the lineup'),
  ('The Local Exchange','A place for good things to meet.','Independent makers, thoughtful food, and creative conversations in one welcoming weekend.','Meet your local creative scene','Plan your visit')],
 'nonprofit': [
  ('Seed & Shelter','Small actions. Growing possibilities.','A community initiative bringing neighbors together around greener, more welcoming shared spaces.','Better places, built together','Explore our projects'),
  ('The Common Acre','A little care goes a long way.','Help make room for community gardens, shared learning, and a stronger connection to nature.','Growing something together','Find a way to help'),
  ('Good Tomorrow','Make your next step a meaningful one.','A collective of local projects turning practical ideas into everyday community support.','People helping possibilities grow','Meet the projects'),
  ('Open Hands Network','A stronger neighborhood starts with us.','Connect with community-led initiatives and discover useful ways to lend your time.','Find your place in the change','Get involved'),
  ('Wildroot Collective','Room for nature. Room for everyone.','Join local people caring for green spaces and sharing the skills to help them thrive.','A greener kind of together','Discover our work')],
 'finance': [
  ('Ledgerly','A clearer picture of your money.','An approachable workspace for planning budgets, organizing expenses, and seeing what comes next.','Personal finance, thoughtfully organized','Explore the workspace'),
  ('Plain Ledger','Less guessing. More clarity.','Simple tools to help independent businesses understand the numbers behind their work.','Make sense of your next step','See how it works'),
  ('Daymark Money','Plan for the life you are building.','Bring budgets, goals, and everyday spending together in a calm, considered dashboard.','A thoughtful money routine','Build your first plan'),
  ('Pennyfield','Make everyday money feel simpler.','Clear overviews and gentle organization for your personal budgets and shared plans.','Start with a clearer view','Explore Pennyfield'),
  ('North Balance','Your numbers, with a sense of direction.','A focused finance workspace for small teams who value practical tools and transparent information.','Clarity for independent business','View the demo')],
 'technology': [
  ('Vectornest','Give your next idea a strong foundation.','A focused developer platform for building, observing, and refining thoughtful digital products.','Tools for what comes next','Explore the platform'),
  ('Quiet Stack','Less friction between idea and release.','A clear, connected developer workspace for teams that care about their craft.','Build with a clearer head','Read the overview'),
  ('Signal Garden','Make your data easier to understand.','Bring your product signals into one organized space and ask better questions of your work.','Find the story in your signals','Explore the demo'),
  ('Layerwell','Build the details that make a difference.','Flexible tools and considered interfaces for developers shaping useful experiences.','Your next layer of possibility','See the toolkit'),
  ('Arcfield Labs','A clearer way to build forward.','An experimental technology studio exploring useful tools, open ideas, and thoughtful systems.','Explore. Prototype. Improve.','Discover the experiments')],
 'editorial': [
  ('Margin Notes','Good stories deserve a little space.','An independent journal of design, places, and people who see things a little differently.','Read slowly. Think widely.','Explore the latest issue'),
  ('The Ordinary Edit','Look closer at everyday life.','Ideas, objects, and quiet discoveries from the beautifully overlooked corners of the world.','A journal for the curious','Read the latest stories'),
  ('New Measure','A fresh perspective on making things.','Thoughtful conversations about design, work, and the people shaping creative culture.','Independent ideas, carefully edited','Open the journal'),
  ('Else Journal','There is always another way to see.','A collection of considered stories for curious minds and unhurried afternoons.','Culture. Craft. Connection.','Find your next read'),
  ('Paper & Place','Stories with a sense of somewhere.','An independent publication exploring architecture, travel, and the feeling of a place.','Made for thoughtful readers','Browse the stories')],
 'photography': [
  ('Lena Still','The moments in between.','Photographic stories shaped by natural light, honest connection, and quiet observation.','Editorial & lifestyle photography','View the photographs'),
  ('Slowframe','Look a little longer.','A photographic practice finding extraordinary feeling in ordinary places and passing moments.','An independent photography studio','Explore the portfolio'),
  ('Noor Light','Images that feel like something.','Thoughtful portrait and brand photography with space for real personality to come through.','Portraits / Stories / Details','See selected stories'),
  ('Field & Frame','A different kind of picture.','Visual stories for thoughtful brands, inspiring places, and people with something to say.','Photography with a point of view','Browse the work'),
  ('Almost Sunday','Keep the feeling.','Natural, unhurried photography that celebrates the warmth and texture of everyday life.','Thoughtfully seen. Gently captured.','Enter the gallery')],
 'local-service': [
  ('Goodfolk Gardens','Bring a little more life outside.','Thoughtful garden care and seasonal planting for the places you love coming home to.','Your neighborhood garden team','Explore our services'),
  ('Tidy & True','A little more ease at home.','Considered home care with clear communication and thoughtful attention to the small things.','A helping hand for everyday life','Find the right service'),
  ('Oakline Workshop','Made with care. Fixed with pride.','A local workshop for practical repairs, custom pieces, and projects worth doing properly.','Local craft. Lasting care.','Tell us about your project'),
  ('Freshroom','Love the space you live in.','A personal approach to home organization that makes room for what matters to you.','A fresh start for your space','Discover the process'),
  ('Little Fix Studio','Good help, close to home.','A friendly local service for small improvements and those projects you keep meaning to finish.','Thoughtful work for your home','Plan your next project')]
}

META = {
 'saas': ('SaaS & Software','workspace',['Productivity','B2B','Workspace'],['Plan with clarity','Bring everyone together','Make progress visible'],['A simple place to turn intentions into useful next steps.','Share context, decisions, and work without losing the thread.','Keep an overview of the work that matters to your team.'],['Personal','Studio','Team'],['$12 / month','$24 / month','$48 / month']),
 'agency': ('Creative Agency','agency',['Branding','Studio','Creative'],['Find the right direction','Build a distinctive identity','Make it work everywhere'],['Start with conversations, research, and a shared understanding.','Shape a visual language that feels clear, confident, and your own.','Bring the idea to life across thoughtful digital experiences.'],['Brand strategy','Visual identity','Digital experience'],['01','02','03']),
 'portfolio': ('Personal Portfolio','portfolio',['Designer','Personal','Selected work'],['Product thinking','Visual expression','Thoughtful collaboration'],['Understand the context before deciding what to make.','Bring clarity and personality to every point of interaction.','Work closely with people to make the details feel right.'],['A calmer workspace','Objects for everyday','A new way to explore'],['Product design','Brand identity','Digital experience']),
 'ecommerce': ('E-commerce','objects',['Store','Home','Lifestyle'],['Thoughtful materials','Designed for daily life','Care in every detail'],['Tactile finishes and honest forms that settle naturally into a home.','Useful pieces chosen for the moments that happen every day.','Considered design, from the first sketch to the finishing touch.'],['The everyday vessel','The reading chair','The linen throw'],['$38','$240','$64']),
 'restaurant': ('Restaurant','restaurant',['Dining','Food','Hospitality'],['Led by the season','Made for sharing','Your kind of evening'],['A changing menu inspired by what looks good at the market.','Generous plates and little discoveries for the whole table.','An easy atmosphere, a warm welcome, and time to enjoy it.'],['Roasted seasonal greens','Market garden plate','Citrus olive-oil cake'],['$14','$22','$9']),
 'cafe': ('Café & Coffee','coffee',['Coffee','Neighborhood','Food'],['Carefully brewed','Fresh from the kitchen','A place to pause'],['A considered coffee menu for familiar favorites and new discoveries.','Good pastries and simple bites to go with your next cup.','A welcoming corner for your morning ritual or afternoon catch-up.'],['House flat white','Seasonal filter','Almond morning bun'],['$4.50','$4','$5']),
 'hotel': ('Hotel & Retreat','hotel',['Stay','Boutique','Hospitality'],['Rooms with character','Little personal touches','A slower rhythm'],['Considered interiors with natural textures and room to unwind.','Thoughtful details that make your stay feel comfortable and easy.','Space to explore, rest, and enjoy the day as it comes.'],['The garden room','The light-filled suite','The courtyard studio'],['From $160 / night','From $240 / night','From $190 / night']),
 'travel': ('Travel & Adventure','mountains',['Travel','Outdoor','Experiences'],['Considered itineraries','Closer to the place','Travel your own way'],['A balanced mix of discovery, downtime, and room for surprises.','Local perspectives that bring meaning to the places you visit.','Choose the pace and kind of experience that feels right for you.'],['The mountain chapter','A coastal interlude','The slow city weekend'],['5 days','4 days','3 days']),
 'real-estate': ('Real Estate','home',['Property','Residential','Homes'],['A considered collection','Guidance at every step','Room for your next chapter'],['Distinctive homes selected for the way they feel and function.','Clear communication from your first questions to your next move.','Explore spaces that fit your priorities and everyday life.'],['The garden residence','A bright city apartment','The courtyard home'],['3 beds · 2 baths','2 beds · 2 baths','4 beds · 3 baths']),
 'architecture': ('Architecture','architecture',['Architecture','Interior','Studio'],['Listen to the place','Explore the possibilities','Resolve the details'],['Understand the landscape, the context, and the people it serves.','Develop ideas through drawing, models, and open conversation.','Bring materials, light, and practical requirements into balance.'],['The courtyard house','A neighborhood workshop','Rooms for a growing family'],['Residential','Community','Interiors']),
 'wellness': ('Wellness & Self-care','wellness',['Studio','Mindful','Lifestyle'],['Room to slow down','A welcoming approach','Your own rhythm'],['Create a little space between the demands of an ordinary day.','Explore practices with guidance that respects your comfort.','Choose experiences that fit the way you want to spend your time.'],['Gentle morning movement','The evening unwind','A quiet weekend ritual'],['45 minutes','60 minutes','90 minutes']),
 'fitness': ('Fitness & Movement','fitness',['Training','Community','Movement'],['Coaching with attention','Classes that fit your day','An encouraging community'],['Practical guidance with space to ask questions and find your level.','Choose from focused sessions and a flexible weekly schedule.','Feel welcome from the first hello, wherever you are starting.'],['Foundations','Strength & flow','Weekend circuit'],['45 minutes','50 minutes','60 minutes']),
 'education': ('Education & Courses','library',['Learning','Courses','Skills'],['Learn by making','Choose your own pace','Build on each small step'],['Apply new ideas through practical projects and clear exercises.','Find an approach that fits around the rest of your life.','Follow a thoughtful path from first principles to useful skills.'],['Visual thinking basics','Build your first website','A better creative process'],['6 lessons','10 lessons','8 lessons']),
 'event': ('Events & Conferences','event',['Gathering','Culture','Community'],['Fresh perspectives','Room for conversation','Make new connections'],['Hear thoughtful ideas from people exploring interesting questions.','Take time between sessions to talk, reflect, and exchange notes.','Meet a welcoming mix of familiar faces and new collaborators.'],['Opening conversation','Hands-on studio','The evening exchange'],['10:00','13:30','17:00']),
 'nonprofit': ('Community & Nonprofit','forest',['Community','Nature','Volunteer'],['Start locally','Share useful skills','Make room for everyone'],['Discover practical projects in the places closest to home.','Bring what you know and learn something new along the way.','Help create welcoming spaces where more people can take part.'],['The neighborhood garden','Tools for tomorrow','A shared green space'],['Community planting','Skills workshop','Local stewardship']),
 'finance': ('Finance & Planning','skyline',['Finance','Dashboard','Planning'],['See the whole picture','Plan with intention','Keep everyday things organized'],['Bring your budgets and categories into a clear overview.','Give your next goal a little structure and room to adapt.','Find the details you need without the clutter you do not.'],['Everyday overview','Goals & plans','Shared workspace'],['Personal','Personal','Business']),
 'technology': ('Technology & Developers','technology',['Developer','Platform','Digital'],['A clear starting point','Tools that work together','Details within reach'],['Explore the platform with focused guides and understandable examples.','Bring your workflow into a coherent, considered environment.','See the information you need to understand and improve your work.'],['Build workspace','Signals overview','Release notebook'],['Develop','Observe','Refine']),
 'editorial': ('Editorial & Magazine','editorial',['Journal','Stories','Culture'],['A wider perspective','Independent voices','Worth your attention'],['Explore familiar subjects from a different, thoughtful angle.','Meet people with interesting practices and something to share.','A carefully chosen collection of stories for unhurried reading.'],['The art of paying attention','A room of their own','Good things take their time'],['6 minute read','8 minute read','5 minute read']),
 'photography': ('Photography','photography',['Photography','Editorial','Visual'],['A thoughtful eye','Room to be yourself','Stories in the details'],['Natural light, considered compositions, and patient observation.','An unhurried approach that makes space for real personality.','Small moments and subtle textures that give a picture its feeling.'],['Quiet interiors','The open road','Everyday rituals'],['Places','Travel','Lifestyle']),
 'local-service': ('Local Services','garden',['Local','Home','Services'],['A friendly first conversation','Clear, thoughtful planning','Care in the small details'],['Tell us what you need and what a good result looks like to you.','Understand the steps, the timing, and the scope before we begin.','Practical help delivered with respect for your home and your time.'],['The small refresh','The thoughtful project','Ongoing care'],['One visit','Tailored scope','Regular visits'])
}

# Coordinated, accessible light and dark palettes across the five concepts.
PALETTES = [
 ('#bd4c32','#f7f4ec','#20241f','#5c625a','serif'),
 ('#324b82','#f3f5f7','#1e2833','#566171','sans'),
 ('#b6d89d','#18221e','#f5f7ef','#bac9bd','sans'),
 ('#9c3d5b','#fcf1ef','#31272d','#6f5e67','serif'),
 ('#e4bc69','#20212a','#f8f6ee','#bfc0cb','mono')
]
ALT = {
 'workspace':'A bright contemporary workspace with desks, chairs, and natural light',
 'agency':'A carefully arranged creative workspace with a desk and computer',
 'portfolio':'Sculptural ceramic objects arranged in a quiet interior',
 'objects':'A wooden chair with a considered form and warm natural texture',
 'restaurant':'A welcoming restaurant dining room with carefully arranged tables',
 'coffee':'A ceramic cup of coffee with latte art on a café table',
 'hotel':'A swimming pool and lounge area at a quiet boutique hotel',
 'mountains':'A mountain landscape reflected in a peaceful lake',
 'home':'A contemporary home with clean architectural lines',
 'architecture':'Modern architectural lines and a carefully detailed building facade',
 'wellness':'Green leaves and natural textures in a peaceful setting',
 'fitness':'An organized training space with weights and exercise equipment',
 'library':'Rows of books in a warmly lit library',
 'event':'A stage and gathering space illuminated for an event',
 'forest':'Sunlight filtering through a green forest',
 'skyline':'A city skyline with modern buildings and an open sky',
 'technology':'An abstract close-up of technological forms and light',
 'editorial':'A thoughtfully arranged printed publication ready to read',
 'photography':'A photographic camera with a carefully crafted lens',
 'garden':'Lush green plants and flowers in a garden'
}

templates=[]
for ci,(cat,rows) in enumerate(ROWS.items()):
 label,img,tags,ft,fd,pn,pr=META[cat]
 for v,(name,headline,description,eyebrow,cta) in enumerate(rows):
  accent,bg,fg,muted,font=PALETTES[(v+ci)%5]
  # Technology and fitness use sharper, function-led typography.
  if cat in ['saas','technology','finance','fitness']: font='sans' if v%3 else 'mono'
  slug=re.sub(r'[^a-z0-9]+','-',name.lower()).strip('-')
  features=[{'title':t,'description':d} for t,d in zip(ft,fd)]
  items=[{'name':n,'description':features[i]['description'],'price':p} for i,(n,p) in enumerate(zip(pn,pr))]
  quote=[
   'The thoughtful details made the whole experience feel easy from the very beginning.',
   'Clear, considered, and full of character. It was exactly the kind of experience I was hoping for.',
   'A welcoming approach and a real attention to the little things. I would happily come back.',
   'Everything felt personal, carefully put together, and wonderfully straightforward.',
   'The care behind the work comes through in every detail. A lovely experience from start to finish.'
  ][v]
  t={
   'id':len(templates)+1,'slug':slug,'name':name,'category':cat,'categoryLabel':label,
   'stack':STACKS[(v+ci)%5],'layout':cat,'variant':v,'headline':headline,'description':description,
   'eyebrow':eyebrow,'cta':cta,'secondaryCta': 'Our story' if cat not in ['technology','saas','finance'] else 'See how it works',
   'accent':accent,'background':bg,'foreground':fg,'muted':muted,'font':font,
   'tags':tags+(['Light'] if bg in ['#f7f4ec','#f3f5f7','#fcf1ef'] else ['Dark']),
   'image':f'images/{img}.jpg','imageAlt':ALT[img],
   'features':features,
   'stats':[{'value':'01','label':'A thoughtful beginning'},{'value':'02','label':'Care in every detail'},{'value':'03','label':'Room for what is next'}],
   'testimonial':{'quote':quote,'name':['Alex Morgan','Jamie Ellis','Robin Lane','Taylor Reed','Casey Park'][v],'role':'Fictional demo customer'},
   'products':items,'items':items,
   'demo':True,'demoNotice':'Fictional demonstration brand. Prices, testimonials, schedules, and offerings are illustrative.',
   'featured':v==0,
   'license':'MIT (code); separate Unsplash license for photographs'
  }
  templates.append(t)

assert len(templates)==100
assert len({t['slug'] for t in templates})==100
assert all(sum(t['stack']==s for t in templates)==20 for s in STACKS)
if (ROOT/'images.json').exists():
 images={i['file']:i for i in json.loads((ROOT/'images.json').read_text())}
 for t in templates:
  if t['image'] in images:
   im=images[t['image']]
   t['imageAlt']=im['alt']
   t['imageCredit']={'name':im['photographer'],'url':im['sourceUrl']}
(ROOT/'templates.json').write_text(json.dumps(templates,indent=2,ensure_ascii=False)+'\n')
(ROOT/'categories.json').write_text(json.dumps([{'id':k,'name':v[0],'count':5} for k,v in META.items()],indent=2)+'\n')
print(f'Wrote {len(templates)} templates, {len(META)} categories, 20 per technology.')
