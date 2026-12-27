"""Writes index.html. The label tables, questions and footer come straight from V10, whose
wording was checked against the printed label, so nothing is retyped here."""
import json, re, pathlib
from glitch_mark import mark
here = pathlib.Path(__file__).parent
v10 = (here.parent / 'v10-claude' / 'index.html').read_text(encoding='utf8')
cut = lambda a, b: v10[v10.index(a):v10.index(b, v10.index(a)) + len(b)]
panel = cut('<div class="panel">', '<i data-key="4"').rsplit('</div>', 2)[0].rstrip()
panel = panel[len('<div class="panel">'):].strip()
panel = panel.rstrip()
if panel.endswith('</div>'): panel = panel[:-6]
questions = '\n'.join(re.findall(r'<details><summary>.*?</details>', cut('<section class="questions"', '</section>'), re.S))
footer = cut('<footer>', '</footer>')
def between(text, a, b): i = text.index(a) + len(a); return text[i:text.index(b, i)]
nutrition = between(panel, '<table aria-labelledby="t-nut">', '</table>')
groups = re.findall(r'<tr class="?group"?><th[^>]*>(.*?)</th></tr>(.*?)</tbody>', panel, re.S)
assert [g[0] for g in groups] == ['Essential', 'Semi-essential', 'Non-essential'] and sum(g[1].count('<tr') for g in groups) == 17
aminos = '\n'.join(f'<table class="g{i}"><caption>{name}</caption><tbody>{rows}</tbody></table>' for i, (name, rows) in enumerate(groups))
ingredients = between(panel, '<h3>Ingredients</h3>', '<h3>')
use = between(panel, '<h3>How to use</h3>', '<details')
storage = between(panel, '<summary>Storage and warnings</summary>', '</details>')
faq = [(q, a) for q, a in re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', questions, re.S) if '#label' not in a]
assert len(faq) == 3
faq = '\n'.join(f'<dt>{q}</dt><dd>{a}</dd>' for q, a in faq)
# The amino acids beside the strands: the same figures, set as three short lists with a line as long as the amount.
def acids(name, rows): return f'<div><h3>{name}</h3><ul>' + ''.join(f'<li style="--v:{v}"><span>{a}</span><b>{g.replace(" ", "&nbsp;")}</b></li>' for v, a, g in re.findall(r'--v:([\d.]+)"><th[^>]*>(.*?)</th><td class="s">(.*?)</td>', rows)) + '</ul></div>'
acid_list = ''.join(acids(*g) for g in groups); assert acid_list.count('<li') == 17
# The batch certificate. Every value comes from the certificate itself; an empty field says so on the page.
Q = json.loads((here / 'quality.json').read_text(encoding='utf8'))
lab = ('<div class="lab"><h3>Lab test results</h3><table><tbody>' + ''.join(f'<tr><th scope="row">{r["test"]}</th><td>{r["result"]}</td></tr>' for r in Q['lab_tests']) + '</tbody></table></div>') if Q['lab_tests'] else '<p class="draft"><b>Lab test results.</b> To add when the report arrives.</p>'
field = lambda v: v if v else '<i>To add</i>'
batch = ''.join(f'<div><dt>{t}</dt><dd>{field(Q[k])}</dd></div>' for k, t in [('batch', 'Batch no.'), ('manufactured', 'Manufactured'), ('best_before', 'Best before'), ('made_and_tested_by', 'Made and tested by'), ('report_no', 'Report no.'), ('tested_on', 'Tested on')])
results = ''.join(f'<tr><th scope="row">{r["test"]}</th><td>{r["label"] or "&ndash;"}</td><td>{field(r["result"])}</td></tr>' for r in Q['results'])
address, care = re.findall(r'<p>((?:Marketed|Customer).*?)</p>', footer, re.S)
address = address.replace('Marketed by', '<b>Marketed by</b><br>', 1).replace('Chennai 600 032', 'Chennai&nbsp;600&nbsp;032')
assert '600&nbsp;032' in address
tel, mail = re.search(r'href="(tel:[^"]+)">([^<]+)', care).groups(), re.search(r'href="(mailto:[^"]+)">([^<]+)', care).groups()
# One word each: the row they sit in is the policies.
policies = ''.join(f'<a href="{u}">{ {"Shipping policy": "Shipping", "Refund policy": "Refunds", "Privacy policy": "Privacy", "Terms of service": "Terms"}[n] }</a>' for u, n in re.findall(r'<a href="([^"]+)">([^<]+)</a>', between(footer, '<ul>', '</ul>')))
assert policies.count('<a') == 4
TABS = [('nutrition', 'Nutrition'), ('amino', 'Amino acids'), ('ingredients', 'Ingredients'), ('use', 'How to use'), ('storage', 'Storage, warnings'), ('questions', 'Questions')]
tabs = ''.join(f'<button type="button" role="tab" id="tab-{k}" aria-controls="{k}" aria-selected="{"true" if i == 0 else "false"}"{"" if i == 0 else " tabindex=-1"}>{t}</button>' for i, (k, t) in enumerate(TABS))
sheet = lambda k, title, body: f'<div class="sheet" id="{k}" role="tabpanel" aria-labelledby="tab-{k}"><h3>{title}</h3>{body}</div>'
# The ingredients at Flavour, in the label's order. INS numbers get their names; sucralose is named on the label itself.
INSIDE = [('Whey protein concentrate', ''), ('Cocoa powder', 'Alkalized'), ('Stabilizer', 'Xanthan gum, INS 415'), ('Sweetener', 'Sucralose, INS 955'), ('Edible salt', ''), ('Flavour', 'Chocolate')]
assert re.sub(r'\s+', ' ', re.sub('<[^>]*>', '', ingredients)).strip().startswith('Whey protein concentrate, cocoa powder (alkalized), stabilizer (INS 415), sweetener (INS 955), edible salt, flavour (chocolate).')
inside = ''.join(f'<li><span>{n}</span>{f"<small>{d}</small>" if d else ""}</li>' for n, d in INSIDE)
# What the maker found in this batch. The figures come from quality.json.
row = {r['test']: r for r in Q['results']}
found = ''.join(f'<div><dt>{n}</dt><dd>{row[k]["result"].replace(" ", "&nbsp;")}</dd><dd class="was">Label {row[k]["label"].replace(" ", "&nbsp;")}</dd></div>' for k, n in [('Protein (dry basis)', 'Protein (dry basis)'), ('Total fat', 'Total fat'), ('Carbohydrate', 'Carbohydrate')])
STOPS = [('top', 'Pack'), ('protein', 'Protein'), ('flavour', 'Flavour'), ('quality', 'Quality'), ('label', 'Label'), ('buy', 'Buy'), ('contact', 'Contact')]
# What the opening loads, asked for at once instead of one after the other. Only for the version with motion.
PRE_JS = ' '.join(['./vendor/three.js'] + [f'./src/{n}.js' for n in ('glsl', 'label', 'scroll', 'dial', 'picture', 'world-pack', 'cut', 'pouch', 'strands', 'dust')])
PRE_IMG = './assets/front.webp ./assets/foil.webp ./assets/sweep.webp'
SHOP = 'https://traynnutrition.com/products/trayn-whey-rich-chocolate'
# The public address. Link previews need full addresses, so change this when V11 moves to traynnutrition.com.
SITE = 'https://acoaria4.github.io/trayn-nutrition-prototypes/v11/'
TITLE = 'TRAYN Whey Protein, Belgian Chocolate 500 g'
NE = '<svg class="arrow" aria-hidden="true" viewBox="0 0 16 16"><path d="M3.5 12.5 12 4M4 4h8v8"/></svg>'
def head(level, lines, id_=''):
    spans = ' '.join(f'<span class="ln{" red" if red else ""}" data-t="{t}">{t}</span>' for t, red in lines)
    return f'<h{level} class="big"{f" id={chr(34)}{id_}{chr(34)}" if id_ else ""}>{spans}</h{level}>'
page = f'''<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>{TITLE}</title>
<meta name="description" content="Inside TRAYN Belgian Chocolate whey protein concentrate. 23&nbsp;g protein (dry basis) per heaped scoop, 0&nbsp;g added sugar. 500&nbsp;g, 15 servings.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TRAYN Nutrition">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="{SITE}">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="23 g protein (dry basis) per heaped scoop. 0 g added sugar. Go inside one scoop.">
<meta property="og:image" content="{SITE}assets/share.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="TRAYN WHEY pouch, Belgian Chocolate, with the words Fuel your potential.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#090909">
<link rel="icon" href="./assets/favicon.png" type="image/png">
<link rel="preload" href="./assets/fonts/barlow-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="./src/style.css">
<script type="importmap">{{"imports":{{"three":"./vendor/three.js"}}}}</script>
<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!/[?&]still/.test(location.search)){{document.documentElement.className='live wait'+(location.hash.length>1&&location.hash!='#top'?' deep':'');for(const [r,l] of [['modulepreload','{PRE_JS}'],['preload','{PRE_IMG}']])for(const h of l.split(' ')){{const e=document.createElement('link');e.rel=r;if(r=='preload'){{e.as='fetch';e.crossOrigin=''}}e.href=h;document.head.append(e)}}}}</script>
<script type="module" src="./src/main.js"></script>
</head>
<body>
<a class="skip" href="#label">Skip to the label</a>

<header class="bar">
  <a class="logo" href="#top" aria-label="TRAYN Nutrition, back to top"><img src="./assets/logo.webp" width="740" height="440" alt=""></a>
  <nav aria-label="Page">
    <a href="#flavour">The flavour</a><a href="#label">Inside the pack</a><a href="#questions">Questions</a>
  </nav>
  <a class="shop" href="{SHOP}">Shop {NE}</a>
</header>

<div class="stage">
  <canvas id="stage" aria-hidden="true"></canvas>
<main>
    <section class="panel p0" id="top" aria-label="Fuel your potential">
      {head(1, [('Fuel your', 0), ('Potential.', 1)])}
      <img class="still" src="./assets/front.webp" width="855" height="1332" alt="TRAYN WHEY pouch, Belgian Chocolate, 500&nbsp;g">
      <p class="intro"><strong>Belgian Chocolate whey protein.</strong><br>500&nbsp;g, 15&nbsp;servings. <span class="mouse">Go inside one scoop.</span><span class="finger"><br>Swipe up to go inside, or across to turn the pack.</span></p>
      <a class="down" href="#protein"><span>Scroll to go in</span><i></i></a>
    </section>

    <section class="panel p1" id="protein">
      <p class="eyebrow"><b>01</b> / The protein</p>
      {head(2, [('23 g', 1), ('Protein.', 0)])}
      <p>In every heaped scoop, on a dry basis, with the 17 amino acids listed on our label.</p>
      <div class="acids">{acid_list}<p class="fine">Per serving. Approximate values, as printed on the label.</p></div>
    </section>

    <section class="panel p2" id="flavour">
      <p class="eyebrow"><b>02</b> / The flavour</p>
      {head(2, [('Belgian', 0), ('Chocolate.', 0)])}
      <div class="inside"><h3>What&rsquo;s in it</h3><ul>{inside}</ul><p class="fine">Contains milk. <a href="#ingredients">See the ingredients label</a></p></div>
    </section>

    <section class="panel p3" id="quality">
      <p class="eyebrow"><b>03</b> / The quality</p>
      {head(2, [('0 g added', 1), ('Sugar.', 0)])}
      <ul class="claims"><li>100% whey protein</li><li>Gluten-free</li><li>50&nbsp;mg digestive enzymes</li><li>Sweetened with sucralose</li></ul>
      <div class="tested">
        <h3>This batch. <span class="red">Tested.</span></h3>
        <p class="who">Batch {Q["batch"]}, tested {Q["tested_on"].replace(" ", "&nbsp;")} by its maker, {Q["made_and_tested_by"].replace("Private Limited", "Private&nbsp;Limited")}.</p>
        <dl>{found}</dl>
        <div class="foot"><p class="fine">Found in 100&nbsp;g</p><button type="button" class="report" id="open-coa"><b>See the certificate</b>{NE}</button></div>
      </div>
    </section>

    <section class="panel p4" id="label" aria-labelledby="h-label">
      <div class="facts">
        <p class="eyebrow"><b>04</b> / The label</p>
        <h2 class="big solid" id="h-label">Know your <span class="red">pack.</span></h2>
        <div class="tabs" role="tablist" aria-label="Label">{tabs}</div>
        <div class="tables" data-per="s" data-scroll>
          <fieldset class="per"><legend>Show values per</legend>
            <label><input type="radio" name="per" value="s" checked><span>33&nbsp;g serving</span></label>
            <label><input type="radio" name="per" value="h"><span>100&nbsp;g</span></label>
          </fieldset>
          {sheet('nutrition', 'Nutrition', f'<table>{nutrition}</table>')}
          {sheet('amino', 'Amino acids', f'<div class="aminos">{aminos}</div>')}
          {sheet('ingredients', 'Ingredients', ingredients)}
          {sheet('use', 'How to use', use)}
          {sheet('storage', 'Storage and warnings', storage)}
          {sheet('questions', 'Questions', f'<dl class="faq">{faq}</dl>')}
        </div>
        <p class="under"><button type="button" class="link" id="open-art">See the printed label {NE}</button><span class="fine">Values are approximate, as printed.</span></p>
      </div>
    </section>

    <section class="panel p5" id="buy">
      <p class="eyebrow">TRAYN WHEY / Belgian Chocolate</p>
      {head(2, [('Get', 0), ('Built.', 1)])}
      <img class="still" src="./assets/front.webp" width="855" height="1332" alt="TRAYN WHEY pouch, Belgian Chocolate, 500&nbsp;g" loading="lazy">
      <p class="price"><s aria-label="Regular price ₹2,999">₹2,999</s> <strong aria-label="Sale price ₹2,499">₹2,499</strong></p>
      <p>500&nbsp;g pack, 15 servings. 23&nbsp;g protein (dry basis) in each scoop. Contains milk.</p>
      <a class="buy-now" href="{SHOP}">Shop Belgian Chocolate {NE}</a>
      <p class="fine">Opens the product page on traynnutrition.com.</p>
    </section>
</main>
    <footer class="panel p6" id="contact">
      {head(2, [('Raise your', 0), ('Standard.', 1)])}
      <ul class="reach">
        <li><a href="{SHOP}"><b>Shop WHEY</b><span>Belgian Chocolate, 500&nbsp;g</span>{NE}</a></li>
        <li><a href="{tel[0]}"><b>Call us</b><span>{tel[1]}</span>{NE}</a></li>
        <li><a href="{mail[0]}"><b>Email us</b><span>{mail[1]}</span>{NE}</a></li>
      </ul>
      <p class="maker">{address}</p>
      <div class="base">
        <nav aria-label="Policies">{policies}</nav>
        <a class="credit" href="https://theglitchlabs.com/" aria-label="Created by gLitCh Labs"><span>Created by</span>{mark()}<span class="gl" aria-hidden="true"><b>gLitCh</b><small>Labs</small></span></a>
      </div>
    </footer>
  <nav class="dial" aria-label="Story"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20"/><circle class="arc" cx="22" cy="22" r="20" pathLength="100"/></svg>{''.join(f'<a href="#{k}"><span>{t}</span></a>' for k, t in STOPS)}</nav>
</div>
<dialog id="coa" aria-labelledby="h-coa">
  <div class="cert">
    <form method="dialog"><button>Close</button></form>
    <p class="eyebrow">TRAYN WHEY / Belgian Chocolate, 500&nbsp;g</p>
    <h2 class="big solid" id="h-coa">Certificate <span class="red">of analysis.</span></h2>
    <dl class="batch">{batch}</dl>
    <table><thead><tr><th scope="col">Per 100&nbsp;g</th><th scope="col">On the label</th><th scope="col">This batch</th></tr></thead><tbody>{results}</tbody></table>
    {lab}
    <p class="fine">{Q["conclusion"]} {Q["method"]} FSSAI Lic. No. 12426999000470.{f' <a href="./assets/{Q["pdf"]}" target="_blank" rel="noopener">Open the certificate (PDF)</a>' if Q['pdf'] else ''}</p>
  </div>
</dialog>
<dialog id="art" aria-label="Printed label">
  <form method="dialog"><button>Close label</button></form>
  <div class="art-scroll" tabindex="0"><img id="art-img" data-src="./assets/label.webp" width="2711" height="3600" alt="Printed back label of TRAYN WHEY. All of its text is on this page."></div>
</dialog>
</body>
</html>
'''
page = re.sub(r'<svg class="arrow" aria-hidden="true"><use href="#ne"/></svg>', NE, page).replace('class=sub', 'class="sub"')
(here / 'index.html').write_text(page, encoding='utf8')
