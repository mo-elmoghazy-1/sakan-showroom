# تقرير اختبار ثيم WOOD DECOR

**التاريخ:** 23 ديسمبر 2026

**المهم بصراحة:** كل الاختبارات دي اتعملت **محليًا**. استخدمنا Theme Check الرسمي من Shopify، ومعاه معاينة محلية بتقلّد كائنات Shopify وواجهات السلة والبحث والفلاتر، والمعاينة دي فيها الـ 22 منتج الحقيقيين بأسعار عيّنة. **مفيش متجر Shopify كان متوصل**، فمفيش أي حاجة هنا اتجربت على متجر حقيقي.

## الملخص

| البند | النتيجة |
|---|---|
| Theme Check (فحص Shopify الرسمي، الإصدار 4.2) | ✅ 0 أخطاء، 0 تحذيرات، 0 ملاحظات |
| صحة ملفات JSON (القوالب والإعدادات واللغات) | ✅ كلها سليمة |
| مفاتيح الترجمة | ✅ كل مفتاح مستخدم موجود بالعربي والإنجليزي |
| اختبارات تشغيل تلقائية (موبايل وكمبيوتر، عربي وإنجليزي) | ✅ 45 من 45 |
| أخطاء جافاسكريبت في الكونسول | ✅ ولا خطأ |
| فحص الوصول (axe-core، WCAG 2 A/AA) على 8 صفحات | ✅ نضيف، بعد ما ظبطنا تباين لون النحاسي |
| السرعة (موبايل 4Mbps ومعالج أبطأ 4 مرات) | ✅ LCP: الرئيسية 0.95 ثانية، المعرض 0.7 ثانية |
| ثبات الصفحة وهي بتحمّل (CLS) | ✅ صفر تقريبًا (0.004) |

## اختبارات التشغيل

| النتيجة | الاختبار |
|---|---|
| ✅ | home renders 9 sections |
| ✅ | home no horizontal overflow (desktop) |
| ✅ | transparent header over hero |
| ✅ | header turns solid after scroll |
| ✅ | mega menu opens |
| ✅ | quick add opens cart drawer |
| ✅ | cart count shows 1 — count=1 server=1 |
| ✅ | drawer lists 1 line |
| ✅ | drawer quantity +1 updates count to 2 |
| ✅ | remove empties cart |
| ✅ | drawer closes |
| ✅ | predictive search shows products — 6 items |
| ✅ | home no horizontal overflow (phone, Arabic) |
| ✅ | page is RTL in Arabic |
| ✅ | mobile menu opens |
| ✅ | type filter narrows results — 22 -> 5 |
| ✅ | URL carries the filter |
| ✅ | filter drawer stays open while choosing |
| ✅ | sort by price high to low — 9800,7600,5200,4600,4300 |
| ✅ | price filter keeps only <= 3500 — 3200,2900,1850,2600,3100,3400 |
| ✅ | load more hidden when one page |
| ✅ | variant changes on colour pick |
| ✅ | URL gets ?variant= |
| ✅ | product add to cart opens drawer |
| ✅ | zoom dialog opens |
| ✅ | sold-out variant disables add button |
| ✅ | sold-out colour is marked |
| ✅ | phone sticky buy bar appears |
| ✅ | cart page lists the line |
| ✅ | cart page quantity update |
| ✅ | checkout button posts to /cart with name=checkout |
| ✅ | doorway walks to dining |
| ✅ | room title follows |
| ✅ | showroom not scrolled sideways |
| ✅ | hotspot opens panel |
| ✅ | panel shows Shopify price |
| ✅ | panel colour switch changes variant |
| ✅ | panel add to cart updates count |
| ✅ | Escape returns camera to room |
| ✅ | overview opens |
| ✅ | overview card walks to office |
| ✅ | deep link opens the product in its room |
| ✅ | phone showroom: no page overflow |
| ✅ | reduced motion shows content without animation |
| ✅ | language switch goes to Arabic |

## المقاسات اللي اتجربت عليها

- **كمبيوتر:** 1440×900، إنجليزي وعربي.
- **موبايل:** 390×844 باللمس، عربي وإنجليزي.
- مفيش تمرير أفقي على أي صفحة اتجربت.

## اللي اتصلّح أثناء الاختبار

- **فلتر السعر:** كان بيبعت «0.00» لما الخانة فاضية، فكانت كل النتائج بتختفي. اتصلّح، والخانة دلوقتي بتتبعت فاضية.
- **أزرار الغرف في المعرض:** كانت بتزق المعرض للجنب وهي بتتحرك. اتصلّح.
- **الكاميرا على الموبايل:** كانت بتقرّب على مكان غلط لما القطعة تبقى قريبة من حرف الصورة. اتصلّح، والكاميرا دلوقتي بتحط القطعة في الجزء اللي باين فوق اللوحة.
- **التباين:** النحاسي على الخلفية الفاتحة، والنحاسي على الغامق، وعلامة «تخفيض»، وعناوين قائمة الصنعة. اتظبطوا عشان يعدّوا معايير WCAG AA.
- **اللوجو المكتوب:** كان بيتقسم سطرين على الموبايل. اتصلّح.
- **حروف «ديكور وأثاث»:** المسافات بين الحروف كانت بتقطّع الكتابة العربي. اتصلّح.

## اللي مااتجربش (محتاج متجر متوصل)

| البند | ليه | إزاي يتجرب |
|---|---|---|
| صفحة الدفع وزرار Buy it now | بيتولّد من Shopify بس | ارفع الثيم كنسخة مش منشورة، وجرّب طلب تجريبي بـ Bogus Gateway أو بخصم 100% |
| الفلاتر الحقيقية | محتاجة تطبيق Search & Discovery | نزّل التطبيق وشغّل فلاتر السعر والتوفر والنوع واللون، وجرّبها في صفحة مجموعة |
| ترشيحات «قد يعجبك أيضًا» | خوارزمية Shopify | افتح أي منتج بعد ما المنتجات تبقى موجودة |
| النشرة البريدية | بتتسجل في Customers | اشترك بإيميل تجريبي، وشوفه في Customers |
| تبديل اللغة | بيعتمد على Settings › Languages | ضيف العربي والإنجليزي وانشرهم، وجرّب الزرار |
| الضرائب والخصومات وشحن العنوان | إعدادات المتجر | اعمل كود خصم وجرّبه من السلة |
| حسابات العملاء | حسب نوع الحسابات في المتجر | شغّلها من Settings › Customer accounts |
| تعديل الأقسام والنقط من المحرر | محتاج Theme Editor | افتح Customize، وضيف نقطة واضغط على الصورة عشان تشوف الموضع |
| الصور والفيديو المرفوعين من صاحب المعرض | لسه مااتبعتوش | بعد الرفع، اتأكد من القصّ على الموبايل والكمبيوتر |
| Lighthouse على المتجر الحقيقي | السرعة الحقيقية بتعتمد على CDN Shopify | شغّل PageSpeed Insights على رابط المعاينة |
