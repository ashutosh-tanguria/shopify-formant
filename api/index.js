"use strict";

const { server } = require("../preview/server");

module.exports = function vercelHandler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const route = url.searchParams.get("__formant_path");
  if (route?.startsWith("/") && !route.startsWith("//")) url.pathname = route;
  url.searchParams.delete("__formant_path");
  req.url = url.pathname + url.search;
  return server(req, res);
};
