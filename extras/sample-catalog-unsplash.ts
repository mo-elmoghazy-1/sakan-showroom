import type { Category, Product, ColorOption } from '../types';

// DEMONSTRATION DATA. Every product below is a sample made for this concept:
// names, prices and stock are not the showroom's real inventory (sample: true).
// Replace them from the admin (Products > Import Shopify CSV) or the data source.

export const CATEGORIES: Category[] = [
  { slug: 'sofas', order: 1, name: { ar: 'كنب', en: 'Sofas' }, blurb: { ar: 'جلسة تاخدك بالراحة من أول قعدة', en: 'Seating that holds you from the first sit' } },
  { slug: 'sectionals', order: 2, name: { ar: 'كنب ركنة', en: 'Sectionals' }, blurb: { ar: 'ركنات بتتشكل على مساحتك', en: 'Modular corners shaped to your room' } },
  { slug: 'armchairs', order: 3, name: { ar: 'فوتيهات', en: 'Armchairs' }, blurb: { ar: 'كرسي لوحدك، وقت لنفسك', en: 'A chair of your own, time of your own' } },
  { slug: 'coffee-tables', order: 4, name: { ar: 'ترابيزات وسط', en: 'Coffee Tables' }, blurb: { ar: 'رخام وخشب في قلب الأوضة', en: 'Stone and wood at the heart of the room' } },
  { slug: 'dining-tables', order: 5, name: { ar: 'ترابيزات سفرة', en: 'Dining Tables' }, blurb: { ar: 'لمّة العيلة على سطح يدوم', en: 'Family evenings on a surface that lasts' } },
  { slug: 'dining-chairs', order: 6, name: { ar: 'كراسي سفرة', en: 'Dining Chairs' }, blurb: { ar: 'قعدة مريحة لحد آخر الحلو', en: 'Comfort through to dessert' } },
  { slug: 'beds', order: 7, name: { ar: 'سراير', en: 'Beds' }, blurb: { ar: 'نوم هادي في خامات طبيعية', en: 'Quiet sleep in natural materials' } },
  { slug: 'wardrobes', order: 8, name: { ar: 'دواليب', en: 'Wardrobes' }, blurb: { ar: 'تخزين مخفي بتفاصيل معمارية', en: 'Hidden storage with architectural detail' } },
  { slug: 'bedroom', order: 9, name: { ar: 'أوض نوم', en: 'Bedroom Furniture' }, blurb: { ar: 'كومودينو وبنشات تكمل الأوضة', en: 'Nightstands and benches that complete the room' } },
  { slug: 'office', order: 10, name: { ar: 'مكاتب', en: 'Office Furniture' }, blurb: { ar: 'شغل مركز في مساحة هادية', en: 'Focused work in a calm space' } },
  { slug: 'storage', order: 11, name: { ar: 'تخزين', en: 'Storage' }, blurb: { ar: 'بوفيهات ومكتبات وكونسولات', en: 'Sideboards, shelving and consoles' } },
  { slug: 'accessories', order: 12, name: { ar: 'إكسسوارات', en: 'Accessories' }, blurb: { ar: 'إضاءة وسجاد ومرايات', en: 'Lighting, rugs and mirrors' } },
];

// extra colour args are kept from the 3D version and ignored now
const c = (id: string, ar: string, en: string, swatch: string, ..._unused: string[]): ColorOption => ({ id, name: { ar, en }, swatch });

// SAMPLE PHOTOS: every image is a crop of a freely licensed Unsplash photo (see showroom seed for
// sources), so the piece a visitor taps in a room is the same piece on its product page.
// The second image is the full room. Replace with the showroom's own photos from the admin.
const ROOM_OF: Record<string, string> = {
  p01: 'living', p02: 'lounge', p03: 'lounge', p04: 'lounge', p05: 'bedroom', p06: 'living', p07: 'dining', p08: 'dining', p09: 'lounge', p10: 'lounge',
  p11: 'bedroom', p12: 'bedroom', p13: 'bedroom', p14: 'living', p15: 'office', p16: 'office', p17: 'lounge', p18: 'office', p19: 'living', p20: 'dining',
};
const photos = (id: string) => [`photos/${id}.webp`, `photos/scene-${ROOM_OF[id]}.webp`];

type Seed = Omit<Product, 'images' | 'currency' | 'sample' | 'visible' | 'createdAt' | 'id'>;

const SEED: Seed[] = [
  {
    slug: 'monaco-modular-sofa', name: 'Monaco Modular Sofa', category: 'sectionals', price: 145000, stock: 3, leadTimeDays: 21,
    short: { ar: 'ركنة مودولار بشيزلونج ومخدات ريش', en: 'Modular corner with chaise and feather-wrapped cushions' },
    description: {
      ar: 'ركنة مودولار واسعة بقعدة عميقة ومخدات محشية فوم عالي الكثافة ملفوف بالريش، عشان تحس إنك غاطس فيها من غير ما تفقد الدعم. الهيكل خشب زان مجفف والرجول جوز مخفية، فالكنبة تبان كأنها عايمة على الأرض. الوحدات بتتفك وتتركب يمين أو شمال حسب أوضتك.',
      en: 'A generous modular corner with a deep seat and high-density foam cushions wrapped in feather, so you sink in without losing support. Kiln-dried beech frame on recessed walnut feet makes it seem to float. Modules re-arrange left or right to suit your room.',
    },
    materials: [{ ar: 'هيكل زان مجفف', en: 'Kiln-dried beech frame' }, { ar: 'قماش بوكليه إيطالي', en: 'Italian bouclé upholstery' }, { ar: 'رجول جوز مخفية', en: 'Recessed walnut feet' }],
    dimensions: { w: 320, d: 175, h: 72, unit: 'cm' },
    colors: [c('ivory', 'عاجي', 'Ivory bouclé', '#d9d1c3'), c('stone', 'رمادي حجري', 'Stone grey', '#8d877e'), c('cognac', 'كونياك', 'Cognac velvet', '#7a4a2c')],
  },
  {
    slug: 'milano-lounge-chair', name: 'Milano Lounge Chair', category: 'armchairs', price: 38500, stock: 6, leadTimeDays: 14,
    short: { ar: 'فوتيه جلد بقاعدة جوز منحنية', en: 'Leather lounge chair on a curved walnut base' },
    description: {
      ar: 'فوتيه منخفض بظهر مايل وزاوية قعدة محسوبة عشان القراية أو فنجان قهوة آخر اليوم. الجلد طبيعي بيكتسب لون أدفى مع الاستعمال، والقاعدة جوز مصمت متشكل بالبخار.',
      en: 'A low lounge chair with a reclined back and a seat angle tuned for reading or a last coffee of the day. Natural leather that deepens with use, on a solid walnut base steam-bent by hand.',
    },
    materials: [{ ar: 'جلد طبيعي مدبوغ نباتي', en: 'Vegetable-tanned leather' }, { ar: 'جوز مصمت', en: 'Solid walnut' }],
    dimensions: { w: 82, d: 88, h: 74, unit: 'cm' },
    colors: [c('cognac', 'كونياك', 'Cognac leather', '#8a5232', '#8a5232', '#3b2416'), c('noir', 'أسود', 'Noir leather', '#2a2624', '#2a2624', '#3b2416'), c('sand', 'رملي', 'Sand leather', '#b89c7d', '#b89c7d', '#3b2416')],
  },
  {
    slug: 'atlas-coffee-table', name: 'Atlas Coffee Table', category: 'coffee-tables', price: 27000, stock: 4, leadTimeDays: 10,
    short: { ar: 'ترابيزة وسط رخام على قاعدة جوز', en: 'Marble top on a sculpted walnut plinth' },
    description: {
      ar: 'سطح رخام دائري بحواف ناعمة على قاعدة جوز متقطعة يدوي. كل لوح رخام عروقه مختلفة، فكل ترابيزة نسخة واحدة.',
      en: 'A round marble top with softened edges on a hand-cut walnut plinth. Every slab has its own veining, so no two tables are alike.',
    },
    materials: [{ ar: 'رخام', en: 'Marble' }, { ar: 'جوز مصمت', en: 'Solid walnut' }],
    dimensions: { w: 110, d: 110, h: 34, unit: 'cm' },
    colors: [c('calacatta', 'رخام أبيض', 'Calacatta', '#e9e4dc', '#e9e4dc', '#4a2f1f'), c('nero', 'رخام أسود', 'Nero Marquina', '#232221', '#232221', '#4a2f1f')],
  },
  {
    slug: 'arco-floor-lamp', name: 'Arco Floor Lamp', category: 'accessories', price: 14500, stock: 9, leadTimeDays: 7,
    short: { ar: 'أباجورة أرضية بقوس برونز', en: 'Bronze arc floor lamp' },
    description: {
      ar: 'قوس برونز رفيع بينزل بالضوء فوق الكنبة من غير ما ياخد مساحة على الأرض. القاعدة حجر طبيعي تقيلة، والضوء دافي ٢٧٠٠ كلفن مع ديمر.',
      en: 'A slender bronze arc that brings light over the sofa without taking floor space. Heavy natural-stone base, warm 2700K light with a dimmer.',
    },
    materials: [{ ar: 'برونز مطفي', en: 'Brushed bronze' }, { ar: 'قاعدة حجر', en: 'Stone base' }],
    dimensions: { w: 180, d: 40, h: 210, unit: 'cm' },
    colors: [c('bronze', 'برونز', 'Bronze', '#a88b63', '#a88b63', '#3a3632')],
  },
  {
    slug: 'terra-wool-rug', name: 'Terra Wool Rug', category: 'accessories', price: 19800, stock: 5, leadTimeDays: 14,
    short: { ar: 'سجادة صوف منسوجة يدوي', en: 'Hand-loomed wool rug' },
    description: {
      ar: 'سجادة صوف نيوزيلندي منسوجة يدوي بوبرة قصيرة وملمس متدرج يمسك الضوء. ناعمة تحت الرجل وسهلة التنظيف.',
      en: 'Hand-loomed New Zealand wool with a short pile and a graded texture that catches the light. Soft underfoot and easy to care for.',
    },
    materials: [{ ar: 'صوف نيوزيلندي', en: 'New Zealand wool' }],
    dimensions: { w: 300, d: 200, h: 1, unit: 'cm' },
    sizes: [{ id: '200x300', name: { ar: '٢٠٠ × ٣٠٠ سم', en: '200 × 300 cm' } }, { id: '250x350', name: { ar: '٢٥٠ × ٣٥٠ سم', en: '250 × 350 cm' }, priceDelta: 7200 }],
    colors: [c('oat', 'شوفاني', 'Oat', '#b7ab98'), c('charcoal', 'فحمي', 'Charcoal', '#4a4642')],
  },
  {
    slug: 'lumen-media-console', name: 'Lumen Media Console', category: 'storage', price: 42000, stock: 2, leadTimeDays: 18,
    short: { ar: 'كونسول ميديا جوز بأبواب شرائح', en: 'Walnut media console with fluted doors' },
    description: {
      ar: 'كونسول منخفض بأبواب شرائح جوز بتفتح بالضغط، ومساحة مخفية للأسلاك والأجهزة. السطح حجر ترافرتين.',
      en: 'A low console with push-to-open fluted walnut doors and hidden space for cables and devices. Travertine top.',
    },
    materials: [{ ar: 'قشرة جوز طبيعي', en: 'Natural walnut veneer' }, { ar: 'ترافرتين', en: 'Travertine' }],
    dimensions: { w: 220, d: 45, h: 55, unit: 'cm' },
    colors: [c('walnut', 'جوز', 'Walnut', '#5a3a26', '#5a3a26', '#cdbfa8')],
  },
  {
    slug: 'verona-dining-table', name: 'Verona Dining Table', category: 'dining-tables', price: 96000, stock: 2, leadTimeDays: 28,
    short: { ar: 'ترابيزة سفرة جوز مصمت لـ ٨ أفراد', en: 'Solid walnut table for eight' },
    description: {
      ar: 'سطح جوز مصمت سمكه ٤ سم على رجلين نحت بحواف ناعمة، بيقعد ٦ لـ ٨ براحة. التشطيب زيت طبيعي بيستحمل الاستعمال اليومي.',
      en: 'A 4 cm solid walnut top on two sculpted legs with soft edges, seating six to eight comfortably. Natural oil finish made for everyday use.',
    },
    materials: [{ ar: 'جوز أمريكي مصمت', en: 'Solid American walnut' }, { ar: 'تشطيب زيت طبيعي', en: 'Natural oil finish' }],
    dimensions: { w: 240, d: 100, h: 75, unit: 'cm' },
    sizes: [{ id: '200', name: { ar: '٢٠٠ سم (٦ أفراد)', en: '200 cm (6 seats)' }, priceDelta: -14000 }, { id: '240', name: { ar: '٢٤٠ سم (٨ أفراد)', en: '240 cm (8 seats)' } }],
    colors: [c('walnut', 'جوز', 'Walnut', '#4e321f', '#4e321f'), c('smoked-oak', 'أرو مدخن', 'Smoked oak', '#3a2e25', '#3a2e25')],
  },
  {
    slug: 'oslo-dining-chair', name: 'Oslo Dining Chair', category: 'dining-chairs', price: 9800, stock: 18, leadTimeDays: 10,
    short: { ar: 'كرسي سفرة بظهر منحني ومقعدة مبطنة', en: 'Curved-back chair with a padded seat' },
    description: {
      ar: 'ظهر جوز منحني بيحضن الضهر ومقعدة مبطنة بقماش متين، فتفضل القعدة مريحة طول العشا.',
      en: 'A curved walnut back that hugs you and a padded seat in hard-wearing fabric, so dinner stays comfortable to the end.',
    },
    materials: [{ ar: 'جوز مصمت', en: 'Solid walnut' }, { ar: 'قماش عالي التحمل', en: 'Performance fabric' }],
    dimensions: { w: 50, d: 54, h: 80, unit: 'cm' },
    colors: [c('linen', 'كتان', 'Linen', '#cfc5b4', '#cfc5b4', '#4e321f'), c('olive', 'زيتوني', 'Olive', '#6b6a4c', '#6b6a4c', '#4e321f'), c('black', 'أسود', 'Black', '#262422', '#262422', '#262422')],
  },
  {
    slug: 'strata-sideboard', name: 'Strata Sideboard', category: 'storage', price: 54000, stock: 2, leadTimeDays: 21,
    short: { ar: 'بوفيه جوز بسطح رخام', en: 'Walnut sideboard with a marble top' },
    description: {
      ar: 'بوفيه بأربع ضلف وأدراج داخلية للفضيات، بسطح رخام بيكمل ترابيزة السفرة. المقابض محفورة في الخشب نفسه.',
      en: 'Four doors and inner drawers for silverware under a marble top that echoes the dining table. Handles are carved into the wood itself.',
    },
    materials: [{ ar: 'قشرة جوز', en: 'Walnut veneer' }, { ar: 'رخام', en: 'Marble' }],
    dimensions: { w: 200, d: 48, h: 78, unit: 'cm' },
    colors: [c('walnut', 'جوز ورخام أبيض', 'Walnut / Calacatta', '#4e321f', '#4e321f', '#e9e4dc'), c('walnut-nero', 'جوز ورخام أسود', 'Walnut / Nero', '#4e321f', '#4e321f', '#232221')],
  },
  {
    slug: 'halo-pendant', name: 'Halo Pendant', category: 'accessories', price: 16500, stock: 7, leadTimeDays: 7,
    short: { ar: 'نجفة حلقة برونز بضوء مخفي', en: 'Bronze ring pendant with hidden light' },
    description: {
      ar: 'حلقة برونز بقطر ٩٠ سم بتنور لتحت ولفوق بضوء ناعم من غير وهج. مثالية فوق ترابيزة السفرة.',
      en: 'A 90 cm bronze ring casting soft up and down light with no glare. Made to hang over the dining table.',
    },
    materials: [{ ar: 'ألومنيوم بتشطيب برونز', en: 'Bronze-finished aluminium' }, { ar: 'ليد دافي', en: 'Warm LED' }],
    dimensions: { w: 90, d: 90, h: 6, unit: 'cm' },
    colors: [c('bronze', 'برونز', 'Bronze', '#a88b63')],
  },
  {
    slug: 'noir-king-bed', name: 'Noir King Bed', category: 'beds', price: 88000, stock: 3, leadTimeDays: 21,
    short: { ar: 'سرير مبطن بضهر عالي ورفوف جانبية', en: 'Upholstered bed with a tall headboard' },
    description: {
      ar: 'سرير منخفض بضهر مبطن عالي بيلف حوالين المخدات، وقاعدة بتخبي الرجول فيبان عايم. بيتقفل على مرتبة عادية من غير شبك.',
      en: 'A low bed with a tall upholstered headboard that wraps the pillows, on a recessed base that makes it seem to float. Fits a standard mattress, no box spring needed.',
    },
    materials: [{ ar: 'هيكل خشب مصمت', en: 'Solid wood frame' }, { ar: 'قماش كتان مغسول', en: 'Washed linen upholstery' }],
    dimensions: { w: 200, d: 225, h: 120, unit: 'cm' },
    sizes: [{ id: 'queen', name: { ar: 'كوين ١٦٠ × ٢٠٠', en: 'Queen 160 × 200' }, priceDelta: -12000 }, { id: 'king', name: { ar: 'كينج ١٨٠ × ٢٠٠', en: 'King 180 × 200' } }],
    colors: [c('charcoal', 'فحمي', 'Charcoal linen', '#3d3a37', '#3d3a37', '#e8e2d8'), c('sand', 'رملي', 'Sand linen', '#b9a98f', '#b9a98f', '#f1ede5')],
  },
  {
    slug: 'riva-nightstand', name: 'Riva Nightstand', category: 'bedroom', price: 12500, stock: 8, leadTimeDays: 10,
    short: { ar: 'كومودينو جوز بدرج وحجر', en: 'Walnut nightstand with stone top' },
    description: {
      ar: 'كومودينو بدرج واحد بيتقفل بهدوء ورف مفتوح للكتب، بسطح ترافرتين.',
      en: 'One soft-close drawer and an open shelf for books, under a travertine top.',
    },
    materials: [{ ar: 'جوز', en: 'Walnut' }, { ar: 'ترافرتين', en: 'Travertine' }],
    dimensions: { w: 55, d: 42, h: 50, unit: 'cm' },
    colors: [c('walnut', 'جوز', 'Walnut', '#4e321f', '#4e321f', '#cdbfa8')],
  },
  {
    slug: 'forma-wardrobe', name: 'Forma Wardrobe', category: 'wardrobes', price: 118000, stock: 1, leadTimeDays: 35,
    short: { ar: 'دولاب ٤ ضلف بشرائح جوز وإضاءة داخلية', en: 'Four-door fluted walnut wardrobe, lit inside' },
    description: {
      ar: 'دولاب من الأرض للسقف بضلف شرائح جوز بتفتح بالضغط، من جوه إضاءة ليد بتشتغل لوحدها وتقسيمات للشماعات والأدراج.',
      en: 'Floor-to-ceiling fluted walnut doors with push-to-open fronts. Inside: automatic LED lighting, hanging space and drawers.',
    },
    materials: [{ ar: 'قشرة جوز طبيعي', en: 'Walnut veneer' }, { ar: 'إضاءة ليد داخلية', en: 'Interior LED' }],
    dimensions: { w: 240, d: 62, h: 260, unit: 'cm' },
    colors: [c('walnut', 'جوز', 'Walnut', '#4e321f')],
  },
  {
    slug: 'dune-bench', name: 'Dune Bench', category: 'bedroom', price: 17000, stock: 4, leadTimeDays: 10,
    short: { ar: 'بنش مبطن لطرف السرير', en: 'Upholstered end-of-bed bench' },
    description: {
      ar: 'بنش مبطن على رجول جوز، مكان تقعد فيه وانت بتلبس أو تحط عليه البطانية.',
      en: 'A padded bench on walnut legs: somewhere to sit while you dress or to rest a throw.',
    },
    materials: [{ ar: 'بوكليه', en: 'Bouclé' }, { ar: 'جوز', en: 'Walnut' }],
    dimensions: { w: 140, d: 42, h: 45, unit: 'cm' },
    colors: [c('ivory', 'عاجي', 'Ivory', '#d9d1c3', '#d9d1c3', '#4e321f'), c('stone', 'رمادي', 'Stone', '#8d877e', '#8d877e', '#4e321f')],
  },
  {
    slug: 'studio-executive-desk', name: 'Studio Executive Desk', category: 'office', price: 46000, stock: 3, leadTimeDays: 18,
    short: { ar: 'مكتب جوز بسطح جلد ودرج مخفي', en: 'Walnut desk with leather inlay' },
    description: {
      ar: 'مكتب واسع بسطح جلد مدمج للكتابة، وأدراج مخفية تحت السطح، وفتحة أسلاك ورا. هادي في الشكل، عملي في الشغل.',
      en: 'A generous desk with an inset leather writing surface, drawers hidden beneath the top and a rear cable channel. Quiet to look at, practical to work at.',
    },
    materials: [{ ar: 'جوز مصمت', en: 'Solid walnut' }, { ar: 'جلد طبيعي', en: 'Leather inlay' }],
    dimensions: { w: 180, d: 85, h: 75, unit: 'cm' },
    colors: [c('walnut', 'جوز', 'Walnut', '#4e321f', '#4e321f', '#2a2624')],
  },
  {
    slug: 'pilot-task-chair', name: 'Pilot Task Chair', category: 'office', price: 21500, stock: 6, leadTimeDays: 7,
    short: { ar: 'كرسي مكتب جلد بدعم للضهر', en: 'Leather task chair with lumbar support' },
    description: {
      ar: 'كرسي مكتب بارتفاع متغير وظهر بيميل مع جسمك، بجلد ناعم وقاعدة ألومنيوم مطفي.',
      en: 'Height-adjustable with a back that tilts with you, in soft leather on a brushed aluminium base.',
    },
    materials: [{ ar: 'جلد', en: 'Leather' }, { ar: 'ألومنيوم مطفي', en: 'Brushed aluminium' }],
    dimensions: { w: 64, d: 64, h: 96, unit: 'cm' },
    colors: [c('noir', 'أسود', 'Noir', '#2a2624', '#2a2624', '#8f8a82'), c('cognac', 'كونياك', 'Cognac', '#8a5232', '#8a5232', '#8f8a82')],
  },
  {
    slug: 'siena-sofa', name: 'Siena Sofa', category: 'sofas', price: 79000, stock: 2, leadTimeDays: 21,
    short: { ar: 'كنبة ٣ مقاعد بخطوط ناعمة', en: 'Three-seater with softly rounded lines' },
    description: {
      ar: 'كنبة ٣ مقاعد بدراعات منحنية ومخدات ضهر سايبة، قماش مخملي بيلمع مع الضوء. مقعدة واسعة تكفي تنام عليها بعد الضهر.',
      en: 'A three-seater with curved arms and loose back cushions in a velvet that shifts with the light. Deep enough for an afternoon nap.',
    },
    materials: [{ ar: 'قماش قطيفة', en: 'Cotton velvet' }, { ar: 'هيكل خشب مصمت', en: 'Solid wood frame' }],
    dimensions: { w: 230, d: 98, h: 76, unit: 'cm' },
    colors: [c('moss', 'أخضر طحلبي', 'Moss velvet', '#4b5038'), c('rust', 'صدئي', 'Rust velvet', '#7a3b25'), c('ivory', 'عاجي', 'Ivory', '#d9d1c3')],
  },
  {
    slug: 'grid-bookcase', name: 'Grid Bookcase', category: 'storage', price: 33000, stock: 3, leadTimeDays: 14,
    short: { ar: 'مكتبة جوز مفتوحة بـ ١٥ خانة', en: 'Open walnut bookcase, fifteen bays' },
    description: {
      ar: 'مكتبة مفتوحة بخانات متساوية للكتب والقطع اللي بتحبها، بتتثبت في الحيطة بأمان.',
      en: 'Even open bays for books and the objects you love, with secure wall fixing.',
    },
    materials: [{ ar: 'جوز', en: 'Walnut' }],
    dimensions: { w: 200, d: 38, h: 210, unit: 'cm' },
    colors: [c('walnut', 'جوز', 'Walnut', '#4e321f')],
  },
  {
    slug: 'linea-console', name: 'Linea Console', category: 'storage', price: 24000, stock: 4, leadTimeDays: 10,
    short: { ar: 'كونسول مدخل رفيع بسطح رخام', en: 'Slim entry console with a marble top' },
    description: {
      ar: 'كونسول رفيع للمدخل بعمق ٣٥ سم بس، فيه رف تحتاني لصندوق المفاتيح والجرايد.',
      en: 'A slim 35 cm entry console with a lower shelf for keys and post.',
    },
    materials: [{ ar: 'جوز', en: 'Walnut' }, { ar: 'رخام', en: 'Marble' }],
    dimensions: { w: 140, d: 35, h: 80, unit: 'cm' },
    colors: [c('walnut', 'جوز', 'Walnut', '#4e321f', '#4e321f', '#e9e4dc')],
  },
  {
    slug: 'orbit-mirror', name: 'Orbit Mirror', category: 'accessories', price: 11500, stock: 10, leadTimeDays: 7,
    short: { ar: 'مراية دائرية بإطار برونز رفيع', en: 'Round mirror in a fine bronze frame' },
    description: {
      ar: 'مراية دائرية ٩٠ سم بإطار برونز رفيع جدًا، بتكبر المساحة وتعكس ضوء المدخل.',
      en: 'A 90 cm round mirror in a very fine bronze frame that opens up the space and bounces the entry light.',
    },
    materials: [{ ar: 'زجاج مرايا', en: 'Mirror glass' }, { ar: 'إطار برونز', en: 'Bronze frame' }],
    dimensions: { w: 90, d: 3, h: 90, unit: 'cm' },
    colors: [c('bronze', 'برونز', 'Bronze', '#a88b63')],
  },
];

// Copy adjusted so each sample product matches the piece in its photo.
const PHOTO_EDITS: Record<string, Partial<Seed>> = {
  p02: {
    slug: 'milano-leather-sofa', name: 'Milano Leather Sofa', category: 'sofas',
    short: { ar: 'كنبة جلد كونياك بدراعات منحنية', en: 'Cognac leather sofa with curved arms' },
    description: {
      ar: 'كنبة جلد طبيعي بدراعات منحنية وقعدة مشدودة، معمولة للقعدات الطويلة والكلام اللي مبيخلصش. الجلد مدبوغ نباتي وبيكتسب لون أدفى مع الاستعمال، والرجول خشب غامق مخروطة.',
      en: 'A natural leather sofa with curved arms and a tailored seat, made for long evenings and longer conversations. Vegetable-tanned leather that warms with use, on tapered dark-wood legs.',
    },
    materials: [{ ar: 'جلد طبيعي مدبوغ نباتي', en: 'Vegetable-tanned leather' }, { ar: 'رجول خشب غامق', en: 'Dark-wood legs' }],
    dimensions: { w: 210, d: 92, h: 78, unit: 'cm' },
  },
  p03: {
    slug: 'atlas-glass-coffee-table', name: 'Atlas Coffee Table',
    short: { ar: 'ترابيزة وسط إزاز على إطار نحاس مطفي', en: 'Smoked glass on a brushed brass frame' },
    description: {
      ar: 'سطح إزاز مدخّن على إطار نحاس مطفي رفيع، بيعكس الضوء من غير ما يتقّل الأوضة. الرف التحتاني إزاز برضه للكتب والقطع اللي بتحبها.',
      en: 'A smoked glass top on a slender brushed-brass frame that reflects the light without weighing the room down. A lower glass shelf holds books and favourite pieces.',
    },
    materials: [{ ar: 'إزاز مدخّن مقسّى', en: 'Tempered smoked glass' }, { ar: 'نحاس مطفي', en: 'Brushed brass' }],
    dimensions: { w: 130, d: 70, h: 40, unit: 'cm' },
    colors: [c('brass', 'نحاس', 'Brass', '#a88b63')],
  },
  p04: {
    slug: 'arco-table-lamp', name: 'Arco Table Lamp',
    short: { ar: 'أباجورة بقاعدة نحاس وشيد كتان', en: 'Brass-base lamp with a linen shade' },
    description: {
      ar: 'أباجورة ترابيزة بقاعدة نحاس مربعة وشيد كتان بيوزّع ضوء دافي هادي. مثالية جنب الكنبة أو على كومودينو.',
      en: 'A table lamp with a square brass base and a linen shade that spreads a calm, warm glow. At home beside a sofa or on a nightstand.',
    },
    materials: [{ ar: 'نحاس', en: 'Brass' }, { ar: 'شيد كتان', en: 'Linen shade' }],
    dimensions: { w: 40, d: 40, h: 62, unit: 'cm' },
  },
  p09: {
    slug: 'aurum-side-table', name: 'Aurum Side Table', category: 'coffee-tables', price: 12800,
    short: { ar: 'ترابيزة جانبية رفيعة بسطح معدن', en: 'Slim pedestal side table in dark metal' },
    description: {
      ar: 'ترابيزة جانبية بعمود رفيع وسطح دائري معدن غامق، تشيل فازة أو فنجان قهوة وتاخد أقل مساحة. الفازة النحاس في الصورة إكسسوار عرض.',
      en: 'A pedestal side table with a slender stem and a round dark-metal top, for a vase or a cup of coffee in the smallest footprint. The brass vase is styling only.',
    },
    materials: [{ ar: 'معدن مدهون بودرة', en: 'Powder-coated metal' }],
    dimensions: { w: 45, d: 45, h: 70, unit: 'cm' },
    colors: [c('bronze', 'برونز غامق', 'Dark bronze', '#4a3a2c')],
  },
  p10: {
    slug: 'halo-wall-sconce', name: 'Halo Wall Sconce',
    short: { ar: 'أبليك حيطة بشيد أبيض ودراع دهبي', en: 'Wall sconce with a white shade on a gilded arm' },
    description: {
      ar: 'أبليك حيطة بشيد أسطواني أبيض على دراع دهبي متشكّل يدوي. بيدّي ضوء دافي ناعم للمكتبات والطرقات.',
      en: 'A wall sconce with a cylindrical white shade on a hand-formed gilded arm, giving soft warm light to shelving and corridors.',
    },
    materials: [{ ar: 'معدن مطلي دهبي', en: 'Gilded metal' }, { ar: 'شيد قماش', en: 'Fabric shade' }],
    dimensions: { w: 14, d: 16, h: 52, unit: 'cm' },
  },
  p14: {
    slug: 'dune-tufted-ottoman', name: 'Dune Tufted Ottoman', category: 'armchairs',
    short: { ar: 'أوتومان جلد مكسّر بقاعدة خشب', en: 'Tufted leather ottoman on a wood plinth' },
    description: {
      ar: 'أوتومان كبير بجلد مكسّر على قاعدة خشب غامق، ينفع ترابيزة وسط أو قعدة زيادة. ارمي عليه بطانية وهيبقى قلب القعدة.',
      en: 'A generous tufted-leather ottoman on a dark wood plinth that works as a coffee table or extra seat. Add a throw and it becomes the heart of the room.',
    },
    materials: [{ ar: 'جلد طبيعي', en: 'Natural leather' }, { ar: 'قاعدة خشب', en: 'Wood plinth' }],
    dimensions: { w: 120, d: 90, h: 42, unit: 'cm' },
  },
  p19: {
    slug: 'linea-side-tables', name: 'Linea Side Tables', category: 'coffee-tables',
    short: { ar: 'طقم ترابيزات بأرجل خشب منحوتة', en: 'Table set on sculpted wooden legs' },
    description: {
      ar: 'ترابيزة بسطح غامق لامع على رجلين خشب نصف دايرة، بتقف جنب الركنة وتشيل كتب وإكسسوارات. الخشب محروق ومشمّع بإيدين.',
      en: 'A glossy dark top on two half-round wooden legs, standing beside the sofa for books and objects. The wood is hand-charred and waxed.',
    },
    materials: [{ ar: 'خشب محروق ومشمّع', en: 'Charred, waxed wood' }, { ar: 'سطح لاكيه', en: 'Lacquered top' }],
    dimensions: { w: 150, d: 55, h: 45, unit: 'cm' },
  },
  p20: {
    slug: 'frame-floor-mirror', name: 'Frame Floor Mirror',
    short: { ar: 'مراية أرضية بإطار أسود رفيع', en: 'Floor mirror with a slim black frame' },
    description: {
      ar: 'مراية طويلة بإطار معدن أسود رفيع، تتسند على الحيطة أو تتعلق. بتوسّع الأوضة وبتعكس الضوء.',
      en: 'A tall mirror in a slim black metal frame, leaned or hung. It opens up the room and bounces the light.',
    },
    materials: [{ ar: 'إطار معدن', en: 'Metal frame' }, { ar: 'مراية بلجيكي', en: 'Belgian mirror glass' }],
    dimensions: { w: 80, d: 3, h: 180, unit: 'cm' },
    colors: [c('black', 'أسود', 'Black', '#1e1d1c')],
  },
};

export const PRODUCTS: Product[] = SEED.map((s, i) => {
  const id = `p${String(i + 1).padStart(2, '0')}`;
  return {
    ...s,
    ...(PHOTO_EDITS[id] || {}),
    id,
    currency: 'EGP',
    images: photos(id),
    sample: true,
    visible: true,
    createdAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(),
  } satisfies Product;
});
