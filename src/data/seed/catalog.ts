import type { Category, Product } from '../types';
import REAL from './real-products.json';

// The showroom's own products, prepared from its Drive photos (studio shots on white).
// Names, colours and descriptions are theirs; PRICES AND STOCK ARE PLACEHOLDERS (sample: true)
// until the showroom sends real ones. Sizes and materials are not known yet, so they show as
// "to be confirmed". Regenerate with tools/import_real.py, or edit everything from the admin.

export const CATEGORIES: Category[] = [
  { slug: 'chairs', order: 1, name: { ar: 'كراسي', en: 'Chairs' }, blurb: { ar: 'كراسي سفرة وريسبشن وركن القهوة', en: 'Dining, reception and café chairs' } },
  { slug: 'office-chairs', order: 2, name: { ar: 'كراسي مكتب', en: 'Office Chairs' }, blurb: { ar: 'راحة لساعات الشغل الطويلة', en: 'Comfort for long working hours' } },
  { slug: 'bar-stools', order: 3, name: { ar: 'كراسي بار', en: 'Bar Stools' }, blurb: { ar: 'للمطبخ والبار والكاونتر', en: 'For kitchens, bars and counters' } },
  { slug: 'nesting-tables', order: 4, name: { ar: 'طقم ترابيزات', en: 'Nesting Tables' }, blurb: { ar: 'ترابيزات بتدخل في بعض وتوفر مساحة', en: 'Tables that tuck into each other to save space' } },
];

export const PRODUCTS: Product[] = REAL as Product[];
