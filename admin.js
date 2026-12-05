import { supabase, isCurrentUserAdmin } from "./supabase-client.js";

let products = [];
let editingProductId = null;
let editingImagePath = null;
let banners = [];
let editingBannerId = null;
let editingBannerPath = null;
let blogPosts = [];
let categories = [];
let editingCategoryId = null;
let editingCategoryPath = null;
let editingCategoryUrl = null;
let trustFeatures = [];
let settingsOriginal = {};

const byId = (id) => document.getElementById(id);

function showMessage(message) {
  window.alert(message);
}

function navForTab(tabId) {
  return [...document.querySelectorAll(".nav-link")].find((link) => link.getAttribute("onclick")?.includes(tabId));
}

function showTab(tabId, element) {
  document.querySelectorAll(".tab-section").forEach((tab) => tab.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.remove("active"));
  byId(tabId).classList.add("active");
  if (element) element.classList.add("active");
  if (tabId === "tabProducts") loadProducts();
  if (tabId === "tabOrders") loadOrders();
  if (tabId === "tabReviews") { loadReviewProductOptions(); loadReviews(); }
  if (tabId === "tabCategories") loadCategories();
  if (tabId === "tabFeatures") loadTrustFeatures();
  if (tabId === "tabBanners") loadBanners();
  if (tabId === "tabBlog") loadBlogs();
  if (tabId === "tabSettings") loadSettings();
}
window.showTab = showTab;

async function loadBanners() {
  const tbody = byId("bannersTableBody");
  tbody.replaceChildren();
  const { data, error } = await supabase.from("site_banners").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) { console.error("Banners load failed:", error); showMessage("পোস্টার লোড হয়নি। site_banners migration ও admin permission যাচাই করুন।"); return; }
  banners = data || [];
  banners.forEach((banner) => {
    const row = document.createElement("tr");
    const imageCell = document.createElement("td");
    const image = document.createElement("img"); image.className = "banner-preview"; image.src = banner.image_url; image.alt = banner.title; image.loading = "lazy"; imageCell.appendChild(image);
    const actions = document.createElement("td");
    const edit = document.createElement("button"); edit.type = "button"; edit.className = "btn-primary"; edit.style.cssText = "padding:6px 10px;margin-right:6px"; edit.textContent = "এডিট"; edit.addEventListener("click", () => startBannerEdit(banner.id));
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "btn-danger"; remove.textContent = "ডিলিট"; remove.addEventListener("click", () => deleteBanner(banner.id));
    actions.append(edit, remove);
    const status = document.createElement("span"); status.className = "badge " + (banner.is_active ? "badge-done" : "badge-pending"); status.textContent = banner.is_active ? "প্রকাশিত" : "লুকানো";
    row.append(imageCell, makeCell(banner.title), makeCell(banner.sort_order), status, actions); tbody.appendChild(row);
  });
}

function validateBannerFile(file) {
  if (!file) return "";
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return "শুধু PNG, JPEG বা WebP ছবি দিন।";
  if (file.size > 5 * 1024 * 1024) return "পোস্টারের আকার 5 MB-এর মধ্যে রাখুন।";
  return "";
}

function startBannerEdit(id) {
  const banner = banners.find((item) => item.id === id); if (!banner) return;
  editingBannerId = banner.id; editingBannerPath = banner.image_path || null;
  byId("bannerId").value = String(banner.id); byId("bannerTitle").value = banner.title || "";
  byId("bannerSubtitle").value = banner.subtitle || ""; byId("bannerButtonText").value = banner.button_text || "এখনই দেখুন";
  byId("bannerBadge").value = banner.badge_text || ""; byId("bannerIcon").value = banner.icon || "✨";
  byId("bannerColorStart").value = banner.background_start || "#e11d48"; byId("bannerColorEnd").value = banner.background_end || "#fb7185";
  byId("bannerLink").value = banner.link_url || ""; byId("bannerSort").value = banner.sort_order ?? 0;
  byId("bannerActive").checked = Boolean(banner.is_active); byId("bannerFile").value = "";
  byId("bannerPreview").src = banner.image_url; byId("bannerPreviewBox").style.display = "flex";
  byId("bannerSubmitButton").textContent = "পরিবর্তন সেভ করুন"; byId("bannerCancelEdit").style.display = "inline-block";
  showTab("tabBanners", navForTab("tabBanners"));
}

function resetBannerForm() {
  editingBannerId = null; editingBannerPath = null; byId("bannerForm").reset();
  byId("bannerButtonText").value = "এখনই দেখুন"; byId("bannerSort").value = "0";
  byId("bannerBadge").value = ""; byId("bannerIcon").value = "✨"; byId("bannerColorStart").value="#e11d48"; byId("bannerColorEnd").value="#fb7185";
  byId("bannerPreview").removeAttribute("src"); byId("bannerPreviewBox").style.display = "none";
  byId("bannerSubmitButton").textContent = "পোস্টার সেভ করুন"; byId("bannerCancelEdit").style.display = "none";
}

byId("bannerFile").addEventListener("change", (event) => {
  const file = event.target.files[0]; const error = validateBannerFile(file);
  if (error) { event.target.value = ""; return showMessage(error); }
  if (file) { byId("bannerPreview").src = URL.createObjectURL(file); byId("bannerPreviewBox").style.display = "flex"; }
});
byId("bannerCancelEdit").addEventListener("click", resetBannerForm);

byId("bannerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = byId("bannerFile").files[0]; const fileError = validateBannerFile(file);
  if (fileError) return showMessage(fileError);
  if (!editingBannerId && !file) return showMessage("পোস্টারের ছবি নির্বাচন করুন।");
  const rawLink = byId("bannerLink").value.trim();
  if (rawLink && !(rawLink.startsWith("./") || rawLink.startsWith("/") || /^https:\/\//i.test(rawLink))) return showMessage("লিংকে ./, / অথবা https:// দিয়ে শুরু করুন।");
  const payload = { title: byId("bannerTitle").value.trim(), badge_text: byId("bannerBadge").value.trim(), icon: byId("bannerIcon").value.trim() || "✨", background_start: byId("bannerColorStart").value, background_end: byId("bannerColorEnd").value, subtitle: byId("bannerSubtitle").value.trim(), button_text: byId("bannerButtonText").value.trim() || "এখনই দেখুন", link_url: rawLink || null, sort_order: Number(byId("bannerSort").value) || 0, is_active: byId("bannerActive").checked };
  if (!payload.title) return showMessage("পোস্টারের শিরোনাম লিখুন।");
  const button = byId("bannerSubmitButton"); button.disabled = true; let uploaded = null;
  try {
    if (file) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100);
      const path = "banners/" + crypto.randomUUID() + "-" + safeName;
      const { error } = await supabase.storage.from("site-banners").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("site-banners").getPublicUrl(path);
      uploaded = { path, url: data.publicUrl }; payload.image_path = path; payload.image_url = data.publicUrl;
    }
    const result = editingBannerId
      ? await supabase.from("site_banners").update(payload).eq("id", editingBannerId)
      : await supabase.from("site_banners").insert(payload);
    if (result.error) throw result.error;
    if (uploaded && editingBannerPath) { const { error } = await supabase.storage.from("site-banners").remove([editingBannerPath]); if (error) console.warn("Old banner image cleanup failed:", error); }
    showMessage(editingBannerId ? "পোস্টার আপডেট হয়েছে।" : "পোস্টার যোগ হয়েছে।"); resetBannerForm(); await loadBanners();
  } catch (error) {
    if (uploaded) await supabase.storage.from("site-banners").remove([uploaded.path]);
    console.error("Banner save failed:", error); showMessage("পোস্টার সেভ হয়নি। Migration এবং site-banners Storage permission পরীক্ষা করুন।");
  } finally { button.disabled = false; }
});

async function deleteBanner(id) {
  if (!window.confirm("এই পোস্টারটি ডিলিট করবেন?")) return;
  const banner = banners.find((item) => item.id === id);
  const { error } = await supabase.from("site_banners").delete().eq("id", id);
  if (error) { console.error(error); return showMessage("পোস্টার ডিলিট হয়নি।"); }
  if (banner?.image_path) { const { error: storageError } = await supabase.storage.from("site-banners").remove([banner.image_path]); if (storageError) console.warn("Poster image cleanup failed:", storageError); }
  await loadBanners();
}

async function loadBlogs() {
  const tbody=byId("blogsTableBody"); tbody.replaceChildren();
  const {data,error}=await supabase.from("blog_posts").select("*").order("created_at",{ascending:false});
  if(error){console.error("Blogs load failed",error);return showMessage("ব্লগ লোড হয়নি। blog_posts migration চালানো হয়েছে কি না দেখুন।");}
  blogPosts=data||[];
  blogPosts.forEach(post=>{
    const row=document.createElement("tr"); const title=makeCell(post.title); const status=document.createElement("td");
    status.textContent=post.is_published?"প্রকাশিত":"লুকানো"; const actions=document.createElement("td");
    const edit=document.createElement("button");edit.type="button";edit.className="btn-primary";edit.style.cssText="padding:6px 10px;margin-right:6px";edit.textContent="এডিট";edit.onclick=()=>startBlogEdit(post.id);
    const remove=document.createElement("button");remove.type="button";remove.className="btn-danger";remove.textContent="ডিলিট";remove.onclick=()=>deleteBlog(post.id);
    actions.append(edit,remove);row.append(title,status,actions);tbody.append(row);
  });
}
function startBlogEdit(id){
  const post=blogPosts.find(item=>item.id===id);if(!post)return;
  byId("blogId").value=String(post.id);byId("blogTitle").value=post.title||"";byId("blogTag").value=post.tag||"";
  byId("blogExcerpt").value=post.excerpt||"";byId("blogIcon").value=post.icon||"📖";byId("blogContent").value=post.content||"";
  byId("blogPublished").checked=Boolean(post.is_published);byId("blogSubmitButton").textContent="পরিবর্তন সেভ করুন";byId("blogCancelEdit").style.display="inline-block";
  showTab("tabBlog",navForTab("tabBlog"));
}
function resetBlogForm(){byId("blogForm").reset();byId("blogId").value="";byId("blogIcon").value="📖";byId("blogPublished").checked=true;byId("blogSubmitButton").textContent="ব্লগ সেভ করুন";byId("blogCancelEdit").style.display="none";}
byId("blogCancelEdit").addEventListener("click",resetBlogForm);
byId("blogForm").addEventListener("submit",async event=>{
  event.preventDefault();const id=byId("blogId").value;
  const payload={title:byId("blogTitle").value.trim(),tag:byId("blogTag").value.trim(),excerpt:byId("blogExcerpt").value.trim(),icon:byId("blogIcon").value.trim()||"📖",content:byId("blogContent").value.trim(),is_published:byId("blogPublished").checked};
  const result=id?await supabase.from("blog_posts").update(payload).eq("id",id):await supabase.from("blog_posts").insert(payload);
  if(result.error){console.error("Blog save failed",result.error);return showMessage("ব্লগ সেভ হয়নি। blog_posts migration ও admin permission যাচাই করুন।");}
  resetBlogForm();await loadBlogs();showMessage("ব্লগ সেভ হয়েছে।");
});
async function deleteBlog(id){if(!window.confirm("এই ব্লগটি ডিলিট করবেন?"))return;const {error}=await supabase.from("blog_posts").delete().eq("id",id);if(error){console.error(error);return showMessage("ব্লগ ডিলিট হয়নি।");}await loadBlogs();}

function validateSiteImage(file){
  if(!file)return "";
  if(!["image/png","image/jpeg","image/webp"].includes(file.type))return "শুধু PNG, JPEG বা WebP ছবি দিন।";
  if(file.size>5*1024*1024)return "ছবির আকার 5 MB-এর মধ্যে রাখুন।";
  return "";
}
async function uploadSiteAsset(file,folder){
  const validation=validateSiteImage(file);if(validation)throw new Error(validation);
  const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"-").slice(-100),path=`${folder}/${crypto.randomUUID()}-${safeName}`;
  const {error}=await supabase.storage.from("site-assets").upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;
  const {data}=supabase.storage.from("site-assets").getPublicUrl(path);return {path,url:data.publicUrl};
}

async function loadCategories(){
  const body=byId("categoriesTableBody");body.replaceChildren();
  const {data,error}=await supabase.from("site_categories").select("*").order("sort_order",{ascending:true});
  if(error){console.error(error);return showMessage("ক্যাটাগরি লোড হয়নি। নতুন SQL migration চালানো হয়েছে কি না দেখুন।");}
  categories=data||[];
  const options=byId("productCategoryOptions");options.replaceChildren();categories.forEach(category=>{const option=document.createElement("option");option.value=category.name;options.appendChild(option);});
  categories.forEach(category=>{
    const row=document.createElement("tr"),imageCell=document.createElement("td");
    if(category.image_url){const image=document.createElement("img");image.src=category.image_url;image.alt=category.name;image.className="banner-preview";imageCell.appendChild(image);}else imageCell.textContent=category.icon||"✨";
    const status=document.createElement("td");status.textContent=category.is_active?"প্রকাশিত":"লুকানো";
    const actions=document.createElement("td"),edit=document.createElement("button"),remove=document.createElement("button");
    edit.type="button";edit.className="btn-primary";edit.style.cssText="padding:6px 10px;margin-right:6px";edit.textContent="এডিট";edit.onclick=()=>startCategoryEdit(category.id);
    remove.type="button";remove.className="btn-danger";remove.textContent="ডিলিট";remove.onclick=()=>deleteCategory(category.id);
    actions.append(edit,remove);row.append(imageCell,makeCell(category.name),makeCell(category.sort_order),status,actions);body.append(row);
  });
}
function startCategoryEdit(id){
  const item=categories.find(category=>category.id===id);if(!item)return;
  editingCategoryId=item.id;editingCategoryPath=item.image_path||null;editingCategoryUrl=item.image_url||null;
  byId("categoryId").value=String(item.id);byId("categoryName").value=item.name||"";byId("categoryIcon").value=item.icon||"✨";
  byId("categorySort").value=item.sort_order??0;byId("categoryActive").checked=Boolean(item.is_active);byId("categoryFile").value="";
  if(item.image_url){byId("categoryPreview").src=item.image_url;byId("categoryPreviewBox").style.display="flex";}else{byId("categoryPreview").removeAttribute("src");byId("categoryPreviewBox").style.display="none";}
  byId("categorySubmit").textContent="পরিবর্তন সেভ করুন";byId("categoryCancel").style.display="inline-block";showTab("tabCategories",navForTab("tabCategories"));
}
function resetCategoryForm(){editingCategoryId=null;editingCategoryPath=null;editingCategoryUrl=null;byId("categoryForm").reset();byId("categoryIcon").value="✨";byId("categorySort").value="0";byId("categoryActive").checked=true;byId("categoryPreview").removeAttribute("src");byId("categoryPreviewBox").style.display="none";byId("categorySubmit").textContent="ক্যাটাগরি সেভ করুন";byId("categoryCancel").style.display="none";}
byId("categoryFile").addEventListener("change",event=>{const file=event.target.files[0],error=validateSiteImage(file);if(error){event.target.value="";return showMessage(error);}if(file){byId("categoryPreview").src=URL.createObjectURL(file);byId("categoryPreviewBox").style.display="flex";}});
byId("categoryCancel").addEventListener("click",resetCategoryForm);
byId("categoryForm").addEventListener("submit",async event=>{
  event.preventDefault();const file=byId("categoryFile").files[0];let uploaded=null;
  const payload={name:byId("categoryName").value.trim(),icon:byId("categoryIcon").value.trim()||"✨",sort_order:Number(byId("categorySort").value)||0,is_active:byId("categoryActive").checked};
  if(!payload.name)return showMessage("ক্যাটাগরির নাম লিখুন।");
  if(categories.some(item=>item.name.toLocaleLowerCase()===payload.name.toLocaleLowerCase()&&item.id!==editingCategoryId))return showMessage("এই নামের ক্যাটাগরি ইতিমধ্যে আছে।");
  try{
    if(file){uploaded=await uploadSiteAsset(file,"categories");payload.image_url=uploaded.url;payload.image_path=uploaded.path;}
    else if(editingCategoryId){payload.image_url=editingCategoryUrl;payload.image_path=editingCategoryPath;}
    const result=editingCategoryId?await supabase.from("site_categories").update(payload).eq("id",editingCategoryId):await supabase.from("site_categories").insert(payload);
    if(result.error)throw result.error;
    if(uploaded&&editingCategoryPath)await supabase.storage.from("site-assets").remove([editingCategoryPath]);
    resetCategoryForm();await loadCategories();showMessage("ক্যাটাগরি সেভ হয়েছে।");
  }catch(error){if(uploaded)await supabase.storage.from("site-assets").remove([uploaded.path]);console.error(error);showMessage(error.message||"ক্যাটাগরি সেভ হয়নি।");}
});
async function deleteCategory(id){if(!window.confirm("এই ক্যাটাগরি মুছবেন? পণ্যের রেকর্ড থাকবে, শুধু ক্যাটাগরি তালিকা থেকে বাদ যাবে।"))return;const item=categories.find(category=>category.id===id);const {error}=await supabase.from("site_categories").delete().eq("id",id);if(error){console.error(error);return showMessage("ক্যাটাগরি মুছতে পারেনি।");}if(item?.image_path)await supabase.storage.from("site-assets").remove([item.image_path]);await loadCategories();}

async function loadTrustFeatures(){
  const body=byId("featuresTableBody");body.replaceChildren();const {data,error}=await supabase.from("site_trust_features").select("*").order("sort_order",{ascending:true});
  if(error){console.error(error);return showMessage("সেবা/বিশ্বাস কার্ড লোড হয়নি। নতুন SQL migration চালানো হয়েছে কি না দেখুন।");}
  trustFeatures=data||[];trustFeatures.forEach(item=>{
    const row=document.createElement("tr"),status=document.createElement("td"),actions=document.createElement("td");status.textContent=item.is_active?"সক্রিয়":"লুকানো";
    const edit=document.createElement("button"),remove=document.createElement("button");edit.type="button";edit.className="btn-primary";edit.style.cssText="padding:6px 10px;margin-right:6px";edit.textContent="এডিট";edit.onclick=()=>startFeatureEdit(item.id);
    remove.type="button";remove.className="btn-danger";remove.textContent="ডিলিট";remove.onclick=()=>deleteFeature(item.id);actions.append(edit,remove);
    const title=document.createElement("td"),strong=document.createElement("strong"),desc=document.createElement("small");strong.textContent=item.title;desc.textContent=item.description;desc.style.display="block";title.append(strong,desc);
    row.append(makeCell(item.icon),title,makeCell(item.sort_order),status,actions);body.append(row);
  });
}
function startFeatureEdit(id){const item=trustFeatures.find(feature=>feature.id===id);if(!item)return;byId("featureId").value=String(item.id);byId("featureTitle").value=item.title||"";byId("featureDescription").value=item.description||"";byId("featureIcon").value=item.icon||"✨";byId("featureSort").value=item.sort_order??0;byId("featureActive").checked=Boolean(item.is_active);byId("featureSubmit").textContent="পরিবর্তন সেভ করুন";byId("featureCancel").style.display="inline-block";showTab("tabFeatures",navForTab("tabFeatures"));}
function resetFeatureForm(){byId("featureForm").reset();byId("featureId").value="";byId("featureIcon").value="✨";byId("featureSort").value="0";byId("featureActive").checked=true;byId("featureSubmit").textContent="কার্ড সেভ করুন";byId("featureCancel").style.display="none";}
byId("featureCancel").addEventListener("click",resetFeatureForm);
byId("featureForm").addEventListener("submit",async event=>{
  event.preventDefault();const id=byId("featureId").value,payload={title:byId("featureTitle").value.trim(),description:byId("featureDescription").value.trim(),icon:byId("featureIcon").value.trim()||"✨",sort_order:Number(byId("featureSort").value)||0,is_active:byId("featureActive").checked};
  const activeCount=trustFeatures.filter(item=>item.is_active&&String(item.id)!==id).length;if(payload.is_active&&activeCount>=4)return showMessage("সক্রিয় কার্ড সর্বোচ্চ চারটি রাখা যাবে।");
  const result=id?await supabase.from("site_trust_features").update(payload).eq("id",id):await supabase.from("site_trust_features").insert(payload);
  if(result.error){console.error(result.error);return showMessage("কার্ড সেভ হয়নি।");}resetFeatureForm();await loadTrustFeatures();showMessage("কার্ড সেভ হয়েছে।");
});
async function deleteFeature(id){if(!window.confirm("এই কার্ডটি মুছবেন?"))return;const {error}=await supabase.from("site_trust_features").delete().eq("id",id);if(error){console.error(error);return showMessage("কার্ড মুছতে পারেনি।");}await loadTrustFeatures();}

function makeCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text === null || text === undefined ? "" : String(text);
  return cell;
}

async function loadProducts() {
  const tbody = byId("productsTableBody");
  tbody.replaceChildren();
  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
  if (error) {
    showMessage("প্রোডাক্ট লোড হয়নি। Supabase policy ও connection পরীক্ষা করুন।");
    console.error(error);
    return;
  }
  products = data || [];
  populateReviewProducts();
  products.forEach((product) => {
    const row = document.createElement("tr");
    const imageCell = document.createElement("td");
    const image = document.createElement("img");
    image.src = product.image_url || "";
    image.alt = product.name;
    image.loading = "lazy";
    image.style.cssText = "width:40px;height:40px;object-fit:contain;";
    imageCell.appendChild(image);

    const nameCell = document.createElement("td");
    const name = document.createElement("strong");
    name.textContent = product.name;
    const tag = document.createElement("small");
    tag.textContent = product.tag || "";
    tag.style.cssText = "display:block;color:#777;";
    nameCell.append(name, tag);

    const stockCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge " + (product.in_stock ? "badge-done" : "badge-pending");
    badge.textContent = product.in_stock ? "ইন স্টক" : "স্টক আউট";
    stockCell.appendChild(badge);

    const actions = document.createElement("td");
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-primary";
    editButton.style.cssText = "padding:6px 10px;margin-right:6px;";
    editButton.textContent = "এডিট";
    editButton.addEventListener("click", () => startProductEdit(product.id));
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn-danger";
    deleteButton.textContent = "ডিলিট";
    deleteButton.addEventListener("click", () => deleteProduct(product.id));
    actions.append(editButton, deleteButton);

    row.append(
      imageCell,
      nameCell,
      makeCell(product.category || "N/A"),
      makeCell("৳ " + Number(product.price_num).toLocaleString("en-US")),
      stockCell,
      actions
    );
    tbody.appendChild(row);
  });
}

function populateReviewProducts() {
  const select = byId("reviewProduct");
  if (!select) return;
  const selected = select.value;
  select.replaceChildren(new Option("প্রোডাক্ট নির্বাচন করুন", ""));
  products.forEach((product) => select.add(new Option(product.name, String(product.id))));
  if (selected && products.some((product) => String(product.id) === selected)) select.value = selected;
}

async function loadReviewProductOptions() {
  if (!products.length) {
    const { data, error } = await supabase.from("products").select("id,name").order("name");
    if (error) { console.error("Review product list failed:", error); return showMessage("প্রোডাক্ট তালিকা লোড হয়নি।"); }
    products = data || [];
  }
  populateReviewProducts();
}

async function loadReviews() {
  const tbody = byId("reviewsTableBody");
  tbody.replaceChildren();
  const { data, error } = await supabase.from("reviews")
    .select("id,product_id,customer_name,rating,comment,is_approved,created_at,products(name)")
    .order("created_at", { ascending: false }).limit(200);
  if (error) {
    console.error("Reviews load failed:", error);
    showMessage("রিভিউ লোড হয়নি। Review SQL এবং Supabase policy পরীক্ষা করুন।");
    return;
  }
  (data || []).forEach((review) => {
    const row = document.createElement("tr");
    row.appendChild(makeCell(review.products?.name || "প্রোডাক্ট ডিলিট হয়েছে"));
    row.appendChild(makeCell(`${review.customer_name} · ${"★".repeat(Number(review.rating))}`));
    const commentCell = makeCell(review.comment);
    commentCell.className = "review-content";
    row.appendChild(commentCell);
    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = "badge " + (review.is_approved ? "badge-done" : "badge-pending");
    status.textContent = review.is_approved ? "প্রকাশিত" : "অনুমোদনের অপেক্ষায়";
    statusCell.appendChild(status);
    row.appendChild(statusCell);

    const actions = document.createElement("td");
    const approval = document.createElement("button");
    approval.type = "button";
    approval.className = review.is_approved ? "btn-danger" : "btn-primary";
    approval.textContent = review.is_approved ? "লুকান" : "অনুমোদন";
    approval.addEventListener("click", () => setReviewApproval(review.id, !review.is_approved));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn-danger";
    remove.style.marginLeft = "6px";
    remove.textContent = "ডিলিট";
    remove.addEventListener("click", () => deleteReview(review.id));
    actions.append(approval, remove);
    row.appendChild(actions);
    tbody.appendChild(row);
  });
}

async function handleAdminReviewCreate(event) {
  event.preventDefault();
  const productId = byId("reviewProduct").value;
  const customerName = byId("reviewCustomerName").value.trim();
  const rating = Number(byId("reviewRating").value);
  const comment = byId("reviewComment").value.trim();
  if (!productId || customerName.length < 2 || customerName.length > 80 || comment.length < 3 || comment.length > 1000) {
    return showMessage("প্রোডাক্ট, সঠিক নাম, রেটিং ও ৩–১০০০ অক্ষরের মতামত দিন।");
  }
  const { error } = await supabase.from("reviews").insert({
    product_id: Number(productId), customer_name: customerName, rating, comment, is_approved: true
  });
  if (error) {
    console.error("Admin review insert failed:", error);
    return showMessage("রিভিউ যোগ হয়নি। Review SQL/RLS policy পরীক্ষা করুন।");
  }
  byId("adminReviewForm").reset();
  await loadReviews();
  showMessage("রিভিউ যোগ হয়েছে এবং ওয়েবসাইটে প্রকাশিত হয়েছে।");
}
window.handleAdminReviewCreate = handleAdminReviewCreate;

async function setReviewApproval(id, isApproved) {
  const { error } = await supabase.from("reviews").update({ is_approved: isApproved }).eq("id", id);
  if (error) { console.error("Review approval failed:", error); return showMessage("রিভিউয়ের অবস্থা বদলানো যায়নি।"); }
  await loadReviews();
}

async function deleteReview(id) {
  if (!window.confirm("এই রিভিউটি স্থায়ীভাবে ডিলিট করবেন?")) return;
  const { error } = await supabase.from("reviews").delete().eq("id", id);
  if (error) { console.error("Review delete failed:", error); return showMessage("রিভিউ ডিলিট হয়নি।"); }
  await loadReviews();
}

function startProductEdit(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;
  editingProductId = product.id;
  editingImagePath = product.image_path || null;
  byId("newProdName").value = product.name || "";
  byId("newProdTag").value = product.tag || "";
  byId("newProdPrice").value = product.price_num || "";
  byId("newProdOldPrice").value = product.old_price || "";
  byId("newProdCategory").value = product.category || "Face Care";
  byId("newProdBg").value = product.bg_gradient || "";
  byId("newProdDesc").value = product.description || "";
  byId("fileInput").value = "";
  byId("liveImgPreview").src = product.image_url || "";
  byId("previewContainer").style.display = product.image_url ? "flex" : "none";
  byId("productSubmitButton").textContent = "পরিবর্তন সেভ করুন";
  byId("cancelProductEdit").style.display = "inline-block";
  showTab("tabAddProduct", document.querySelectorAll(".nav-link")[1]);
}

async function deleteProduct(id) {
  if (!window.confirm("আপনি কি নিশ্চিতভাবে এই প্রোডাক্টটি ডিলিট করতে চান?")) return;
  const product = products.find((item) => item.id === id);
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    showMessage("প্রোডাক্ট ডিলিট হয়নি।");
    console.error(error);
    return;
  }
  if (product?.image_path) {
    const { error: storageError } = await supabase.storage.from("product-images").remove([product.image_path]);
    if (storageError) console.error("Image cleanup failed:", storageError);
  }
  await loadProducts();
}

function validateImage(file) {
  if (!file) return "";
  const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
  if (!allowedTypes.includes(file.type)) return "শুধু PNG, JPEG বা WebP ছবি দিন।";
  if (file.size > 5 * 1024 * 1024) return "ছবির আকার 5 MB-এর মধ্যে রাখুন।";
  return "";
}

async function uploadProductImage(file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100);
  const path = "products/" + crypto.randomUUID() + "-" + safeName;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return { path, url: data.publicUrl };
}

async function handleProductCreate(event) {
  event.preventDefault();
  const file = byId("fileInput").files[0];
  const imageError = validateImage(file);
  if (imageError) return showMessage(imageError);
  if (!editingProductId && !file) return showMessage("প্রোডাক্টের ছবি নির্বাচন করুন।");

  const payload = {
    name: byId("newProdName").value.trim(),
    tag: byId("newProdTag").value.trim(),
    price_num: Number(byId("newProdPrice").value),
    old_price: byId("newProdOldPrice").value.trim(),
    category: byId("newProdCategory").value,
    bg_gradient: byId("newProdBg").value,
    description: byId("newProdDesc").value.trim(),
    in_stock: true,
    is_published: true
  };
  if (!payload.name || !payload.tag || !Number.isFinite(payload.price_num) || payload.price_num < 0 || !payload.description) {
    return showMessage("সব প্রয়োজনীয় তথ্য সঠিকভাবে পূরণ করুন।");
  }

  const submitButton = byId("productSubmitButton");
  submitButton.disabled = true;
  let uploaded = null;
  try {
    if (file) {
      uploaded = await uploadProductImage(file);
      payload.image_path = uploaded.path;
      payload.image_url = uploaded.url;
    }

    let result;
    if (editingProductId) {
      result = await supabase.from("products").update(payload).eq("id", editingProductId);
    } else {
      result = await supabase.from("products").insert(payload);
    }
    if (result.error) throw result.error;

    if (uploaded && editingImagePath) {
      const { error: removeError } = await supabase.storage.from("product-images").remove([editingImagePath]);
      if (removeError) console.error("Old image cleanup failed:", removeError);
    }
    showMessage(editingProductId ? "প্রোডাক্ট আপডেট হয়েছে।" : "প্রোডাক্ট যোগ হয়েছে।");
    resetProductForm();
    await loadProducts();
    showTab("tabProducts", document.querySelectorAll(".nav-link")[0]);
  } catch (error) {
    if (uploaded) await supabase.storage.from("product-images").remove([uploaded.path]);
    console.error("Product save failed:", error);
    showMessage("প্রোডাক্ট সেভ হয়নি। Storage ও database policy পরীক্ষা করুন।");
  } finally {
    submitButton.disabled = false;
  }
}
window.handleProductCreate = handleProductCreate;

function resetProductForm() {
  editingProductId = null;
  editingImagePath = null;
  byId("addProductForm").reset();
  byId("previewContainer").style.display = "none";
  byId("liveImgPreview").src = "";
  byId("productSubmitButton").textContent = "প্রোডাক্ট পাবলিশ করুন";
  byId("cancelProductEdit").style.display = "none";
}

byId("fileInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  const error = validateImage(file);
  if (error) {
    event.target.value = "";
    return showMessage(error);
  }
  if (!file) return;
  byId("liveImgPreview").src = URL.createObjectURL(file);
  byId("previewContainer").style.display = "flex";
});
byId("cancelProductEdit").addEventListener("click", resetProductForm);

async function loadOrders() {
  const tbody = byId("ordersTableBody");
  tbody.replaceChildren();
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });
  if (error) {
    showMessage("অর্ডার লোড হয়নি।");
    console.error(error);
    return;
  }
  (data || []).forEach((order) => {
    const row = document.createElement("tr");
    const customerCell = document.createElement("td");
    const customer = document.createElement("strong");
    customer.textContent = order.customer_name;
    const phone = document.createElement("small");
    phone.textContent = order.phone;
    phone.style.cssText = "display:block;color:#666;";
    customerCell.append(customer, phone);
    const itemNames = (order.order_items || []).map((item) =>
      item.product_name + " × " + item.quantity
    ).join(", ");
    const statusCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge " + (order.status === "Completed" ? "badge-done" : "badge-pending");
    badge.textContent = order.status;
    statusCell.appendChild(badge);

    const actionCell = document.createElement("td");
    const statusButton = document.createElement("button");
    statusButton.type = "button";
    statusButton.className = order.status === "Pending" ? "btn-primary" : "btn-danger";
    statusButton.style.cssText = "padding:4px 8px;font-size:11px;";
    statusButton.textContent = order.status === "Pending" ? "মার্ক ডেলিভার্ড" : "পেন্ডিং করুন";
    statusButton.addEventListener("click", () =>
      updateOrderStatus(order.id, order.status === "Pending" ? "Completed" : "Pending")
    );
    actionCell.appendChild(statusButton);
    row.append(
      makeCell(order.order_number),
      customerCell,
      makeCell(order.address),
      makeCell(itemNames),
      makeCell("৳ " + Number(order.total_amount).toLocaleString("en-US")),
      statusCell,
      actionCell
    );
    tbody.appendChild(row);
  });
}

async function updateOrderStatus(id, status) {
  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) {
    showMessage("অর্ডারের status বদলানো যায়নি।");
    console.error(error);
    return;
  }
  await loadOrders();
}

async function loadSettings() {
  const { data, error } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", "store")
    .maybeSingle();
  if (error) {
    showMessage("Website settings লোড হয়নি।");
    console.error(error);
    return;
  }
  settingsOriginal=data||{};
  byId("cfgBrandName").value = data?.brand_name || "";
  byId("cfgDeliveryCharge").value = data?.delivery_charge ?? 70;
  byId("cfgFooterNotice").value = data?.footer_notice || "";
  byId("cfgLogoUrl").value=data?.logo_url||"";byId("cfgOutletName").value=data?.outlet_name||"";byId("cfgOutletLocation").value=data?.outlet_location||"";byId("cfgOutletAddress").value=data?.outlet_address||"";
  byId("cfgSupportPhone").value=data?.support_phone||"";byId("cfgSupportEmail").value=data?.support_email||"";
  byId("cfgWhatsApp").value=data?.whatsapp_number||"";byId("cfgFacebook").value=data?.facebook_url||"";
  byId("cfgWhatsAppLink").value=data?.whatsapp_url||"";
  byId("cfgInstagram").value=data?.instagram_url||"";byId("cfgMessenger").value=data?.messenger_url||"";
  byId("cfgAboutText").value=data?.about_text||"";
  byId("cfgAboutHeading").value=data?.about_heading||"আমাদের সম্পর্কে (About GLOWLIO)";
  byId("cfgAboutOutletHeading").value=data?.about_outlet_heading||"📍 আমাদের একমাত্র আউটলেট ঠিকানা:";
  byId("cfgAboutSocialHeading").value=data?.about_social_heading||"সোশ্যাল মিডিয়ায় আমাদের সাথে যুক্ত থাকুন:";
  byId("cfgFooterCategoryHeading").value=data?.footer_category_heading||"ক্যাটাগরি";
  byId("cfgFooterHelpHeading").value=data?.footer_help_heading||"সহায়তা ও পলিসি";
  byId("cfgFooterOutletHeading").value=data?.footer_outlet_heading||"আমাদের একমাত্র আউটলেট";
  byId("cfgCopyrightText").value=data?.footer_copyright||"© 2026 GLOWLIO. All rights reserved. ১০০% অথেনটিক স্কিনকেয়ার।";
  byId("cfgPaymentText").value=data?.payment_text||"পেমেন্ট মেথড: bKash • Nagad • Cash on Delivery";
  for(let i=1;i<=4;i++){
    byId(`cfgHelp${i}Label`).value=data?.[`footer_help_${i}_label`]||["Track your order","How to place an order","Delivery Details","Returns & Refunds"][i-1];
    byId(`cfgHelp${i}Url`).value=data?.[`footer_help_${i}_url`]||["#track","#home","#home","#home"][i-1];
  }
  byId("cfgFacebookIconUrl").value=data?.facebook_icon_url||"";byId("cfgInstagramIconUrl").value=data?.instagram_icon_url||"";
  byId("cfgMessengerIconUrl").value=data?.messenger_icon_url||"";byId("cfgWhatsAppIconUrl").value=data?.whatsapp_icon_url||"";
  ["cfgLogoFile","cfgFacebookIconFile","cfgInstagramIconFile","cfgMessengerIconFile","cfgWhatsAppIconFile"].forEach(id=>byId(id).value="");
}

async function handleSettingsUpdate(event) {
  event.preventDefault();
  const payload = {
    id: "store",
    brand_name: byId("cfgBrandName").value.trim(),
    delivery_charge: Number(byId("cfgDeliveryCharge").value),
    footer_notice: byId("cfgFooterNotice").value.trim(),
    logo_url: byId("cfgLogoUrl").value.trim() || null,
    outlet_name: byId("cfgOutletName").value.trim(),
    outlet_location: byId("cfgOutletLocation").value.trim(),
    outlet_address: byId("cfgOutletAddress").value.trim(),
    support_phone: byId("cfgSupportPhone").value.trim(), support_email: byId("cfgSupportEmail").value.trim(),
    whatsapp_number: byId("cfgWhatsApp").value.trim(), whatsapp_url:byId("cfgWhatsAppLink").value.trim(),facebook_url: byId("cfgFacebook").value.trim(),
    instagram_url: byId("cfgInstagram").value.trim(), messenger_url: byId("cfgMessenger").value.trim(),
    about_text: byId("cfgAboutText").value.trim(),
    about_heading: byId("cfgAboutHeading").value.trim(),about_outlet_heading:byId("cfgAboutOutletHeading").value.trim(),
    about_social_heading:byId("cfgAboutSocialHeading").value.trim(),footer_category_heading:byId("cfgFooterCategoryHeading").value.trim(),
    footer_help_heading:byId("cfgFooterHelpHeading").value.trim(),footer_outlet_heading:byId("cfgFooterOutletHeading").value.trim(),
    footer_copyright:byId("cfgCopyrightText").value.trim(),payment_text:byId("cfgPaymentText").value.trim()
  };
  for(let i=1;i<=4;i++){
    const label=byId(`cfgHelp${i}Label`).value.trim(),url=byId(`cfgHelp${i}Url`).value.trim();
    if(url&&!/^#(track|home|about|products)$/.test(url)&&!/^https:\/\//i.test(url))return showMessage("Footer link-এর ঠিকানা #track বা https:// দিয়ে দিন।");
    payload[`footer_help_${i}_label`]=label;payload[`footer_help_${i}_url`]=url;
  }
  const assets=[
    ["cfgLogoUrl","cfgLogoFile","logo_url","logo_path","logo"],
    ["cfgFacebookIconUrl","cfgFacebookIconFile","facebook_icon_url","facebook_icon_path","social/facebook"],
    ["cfgInstagramIconUrl","cfgInstagramIconFile","instagram_icon_url","instagram_icon_path","social/instagram"],
    ["cfgMessengerIconUrl","cfgMessengerIconFile","messenger_icon_url","messenger_icon_path","social/messenger"],
    ["cfgWhatsAppIconUrl","cfgWhatsAppIconFile","whatsapp_icon_url","whatsapp_icon_path","social/whatsapp"]
  ];
  const uploaded=[];
  try {
    for(const [urlId,fileId,urlColumn,pathColumn,folder] of assets){
      const urlInput=byId(urlId).value.trim(),file=byId(fileId).files[0];
      if(urlInput&&!/^https:\/\//i.test(urlInput))throw new Error("লোগো ও আইকনের URL https:// দিয়ে শুরু হতে হবে।");
      payload[urlColumn]=urlInput||null;
      payload[pathColumn]=urlInput===settingsOriginal[urlColumn]?(settingsOriginal[pathColumn]||null):null;
      if(file){const asset=await uploadSiteAsset(file,folder);uploaded.push(asset);payload[urlColumn]=asset.url;payload[pathColumn]=asset.path;}
    }
    const {error}=await supabase.from("site_settings").upsert(payload,{onConflict:"id"});
    if(error)throw error;
    for(const [urlId,fileId,urlColumn,pathColumn] of assets){const oldPath=settingsOriginal[pathColumn];if(oldPath&&oldPath!==payload[pathColumn])await supabase.storage.from("site-assets").remove([oldPath]);}
  }catch(error){for(const asset of uploaded)await supabase.storage.from("site-assets").remove([asset.path]);console.error(error);return showMessage(error.message||"Website settings সেভ হয়নি। site-assets permission পরীক্ষা করুন।");}
  settingsOriginal={...settingsOriginal,...payload};

  const newPassword = byId("cfgNewPass").value;
  if (newPassword) {
    const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword });
    if (passwordError) {
      byId("cfgNewPass").value = "";
      return showMessage("Settings সেভ হয়েছে, কিন্তু password update হয়নি।");
    }
    byId("cfgNewPass").value = "";
  }
  showMessage("Settings সেভ হয়েছে। লোগো/আইকন ও লিংকও আপডেট হয়েছে।");
}
window.handleSettingsUpdate = handleSettingsUpdate;

async function logoutAdmin() {
  await supabase.auth.signOut();
  window.location.href = "./login.html";
}
window.logoutAdmin = logoutAdmin;

async function initAdmin() {
  const { isAdmin } = await isCurrentUserAdmin();
  if (!isAdmin) {
    await supabase.auth.signOut();
    window.location.href = "./login.html";
    return;
  }
  await loadProducts();
}

initAdmin();
