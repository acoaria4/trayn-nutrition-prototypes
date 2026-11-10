export const productOrder = Object.freeze(['whey', 'yeast', 'radiance']);

export const products = Object.freeze({
  whey: Object.freeze({
    id: 'whey', name: 'WHEY', title: 'Belgian Chocolate WHEY',
    description: 'Belgian Chocolate whey protein concentrate.',
    status: '500 g pack', image: './assets/products/whey-protein.webp',
    originalImage: './assets/products/whey-protein.webp',
    action: 'Shop WHEY', href: 'https://traynnutrition.com/products/trayn-whey-rich-chocolate',
    detailHref: '#whey',
  }),
  yeast: Object.freeze({
    id: 'yeast', name: 'YEAST Protein', title: 'YEAST Protein',
    description: 'A new addition to the TRAYN range.',
    status: 'In development', image: './assets/products/yeast-cutout.png',
    originalImage: './assets/products/yeast-protein.png',
    action: 'Explore YEAST', href: '#yeast', detailHref: '#yeast',
  }),
  radiance: Object.freeze({
    id: 'radiance', name: 'Radiance', title: 'Radiance',
    description: 'Our Café Latte daily protein concept.',
    status: 'In development', image: './assets/products/radiance-metal-v2.png',
    originalImage: './assets/products/radiance.png',
    action: 'Explore Radiance', href: '#radiance', detailHref: '#radiance',
  }),
});
