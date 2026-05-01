const Event = require("../models/Event");

function required(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

async function eventRoutes(req, res, ctx) {
  const { db, eventWithClub, getClubById, getEventById, nextId, readJson, sendJson, url } = ctx;
  const { pathname, searchParams } = url;

  if (pathname === "/api/events" && req.method === "GET") {
    const status = searchParams.get("status");
    const clubId = searchParams.get("clubId");
    let list = db.events;

    if (status) {
      list = list.filter((event) => event.status === status);
    }

    if (clubId) {
      list = list.filter((event) => event.clubId === clubId);
    }

    return sendJson(200, {
      events: list.map(eventWithClub)
    });
  }

  if (pathname === "/api/events" && req.method === "POST") {
    const body = await readJson();
    const fields = ["clubId", "title", "type", "date", "venue", "requestedAmount"];
    const missing = fields.filter((field) => !required(body[field]));

    if (missing.length) {
      return sendJson(400, {
        message: `Missing fields: ${missing.join(", ")}`
      });
    }

    if (!getClubById(body.clubId)) {
      return sendJson(400, {
        message: "Selected club does not exist."
      });
    }

    const event = new Event({
      id: nextId("evt"),
      clubId: body.clubId,
      title: body.title,
      type: body.type,
      date: body.date,
      venue: body.venue,
      expectedParticipants: body.expectedParticipants,
      requestedAmount: body.requestedAmount,
      proposalNote: body.proposalNote,
      registrationMode: body.registrationMode,
      registrationUrl: body.registrationUrl
    });

    db.events.push(event);

    return sendJson(201, {
      message: "Event proposal sent to administration.",
      event: eventWithClub(event)
    });
  }

  const registerMatch = pathname.match(/^\/api\/events\/([^/]+)\/register$/);
  if (registerMatch && req.method === "POST") {
    const event = getEventById(registerMatch[1]);
    if (!event) {
      return sendJson(404, {
        message: "Event not found."
      });
    }

    if (event.status !== "approved") {
      return sendJson(409, {
        message: "Registration opens after administration approval."
      });
    }

    const body = await readJson();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const studentId = String(body.studentId || "").trim();

    if (!name || !email || !studentId) {
      return sendJson(400, {
        message: "Name, email and student ID are required."
      });
    }

    const existing = event.registrations.find(
      (registration) => registration.studentId.toLowerCase() === studentId.toLowerCase()
    );

    if (existing) {
      return sendJson(200, {
        message: "Student is already registered.",
        event: eventWithClub(event)
      });
    }

    event.registrations.push({ name, email, studentId });

    return sendJson(201, {
      message: "Event registration completed.",
      event: eventWithClub(event)
    });
  }

  const eventMatch = pathname.match(/^\/api\/events\/([^/]+)$/);
  if (eventMatch && req.method === "GET") {
    const event = getEventById(eventMatch[1]);
    if (!event) {
      return sendJson(404, {
        message: "Event not found."
      });
    }

    return sendJson(200, {
      event: eventWithClub(event)
    });
  }

  return false;
}

module.exports = eventRoutes;
