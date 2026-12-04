# GLOWLIO — আপডেটেড ওয়েবসাইট ও অ্যাডমিন

এই প্রজেক্টটি সাধারণ HTML/JavaScript ও Supabase ব্যবহার করে। Cloudflare Workers static assets দিয়ে পরিবেশন করা হয়; নতুন কোনো build framework বা secret key দরকার নেই।

## রেফারেন্স ডিজাইন থেকে যুক্ত করা অংশ

- সাদা/লাল responsive storefront, নেভিগেশন, সার্চ এবং ক্যাটাগরি বাছাই।
- Supabase-এ প্রকাশিত পণ্য থেকে কার্ড; পণ্যে গেলে আলাদা বিস্তারিত/অর্ডার ভিউ, বর্ণনা, কার্ট ও checkout।
- অ্যাডমিন-নিয়ন্ত্রিত auto-rotating পোস্টার/অফার ব্যানার।
- Supabase-এ প্রকাশিত ও অনুমোদিত customer review এবং রিভিউ পাঠানোর ফর্ম।
- অ্যাডমিন-নিয়ন্ত্রিত ক্যাটাগরি নাম/ছবি, চারটি সেবা/বিশ্বাস কার্ড, লোগো, About/আউটলেট/যোগাযোগ, footer লেখা ও social links/icon ছবি।
- অর্ডার ট্র্যাকিং: অর্ডার UUID এবং অর্ডারের ফোন—দুটোই মিলতে হবে।
- উইশলিস্ট এই ব্রাউজারের local storage-এ থাকে; অ্যাকাউন্টে sync হয় না।
- অ্যাডমিন প্যানেলে পণ্য, অর্ডার, রিভিউ, ক্যাটাগরি/ছবি, চারটি বিশ্বাস কার্ড, পোস্টার, ব্লগ ও সাইট সেটিংস পরিচালনা।

## এই প্যাকেজে বদলানো/যোগ হওয়া ফাইল

- `index.html` — রেফারেন্সের storefront layout ও Supabase সংযোগ।
- `admin.html`, `admin.js` — পোস্টার, ব্লগ, যোগাযোগ ও সাইট সেটিংস নিয়ন্ত্রণসহ অ্যাডমিন UI।
- `supabase/migrations/202612030001_homepage_banners.sql` — banner/blog tables, RLS, image bucket, settings columns ও phone-সহ order tracking RPC।
- `supabase/migrations/202612040001_admin_site_content.sql` — category ও trust-card টেবিল/RLS, logo/social/category ছবি রাখার `site-assets` bucket, এবং About/footer শিরোনামের settings column।
- `SETUP-BN.md` — এই নির্দেশিকা।
- `supabase-client.js` — repository-র public project URL/publishable key ব্যবহার করে; এতে secret/service-role key নেই।

`product.html` ও `product-page.js` repository-তে আগের আলাদা product page হিসেবে রাখা হয়েছে; নতুন `index.html`-এর SPA order view ব্যবহার করতে এগুলো দরকার নেই। `storefront.js` আগের কোড—এই নতুন `index.html` এটি import করে না।

## আগে কী করতে হবে

1. GitHub-এর বর্তমান `main` branch-এর ZIP ব্যাকআপ নিন।
2. নতুন branch-এ এই প্যাকেজের ফাইলগুলো একই path/name-এ বসান। `.git` folder upload করবেন না।
3. Supabase SQL Editor-এ আগে `202612030001_homepage_banners.sql`, তারপর `202612040001_admin_site_content.sql` চালান (আগের migrations আগে থেকেই চালানো থাকলে আবার চালানোর দরকার নেই)। এগুলো products/orders/reviews মুছে না; নতুন table, bucket, policy ও settings column যোগ করে।
4. Admin → ক্যাটাগরি ও ছবি-তে ক্যাটাগরি যোগ করুন; পণ্যের category-তে একই নাম ব্যবহার করুন। Admin → সেবা/বিশ্বাস কার্ড-এ চারটি কার্ডের লেখা/আইকন বদলান।
5. Admin → Website Settings-এ লোগো/সোশ্যাল আইকন ছবি আপলোড করুন অথবা HTTPS ছবি URL দিন; Facebook, Instagram, Messenger পেজ URL ও WhatsApp নম্বর দিন। এখানেই About, outlet, footer text ও headings সম্পাদনা করা যাবে।
6. Admin → হোমপেজ পোস্টার ও Blog থেকে পোস্টার/ব্লগ পরিচালনা করুন।
7. Branch preview-তে read-only ভাবে পণ্য, ব্যানার, ক্যাটাগরি, About ও footer দেখুন। Preview একই Supabase project-এ যুক্ত থাকলে add/edit/delete/checkout-ийг পরীক্ষা করবেন না; সেগুলো production data বদলাবে। সব ঠিক হলে তারপর pull request merge করে `main` update করুন।

**গুরুত্বপূর্ণ:** Branch preview একই Supabase project ব্যবহার করবে, যদি আলাদা staging project না সেট করেন। তাই preview থেকে test order/product/review বা settings লিখলে সেগুলো আসল database-এ যোগ হবে। আলাদা staging Supabase না থাকলে শুধু read-only ভাবে দেখুন; production data বদলানো পরীক্ষা করবেন না।

## Cloudflare Workers Builds

এই প্রজেক্টে package install/build নেই। Workers & Pages → Settings → Build-এ Build command খালি/None রাখুন। Production Deploy command `npx wrangler deploy` রাখুন; branch preview চালু থাকলে Non-production branch deploy command `npx wrangler preview` রাখুন। `wrangler.jsonc`-এ static assets directory `.` এবং `previews` block আছে। Cloudflare অনুযায়ী `main` production deploy আর অন্য branch preview আলাদাভাবে চালানো যায়।

## নিরাপত্তা

- Browser-এ শুধু Supabase project URL ও publishable key থাকবে; privileged access RLS/SQL policy দিয়ে সীমিত। Secret/service-role key কখনো HTML, JavaScript, GitHub, বা chat-এ দেবেন না।
- Admin access-এর জন্য Supabase Auth user-কে `admin_users.user_id`-এ অন্তর্ভুক্ত থাকতে হবে।
- Customer tracking-এর জন্য কেবল UUID + অর্ডারের ফোন মিললে status/মোট/তারিখ ফেরত আসে।
- Checkout-এর মূল্য/stock database RPC-তে পুনরায় যাচাই হয়।
