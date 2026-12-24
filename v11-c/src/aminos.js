// Grams per serving (33 g), exactly as printed on the label. kind: 0 essential, 1 semi-essential, 2 non-essential.
export const KINDS = ['Essential', 'Semi-essential', 'Non-essential'];
export const AMINOS = [
  ['Leucine', 2.79, 0], ['Proline', 1.59, 1], ['Isoleucine', 1.63, 0], ['Glutamic acid', 4.70, 1], ['Valine', 1.55, 0],
  ['Cystine', 0.58, 1], ['Lysine', 2.43, 0], ['Alanine', 1.33, 2], ['Methionine', 0.60, 0], ['Tyrosine', 0.78, 1],
  ['Threonine', 1.96, 0], ['Arginine', 0.70, 1], ['Phenylalanine', 0.85, 0], ['Aspartic acid', 2.89, 2], ['Tryptophan', 0.52, 0],
  ['Glycine', 0.49, 1], ['Histidine', 0.48, 0],
].map(([name, grams, kind]) => ({ name, grams, kind }));
