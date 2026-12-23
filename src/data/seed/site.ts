import type { SiteContent, Settings } from '../types';

// Placeholder brand: "SAKAN · سَكَن" (Arabic for a dwelling where you find calm).
// Everything here is editable in Admin > Settings / Content.
export const SETTINGS: Settings = {
  brandName: 'SAKAN',
  brandNameAr: 'سَكَن',
  logoText: 'SAKAN',
  currency: 'EGP',
  phone: '',
  whatsapp: '',
  email: '',
  address: { ar: 'العنوان يتضاف من لوحة التحكم', en: 'Address is set in the admin' },
  deliveryFee: 1500,
  freeDeliveryOver: 100000,
  deliveryNote: { ar: 'توصيل وتركيب داخل القاهرة والجيزة خلال مدة التصنيع المذكورة لكل قطعة.', en: 'Delivery and assembly in Cairo and Giza within each piece’s stated lead time.' },
  taxRate: 0.14,
  taxIncluded: true,
  payments: { cod: true, bank: true, online: false, bankDetails: '' },
  social: {},
  seo: { title: 'SAKAN — Furniture showroom', description: 'Walk through a furnished apartment and choose your furniture in place.' },
  warranty: { ar: 'ضمان ٥ سنين على الهيكل وسنة على القماش والتشطيب.', en: '5-year frame warranty, 1 year on fabric and finish.' },
};

export const CONTENT: SiteContent = {
  heroTitle: { ar: 'عيش الراحة.', en: 'Experience Comfort.' },
  heroText: { ar: 'اكتشف أثاث متصمم بعناية، بطريقة جديدة خالص.', en: 'Discover thoughtfully designed furniture in an entirely new way.' },
  banner: { on: false, text: { ar: '', en: '' } },
  story: {
    ar: 'كراسي وترابيزات بألوان وخامات كتير: أرجل خشب طبيعي، كروم لامع، رخام، وتنجيد يريحك. هنا مش هتقلب في كتالوج؛ هتمشي في أوض متفرشة، وتقرّب من كل قطعة وتختار لونها.',
    en: 'Chairs and tables in many colours and finishes: natural wood legs, polished chrome, marble and soft upholstery. Here you don’t flip through a catalogue. You walk through furnished rooms, get close to every piece and pick its colour.',
  },
  featured: ['r07', 'r08', 'r13', 'r19', 'r03', 'r01'],
  testimonials: [], // left empty on purpose: only real customer words go here
};
