"""Writes index.html. The label tables, questions and footer come straight from V10, whose
wording was checked against the printed label, so nothing is retyped here."""
import re, pathlib
here = pathlib.Path(__file__).parent
v10 = (here.parent / 'v10-claude' / 'index.html').read_text(encoding='utf8')
cut = lambda a, b: v10[v10.index(a):v10.index(b, v10.index(a)) + len(b)]
panel = cut('<div class="panel">', '<i data-key="4"').rsplit('</div>', 2)[0].rstrip()
panel = panel[len('<div class="panel">'):].strip()
panel = panel.rstrip()
if panel.endswith('</div>'): panel = panel[:-6]
questions = '\n'.join(re.findall(r'<details><summary>.*?</details>', cut('<section class="questions"', '</section>'), re.S))
footer = cut('<footer>', '</footer>')
fix = lambda s: s.replace('./src/', './src/')
SHOP = 'https://traynnutrition.com/products/trayn-whey-rich-chocolate'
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
<title>TRAYN WHEY, Belgian Chocolate</title>
<meta name="description" content="Inside TRAYN Belgian Chocolate whey protein concentrate. 23&nbsp;g protein (dry basis) per scoop of about 33&nbsp;g. 500&nbsp;g, 15 servings.">
<meta name="theme-color" content="#090909">
<link rel="icon" href="./assets/favicon.png" type="image/png">
<link rel="preload" href="./assets/fonts/barlow-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="./assets/front.webp" as="image">
<link rel="stylesheet" href="./src/style.css">
<script type="importmap">{{"imports":{{"three":"./vendor/three.js"}}}}</script>
<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!/[?&]still/.test(location.search))document.documentElement.className='live wait'</script>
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

<main>
<div class="journey" id="top">
  <i class="mark" id="protein" style="--b:1"></i><i class="mark" id="aminos" style="--b:2"></i><i class="mark" id="flavour" style="--b:3"></i><i class="mark" id="mix" style="--b:4"></i><i class="mark" id="buy" style="--b:5"></i>
  <div class="stage">
    <canvas id="stage" aria-hidden="true"></canvas>
    <div class="tags" aria-hidden="true"></div>

    <section class="panel p0" data-b="0" aria-label="Fuel your potential">
      {head(1, [('Fuel your', 0), ('Potential.', 1)])}
      <img class="still" src="./assets/front.webp" width="855" height="1332" alt="TRAYN WHEY pouch, Belgian Chocolate, 500&nbsp;g">
      <p class="intro"><strong>Belgian Chocolate whey protein.</strong><br>500&nbsp;g, 15&nbsp;servings. Go inside one scoop.</p>
      <a class="down" href="#protein"><span>Scroll to go in</span><i></i></a>
    </section>

    <section class="panel p1" data-b="1">
      <p class="eyebrow"><b>01</b> / The protein</p>
      {head(2, [('23 g', 1), ('Protein.', 0)])}
      <p>In one heaped scoop of about 33&nbsp;g, measured on a dry basis. It comes from whey protein concentrate, the first ingredient on our label.</p>
    </section>

    <section class="panel p2" data-b="2">
      <p class="eyebrow"><b>02</b> / The amino acids</p>
      {head(2, [('17 amino', 0), ('Acids.', 1)])}
      <p>Every bead is an amino acid printed on our label. The bigger the bead, the more of it in your scoop.</p>
      <div class="readout">
        <button type="button" data-step="-1" aria-label="Previous amino acid">{NE.replace('M3.5 12.5 12 4M4 4h8v8','M14 8H3M7.5 3.5 3 8l4.5 4.5')}</button>
        <p id="amino" aria-live="polite"><span class="name">Leucine</span><span class="kind">Essential</span><strong>2.79&nbsp;g</strong></p>
        <button type="button" data-step="1" aria-label="Next amino acid">{NE.replace('M3.5 12.5 12 4M4 4h8v8','M2 8h11M8.5 3.5 13 8l-4.5 4.5')}</button>
      </div>
      <p class="fine">Per 33&nbsp;g serving. Approximate values, as printed.</p>
    </section>

    <section class="panel p3" data-b="3">
      <p class="eyebrow"><b>03</b> / The flavour</p>
      {head(2, [('Belgian', 0), ('Chocolate.', 0)])}
      <p>Whey concentrate with alkalized cocoa powder. Sweetened with sucralose, with no sucrose added.</p>
    </section>

    <section class="panel p4" data-b="4">
      <p class="eyebrow"><b>04</b> / The mix</p>
      {head(2, [('One scoop.', 0), ('200 ml.', 0)])}
      <p>Cold water or milk, in a glass or shaker cup. Stir or shake until well mixed.</p>
    </section>

    <section class="panel p5" data-b="5">
      <p class="eyebrow">TRAYN WHEY / Belgian Chocolate</p>
      {head(2, [('Get', 0), ('Built.', 1)])}
      <img class="still" src="./assets/front.webp" width="855" height="1332" alt="TRAYN WHEY pouch, Belgian Chocolate, 500&nbsp;g" loading="lazy">
      <p class="price"><s aria-label="Regular price ₹2,999">₹2,999</s> <strong aria-label="Sale price ₹2,499">₹2,499</strong></p>
      <p>500&nbsp;g pack, 15 servings. 23&nbsp;g protein (dry basis) in each scoop. Contains milk.</p>
      <a class="buy-now" href="{SHOP}">Shop Belgian Chocolate {NE}</a>
      <p class="fine">Opens the product page on traynnutrition.com.</p>
    </section>

    <nav class="rail" aria-label="Story"><a href="#top">Pack</a><a href="#protein">Protein</a><a href="#aminos">Amino acids</a><a href="#flavour">Flavour</a><a href="#mix">Mix</a><a href="#buy">Buy</a></nav>
  </div>
</div>

<section class="label" id="label" aria-labelledby="h-label">
  <div class="label-head">
    <p class="eyebrow"><b>05</b> / The label</p>
    <h2 class="big solid" id="h-label">Know your <span class="red">pack.</span></h2>
    <img src="./assets/back.webp" width="916" height="1417" alt="Back of the TRAYN WHEY pouch" loading="lazy">
  </div>
  <div class="facts">{panel}</div>
</section>

<section class="questions" id="questions" aria-labelledby="h-q">
  <div><p class="eyebrow"><b>06</b> / Questions</p><h2 class="big solid" id="h-q">Good questions.</h2></div>
  <div>{questions}</div>
</section>
</main>

{footer}
<dialog id="art" aria-label="Printed label">
  <form method="dialog"><button>Close label</button></form>
  <div class="art-scroll" tabindex="0"><img id="art-img" data-src="./assets/label.webp" width="2711" height="3600" alt="Printed back label of TRAYN WHEY. All of its text is on this page."></div>
</dialog>
</body>
</html>
'''
page = re.sub(r'<svg class="arrow" aria-hidden="true"><use href="#ne"/></svg>', NE, page).replace('class=sub', 'class="sub"')
(here / 'index.html').write_text(page, encoding='utf8')
