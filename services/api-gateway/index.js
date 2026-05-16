const express = require("express");
const cors = require("cors");
const { createProxyMiddleware } = require("http-proxy-middleware");

const app = express();
app.use(cors());

app.get("/health", (_, res) => res.json({ gateway: "ok" }));

function withPrefix(target, prefix) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: (path) => `${prefix}${path === "/" ? "" : path}`,
    onError: (_err, _req, res) => {
      if (!res.headersSent) {
        res.status(502).json({ error: `Service indisponible: ${prefix}` });
      }
    }
  });
}

app.use("/api/books", withPrefix(process.env.BOOK_SERVICE_URL, "/books"));
app.use("/api/users", withPrefix(process.env.USER_SERVICE_URL, "/users"));
app.use("/api/loans", withPrefix(process.env.LOAN_SERVICE_URL, "/loans"));
app.use("/api/recommendations", withPrefix(process.env.RECO_SERVICE_URL, "/recommendations"));
app.use("/api/train", withPrefix(process.env.RECO_SERVICE_URL, "/train"));

app.listen(8080, () => console.log("api-gateway running on 8080"));
