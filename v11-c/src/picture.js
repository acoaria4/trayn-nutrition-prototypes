// A picture for the scenes, decoded away from the main thread so the page never stalls on it.
// Both kinds are stored top row first (flipY off), so the shaders read them with v counted from the top.
export async function picture(name) {
  const url = new URL(`../assets/${name}`, import.meta.url);
  try {
    const got = await fetch(url); if (!got.ok) throw new Error(`${name}: ${got.status}`);
    return await createImageBitmap(await got.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  } catch { const i = new Image(); i.src = url; await i.decode(); return i; }
}
