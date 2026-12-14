import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRenderer} from '../scripts/preview.mjs';
import {parseShopifyJson} from '../scripts/shopify-json.mjs';

const jsonLd=html=>[...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)].flatMap(match=>{
 const data=JSON.parse(match[1]);
 return data['@graph'] || [data];
});
const meta=(html,name)=>html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1];
const make=()=>{const renderer=createRenderer();renderer.globals.shop.url='https://theme.test';return renderer;};

test('home gives direct product and label paths, with a scoped link back to the named shop',async()=>{
 const renderer=make();
 const {product,collection}=renderer.globals;
 const home=await renderer.renderPage('index');
 const faq=home.match(/<section [^>]*id="questions"[\s\S]*?<\/section>/)?.[0];
 assert.ok(home.includes(`href="${product.url}">Belgian Chocolate whey details`));
 assert.ok(faq?.includes(`href="${product.url}">Shop Belgian Chocolate`));
 assert.match(faq,/href="#packaging">Inside the Pack/);
 assert.match(faq,/about 33 g.*23 g of protein on a dry basis/);
 assert.match(faq,/contains milk/);
 const parent=async()=> (await renderer.renderPage('product')).match(/<nav class="product-path"[\s\S]*?<\/nav>/)?.[0];
 assert.ok((await parent()).includes(`href="${collection.url}">Shop all`));
 product.collections=[];
 assert.match(await parent(),/href="\/collections\/all">Shop all/);
 collection.description='<p>Shop details supplied by the merchant.</p>';
 const shop=await renderer.renderPage('collection');
 assert.match(shop,/Shop details supplied by the merchant/);
 assert.doesNotMatch(shop,/class="collection-summary"/);
});

test('homepage schema defaults and fallback both describe whey protein while retaining the campaign H1',async()=>{
 const renderer=make();
 const schema=parseShopifyJson(await readFile('config/settings_schema.json','utf8'));
 const descriptionSetting=schema.flatMap(group=>group.settings||[]).find(setting=>setting.id==='home_seo_description');
 const fallback=await renderer.renderPage('index');
 renderer.globals.settings.home_seo_description=descriptionSetting.default;
 const withDefaults=await renderer.renderPage('index');
 for(const html of [fallback,withDefaults]){
  assert.match(meta(html,'description'),/whey protein concentrate/i);
  assert.match(meta(html,'og:description'),/whey protein concentrate/i);
  assert.match(html,/<h1>FUEL YOUR<br><span>POTENTIAL\.<\/span><\/h1>/);
 }
 assert.equal(meta(withDefaults,'description'),meta(fallback,'description'));
 renderer.globals.settings.home_seo_description='Approved merchant-specific homepage summary.';
 assert.equal(meta(await renderer.renderPage('index'),'description'),'Approved merchant-specific homepage summary.');
});

test('every native landing template emits descriptions, canonical URLs and sharing metadata',async()=>{
 for(const type of ['index','product','collection','page','blog','article','cart','search','404']){
  const renderer=make();const html=await renderer.renderPage(type);
  assert.equal((html.match(/<title>/g)||[]).length,1,type);
  assert.ok(meta(html,'description')?.length>10,type);
  for(const field of ['og:title','og:description','og:type','og:url','og:image','twitter:card'])assert.ok(meta(html,field),`${type} ${field}`);
  assert.match(meta(html,'og:image'),/^https:\/\//,type);
  assert.match(html,/<link rel="canonical" href="https:\/\/theme.test\//,type);
  assert.equal(html.includes('Liquid error'),false,type);
  jsonLd(html);
 }
});

test('merchant search copy wins and encoded ampersands are escaped once',async()=>{
 const renderer=make();renderer.globals.page_description='Owner supplied description.';
 renderer.globals.shop.name='Owner supplied home title';
 const snippet=await renderer.engine.renderFile('snippets/seo-meta.liquid',{page_title:'A specific homepage title',canonical_url:'https://theme.test/'});
 assert.match(snippet,/<title>A specific homepage title — TRAYN Nutrition<\/title>/);
 assert.equal(meta(snippet,'description'),'Owner supplied description.');
 renderer.globals.request.page_type='product';
 const encoded=await renderer.engine.renderFile('snippets/seo-meta.liquid',{page_title:'TRAYN Whey Cookies &amp; Cream',canonical_url:'https://theme.test/products/cookies'});
 assert.match(encoded,/<title>TRAYN Whey Cookies &amp; Cream — TRAYN Nutrition<\/title>/);
 assert.doesNotMatch(encoded,/&amp;amp;/);
});

test('approved native product media and descriptions flow to page previews and native schema',async()=>{
 const renderer=make();const p=renderer.globals.product;
 p.description='<p>Owner approved fixture description.</p>';
 p.featured_image={src:'https://theme.test/approved-pack.webp',alt:'Approved fixture pack'};
 p.media=[{media_type:'image',preview_image:p.featured_image,alt:''},{media_type:'image',preview_image:{src:'https://theme.test/back.webp'},alt:'Approved back'}];
 const html=await renderer.renderPage('product');
 assert.equal(meta(html,'description'),'Owner approved fixture description.');
 assert.match(meta(html,'og:image'),/approved-pack.webp/);
 assert.match(html,/loading="eager" fetchpriority="high" alt="TRAYN Whey Belgian Chocolate"/);
 assert.match(html,/loading="lazy" fetchpriority="auto" alt="Approved back"/);
 const schema=jsonLd(html).find(item=>item['@type']==='Product');
 assert.equal(schema.image,p.featured_image.src);
 assert.equal(schema.description,'Owner approved fixture description.');
 assert.equal(schema.offers.price,'2499.00');assert.equal(schema.offers.priceCurrency,'INR');
 assert.match(schema.offers.availability,/OutOfStock$/);
 // Production uses the platform filter, not the fixture approximation above.
 assert.match(await readFile('sections/main-product.liquid','utf8'),/product \| structured_data/);
});

test('missing retail facts never turn campaign art into product schema or invented claims',async()=>{
 const renderer=make();const html=await renderer.renderPage('product');
 const schema=jsonLd(html).find(item=>item['@type']==='Product');
 assert.equal(schema.image,undefined);assert.equal(schema.description,'');
 assert.doesNotMatch(meta(html,'description'),/500|23 g|isolate|tested|certified/i);
 assert.equal(meta(html,'twitter:card'),'summary');
 assert.doesNotMatch(html,/Shipping policy ↗|Returns policy ↗|Terms of service ↗/);
});

test('the regular price extends the same native sale offer without replacing its active price',async()=>{
 const renderer=make();
 const variant=renderer.globals.product.variants[0];
 for(const [regular,expected] of [[299900,2999],[299950,2999.50],[249900,null],[240000,null],[null,null]]){
  variant.compare_at_price=regular;
  const nodes=jsonLd(await renderer.renderPage('product'));
  const products=nodes.filter(node=>node['@type']==='Product');
  assert.equal(products.length,1);
  const offer=products[0].offers;
  assert.equal(offer['@id'],'/products/trayn-whey-rich-chocolate?variant=51737000116512#offer');
  assert.equal(offer.price,'2499.00');
  const extensions=nodes.filter(node=>node.priceSpecification);
  if(expected===null){assert.equal(extensions.length,0);continue;}
  assert.deepEqual(extensions,[{
   '@id':offer['@id'],
   priceSpecification:{'@type':'UnitPriceSpecification',priceType:'https://schema.org/StrikethroughPrice',price:expected,priceCurrency:offer.priceCurrency}
  }]);
 }
});

test('approved detail blocks require both explicit approval and matching product identity',async()=>{
 const renderer=make();
 const block=(id,approved,text)=>({settings:{product:{id},approved,heading:'Ingredients',content:`<p>${text}</p>`}});
 const section={id:'test',settings:{},blocks:[block(10331931017504,true,'Approved matching detail'),block(10331931017504,false,'Unapproved detail'),block(999,true,'Wrong product detail')]};
 const html=await renderer.engine.renderFile('sections/main-product.liquid',{section});
 assert.match(html,/Approved matching detail/);assert.doesNotMatch(html,/Unapproved detail|Wrong product detail/);
});

test('Contact has a usable email fallback and policy links appear only for populated policies',async()=>{
 const renderer=make();let html=await renderer.renderPage('page');
 assert.match(html,/include your order number and a brief description/);
 assert.match(html,/href="mailto:traynnutrition@gmail.com"/);
 assert.doesNotMatch(html,/href="\/pages\/contact">Contact TRAYN/);
 assert.doesNotMatch(html,/class="footer-links footer-policies"/);
 assert.match(html,/href="\/collections\/trayn-whey-collection">Shop all/);
 const policy={title:'Shipping policy',url:'/policies/shipping-policy',body:'Owner approved policy.'};
 renderer.globals.shop.policies=[policy];renderer.globals.shop.shipping_policy=policy;
 html=await renderer.renderPage('product');assert.match(html,/href="\/policies\/shipping-policy"/);
 assert.match(html,/href="\/pages\/contact">Contact TRAYN/);
 assert.match(html,/class="footer-links footer-policies"/);
 renderer.globals.page.content='<p>Owner supplied contact content.</p>';
 html=await renderer.renderPage('page');assert.match(html,/Owner supplied contact content/);assert.doesNotMatch(html,/class="support-prompt"/);
});

test('blog and article templates render real content; empty blogs and utility pages are noindex',async()=>{
 const renderer=make();let html=await renderer.renderPage('blog');
 assert.equal(meta(html,'robots'),'noindex, follow');
 renderer.globals.blog.articles_count=1;renderer.globals.blog.articles=[{title:'Fixture article',url:'/blogs/news/fixture',published_at:'2026-10-23',excerpt:'<p>Fixture excerpt.</p>'}];
 html=await renderer.renderPage('blog');assert.equal(meta(html,'robots'),undefined);assert.match(html,/href="\/blogs\/news\/fixture"/);
 html=await renderer.renderPage('article');assert.equal(meta(html,'og:type'),'article');assert.ok(jsonLd(html).some(item=>item['@type']==='Article'));
 for(const type of ['cart','search','404'])assert.equal(meta(await renderer.renderPage(type),'robots'),'noindex, follow');
 assert.equal(meta(await renderer.renderPage('product'),'robots'),undefined);
});

test('canonical product URLs stay canonical in breadcrumb markup and dangerous title characters cannot close scripts',async()=>{
 const renderer=make();renderer.globals.product.title='Fixture </script> & "quoted"';
 const html=await renderer.renderPage('product');const breadcrumb=jsonLd(html).find(item=>item['@type']==='BreadcrumbList');
 assert.equal(breadcrumb.itemListElement.at(-1).name,renderer.globals.product.title);
 assert.equal(breadcrumb.itemListElement.at(-1).item,'https://theme.test/products/trayn-whey-rich-chocolate');
 assert.match(html,/Fixture &lt;\/script&gt; &amp; (?:&quot;|&#34;)quoted(?:&quot;|&#34;)/);
});

test('prepared retail content carries the exact approved tables and ordered media into product schema',async()=>{
 const renderer=createRenderer({retailContent:true});renderer.globals.shop.url='https://theme.test';
 const p=renderer.globals.product,html=await renderer.renderPage('product'),schema=jsonLd(html).find(item=>item['@type']==='Product');
 assert.equal(p.media.length,3);assert.match(schema.image,/front-retail.webp$/);
 assert.match(schema.description,/23 g protein \(dry basis\)/);assert.match(schema.description,/Contains milk/);
 assert.match(html,/retail-product-detail/);assert.doesNotMatch(html,/not an approved retail specification|pouch concept/);
 const label=await readFile('sections/trayn-label-artwork.liquid','utf8');
 const tables=[...label.matchAll(/<table>[\s\S]*?<\/table>/g)].map(m=>m[0].replaceAll(/ data-basis="[^"]*"/g,''));
 assert.equal(tables.length,4);for(const table of tables)assert.ok(p.description.includes(table),'Original label table must be preserved exactly');
 assert.ok(p.media.slice(1).every(m=>m.preview_image.src.includes('manufacturer-blank')));
 assert.equal(p.variants[0].available,false);assert.equal(p.variants[0].price,249900);
 assert.match(meta(html,'description'),/dry basis/);assert.doesNotMatch(meta(html,'description'),/certified|lab-tested|isolate/i);
 const collection=await renderer.renderPage('collection');assert.doesNotMatch(collection,/Vanilla|Mocha|Cookies/);
});

test('populating native product content preserves the homepage purchase scene and keeps details below product controls',async()=>{
 const bare=createRenderer(),retail=createRenderer({retailContent:true});
 const section=html=>html.match(/<section class="purchase-section[\s\S]*?<\/section>/)?.[0];
 assert.equal(section(await retail.renderPage('index')),section(await bare.renderPage('index')));
 const html=await retail.renderPage('product'),purchase=section(html);
 assert.match(purchase,/23 g protein/);assert.doesNotMatch(purchase,/<table>|retail-product-detail/);
 assert.ok(html.indexOf('retail-product-detail')>html.indexOf('data-add-button'));
});

test('home uses the campaign card unless a merchant image takes precedence',async()=>{
 const renderer=make();
 const html=await renderer.renderPage('index');
 assert.match(meta(html,'og:image'),/trayn-whey-share\.jpg/);
 assert.equal(meta(html,'twitter:card'),'summary_large_image');
 assert.equal(meta(html,'twitter:image'),meta(html,'og:image'));
 assert.equal(meta(html,'og:image:width'),'1200');
 assert.equal(meta(html,'og:image:height'),'630');
 assert.match(html,/15 servings of Belgian Chocolate per 500 g pack/);
 assert.match(html,/class="hero-intro">23 g protein \(dry basis\) and 0 g added sugar per serving \(about 33 g\)/);
 renderer.globals.settings.social_share_image={src:'https://theme.test/owner.jpg',alt:'Owner art'};
 const custom=await renderer.renderPage('index');
 assert.match(meta(custom,'og:image'),/owner\.jpg/);
 assert.equal(meta(custom,'twitter:image:alt'),'Owner art');
 assert.equal(meta(custom,'og:image:width'),undefined);
});

test('policy descriptions identify each subject and preserve supplied copy',async()=>{
 const renderer=make();
 renderer.globals.request.page_type='policy';
 const descriptions=new Set();
 for (const slug of ['privacy-policy','contact-information','terms-of-service','shipping-policy','refund-policy']){
  const options={page_title:'Store policy',canonical_url:'https://theme.test/policies/'+slug};
  const render=()=>renderer.engine.renderFile('snippets/seo-meta.liquid',options);
  const html=await render();
  const description=meta(html,'description');
  assert.ok(description.length>60 && description.length<=160);
  assert.equal(meta(html,'og:description'),description);
  descriptions.add(description);
  renderer.globals.page_description='Current merchant policy summary.';
  assert.equal(meta(await render(),'description'),renderer.globals.page_description);
  renderer.globals.page_description='';
 }
 assert.equal(descriptions.size,5);
});

test('refund formatting preserves policy text and leaves other pages and changed markup alone',async()=>{
 const {engine,globals}=make();
 const path='/policies/refund-policy';
 const email=globals.shop.email;
 const body='<p>Please email '+email+' with your order number.</p>'+
  '<p>We do not offer change-of-mind returns or exchanges on nutrition products. If your order arrives damaged, tell us. For a broken seal, stop using the product. Contact us before sending anything back.</p>';
 const render=async (policy,route=path)=>{
  globals.shop.refund_policy={body:policy,url:path};
  Object.assign(globals.request,{page_type:'policy',path:route});
  const content='<div class="shopify-policy__body">'+policy+'</div>';
  const html=await engine.renderFile('layout/theme.liquid',{content_for_layout:content});
  return html.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1].trim();
 };
 const html=await render(body);
 assert.deepEqual([...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(m=>m[1]),['Return eligibility','Problems with your order','Return instructions']);
 assert.ok(html.includes('<a class="refund-email" href="mailto:'+email+'">'+email+'<svg'));
 assert.equal(html.match(/mailto:/g).length,1);
 const text=s=>s.replace(/<h2[^>]*>.*?<\/h2>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
 assert.equal(text(html),text(body));
 assert.equal(await render(body,'/policies/contact-information'),'<div class="shopify-policy__body">'+body+'</div>');
 const custom='<p>See <a href="mailto:'+email+'">'+email+'</a> for help.</p>';
 assert.equal(await render(custom),'<div class="shopify-policy__body">'+custom+'</div>');
});

test('the campaign image only represents a collection selling this single pack',async()=>{
 const renderer=make(), {collection}=renderer.globals;
 const image=async()=>meta(await renderer.renderPage('collection'),'og:image');
 assert.match(await image(),/trayn-whey-share\.jpg/);
 collection.products_count=2;
 assert.doesNotMatch(await image(),/trayn-whey-share/);
 collection.products_count=1;
 collection.products[0].handle='another-pack';
 assert.doesNotMatch(await image(),/trayn-whey-share/);
 collection.products[0].handle='trayn-whey-rich-chocolate';
 collection.image={src:'https://theme.test/merchant-cover.jpg'};
 assert.match(await image(),/merchant-cover\.jpg/);
});

test('campaign serving facts and detail heading stay scoped to Belgian Chocolate',async()=>{
 const renderer=createRenderer({retailContent:true});
 const p=renderer.globals.product;
 const page=()=>renderer.renderPage('product');
 const product=await page(),home=await renderer.renderPage('index');
 assert.match(product,/<h2>Inside the pouch<\/h2>/);
 assert.match(product,/500 g \/ 15 servings/);
 assert.match(home,/23 g protein \(dry basis\)<\/strong> per serving of about 33 g/);
 assert.match(home,/alkalized cocoa powder/);
 assert.doesNotMatch(home,/class="hero-spec"/);
 p.description=p.description.replace('A higher standard. Every day.', 'New details from the merchant');
 assert.match(await page(),/New details from the merchant/);
 p.handle='another-pack';
 assert.doesNotMatch(await page(),/500 g \/ 15 servings/);
});
