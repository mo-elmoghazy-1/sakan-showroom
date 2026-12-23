import { useState } from 'react';
import { useUI } from '../../../store/ui';

// Admin UI strings (Arabic / English).
export const A = {
  overview: ['نظرة عامة', 'Overview'], products: ['المنتجات', 'Products'], orders: ['الطلبات', 'Orders'], customers: ['العملاء', 'Customers'],
  showroomEditor: ['محرر المعرض', 'Showroom editor'], content: ['المحتوى', 'Content'], settings: ['الإعدادات', 'Settings'],
  demoMode: ['وضع العرض', 'Demo mode'], viewSite: ['فتح الموقع', 'View site'], signOut: ['خروج', 'Sign out'], signIn: ['دخول لوحة التحكم', 'Sign in to admin'],
  password: ['كلمة السر', 'Password'], badLogin: ['البيانات مش صحيحة', 'Wrong email or password'],
  demoLoginNote: ['دخول تجريبي للعرض بس. في النسخة الحقيقية الدخول والصلاحيات بتتحقق على السيرفر (Supabase Auth + صلاحيات).', 'A demo sign-in for this presentation only. In production, sign-in and roles are enforced on the server (Supabase Auth + role checks).'],
  fillDemo: ['املأ بيانات العرض', 'Fill demo details'],
  totalSales: ['إجمالي المبيعات', 'Total sales'], revenue: ['الإيراد المحصّل', 'Collected revenue'], revenueNote: ['المدفوع أو المسلَّم', 'Paid or delivered'],
  totalOrders: ['كل الطلبات', 'Total orders'], pending: ['قيد المراجعة', 'Pending'], completed: ['اتسلمت', 'Completed'],
  bestSellers: ['الأكثر مبيعًا', 'Best sellers'], lowStock: ['مخزون قليل', 'Low stock'], recent: ['آخر نشاط', 'Recent activity'], nothingYet: ['لسه مفيش', 'Nothing yet'],
  noOrdersYet: ['لسه مفيش طلبات. اعمل طلب تجريبي من الموقع وهيظهر هنا فورًا.', 'No orders yet. Place a test order on the site and it appears here at once.'],
  payment: ['الدفع', 'Payment'], demoData: ['بيانات العرض', 'Demo data'],
  demoDataNote: ['كل اللي بتعمله هنا محفوظ على المتصفح ده بس. تقدر ترجّع البيانات التجريبية الأصلية في أي وقت.', 'Everything you do here is saved in this browser only. You can restore the original sample data at any time.'],
  resetDemo: ['رجّع البيانات التجريبية', 'Restore sample data'], resetConfirm: ['متأكد؟ هيتمسح أي تعديل', 'Sure? All edits will be lost'], yes: ['أيوه', 'Yes'], cancel: ['إلغاء', 'Cancel'],
  newProduct: ['منتج جديد', 'New product'], importCsv: ['استيراد CSV من شوبيفاي', 'Import Shopify CSV'], search: ['بحث', 'Search'], all: ['الكل', 'All'],
  name: ['الاسم', 'Name'], slug: ['الرابط', 'Slug'], category: ['القسم', 'Category'], price: ['السعر', 'Price'], compareAt: ['السعر قبل الخصم', 'Compare-at price'],
  stock: ['المخزون', 'Stock'], leadTime: ['مدة التجهيز (يوم)', 'Lead time (days)'], visible: ['ظاهر', 'Visible'], hidden: ['مخفي', 'Hidden'],
  shortAr: ['وصف قصير (عربي)', 'Short line (Arabic)'], shortEn: ['وصف قصير (إنجليزي)', 'Short line (English)'], descAr: ['الوصف (عربي)', 'Description (Arabic)'], descEn: ['الوصف (إنجليزي)', 'Description (English)'],
  materials: ['الخامات (سطر لكل خامة: عربي | إنجليزي)', 'Materials (one per line: Arabic | English)'], dims: ['المقاسات (سم)', 'Dimensions (cm)'],
  colors: ['الألوان', 'Colours'], sizes: ['المقاسات/الفاريانت', 'Sizes / variants'], images: ['الصور', 'Images'], upload: ['ارفع صور', 'Upload images'],
  model3d: ['نموذج 3D', '3D model'], none: ['بدون', 'None'], save: ['حفظ', 'Save'], saved: ['اتحفظ', 'Saved'], archive: ['أرشفة', 'Archive'], edit: ['تعديل', 'Edit'], close: ['إغلاق', 'Close'],
  add: ['إضافة', 'Add'], remove: ['حذف', 'Remove'], sample: ['عيّنة', 'Sample'], realItem: ['منتج حقيقي', 'Real product'],
  csvHelp: ['من شوبيفاي: Products > Export > CSV. ارفع الملف هنا، هتشوف معاينة قبل الاستيراد.', 'From Shopify: Products > Export > CSV. Drop the file here and review before importing.'],
  csvFound: ['منتج في الملف', 'products in the file'], doImport: ['استورد', 'Import'], imported: ['اتستورد', 'Imported'],
  csvImgNote: ['صور شوبيفاي بتتحمل من روابطها لما الموقع يتنشر على الدومين بتاعه. هنا في العرض ممكن متظهرش.', 'Shopify images load from their links once the site is on its own domain; inside this preview they may not show.'],
  status: ['الحالة', 'Status'], paymentStatus: ['حالة الدفع', 'Payment status'], customer: ['العميل', 'Customer'], total: ['الإجمالي', 'Total'], date: ['التاريخ', 'Date'],
  internalNotes: ['ملاحظات داخلية', 'Internal notes'], addNote: ['ضيف ملاحظة', 'Add note'], history: ['السجل', 'History'], items: ['القطع', 'Items'],
  ordersCount: ['طلبات', 'orders'], notes: ['ملاحظات', 'Notes'], phone: ['الموبايل', 'Phone'], city: ['المدينة', 'City'], address: ['العنوان', 'Address'],
  rooms: ['الأوض', 'Rooms'], nodes: ['نقط الوقوف', 'Viewpoints'], links: ['الممرات', 'Connections'], hotspots: ['قطع الأثاث (Hotspots)', 'Furniture hotspots'],
  preview: ['معاينة', 'Preview'], publish: ['نشر التعديلات', 'Publish changes'], published: ['اتنشر', 'Published'], useCamera: ['خد مكان الكاميرا', 'Use preview camera'],
  addNode: ['ضيف نقطة هنا', 'Add viewpoint here'], addHotspot: ['ضيف قطعة قدام الكاميرا', 'Add piece in front of camera'], approach: ['زاوية القرب', 'Close-up camera'],
  setApproach: ['خد زاوية القرب من الكاميرا', 'Set close-up from camera'], rotation: ['الدوران', 'Rotation'], position: ['المكان', 'Position'], room: ['الأوضة', 'Room'],
  product: ['المنتج', 'Product'], color: ['اللون', 'Colour'], connectedTo: ['متوصلة بـ', 'Connected to'], via: ['نقط المرور (x,z; x,z)', 'Through points (x,z; x,z)'],
  editorHelp: ['كل أوضة صورة حقيقية. دوس "ضيف قطعة" وبعدين دوس على الصورة مكان القطعة، أو اسحب أي نقطة موجودة لمكانها الصح. التعديلات بتظهر للزوار لما تدوس نشر.', 'Each room is a real photo. Press "Add piece", then click the photo where the piece is, or drag any point into place. Changes go live when you publish.'],
  scenes: ['صور الأوض', 'Room photos'], scene: ['الصورة', 'Photo'], addScene: ['ضيف صورة أوضة', 'Add room photo'], replacePhoto: ['غيّر الصورة', 'Replace photo'],
  addPiece: ['ضيف قطعة', 'Add piece'], addDoor: ['ضيف باب لأوضة تانية', 'Add doorway'], clickToPlace: ['دوس على الصورة مكان القطعة', 'Click the photo where it goes'],
  target: ['بيودّي على', 'Leads to'], credit: ['مصدر الصورة', 'Photo credit'], startScene: ['أول صورة يشوفها الزائر', 'Opening photo'], focusPoint: ['نقطة التركيز على الموبايل (x · y %)', 'Mobile focus point (x · y %)'],
  addRoom: ['ضيف أوضة', 'Add room'], doors: ['الأبواب', 'Doorways'], pieces: ['القطع', 'Pieces'], newRoom: ['أوضة جديدة', 'New room'],
  roomName: ['اسم الأوضة', 'Room name'], mood: ['جملة الأوضة', 'Room line'], floor: ['الأرضية', 'Floor'], wall: ['الحيطان', 'Walls'], light: ['لون الإضاءة', 'Light tint'], startNode: ['نقطة البداية', 'Start viewpoint'],
  label: ['الاسم', 'Label'], heroTitle: ['عنوان الصفحة الرئيسية', 'Hero title'], heroText: ['السطر تحت العنوان', 'Hero line'], banner: ['شريط إعلان', 'Promotional banner'],
  featured: ['قطع مختارة', 'Featured pieces'], testimonials: ['آراء العملاء', 'Testimonials'], testimonialsNote: ['اكتب آراء عملاء حقيقية بس.', 'Add real customer words only.'], story: ['قصة البراند', 'Brand story'],
  brandName: ['اسم البراند', 'Brand name'], brandNameAr: ['الاسم بالعربي', 'Arabic name'], logo: ['اللوجو', 'Logo'], contact: ['التواصل', 'Contact'], email: ['الإيميل', 'Email'], whatsapp: ['واتساب', 'WhatsApp'],
  delivery: ['التوصيل', 'Delivery'], deliveryFee: ['رسوم التوصيل', 'Delivery fee'], freeOver: ['توصيل مجاني فوق', 'Free delivery over'], tax: ['الضريبة', 'Tax'], taxRate: ['نسبة الضريبة %', 'VAT %'], taxIncluded: ['الأسعار شاملة الضريبة', 'Prices include VAT'],
  payments: ['طرق الدفع', 'Payment methods'], bankDetails: ['بيانات التحويل البنكي', 'Bank transfer details'], onlineGateway: ['بوابة دفع أونلاين', 'Online gateway'],
  onlineNote: ['بتتفعل لما تتضاف بيانات بوابة دفع (Paymob / Fawry / Stripe) على السيرفر. محدش بيدفع أونلاين قبل كده.', 'Activates when gateway credentials (Paymob / Fawry / Stripe) are added on the server. No online payment is taken before that.'],
  social: ['السوشيال', 'Social links'], seo: ['SEO', 'SEO'], seoTitle: ['عنوان الصفحة', 'Page title'], seoDesc: ['الوصف', 'Meta description'], warranty: ['الضمان', 'Warranty'], currency: ['العملة', 'Currency'],
} as const;
export type AKey = keyof typeof A;
export function useA() { const lang = useUI(s => s.lang); return Object.assign((k: AKey) => A[k][lang === 'ar' ? 0 : 1], { lang }); }

export function ConfirmButton({ label, confirm, onConfirm }: { label: string; confirm: string; onConfirm: () => void }) {
  const a = useA(); const [ask, setAsk] = useState(false);
  if (!ask) return <button type="button" className="btn ghost" onClick={() => setAsk(true)}>{label}</button>;
  return <span className="confirm"><span>{confirm}</span><button type="button" className="btn primary" onClick={() => { setAsk(false); onConfirm(); }}>{a('yes')}</button><button type="button" className="link" onClick={() => setAsk(false)}>{a('cancel')}</button></span>;
}
