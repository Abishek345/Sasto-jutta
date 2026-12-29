const $ = s => document.querySelector(s);
const msg = (s) => $("#message").textContent = s;
const money = n => "Rs. " + Number(n).toLocaleString("en-IN");
async function api(url, options={}) {
  const res = await fetch(url, { credentials:"same-origin", ...options });
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}
async function init(){
  try {
    const {user}=await api("/api/auth/me");
    if(user.role!=="admin"){msg("This Google account is not an administrator. Add its email to ADMIN_EMAILS in .env.");$("#productForm").hidden=true;return;}
    msg(`Signed in as ${user.email}. You can manage products and orders.`);
    await Promise.all([loadProducts(),loadOrders()]);
  } catch(e){msg(e.message+" Sign in with the Google account configured as admin.");}
}
async function loadProducts(){
  const {products}=await api("/api/products/admin/all");
  $("#productsBody").innerHTML=products.map(p=>`<tr><td><img src="${p.image}" alt=""></td><td>${escapeHtml(p.name)}<br><small>${escapeHtml(p.brand)} · ${escapeHtml(p.size)} · ${escapeHtml(p.condition)}</small></td><td>${money(p.price)}</td><td>${p.stock}</td><td><button data-delete="${p._id}">Delete</button></td></tr>`).join("");
}
async function loadOrders(){
  const {orders}=await api("/api/orders/admin/all");
  $("#ordersBody").innerHTML=orders.map(o=>`<tr><td>${o.orderNumber}<br><small>${new Date(o.createdAt).toLocaleDateString()}</small></td><td>${escapeHtml(o.user?.name||"Customer")}<br><small>${escapeHtml(o.delivery.phone)}</small></td><td>${money(o.total)}</td><td>${o.status}</td><td><select data-status="${o._id}">${["Pending","Confirmed","Processing","Shipped","Delivered","Cancelled"].map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("");
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("#productForm").addEventListener("submit",async e=>{
  e.preventDefault();const button=e.submitter;button.disabled=true;
  try{await api("/api/products",{method:"POST",body:new FormData(e.currentTarget)});e.currentTarget.reset();msg("Shoe uploaded successfully.");await loadProducts();}
  catch(err){msg(err.message);}finally{button.disabled=false;}
});
$("#productsBody").addEventListener("click",async e=>{
  const id=e.target.dataset.delete;if(!id)return;
  if(!confirm("Delete this shoe?"))return;
  try{await api(`/api/products/${id}`,{method:"DELETE"});await loadProducts();msg("Product deleted.");}catch(err){msg(err.message);}
});
$("#ordersBody").addEventListener("change",async e=>{
  const id=e.target.dataset.status;if(!id)return;
  try{await api(`/api/orders/${id}/status`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:e.target.value})});msg("Order status updated.");}
  catch(err){msg(err.message);await loadOrders();}
});
$("#logoutBtn").addEventListener("click",async()=>{await api("/api/auth/logout",{method:"POST"});location.href="index.html";});
init();
