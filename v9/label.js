(() => {
  // Approved Belgian Chocolate retail label, “Trayn WHEY 500g Pouch.pdf”, page 2.
  const label = {
    serving: "1 heaped scoop (approx. 33 g)",
    servingsPerContainer: "15",
    nutrition: [
      ["Energy", "kcal", "402", "134.00"],
      ["Protein (dry basis)", "g", "69", "23.00"],
      ["Carbohydrate", "g", "18", "6.00"],
      ["Added sugar", "g", "0.00", "0.00"],
      ["Total fat", "g", "6.00", "2.00"],
      ["Saturated fatty acid", "g", "3.72", "1.24"],
      ["Monounsaturated fatty acid", "g", "1.80", "0.60"],
      ["Polyunsaturated fatty acid", "g", "0.48", "0.16"],
      ["Trans fatty acid", "g", "0.00", "0.00"],
      ["Digestive enzymes", "mg", "150", "50"],
      ["Sodium", "mg", "100", "33"],
    ],
    aminoAcids: [
      {
        name: "Essential amino acids",
        rows: [
          ["Leucine", "g", "8.38", "2.79"],
          ["Isoleucine", "g", "4.88", "1.63"],
          ["Valine", "g", "4.65", "1.55"],
          ["Lysine", "g", "7.29", "2.43"],
          ["Methionine", "g", "1.79", "0.60"],
          ["Phenylalanine", "g", "2.54", "0.85"],
          ["Threonine", "g", "5.87", "1.96"],
          ["Tryptophan", "g", "1.57", "0.52"],
          ["Histidine", "g", "1.44", "0.48"],
        ],
      },
      {
        name: "Semi-essential amino acids",
        rows: [
          ["Cystine", "g", "1.74", "0.58"],
          ["Arginine", "g", "2.10", "0.70"],
          ["Proline", "g", "4.77", "1.59"],
          ["Tyrosine", "g", "2.34", "0.78"],
          ["Glycine", "g", "1.46", "0.49"],
          ["Glutamic acid", "g", "14.10", "4.70"],
        ],
      },
      {
        name: "Non-essential amino acids",
        rows: [
          ["Alanine", "g", "3.98", "1.33"],
          ["Aspartic acid", "g", "8.67", "2.89"],
        ],
      },
    ],
    ingredients: [
      "Whey Protein Concentrate",
      "Cocoa Powder (Alkalized)",
      "Stabilizer (INS 415)",
      "Sweetener (INS 955)",
      "Edible Salt",
      "Flavour (Chocolate)",
    ],
    ingredientNotes: [
      "Contains added flavours (Natural & Nature Identical Artificial Flavouring Substances).",
      "No Sugar (Sucrose) added in the product.",
      "Contains Artificial Sweetener (Sucralose) — For Calorie Conscious.",
    ],
    preparation: [
      [
        "Measure",
        "Mix 1 scoop (approx. 33 g) with 200 ml cold water or milk in a glass or shaker cup.",
      ],
      ["Mix", "Stir or shake until well mixed."],
      [
        "Timing on the label",
        "30 minutes before workout and immediately after workout.",
      ],
    ],
    recommendedUsage:
      "Two servings daily. Not to exceed the stated recommended daily usage.",
    storage:
      "Store in a cool & dry place. Protect from direct sunlight. Store out of reach of children.",
    usageNotes: [
      "Not recommended for children.",
      "Not for medicinal use.",
      "Health Supplement is not to be used as a substitute for a varied diet.",
      "This product is not intended to diagnose, treat, cure or prevent any disease.",
      "Pregnant or lactating women or people with known medical conditions and or taking medications should consult a medical practitioner before consuming the product.",
    ],
  };

  const productUrl = 'https://traynnutrition.com/products/trayn-whey-rich-chocolate';
  const artworkUrl = './assets/whey-label.webp';
  const title = 'Belgian Chocolate WHEY';
  let openReader;

  function table(caption, rows) {
    const cells = rows.map(([nutrient, unit, per100, serving]) => `
      <tr>
        <th scope="row">${nutrient} <span class="wl-unit">(${unit})</span></th>
        <td>${per100}</td><td>${serving}</td>
      </tr>`).join('');
    return `<table>
      <caption>${caption}</caption>
      <thead><tr><th scope="col">Nutrient</th><th scope="col">Per 100 g</th><th scope="col">Per 33 g</th></tr></thead>
      <tbody>${cells}</tbody>
    </table>`;
  }

  function list(items, tag = 'ul') {
    return `<${tag}>${items.map(item => `<li>${item}</li>`).join('')}</${tag}>`;
  }

  function buildReader() {
    let opener;
    const sections = [
      ['nutrition', 'Nutrition', `
        <p>Each serving is ${label.serving}. A 500 g pouch contains ${label.servingsPerContainer} servings. Values are approximate as printed.</p>
        ${table('Nutrition facts', label.nutrition)}
        <details class="wl-amino"><summary>Amino acid profile</summary>
          ${label.aminoAcids.map(group => table(group.name, group.rows)).join('')}
        </details>`],
      ['ingredients', 'Ingredients', `
        <h3>Ingredients &amp; allergens</h3>
        <p class="wl-allergen"><strong>Contains milk.</strong></p>
        ${list(label.ingredients, 'ol')}
        ${list(label.ingredientNotes)}`],
      ['directions', 'Use & care', `
        <h3>Preparation</h3>
        <ol>${label.preparation.map(([step, text]) => `<li><strong>${step}.</strong> ${text}</li>`).join('')}</ol>
        <h3>Recommended usage</h3><p>${label.recommendedUsage}</p>
        <h3>Storage</h3><p>${label.storage}</p>
        <h3>Warnings</h3>${list(label.usageNotes)}`],
      ['pack', 'Pack label', `
        <a class="wl-original" href="${artworkUrl}" target="_blank" rel="noopener">Open full-size label <span aria-hidden="true">↗</span><span class="wl-visually-hidden"> in a new tab</span></a>
        <img class="wl-artwork" src="${artworkUrl}" alt="Printed back label of the TRAYN Belgian Chocolate WHEY 500 g pouch" width="2711" height="3600" loading="lazy">`],
    ];
    const dialog = document.createElement('dialog');
    dialog.className = 'whey-label-dialog';
    dialog.id = 'whey-label-reader';
    dialog.setAttribute('aria-labelledby', 'wl-title');
    dialog.innerHTML = `
      <header class="wl-head">
        <div><p>Product label · 500 g</p><h2 id="wl-title">${title}</h2></div>
        <button type="button" class="wl-close" aria-label="Close product label" autofocus><span aria-hidden="true">×</span></button>
      </header>
      <div class="wl-tabs" role="tablist" aria-label="Label sections">
        ${sections.map(([, name], i) => `<button type="button" role="tab" id="wl-tab-${i}" aria-controls="wl-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${name}</button>`).join('')}
      </div>
      ${sections.map(([, , body], i) => `<div class="wl-panel" role="tabpanel" id="wl-panel-${i}" aria-labelledby="wl-tab-${i}" tabindex="0" ${i ? 'hidden' : ''}>${body}</div>`).join('')}
      <footer class="wl-foot"><a href="${productUrl}">Shop WHEY <span aria-hidden="true">↗</span></a></footer>`;

    const tabs = [...dialog.querySelectorAll('[role="tab"]')];
    const panels = [...dialog.querySelectorAll('[role="tabpanel"]')];
    function selectTab(index) {
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[i].hidden = !selected;
      });
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectTab(i));
      tab.addEventListener('keydown', event => {
        const targetIndex = {
          ArrowLeft: (i - 1 + tabs.length) % tabs.length,
          ArrowRight: (i + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        }[event.key];
        if (targetIndex === undefined) return;
        event.preventDefault();
        selectTab(targetIndex);
        tabs[targetIndex].focus();
      });
    });

    dialog.querySelector('.wl-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) {
        dialog.close();
      }
    });
    dialog.addEventListener('close', () => {
      opener?.focus({ preventScroll: true });
    });
    document.body.append(dialog);
    return button => {
      if (dialog.open) return;
      opener = button;
      const section = sections.findIndex(([key]) => key === button.dataset.openLabel);
      const index = section < 0 ? 0 : section;
      selectTab(index);
      dialog.showModal();
      panels[index].scrollTop = 0;
    };
  }

  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-open-label]');
    if (!button) return;
    event.preventDefault();
    openReader ??= buildReader();
    openReader(button);
  });
})();
