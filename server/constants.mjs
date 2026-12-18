export const TIME_SLOTS = [
  { id: '08:00', label: '08:00 AM', endLabel: '09:00 AM', hour: 8 },
  { id: '09:00', label: '09:00 AM', endLabel: '10:00 AM', hour: 9 },
  { id: '10:00', label: '10:00 AM', endLabel: '11:00 AM', hour: 10 },
  { id: '11:00', label: '11:00 AM', endLabel: '12:00 PM', hour: 11 },
  { id: '12:00', label: '12:00 PM', endLabel: '01:00 PM', hour: 12 },
  { id: '13:00', label: '01:00 PM', endLabel: '02:00 PM', hour: 13 },
  { id: '14:00', label: '02:00 PM', endLabel: '03:00 PM', hour: 14 },
  { id: '15:00', label: '03:00 PM', endLabel: '04:00 PM', hour: 15 },
  { id: '16:00', label: '04:00 PM', endLabel: '05:00 PM', hour: 16 },
  { id: '17:00', label: '05:00 PM', endLabel: '06:00 PM', hour: 17 },
];

export const VALID_SLOT_IDS = new Set(TIME_SLOTS.map((s) => s.id));

export const WASH_PACKAGES = [
  {
    id: 'express-wash',
    name: 'Express Foam Wash',
    tagline: 'High-pressure rinse, snow foam bath & spot-free dry',
    price: 399,
    durationMin: 30,
    badge: 'Quick Turnaround',
    features: [
      'pH-neutral snow foam pre-wash',
      'Hand microfiber mitt wash',
      'Wheel & tire degreaser + dressing',
      'Spot-free deionized air dry',
    ],
  },
  {
    id: 'signature-detail',
    name: 'Signature Inside & Out',
    tagline: 'Complete exterior shine paired with deep cabin refresh',
    price: 799,
    durationMin: 50,
    badge: 'Most Popular',
    features: [
      'Everything in Express Foam Wash',
      'Deep interior vacuum & crevice blowout',
      'Dashboard, console & door panel UV wipe',
      'Streak-free interior & exterior glass',
    ],
  },
  {
    id: 'ceramic-shield',
    name: 'Ceramic Gloss & Shield',
    tagline: 'Hydrophobic SiO2 protection + intensive cabin sanitization',
    price: 1499,
    durationMin: 60,
    badge: '90-Day Protection',
    features: [
      'Iron fallout decontamination & clay mitt',
      'SiO2 ceramic spray sealant (90-day gloss)',
      'Leather conditioning or fabric steam refresh',
      'Door jambs, trunk seal & exhaust polish',
    ],
  },
  {
    id: 'showroom-pro',
    name: 'Showroom Pro Bay',
    tagline: 'Top-tier full-bay restoration with engine & undercarriage care',
    price: 2499,
    durationMin: 60,
    badge: 'Full Restoration',
    features: [
      'Everything in Ceramic Gloss & Shield',
      'Undercarriage salt & mud flush',
      'Safe engine bay degrease & satin dress',
      'Carpet spot extraction & ozone odor reset',
    ],
  },
];

export const VEHICLE_TYPES = ['Sedan', 'SUV / Crossover', 'Truck / Pickup', 'Hatchback', 'Sports / Coupe', 'EV'];
