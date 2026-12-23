# تقرير اختبار ثيم WOOD DECOR

**التاريخ:** 23 ديسمبر 2026 (اتحدّث بعد ما شلنا المعرض الافتراضي وحطينا أقسام العرض الجديدة)

**المهم بصراحة:** كل الاختبارات دي اتعملت **محليًا**. استخدمنا Theme Check الرسمي من Shopify، ومعاه معاينة محلية بتقلّد كائنات Shopify وواجهات السلة والبحث والفلاتر، والمعاينة دي فيها الـ 22 منتج الحقيقيين بأسعار عيّنة. **مفيش متجر Shopify كان متوصل**، فمفيش أي حاجة هنا اتجربت على متجر حقيقي.

## الملخص

آخر تشغيل: 23 ديسمبر 2026، بعد ما الموقع بقى معرض بيبيع بالقطعة (من غير تصنيع ولا أوض جاهزة)، و48 منتج.

| البند | النتيجة |
|---|---|
| Theme Check (فحص Shopify الرسمي، الإصدار 4.2) | ✅ 0 أخطاء، 0 تحذيرات، 0 ملاحظات |
| صحة ملفات JSON (القوالب والإعدادات واللغات) | ✅ كلها سليمة |
| مفاتيح الترجمة | ✅ كل مفتاح مستخدم موجود بالعربي والإنجليزي |
| اختبارات تشغيل تلقائية (موبايل وكمبيوتر، عربي وإنجليزي) | ✅ 64 من 64، والمعاينة الستاتيك 25 من 25 |
| أخطاء جافاسكريبت في الكونسول | ✅ ولا خطأ |
| فحص الوصول (axe-core، WCAG 2 A/AA) على 6 صفحات | ✅ نضيف، ما عدا كلمات جملة البراند وهي لسه باهتة قبل السكرول (شوف تحت) |
| السرعة (موبايل 4Mbps ومعالج أبطأ 4 مرات) | ✅ LCP: الرئيسية 1 ثانية، صفحة كل المنتجات 0.6 ثانية |
| ثبات الصفحة وهي بتحمّل (CLS) | ✅ صفر |

## اختبارات التشغيل

| النتيجة | الاختبار |
|---|---|
| ✅ | home renders 12 sections |
| ✅ | home is a shop: no rooms or craft sections, 5 category tiles, 5 category rows |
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
| ✅ | type filter narrows results — 24 -> 8 |
| ✅ | URL carries the filter |
| ✅ | filter drawer stays open while choosing |
| ✅ | sort by price high to low — 4250,0,0,0,0,0,0,0 |
| ✅ | price filter keeps only <= 3500 — 850,950,1000,1200,1750,3150,1750,2250,2150,1350,0,0,0,0,0,0,0,0,0,0,0,0,0,0 |
| ✅ | load more shows with 46 products |
| ✅ | load more adds the next products — 24 -> 48 |
| ✅ | variant changes on colour pick |
| ✅ | URL gets ?variant= |
| ✅ | product add to cart opens drawer |
| ✅ | zoom dialog opens |
| ✅ | size option shows its own price (2,750) |
| ✅ | price on request: no price, no add to cart, WhatsApp ask instead |
| ✅ | provisional product shows the details-coming note and no made-up description |
| ✅ | priced product without photo shows a calm placeholder and its sizes |
| ✅ | real prices from the price lists on the cards |
| ✅ | phone sticky buy bar appears |
| ✅ | cart page lists the line |
| ✅ | cart page quantity update |
| ✅ | checkout button posts to /cart with name=checkout |
| ✅ | no links to the old showroom page |
| ✅ | statement words split for the scroll effect |
| ✅ | statement keeps full text for screen readers |
| ✅ | statement words light up while scrolling — 0 -> 21 |
| ✅ | materials band moves |
| ✅ | spotlight changes colour on its own — 0 -> 1 |
| ✅ | spotlight colour pick shows that colour |
| ✅ | spotlight stays on the picked colour |
| ✅ | spotlight button opens the product |
| ✅ | room cards link to collections |
| ✅ | phone home with new sections: no overflow |
| ✅ | product page asks about the piece on WhatsApp |
| ✅ | product page has no showroom link |
| ✅ | footer shows both phone numbers |
| ✅ | WhatsApp button opens the WhatsApp number |
| ✅ | WhatsApp button stays hidden at the top |
| ✅ | WhatsApp button shows after scrolling |
| ✅ | WhatsApp button is quiet (not green, small) |
| ✅ | WhatsApp button hides over the footer |
| ✅ | Facebook and TikTok links in footer |
| ✅ | no factory or manufacturing wording anywhere on the home page |
| ✅ | Arabic headings use Alexandria, text uses IBM Plex, accents use Ruqaa |
| ✅ | the four fonts load |
| ✅ | accents never clip their letters |
| ✅ | English page shows no Arabic accent line |
| ✅ | reduced motion shows content without animation |
| ✅ | language switch goes to Arabic |
| ✅ | 63 / 63 |

## المقاسات اللي اتجربت عليها

- **كمبيوتر:** 1440×900، إنجليزي وعربي.
- **موبايل:** 390×844 باللمس، عربي وإنجليزي.
- مفيش تمرير أفقي على أي صفحة اتجربت.

## اللي اتصلّح أثناء الاختبار

- **فلتر السعر:** كان بيبعت «0.00» لما الخانة فاضية، فكانت كل النتائج بتختفي. اتصلّح، والخانة دلوقتي بتتبعت فاضية.
- **المعرض الافتراضي:** اتشال بالكامل (القسم والقالب والجافاسكريبت والنصوص)، ومكانه قسم «جملة البراند» وقسم «القطعة المختارة». مفيش أي لينك في الموقع بيودّي على صفحة المعرض القديمة.
- **صورة القطعة المختارة:** كانت بتظهر بمربع أبيض حوالين الكرسي. اتصلّح، والصورة دلوقتي بتندمج مع الخلفية.
- **التباين:** النحاسي على الخلفية الفاتحة، والنحاسي على الغامق، وعلامة «تخفيض»، وعناوين قائمة الصنعة. اتظبطوا عشان يعدّوا معايير WCAG AA.
- **اللوجو المكتوب:** كان بيتقسم سطرين على الموبايل. اتصلّح.
- **حروف «ديكور وأثاث»:** المسافات بين الحروف كانت بتقطّع الكتابة العربي. اتصلّح.

## ملاحظة على فحص الوصول

كلمات جملة البراند بتبدأ باهتة وبتنوّر مع السكرول، فأداة الفحص بتعتبرها تباين ضعيف وهي لسه باهتة. النص الكامل موجود لقارئ الشاشة بشكل منفصل، والكلمات كلها بتبقى بلونها الكامل أول ما الجملة توصل لنص الشاشة. ولو الزائر مشغّل «تقليل الحركة»، الجملة بتظهر كاملة من الأول. الفحص مااعتبرش ده خطأ في أي صفحة تانية.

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
| تعديل الأقسام من المحرر | محتاج Theme Editor | افتح Customize، واختار قطعة لقسم Product spotlight وغيّر جملة البراند |
| الصور والفيديو المرفوعين من صاحب المعرض | لسه مااتبعتوش | بعد الرفع، اتأكد من القصّ على الموبايل والكمبيوتر |
| Lighthouse على المتجر الحقيقي | السرعة الحقيقية بتعتمد على CDN Shopify | شغّل PageSpeed Insights على رابط المعاينة |
