const programArt = {
    interstellar: 'orbit',
    'spirited-away': 'bathhouse',
    'frieren-beyond-journeys-end': 'meadow',
    berserk: 'swords',
    vagabond: 'ronin',
    'solo-leveling': 'gate',
    'gundala-putra-petir': 'city',
    'omniscient-reader-viewpoint': 'train',
};

const wideArt = new Set(['orbit', 'bathhouse', 'meadow']);

export function editorialArtwork(item, format = 'poster') {
    if (!Object.hasOwn(programArt, item.slug)) {
        return '';
    }

    if (format === 'hero' && item.slug === 'frieren-beyond-journeys-end') {
        return new URL('../images/program/forest-hero.webp', import.meta.url).href;
    }
    if (format !== 'poster' && item.slug === 'gundala-putra-petir') {
        return new URL('../images/program/jakarta-storm.webp', import.meta.url).href;
    }

    const asset = programArt[item.slug];
    const suffix = format === 'poster' && wideArt.has(asset) ? '-poster' : '';
    return new URL(`../images/program/${asset}${suffix}.webp`, import.meta.url).href;
}
