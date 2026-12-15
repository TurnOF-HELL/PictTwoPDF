const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match && !process.env[match[1].trim()]) process.env[match[1].trim()] = match[2].trim();
  }
}

const port = Number(process.env.PORT || 4173);
const serverKey = process.env.MIDTRANS_SERVER_KEY;
const merchantId = process.env.MIDTRANS_MERCHANT_ID;
const isProduction = process.env.MIDTRANS_PRODUCTION === "true";
const apiHost = isProduction ? "api.midtrans.com" : "api.sandbox.midtrans.com";
const danaQrisString = process.env.DANA_QRIS_STRING;
const danaQrisImage = process.env.DANA_QRIS_IMAGE;

function sendJson(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", chunk => {
      body += chunk;
      if (body.length > 100000) request.destroy();
    });
    request.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); } catch (error) { reject(error); }
    });
  });
}

function midtransRequest(method, requestPath, body) {
  return new Promise((resolve, reject) => {
    if (!serverKey) {
      reject(new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi"));
      return;
    }
    const payload = body ? JSON.stringify(body) : null;
    const request = https.request({
      host: apiHost,
      port: 443,
      path: requestPath,
      method,
      headers: {
        "Authorization": `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
        "Accept": "application/json",
        "Content-Type": "application/json",
        ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {})
      }
    }, response => {
      let data = "";
      response.on("data", chunk => data += chunk);
      response.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (response.statusCode >= 200 && response.statusCode < 300) resolve(parsed);
          else reject(new Error(parsed.status_message || "Midtrans request failed"));
        } catch (error) { reject(error); }
      });
    });
    request.on("error", reject);
    if (payload) request.write(payload);
    request.end();
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "GET" && url.pathname === "/api/payment/qris") {
    let qrisImagePath = null;
    if (danaQrisImage) {
      const configuredPath = path.resolve(__dirname, `.${danaQrisImage.startsWith("/") ? danaQrisImage : `/${danaQrisImage}`}`);
      const appRoot = `${path.resolve(__dirname)}${path.sep}`;
      if (configuredPath.startsWith(appRoot) && fs.existsSync(configuredPath) && fs.statSync(configuredPath).isFile()) {
        qrisImagePath = `/${path.relative(__dirname, configuredPath).split(path.sep).join("/")}`;
      }
    }
    if (!danaQrisString && !qrisImagePath) {
      sendJson(response, 404, { error: "QRIS Dana belum dikonfigurasi" });
      return;
    }
    sendJson(response, 200, {
      qr_string: danaQrisString || null,
      qr_image: qrisImagePath,
      phone: "085135893891"
    });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/payment/qris") {
    try {
      const body = await readJson(request);
      const amount = Math.round(Number(body.amount));
      if (!amount || amount < 1000) {
        sendJson(response, 400, { error: "Nominal tidak valid" });
        return;
      }
      const orderId = String(body.orderId || `P2P-${Date.now()}`).replace(/[^A-Za-z0-9_-]/g, "-");
      const result = await midtransRequest("POST", "/v2/charge", {
        payment_type: "qris",
        transaction_details: { order_id: orderId, gross_amount: amount },
        qris: { acquirer: "gopay" },
        custom_field1: String(body.plan || "Premium"),
        ...(merchantId ? { metadata: { merchant_id: merchantId } } : {})
      });
      sendJson(response, 200, {
        order_id: orderId,
        qr_string: result.actions?.find(action => action.name === "generate-qr-code")?.url || result.qr_string || null,
        raw: result
      });
    } catch (error) {
      sendJson(response, 503, { error: error.message });
    }
    return;
  }

  if (request.method === "GET" && url.pathname.startsWith("/api/payment/status/")) {
    try {
      const orderId = decodeURIComponent(url.pathname.split("/").pop());
      const result = await midtransRequest("GET", `/v2/${encodeURIComponent(orderId)}/status`);
      sendJson(response, 200, { status: result.transaction_status, fraud_status: result.fraud_status });
    } catch (error) {
      sendJson(response, 503, { error: error.message });
    }
    return;
  }

  let relativePath = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const filePath = path.join(__dirname, relativePath);
  if (!filePath.startsWith(__dirname) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }
  const contentTypes = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
  response.writeHead(200, { "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`PictTwoPDF: http://127.0.0.1:${port}`);
});
