// Printed label data retained exactly, including rounding and the dry-basis protein qualifier.
// Current retail approval: v3/shopify/product-content/belgian-chocolate/README.md.
// This independent V5 copy is validated against the approved retail HTML during build.
export const labelData = Object.freeze({
  source: "Trayn WHEY 500g Pouch.pdf",
  page: 2,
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
});

export const wpcLabelArtwork = labelData;

