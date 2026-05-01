async function adminRoutes(req, res, ctx) {
  const { eventWithClub, getEventById, overview, readJson, sendJson, url } = ctx;
  const { pathname } = url;

  if (pathname === "/api/admin/overview" && req.method === "GET") {
    return sendJson(200, overview());
  }

  const eventReviewMatch = pathname.match(/^\/api\/admin\/events\/([^/]+)\/review$/);
  if (eventReviewMatch && req.method === "PATCH") {
    const event = getEventById(eventReviewMatch[1]);
    if (!event) {
      return sendJson(404, {
        message: "Event not found."
      });
    }

    const body = await readJson();
    const decision = String(body.decision || "").toLowerCase();
    const note = String(body.note || "").trim();

    if (!["approved", "rejected"].includes(decision)) {
      return sendJson(400, {
        message: "Decision must be approved or rejected."
      });
    }

    event.status = decision;
    event.adminNote = note;

    if (decision === "approved") {
      event.approvedAmount = Number(body.approvedAmount || event.requestedAmount);
      event.paymentStatus = "pending";
    } else {
      event.approvedAmount = 0;
      event.paymentStatus = "rejected";
    }

    return sendJson(200, {
      message: `Event ${decision}.`,
      event: eventWithClub(event)
    });
  }

  const paymentReviewMatch = pathname.match(/^\/api\/admin\/payments\/([^/]+)\/review$/);
  if (paymentReviewMatch && req.method === "PATCH") {
    const event = getEventById(paymentReviewMatch[1]);
    if (!event) {
      return sendJson(404, {
        message: "Event not found."
      });
    }

    if (event.status !== "approved") {
      return sendJson(409, {
        message: "Payment can be reviewed only after event approval."
      });
    }

    const body = await readJson();
    const decision = String(body.decision || "").toLowerCase();

    if (!["approved", "rejected"].includes(decision)) {
      return sendJson(400, {
        message: "Payment decision must be approved or rejected."
      });
    }

    event.paymentStatus = decision;
    event.paymentNote = String(body.note || "").trim();

    if (decision === "approved") {
      event.approvedAmount = Number(body.approvedAmount || event.approvedAmount || event.requestedAmount);
    }

    return sendJson(200, {
      message: `Payment ${decision}.`,
      event: eventWithClub(event)
    });
  }

  return false;
}

module.exports = adminRoutes;
