"use strict";
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  zlib = require("node:zlib");
const { campaignMarkup, articles } = require("./public/content"),
  catalog = require("../catalog/products.json"),
  root = path.join(__dirname, "public");
const pages = {
  "/": [
    "Objects in frequency",
    "Six objects for the desk, the room and the hours between.",
  ],
  "/collection": ["The collection", "Explore six FORMANT concept products."],
  "/collections/audio": ["Audio", "Desktop and personal listening objects."],
  "/collections/workspace": [
    "Workspace",
    "Objects for a more considered desk.",
  ],
  "/collections/wearables": [
    "Wearables",
    "Personal technology on a smaller scale.",
  ],
  "/collections/accessories": [
    "Accessories",
    "The parts that complete a setup.",
  ],
  "/collections/systems": [
    "Curated systems",
    "Listening, focus, carry and complete workspace collections.",
  ],
  "/configure": [
    "FORMANT Studio",
    "Choose objects and finishes to build a setup.",
  ],
  "/wishlist": ["Saved objects", "Return to the objects you have saved."],
  "/search": ["Collection search", "Search the FORMANT catalog."],
  "/cart": ["Your bag", "Review or update the objects in your demo bag."],
  "/checkout": [
    "Demo checkout",
    "Preview an order summary in the FORMANT demonstration.",
  ],
  "/campaign": [
    "Campaign gallery",
    "Objects in frequency, a photographic study.",
  ],
  "/journal": ["Journal", "Notes on living with objects."],
  "/journal/a-quieter-workspace": [
    "A quieter workspace",
    "Leave space for the objects you use every day.",
  ],
  "/journal/sound-and-space": [
    "The space around sound",
    "A listening corner begins with the room itself.",
  ],
  "/journal/the-smallest-detail": [
    "The smallest detail",
    "What a single physical control can tell you.",
  ],
  "/about": ["About", "The design approach behind FORMANT."],
  "/design-philosophy": [
    "Design philosophy",
    "Considered technology for modern living.",
  ],
  "/materials": [
    "Materials and design",
    "A closer look at the surfaces of the collection.",
  ],
  "/support": ["Support", "Concept shopping and product information."],
  "/faq": [
    "Frequently asked questions",
    "How the FORMANT preview and catalog work.",
  ],
  "/account": ["Account", "How the FORMANT demo session works."],
  "/contact": ["Contact", "Try the FORMANT demo contact form."],
  "/shipping": [
    "Shipping",
    "Delivery information for the FORMANT demonstration.",
  ],
  "/returns": [
    "Returns",
    "Returns and exchanges in the FORMANT demonstration.",
  ],
  "/privacy": [
    "Privacy",
    "How the FORMANT demonstration handles session information.",
  ],
  "/terms": ["Terms of use", "Terms for using the FORMANT demonstration."],
  "/warranty": ["Warranty", "Warranty information for FORMANT concepts."],
  "/compatibility": ["Compatibility", "Plan the connections around your desk."],
  "/ring-sizing": [
    "Ring sizing",
    "A guide to checking the fit of a wearable ring.",
  ],
  "/product-care": ["Product care", "Practical care for everyday hardware."],
  "/order-tracking": [
    "Order tracking",
    "Order status information for the demonstration.",
  ],
};
const mime = {
  ".woff2": "font/woff2",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
const find = (p, v) => {
  let product = catalog.products.find((x) => x.id === p),
    variant = product?.variants.find((x) => x.id === v);
  return product && variant ? { product, variant } : null;
};
// Demo cookies carry only product identifiers and quantities. All fields
// are untrusted and checked against the current catalog on each read.
function readCookie(req, name) {
  const value = req.headers.cookie
    ?.split(/;\s*/)
    .find((part) => part.startsWith(name + "="))
    ?.slice(name.length + 1);
  if (!value || value.length > 1024 || !/^[\w-]+$/.test(value)) return null;
  try {
    return JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}
function writeCookie(req, res, name, state) {
  const value = Buffer.from(JSON.stringify(state)).toString("base64url");
  const secure =
    process.env.VERCEL === "1" ||
    process.env.FORMANT_SECURE_COOKIE === "1" ||
    req.socket.encrypted;
  res.setHeader(
    "Set-Cookie",
    `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure ? "; Secure" : ""}`,
  );
}
function readCart(req) {
  const value = readCookie(req, "formant_cart");
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([key, qty]) => {
      const [product, variant, extra] = key.split(":");
      const item = extra === undefined ? find(product, variant) : null;
      return (
        item && Number.isInteger(qty) && qty > 0 && qty <= item.variant.stock
      );
    }),
  );
}
function readWishlist(req) {
  const value = readCookie(req, "formant_wish");
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter((id) => catalog.products.some((p) => p.id === id)),
        ),
      ]
    : [];
}

function server(req, res) {
  let u;
  try {
    u = new URL(req.url, "http://localhost");
  } catch {
    res.writeHead(400);
    return res.end("Invalid request URL");
  }
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
  const json = (s, x) => {
    res.writeHead(s, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(x));
  };
  if (u.pathname === "/api/catalog") return json(200, catalog);
  if (u.pathname.startsWith("/api/")) {
    const cartState =
      u.pathname === "/api/cart" || u.pathname === "/api/checkout"
        ? readCart(req)
        : {};
    const wish = u.pathname === "/api/wishlist" ? readWishlist(req) : [];
    const cart = (items = cartState) =>
      Object.entries(items).map(([key, qty]) => {
        let [p, v] = key.split(":");
        let x = find(p, v);
        return {
          p,
          v,
          qty,
          name: x.product.name,
          variant: x.variant.name,
          price: x.variant.price,
          image: x.variant.image,
        };
      });
    if (req.method === "GET" && u.pathname === "/api/cart")
      return json(200, { items: cart() });
    if (req.method === "GET" && u.pathname === "/api/wishlist")
      return json(200, { ids: wish });
    if (req.method !== "POST") return json(404, { error: "Unknown endpoint" });
    if (
      req.headers.origin &&
      req.headers.origin !== `http://${req.headers.host}` &&
      req.headers.origin !== `https://${req.headers.host}`
    )
      return json(403, { error: "Origin rejected" });
    let body = "",
      tooLarge = false;
    req.on("data", (d) => {
      if (body.length + d.length > 32768) {
        tooLarge = true;
        return;
      }
      body += d;
    });
    req.on("end", () => {
      if (tooLarge) return json(413, { error: "Request too large" });
      let b;
      try {
        b = JSON.parse(body || "{}");
        if (!b || typeof b !== "object" || Array.isArray(b)) throw 0;
      } catch {
        return json(400, { error: "Invalid JSON" });
      }
      if (u.pathname === "/api/cart") {
        let changes = Array.isArray(b.items) ? b.items : [b],
          next = { ...cartState };
        if (!changes.length || changes.length > 20)
          return json(400, { error: "Invalid items" });
        for (let x of changes) {
          if (!x || typeof x !== "object")
            return json(400, { error: "Invalid item" });
          const f = find(x.p, x.v);
          if (!f || !Number.isSafeInteger(x.qty) || x.qty < 0)
            return json(400, { error: "Invalid item or quantity" });
          const key = x.p + ":" + x.v;
          let n = x.add === true ? (next[key] || 0) + x.qty : x.qty;
          if (n > f.variant.stock)
            return json(409, { error: "Not enough demo stock" });
          if (n === 0) delete next[key];
          else next[key] = n;
        }
        writeCookie(req, res, "formant_cart", next);
        return json(200, { items: cart(next) });
      }
      if (u.pathname === "/api/wishlist") {
        if (!catalog.products.some((p) => p.id === b.id))
          return json(400, { error: "Unknown product" });
        const next = wish.includes(b.id)
          ? wish.filter((x) => x !== b.id)
          : [...wish, b.id];
        writeCookie(req, res, "formant_wish", next);
        return json(200, { ids: next });
      }
      if (u.pathname === "/api/checkout") {
        if (!cart().length) return json(400, { error: "Empty bag" });
        return json(200, {
          demo: true,
          message: "Simulation only. No payment or order was created.",
        });
      }
      if (u.pathname === "/api/contact" || u.pathname === "/api/newsletter") {
        if (
          typeof b.email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) ||
          b.email.length > 254
        )
          return json(400, { error: "Enter a valid email" });
        return json(200, {
          message: "Demo only — details were not sent or stored.",
        });
      }
      return json(404, { error: "Unknown endpoint" });
    });
    return;
  }
  if (!["GET", "HEAD"].includes(req.method))
    return json(405, { error: "Method not allowed" });
  let pathname;
  try {
    pathname = decodeURIComponent(u.pathname);
  } catch {
    return json(400, { error: "Invalid URL" });
  }
  if (pathname === "/robots.txt") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end(
      req.method === "HEAD" ? undefined : "User-agent: *\nDisallow: /\n",
    );
  }
  const file = path.resolve(root, "." + pathname);
  if (!file.startsWith(root + path.sep) && file !== root)
    return json(403, { error: "Forbidden" });
  const isAsset =
    pathname.startsWith("/assets/") ||
    ["/app.js", "/content.js", "/style.css"].includes(pathname);
  if (isAsset && fs.existsSync(file) && fs.statSync(file).isFile()) {
    const extension = path.extname(file);
    const compressible = [".js", ".css", ".svg"].includes(extension);
    const gzip =
      compressible &&
      /(?:^|,\s*)gzip(?:,|$)/.test(req.headers["accept-encoding"] || "");
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "public, max-age=300",
      ...(compressible ? { Vary: "Accept-Encoding" } : {}),
      ...(gzip ? { "Content-Encoding": "gzip" } : {}),
    });
    if (req.method === "HEAD") return res.end();
    const stream = fs.createReadStream(file);
    stream.on("error", () => res.destroy());
    return (gzip ? stream.pipe(zlib.createGzip()) : stream).pipe(res);
  }
  if (path.extname(pathname)) return json(404, { error: "Asset not found" });
  const product = catalog.products.find((p) => pathname === "/product/" + p.id);
  const meta = product ? [product.name, product.description] : pages[pathname];
  res.writeHead(meta ? 200 : 404, {
    "Content-Type": mime[".html"],
    "Cache-Control": "no-cache",
  });
  let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const [title, description] = meta || [
    "Off frequency",
    "The object or page could not be found.",
  ];
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  if (pathname !== "/")
    html = html
      .replace(
        "<title>FORMANT — Objects in frequency</title>",
        `<title>${esc(title)} — FORMANT</title>`,
      )
      .replace(
        'content="FORMANT — Objects in frequency"',
        `content="${esc(title)} — FORMANT"`,
      );
  html = html
    .replace(
      /(name="description" content=")[^"]*/,
      (_, prefix) => prefix + esc(description),
    )
    .replace(
      /(property="og:description" content=")[^"]*/,
      (_, prefix) => prefix + esc(description),
    );
  if (product) {
    const variant =
      product.variants.find((v) => v.id === u.searchParams.get("variant")) ||
      product.variants[0];
    html = html.replace(
      'content="/assets/campaign-field.webp"',
      `content="/assets/${variant.image}.webp"`,
    );
  }
  if (pathname === "/") {
    html = html.replace("</main>", campaignMarkup() + "</main>");
    html = html.replace(
      "</head>",
      '<link rel="preload" as="image" media="(max-width: 720px)" imagesrcset="/assets/field-mobile-420.webp 420w, /assets/field-mobile-768.webp 768w" imagesizes="100vw"><link rel="preload" as="image" media="(min-width: 721px)" imagesrcset="/assets/campaign-field-768.webp 768w, /assets/campaign-field.webp 1536w" imagesizes="100vw"></head>',
    );
  }
  const article = pathname.startsWith("/journal/")
    ? articles[pathname.slice(9)]
    : null;
  if (article && Object.hasOwn(articles, pathname.slice(9))) {
    html = html.replace(
      'content="/assets/campaign-field.webp"',
      `content="/assets/${article.image}.webp"`,
    );
  }
  if (process.env.PUBLIC_BASE_URL) {
    try {
      let base = new URL(process.env.PUBLIC_BASE_URL);
      if (
        ["http:", "https:"].includes(base.protocol) &&
        !base.username &&
        !base.password
      ) {
        const canonical = new URL(base);
        canonical.pathname = pathname;
        canonical.search = "";
        canonical.hash = "";
        const data = [];
        if (product || article) {
          const parent = product
            ? { name: "Collection", item: new URL("/collection", base).href }
            : { name: "Journal", item: new URL("/journal", base).href };
          data.push({
            "@type": "BreadcrumbList",
            itemListElement: [
              { name: "FORMANT", item: new URL("/", base).href },
              parent,
              { name: title, item: canonical.href },
            ].map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              ...item,
            })),
          });
        }
        if (product) {
          const variant =
            product.variants.find(
              (item) => item.id === u.searchParams.get("variant"),
            ) || product.variants[0];
          data.push({
            "@type": "Product",
            name: product.name,
            description,
            sku: variant.sku,
            image: new URL("/assets/" + variant.image + ".webp", base).href,
          });
        }
        if (article)
          data.push({
            "@type": "Article",
            headline: title,
            description,
            image: new URL("/assets/" + article.image + ".webp", base).href,
            mainEntityOfPage: canonical.href,
          });
        const structured = data.length
          ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replaceAll("<", "\\u003c")}</script>`
          : "";
        html = html
          .replace(
            "</head>",
            `<link rel="canonical" href="${esc(canonical.href)}"><meta property="og:url" content="${esc(canonical.href)}">${structured}</head>`,
          )
          .replace(
            /(property="og:image" content=")(\/assets\/[^"]+)/,
            (_, a, b) => a + esc(new URL(b, base).href),
          );
      }
    } catch {}
  }
  res.end(req.method === "HEAD" ? undefined : html);
}
module.exports = { server, catalog };
if (require.main === module)
  http
    .createServer(server)
    .listen(
      Number(process.env.PORT) || 4173,
      process.env.HOST || "127.0.0.1",
      () =>
        console.log(
          `FORMANT preview ready at http://localhost:${Number(process.env.PORT) || 4173}`,
        ),
    );
