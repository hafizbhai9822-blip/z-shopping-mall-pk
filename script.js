
let products = [];

const WISHLIST_KEY = "zshopping_wishlist";

function getWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem(WISHLIST_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveWishlist(items) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
}

function isWishlisted(id) {
  return getWishlist().some(item => String(item.id) === String(id));
}

function toggleWishlist(id) {
  let wishlist = getWishlist();

  const exists = wishlist.some(
    item => String(item.id) === String(id)
  );

  if (exists) {
    wishlist = wishlist.filter(
      item => String(item.id) !== String(id)
    );
  } else {
    const product = products.find(
      p => String(p.id) === String(id)
    );

    if (product) {
      wishlist.push(product);
    }
  }

  saveWishlist(wishlist);
  showProducts();
  updateWishlistCount();
  renderWishlist();
}

function updateWishlistCount() {
  const count = getWishlist().length;
  const element = document.getElementById("wishlist-count");

  if (element) element.textContent = count;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-PK");
}

function getDiscountHTML(product) {
  const original = Number(product.original_price || 0);
  const sale = Number(product.price || 0);
  const discount = Number(product.discount_percent || 0);

  if (discount > 0 && original > sale) {
    return `
      <div style="margin:8px 0;">
        <span style="color:#888;text-decoration:line-through;">
          Rs. ${formatPrice(original)}
        </span>
        <strong style="color:#e63946;font-size:19px;margin-left:7px;">
          Rs. ${formatPrice(sale)}
        </strong>
        <span style="background:#e63946;color:white;padding:4px 7px;
          border-radius:4px;font-size:12px;margin-left:5px;">
          SALE ${discount}% OFF
        </span>
      </div>
    `;
  }

  return `<p><strong>Rs. ${formatPrice(sale)}</strong></p>`;
}

// PRODUCT SHARE SYSTEM

function getProductShareData(id) {
  const product = products.find(p => String(p.id) === String(id));

  if (!product) return null;

  // Facebook preview ke liye server-side sharing URL
  const link = new URL(
    "share/product?id=" + encodeURIComponent(product.id),
    window.location.origin
  ).href;

  const message =
    `Check out ${product.name} at Z.Shopping Mall.pk!\n` +
    `Price: Rs. ${formatPrice(product.price)}\n` +
    link;

  return { product, link, message };
}

function shareProduct(id, platform) {
  const data = getProductShareData(id);

  if (!data) {
    alert("Product not found.");
    return;
  }

  const { product, link, message } = data;

  if (platform === "whatsapp") {
    window.open(
      "https://wa.me/?text=" + encodeURIComponent(message),
      "_blank"
    );
    return;
  }

  if (platform === "facebook") {
    window.open(
      "https://www.facebook.com/sharer/sharer.php?u=" +
      encodeURIComponent(link),
      "_blank"
    );
    return;
  }

  if (platform === "copy") {
    copyProductLink(link);
    return;
  }

  if (platform === "native") {
    if (navigator.share) {
      navigator.share({
        title: product.name + " | Z.Shopping Mall.pk",
        text: message,
        url: link
      }).catch(error => {
        if (error.name !== "AbortError") {
          console.error("Share error:", error);
        }
      });
    } else {
      copyProductLink(link);
    }
  }
}

async function copyProductLink(link) {
  try {
    await navigator.clipboard.writeText(link);
    alert("Product link copied successfully!");
  } catch (error) {
    const input = document.createElement("textarea");
    input.value = link;
    document.body.appendChild(input);
    input.select();

    const copied = document.execCommand("copy");
    input.remove();

    alert(
      copied
        ? "Product link copied successfully!"
        : "Could not copy link. Please copy it manually: " + link
    );
  }
}

async function loadProducts() {
  const container = document.getElementById("products");

  if (container) {
    container.innerHTML = "Loading products...";
  }

  const { data, error } = await supabaseClient
    .from("products")
    .select("id,name,description,price,original_price,discount_percent,image_url,stock")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    if (container) {
      container.innerText = "Products could not load.";
    }

    console.error(error);
    return;
  }

  products = data || [];

  showProducts();
  updateWishlistCount();
}

function showProducts(list = products) {
  const container = document.getElementById("products");

  if (!container) return;

  if (!list.length) {
    container.innerHTML = "<p>No products found.</p>";
    return;
  }

  container.innerHTML = list.map(p => {
    const saved = isWishlisted(p.id);
    const safeId = escapeHTML(p.id);
    const productLink =
      "product.html?id=" + encodeURIComponent(p.id);

    return `
      <div class="product-card" style="position:relative;">

        <button
          type="button"
          onclick="toggleWishlist('${safeId}')"
          aria-label="${saved ? "Remove from wishlist" : "Add to wishlist"}"
          title="${saved ? "Remove from wishlist" : "Add to wishlist"}"
          style="position:absolute;top:10px;right:10px;z-index:2;
          width:42px;height:42px;border:none;border-radius:50%;
          background:white;box-shadow:0 2px 8px #0003;
          color:${saved ? "#e63946" : "#777"};
          font-size:25px;cursor:pointer;">
          ${saved ? "♥" : "♡"}
        </button>

        <a href="${productLink}"
           style="color:inherit;text-decoration:none;">
          <img
            src="${escapeHTML(p.image_url || 'https://placehold.co/400x300?text=Product')}"
            alt="${escapeHTML(p.name)}">

          <h3>${escapeHTML(p.name)}</h3>
        </a>

        ${getDiscountHTML(p)}

        <a href="${productLink}"
           style="display:block;text-align:center;background:#087f5b;
           color:white;padding:11px;border-radius:6px;text-decoration:none;
           margin-top:10px;">
          ${Number(p.stock) <= 0 ? "View Details" : "View Details & Order"}
        </a>

        <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:10px;">

          <button type="button"
            onclick="shareProduct('${safeId}','whatsapp')"
            style="flex:1;background:#25D366;color:white;border:0;
            padding:10px 5px;border-radius:6px;cursor:pointer;">
            WhatsApp
          </button>

          <button type="button"
            onclick="shareProduct('${safeId}','facebook')"
            style="flex:1;background:#1877F2;color:white;border:0;
            padding:10px 5px;border-radius:6px;cursor:pointer;">
            Facebook
          </button>

          <button type="button"
            onclick="shareProduct('${safeId}','copy')"
            style="flex:1;background:#444;color:white;border:0;
            padding:10px 5px;border-radius:6px;cursor:pointer;">
            Copy Link
          </button>

          <button type="button"
            onclick="shareProduct('${safeId}','native')"
            style="width:100%;background:#087f5b;color:white;border:0;
            padding:10px;border-radius:6px;cursor:pointer;">
            📤 Share Product
          </button>

        </div>
      </div>
    `;
  }).join("");
}

function searchProducts() {
  const searchInput = document.getElementById("search");

  if (!searchInput) return;

  const search = searchInput.value.toLowerCase();

  showProducts(products.filter(p =>
    (p.name || "").toLowerCase().includes(search) ||
    (p.description || "").toLowerCase().includes(search)
  ));
}

function renderWishlist() {
  const container = document.getElementById("wishlist-products");

  if (!container) return;

  const wishlist = getWishlist();

  if (!wishlist.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:35px;background:#f7f7f7;
      border-radius:12px;">
        <h2>Your Wishlist is Empty ❤️</h2>
        <p>Save your favourite products here.</p>
        <a href="index.html#products-section"
        style="display:inline-block;background:#087f5b;color:white;
        padding:12px 22px;border-radius:7px;text-decoration:none;">
          Explore Products
        </a>
      </div>
    `;
    return;
  }

  container.innerHTML = wishlist.map(p => `
    <div class="product-card">

      <a href="product.html?id=${encodeURIComponent(p.id)}"
         style="color:inherit;text-decoration:none;">
        <img
          src="${escapeHTML(p.image_url || 'https://placehold.co/400x300?text=Product')}"
          alt="${escapeHTML(p.name)}">

        <h3>${escapeHTML(p.name)}</h3>
      </a>

      ${getDiscountHTML(p)}

      <button
        type="button"
        onclick="toggleWishlist('${escapeHTML(p.id)}')"
        style="background:#e63946;color:white;border:none;
        padding:11px;border-radius:6px;cursor:pointer;width:100%;">
        Remove ❤️
      </button>

      <a href="product.html?id=${encodeURIComponent(p.id)}"
         style="display:block;text-align:center;background:#087f5b;
         color:white;padding:11px;border-radius:6px;text-decoration:none;
         margin-top:9px;">
        View Product
      </a>

    </div>
  `).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  updateWishlistCount();
  renderWishlist();
  loadProducts();
});
