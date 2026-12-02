"use strict";

const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const { test } = require("node:test");
const vercel = require("../api/index");
const { routes } = require("../vercel.json");

async function start(handler, t) {
  const server = createServer(handler);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => new Promise((done) => server.close(done)));
  return "http://127.0.0.1:" + server.address().port;
}

function rewritten(path) {
  const url = new URL(path, "http://localhost");
  const fallback = routes.at(-1);
  const dest = new URL(
    url.pathname.replace(new RegExp(fallback.src), fallback.dest),
    url,
  );
  for (const [name, value] of url.searchParams)
    dest.searchParams.append(name, value);
  return dest.pathname + dest.search;
}

function request(base, path, body, cookie) {
  return fetch(base + rewritten(path), {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(body === undefined
        ? {}
        : { "Content-Type": "application/json", Origin: base }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

test("Vercel rewrite serves homepage, product variant URL and 404", async (t) => {
  const base = await start(vercel, t);
  const home = await request(base, "/");
  assert.equal(home.status, 200);
  assert.match(await home.text(), /data-preview-campaign/);
  const product = await request(base, "/product/field-01?variant=signal");
  assert.equal(product.status, 200);
  const html = await product.text();
  assert.match(html, /<title>Field \/ 01/);
  assert.match(html, /og:image" content="\/assets\/speaker-signal.webp"/);
  const notFound = await request(base, "/not-found");
  assert.equal(notFound.status, 404);
  await notFound.text();
});

test("demo cart and wishlist cookies work across separate function instances", async (t) => {
  const first = await start(vercel, t);
  const modulePath = require.resolve("../preview/server");
  delete require.cache[modulePath];
  const fresh = require("../preview/server").server;
  const second = await start(fresh, t);

  const add = await request(first, "/api/cart", {
    p: "field-01",
    v: "ink",
    qty: 2,
    price: 1,
  });
  assert.equal(add.status, 200);
  const cartCookie = add.headers.get("set-cookie");
  assert.match(cartCookie, /^formant_cart=.+; Path=\/; HttpOnly; SameSite=Lax/);
  await add.json();

  const save = await request(
    first,
    "/api/wishlist",
    { id: "grid-04" },
    cartCookie.split(";")[0],
  );
  assert.equal(save.status, 200);
  const wishCookie = save.headers.get("set-cookie");
  assert.match(wishCookie, /^formant_wish=/);
  await save.json();

  const cookie = [cartCookie, wishCookie]
    .map((value) => value.split(";")[0])
    .join("; ");
  const cart = await fetch(second + "/api/cart", {
    headers: { Cookie: cookie },
  });
  const [{ qty, price }] = (await cart.json()).items;
  assert.equal(qty, 2);
  assert.equal(price, 16990);
  assert.deepEqual(
    await (
      await fetch(second + "/api/wishlist", { headers: { Cookie: cookie } })
    ).json(),
    { ids: ["grid-04"] },
  );
  assert.deepEqual(await (await fetch(second + "/api/cart")).json(), {
    items: [],
  });
});

test("invalid and stale cookie values cannot inject products or inventory", async (t) => {
  const base = await start(vercel, t);
  const value = {
    "field-01:ink": 2,
    "field-01:signal": 8,
    "fake:variant": 1,
    "field-01:chalk": 900,
  };
  const cookie =
    "formant_cart=" + Buffer.from(JSON.stringify(value)).toString("base64url");
  const cart = await request(base, "/api/cart", undefined, cookie);
  assert.deepEqual(
    (await cart.json()).items.map(({ v, qty }) => [v, qty]),
    [["ink", 2]],
  );
  const invalid = await request(
    base,
    "/api/cart",
    undefined,
    "formant_cart=--",
  );
  assert.deepEqual(await invalid.json(), { items: [] });
});
