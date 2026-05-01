const fs = require("fs");
const http = require("http");
const path = require("path");
const adminRoutes = require("./routes/admin");
const authRoutes = require("./routes/auth");
const clubRoutes = require("./routes/clubs");
const eventRoutes = require("./routes/events");
const {
  db,
  eventWithClub,
  getClubById,
  getEventById,
  nextId,
  overview
} = require("./config/db");

const PORT = Number(process.env.PORT || 3000);
const frontendDir = path.join(__dirname, "..", "frontend");
const routes = [authRoutes, eventRoutes, clubRoutes, adminRoutes];

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
  return true;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request body is too large."));
      }
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml"
  };

  return types[ext] || "application/octet-stream";
}

function resolveStaticPath(pathname) {
  const fileName = pathname === "/" ? "index.html" : pathname.slice(1);
  const requestedPath = path.normalize(fileName);
  const filePath = path.join(frontendDir, requestedPath);
  const relative = path.relative(frontendDir, filePath);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }

  return filePath;
}

function serveStatic(req, res, pathname) {
  const filePath = resolveStaticPath(pathname);

  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return true;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, {
        "Content-Type": "text/plain; charset=utf-8"
      });
      res.end("Page not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": contentType(filePath)
    });
    res.end(content);
  });

  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
      "Access-Control-Allow-Origin": "*"
    });
    res.end();
    return;
  }

  const ctx = {
    db,
    eventWithClub,
    getClubById,
    getEventById,
    nextId,
    overview,
    readJson: () => readJson(req),
    sendJson: (statusCode, payload) => sendJson(res, statusCode, payload),
    url
  };

  try {
    for (const route of routes) {
      const handled = await route(req, res, ctx);
      if (handled) {
        return;
      }
    }

    if (url.pathname.startsWith("/api/")) {
      sendJson(res, 404, {
        message: "API route not found."
      });
      return;
    }

    serveStatic(req, res, url.pathname);
  } catch (error) {
    sendJson(res, 500, {
      message: error.message || "Server error."
    });
  }
});

server.listen(PORT, () => {
  console.log(`SAU portal running at http://localhost:${PORT}`);
});
