async function clubRoutes(req, res, ctx) {
  const { db, eventWithClub, sendJson, url } = ctx;
  const { pathname } = url;

  if (pathname === "/api/clubs" && req.method === "GET") {
    const clubs = db.clubs.map((club) => {
      const clubEvents = db.events.filter((event) => event.clubId === club.id);
      return {
        ...club,
        eventCount: clubEvents.length,
        upcomingEvents: clubEvents
          .filter((event) => event.status === "approved")
          .map(eventWithClub)
      };
    });

    return sendJson(200, {
      clubs
    });
  }

  const clubMatch = pathname.match(/^\/api\/clubs\/([^/]+)$/);
  if (clubMatch && req.method === "GET") {
    const club = db.clubs.find((candidate) => candidate.id === clubMatch[1]);
    if (!club) {
      return sendJson(404, {
        message: "Club not found."
      });
    }

    return sendJson(200, {
      club,
      events: db.events
        .filter((event) => event.clubId === club.id)
        .map(eventWithClub)
    });
  }

  return false;
}

module.exports = clubRoutes;
