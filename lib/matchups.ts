export interface KiteMatchup {
  slug: string;
  kiteA: string;
  kiteB: string;
  category: 'Freeride' | 'Big Air' | 'Wave' | 'Foil' | 'Aluula & Brainchild';
  angle: string;
}

export const KITE_MATCHUPS: KiteMatchup[] = [
  {
    slug: 'duotone-evo-sls-vs-north-reach',
    kiteA: 'duotone-evo-sls-2026',
    kiteB: 'north-reach-2025',
    category: 'Freeride',
    angle: 'Two of the most popular three-strut do-everything kites compared on feel, bar system, and price.',
  },
  {
    slug: 'north-orbit-vs-duotone-rebel-dlab',
    kiteA: 'north-orbit-2026',
    kiteB: 'duotone-rebel-dlab-2026',
    category: 'Big Air',
    angle: 'Five-strut Dacron big-air benchmark against Duotone Aluula hangtime flagship.',
  },
  {
    slug: 'duotone-evo-dlab-vs-duotone-evo-sls',
    kiteA: 'duotone-evo-dlab-2026',
    kiteB: 'duotone-evo-sls-2026',
    category: 'Aluula & Brainchild',
    angle: 'Is the Aluula D/LAB frame worth the price jump over the Penta TX SLS version?',
  },
  {
    slug: 'north-orbit-vs-core-xr-pro-2',
    kiteA: 'north-orbit-2026',
    kiteB: 'core-xr-pro-2-2026',
    category: 'Big Air',
    angle: 'Fast looping Low-V big air against Core Aluula five-strut vertical lift.',
  },
  {
    slug: 'north-orbit-vs-slingshot-code-nxt',
    kiteA: 'north-orbit-2026',
    kiteB: 'slingshot-code-nxt-2026',
    category: 'Big Air',
    angle: 'Five-strut Orbit stability against three-strut Aluula Code NXT speed on the same Low-V bar.',
  },
  {
    slug: 'duotone-rebel-sls-vs-north-orbit',
    kiteA: 'duotone-rebel-sls-2026',
    kiteB: 'north-orbit-2026',
    category: 'Big Air',
    angle: 'Classic sheet-and-go Rebel hangtime versus Orbit kiteloop catch and recovery.',
  },
  {
    slug: 'duotone-neo-sls-vs-north-carve',
    kiteA: 'duotone-neo-sls-2026',
    kiteB: 'north-carve-2026',
    category: 'Wave',
    angle: 'Dedicated wave drift, turning speed, and depower compared between two flagship surf kites.',
  },
  {
    slug: 'core-nexus-4-vs-duotone-evo-sls',
    kiteA: 'core-nexus-4-2025',
    kiteB: 'duotone-evo-sls-2026',
    category: 'Freeride',
    angle: 'Two High-Y three-strut all-rounders compared on bar pressure, turning, and wave crossover.',
  },
  {
    slug: 'reedin-supermodel-vs-north-reach',
    kiteA: 'reedin-supermodel-2026',
    kiteB: 'north-reach-2025',
    category: 'Freeride',
    angle: 'Both run Low-V bars and target one-kite quiver versatility for twin-tip, foil, and waves.',
  },
  {
    slug: 'f-one-bandit-brainchild-vs-duotone-evo-dlab',
    kiteA: 'f-one-bandit-brainchild-2026',
    kiteB: 'duotone-evo-dlab-2026',
    category: 'Aluula & Brainchild',
    angle: 'Brainchild ProWeld construction versus Aluula D/LAB in lightweight high-performance freeride.',
  },
  {
    slug: 'cabrinha-switchblade-apex-vs-north-reach',
    kiteA: 'cabrinha-switchblade-apex-2026',
    kiteB: 'north-reach-2025',
    category: 'Freeride',
    angle: 'Five-strut Switchblade stability and low-end pull versus nimble three-strut Reach versatility.',
  },
  {
    slug: 'ozone-edge-vt-vs-north-orbit',
    kiteA: 'ozone-edge-vt-2026',
    kiteB: 'north-orbit-2026',
    category: 'Big Air',
    angle: 'High-aspect upwind glide and raw height on the Edge against Orbit looping predictability.',
  },
  {
    slug: 'ozone-enduro-v4-vs-duotone-evo-sls',
    kiteA: 'ozone-enduro-v4-2026',
    kiteB: 'duotone-evo-sls-2026',
    category: 'Freeride',
    angle: 'Open-C adjustable bridle versatility versus refined High-Y delta-hybrid freeride feel.',
  },
  {
    slug: 'eleveight-rs-v10-vs-north-reach',
    kiteA: 'eleveight-rs-v10-2026',
    kiteB: 'north-reach-2025',
    category: 'Freeride',
    angle: 'Two value-strong Low-V three-strut freeride kites compared across wind range and jumping.',
  },
  {
    slug: 'flysurfer-soul-3-vs-flysurfer-sonic-5',
    kiteA: 'flysurfer-soul-3-2026',
    kiteB: 'flysurfer-sonic-5-2026',
    category: 'Foil',
    angle: 'User-friendly closed-cell foil freeride versus high-aspect Sonic big-air and racing performance.',
  },
  {
    slug: 'harlem-thrive-v2-vs-duotone-evo-dlab',
    kiteA: 'harlem-thrive-v2-2026',
    kiteB: 'duotone-evo-dlab-2026',
    category: 'Aluula & Brainchild',
    angle: 'Brainchild ProWeld three-strut speed against Aluula D/LAB at a noticeably lower retail price.',
  },
  {
    slug: 'slingshot-code-v2-vs-north-orbit',
    kiteA: 'slingshot-code-v2-2025',
    kiteB: 'north-orbit-2026',
    category: 'Big Air',
    angle: 'Three-strut Code V2 playfulness versus five-strut Orbit top-end control on Low-V bars.',
  },
  {
    slug: 'naish-pivot-nvision-vs-duotone-evo-dlab',
    kiteA: 'naish-pivot-nvision-2026',
    kiteB: 'duotone-evo-dlab-2026',
    category: 'Aluula & Brainchild',
    angle: 'Two Aluula three-strut flagships compared across Low-V vs High-Y, drift, and boosting.',
  },
  {
    slug: 'core-pace-pro-vs-duotone-evo-dlab',
    kiteA: 'core-pace-pro-2026',
    kiteB: 'duotone-evo-dlab-2026',
    category: 'Aluula & Brainchild',
    angle: 'High-Y Aluula showdown: three-strut big-air looping on the Pace Pro versus all-round Evo D/LAB.',
  },
  {
    slug: 'airush-lift-vs-north-orbit',
    kiteA: 'airush-lift-2026',
    kiteB: 'north-orbit-2026',
    category: 'Big Air',
    angle: 'Two five-strut Low-V big-air machines compared on hangtime, bar feedback, and price.',
  },
];

export function getMatchupBySlug(slug: string): KiteMatchup | undefined {
  return KITE_MATCHUPS.find((m) => m.slug === slug);
}

export function getMatchupsForKite(kiteSlug: string): KiteMatchup[] {
  return KITE_MATCHUPS.filter((m) => m.kiteA === kiteSlug || m.kiteB === kiteSlug);
}
