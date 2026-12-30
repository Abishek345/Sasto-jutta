let products = [];
let cart = JSON.parse(localStorage.getItem("sastoJuttaCart") || "[]");
let activeFilter = "All";
const grid = document.getElementById("productGrid");
const cartDrawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");
const money = value => "Rs. " + Number(value).toLocaleString("en-IN");
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(url, options={}) {
  const res = await fetch(url,{credentials:"same-origin",...options});
  const data = await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}
async function loadProducts(){
  const params=new URLSearchParams();
  if(activeFilter!=="All")params.set("type",activeFilter);
  const q=document.getElementById("searchInput").value.trim();if(q)params.set("search",q);
  const sort=document.getElementById("sortSelect").value;if(sort!=="featured")params.set("sort",sort);
  try{const data=await api("/api/products?"+params.toString());products=data.products;renderProducts();}
  catch(e){grid.innerHTML=`<p class="empty-cart">${esc(e.message)}. Please refresh the page.</p>`;}
}
function renderProducts(){
  grid.innerHTML=products.length?products.map(p=>`
    <article class="product-card">
      <div class="product-image"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><span class="product-tag">${esc(p.condition||"PRE-LOVED")}</span><button class="add-button" data-add="${p._id}" aria-label="Add ${esc(p.name)} to bag">+</button></div>
      <div class="product-info"><h3>${esc(p.name)}</h3><div class="product-meta"><span>${esc(p.brand)} · ${esc(p.type)} · ${esc(p.size)}</span><span class="price">${money(p.price)}</span></div></div>
    </article>`).join(""):`<p class="empty-cart">No shoes found. Try another search, or check back soon.</p>`;
}
function saveCart(){localStorage.setItem("sastoJuttaCart",JSON.stringify(cart));renderCart();}
function addToCart(id){const p=products.find(x=>x._id===id);if(!p)return;const item=cart.find(x=>x.id===id);item?item.qty++:cart.push({id,qty:1});saveCart();showToast("Added to your bag");}
function changeQty(id,delta){const item=cart.find(x=>x.id===id);if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(x=>x.id!==id);saveCart();}
function renderCart(){
  const count=cart.reduce((n,x)=>n+x.qty,0);
  document.getElementById("cartCount").textContent=count;
  document.getElementById("drawerCount").textContent=`(${count})`;
  document.getElementById("cartItems").innerHTML=cart.length?cart.map(x=>{const p=products.find(p=>p._id===x.id);if(!p)return "";return `<div class="cart-row"><img src="${esc(p.image)}" alt=""><div><h4>${esc(p.name)}</h4><p>${money(p.price)}</p><div class="quantity"><button data-qty="${p._id}" data-delta="-1">−</button><span>${x.qty}</span><button data-qty="${p._id}" data-delta="1">+</button></div></div><button class="remove" data-remove="${p._id}">Remove</button></div>`}).join(""):`<div class="empty-cart">Your bag is taking a little break.<br>Find a pair you love.</div>`;
  document.getElementById("subtotal").textContent=money(cart.reduce((n,x)=>n+(products.find(p=>p._id===x.id)?.price||0)*x.qty,0));
}
function openCart(){cartDrawer.classList.add("open");overlay.classList.add("show");cartDrawer.setAttribute("aria-hidden","false");document.getElementById("closeCart").focus();}
function closeCart(){cartDrawer.classList.remove("open");overlay.classList.remove("show");cartDrawer.setAttribute("aria-hidden","true");}
let toastTimer;
function showToast(message){const t=document.getElementById("toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2500);}
async function updateAccount(){
  const btn=document.getElementById("accountButton");
  try{const {user}=await api("/api/auth/me");btn.textContent=user.role==="admin"?"Admin dashboard":"Hi, "+user.name.split(" ")[0];btn.onclick=()=>location.href=user.role==="admin"?"admin.html":"#";if(user.role!=="admin")btn.title=user.email;}
  catch(_){btn.textContent="Sign in";btn.onclick=()=>{document.getElementById("loginPanel").hidden=false;};}
}
window.handleGoogleCredential=async(response)=>{
  try{await api("/api/auth/google",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:response.credential})});document.getElementById("loginPanel").hidden=true;await updateAccount();showToast("Welcome to Sasto Jutta!");}
  catch(e){showToast(e.message);}
};
document.getElementById("filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;activeFilter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));loadProducts();});
grid.addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(b)addToCart(b.dataset.add);});
document.getElementById("cartItems").addEventListener("click",e=>{const q=e.target.closest("[data-qty]");const r=e.target.closest("[data-remove]");if(q)changeQty(q.dataset.qty,Number(q.dataset.delta));if(r){cart=cart.filter(x=>x.id!==r.dataset.remove);saveCart();}});
let searchTimer;
document.getElementById("searchInput").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(loadProducts,250);});
document.getElementById("sortSelect").addEventListener("change",loadProducts);
document.getElementById("openCart").addEventListener("click",openCart);
document.getElementById("closeCart").addEventListener("click",closeCart);
overlay.addEventListener("click",closeCart);
document.getElementById("checkoutButton").addEventListener("click",async()=>{
  if(!cart.length){showToast("Your bag is empty");return;}
  try{
    const {user}=await api("/api/auth/me");
    const fullName=prompt("Delivery name:",user.name);if(!fullName)return;
    const phone=prompt("Phone number:");if(!phone)return;
    const address=prompt("Full delivery address:");if(!address)return;
    const city=prompt("City / municipality:","Kathmandu");if(!city)return;
    const result=await api("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:cart.map(x=>({productId:x.id,quantity:x.qty})),delivery:{fullName,phone,address,city}})});
    cart=[];saveCart();closeCart();showToast("Order placed: "+result.order.orderNumber);
    alert(`Thank you! Your order ${result.order.orderNumber} is placed. Payment: Cash on Delivery.`);
  }catch(e){if(e.message.toLowerCase().includes("sign in"))document.getElementById("loginPanel").hidden=false;showToast(e.message);}
});
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("mainNav").classList.toggle("open"));
document.getElementById("searchToggle").addEventListener("click",()=>{document.getElementById("searchInput").focus();document.getElementById("shop").scrollIntoView({behavior:"smooth"});});
document.getElementById("closeLogin").addEventListener("click",()=>document.getElementById("loginPanel").hidden=true);
document.getElementById("logoutButton").addEventListener("click",async()=>{await api("/api/auth/logout",{method:"POST"});updateAccount();showToast("Signed out.");});
loadProducts().then(renderCart);updateAccount();


// Responsive navigation and accessibility enhancements
const menuButton = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
function closeMenu() {
  mainNav.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation menu");
}
menuButton.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeMenu();
    closeCart();
    document.getElementById("loginPanel").hidden = true;
  }
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 760) closeMenu();
});
cartDrawer.setAttribute("aria-modal", "true");
cartDrawer.setAttribute("role", "dialog");
cartDrawer.setAttribute("aria-hidden", "true");
