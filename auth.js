const User = require("../models/User");

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

async function authRoutes(req, res, ctx) {
  const { db, readJson, sendJson, url } = ctx;
  const { pathname } = url;

  if (pathname === "/api/auth/login" && req.method === "POST") {
    const body = await readJson();
    const email = normalizeEmail(body.email);
    const user = db.users.find((candidate) => candidate.email.toLowerCase() === email);

    if (!user) {
      return sendJson(404, {
        message: "No account found for this email. Please register first."
      });
    }

    return sendJson(200, {
      message: "Signed in",
      user
    });
  }

  if (pathname === "/api/auth/register" && req.method === "POST") {
    const body = await readJson();
    const name = String(body.name || "").trim();
    const email = normalizeEmail(body.email);

    if (!name || !email) {
      return sendJson(400, {
        message: "Name and email are required."
      });
    }

    const existing = db.users.find((user) => user.email.toLowerCase() === email);
    if (existing) {
      return sendJson(200, {
        message: "Account already exists.",
        user: existing
      });
    }

    const user = new User({
      id: ctx.nextId("usr"),
      name,
      email,
      role: body.role === "admin" ? "admin" : "student",
      clubId: body.clubId || "",
      studentId: body.studentId || ""
    });

    db.users.push(user);

    return sendJson(201, {
      message: "Registration submitted.",
      user
    });
  }

  if (pathname === "/api/auth/users" && req.method === "GET") {
    return sendJson(200, {
      users: db.users
    });
  }

  return false;
}

module.exports = authRoutes;
