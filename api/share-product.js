
export default async function handler(req, res) {
  const id = req.query.id;

  if (!id) {
    return res.status(400).send("Product ID is required.");
  }

  const supabaseUrl = "https://rkughxhuzmfxrjtrarsv.supabase.co";
  const supabaseKey = "sb_publishable_zlAdeap221Yvlp1ABZJKMQ_MfEFKKK-";

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(id)}&is_active=eq.true&select=id,name,description,price,original_price,image_url`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`
        }
      }
    );

    const products = await response.json();
    const product = products[0];
    if (!response.ok) {
  return res.status(response.status).send(
    "Supabase Error: " + JSON.stringify(products)
  );
}

    if (!response.ok || !product) {
      return res.status(404).send("Product not found.");
    }

    const escapeHTML = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);

    const title = escapeHTML(product.name + " | Z.Shopping Mall.pk");
    const description = escapeHTML(
      product.description || `Price: Rs. ${product.price} — Shop online at Z.Shopping Mall.pk`
    );

    const image = escapeHTML(product.image_url || "");
    const pageUrl = `https://${req.headers.host}/product.html?id=${encodeURIComponent(id)}`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");

    return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="product">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:url" content="${escapeHTML(`https://${req.headers.host}${req.url}`)}">
<meta property="og:site_name" content="Z.Shopping Mall.pk">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta http-equiv="refresh" content="0;url=${escapeHTML(pageUrl)}">
</head>
<body>
<p>Opening product...</p>
<a href="${escapeHTML(pageUrl)}">View Product</a>
</body>
</html>`);
  } catch (error) {
    return res.status(500).send("Unable to load product.");
  }
}
