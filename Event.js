class Event {
  constructor({
    id,
    clubId,
    title,
    type,
    date,
    venue,
    expectedParticipants,
    requestedAmount,
    proposalNote,
    registrationMode,
    registrationUrl
  }) {
    this.id = id;
    this.clubId = clubId;
    this.title = title;
    this.type = type;
    this.date = date;
    this.venue = venue;
    this.expectedParticipants = Number(expectedParticipants || 0);
    this.requestedAmount = Number(requestedAmount || 0);
    this.approvedAmount = 0;
    this.status = "pending";
    this.paymentStatus = "pending";
    this.proposalNote = proposalNote || "";
    this.registrationMode = registrationMode || "Open";
    this.registrationUrl = registrationUrl || "";
    this.adminNote = "";
    this.paymentNote = "";
    this.registrations = [];
    this.createdAt = new Date().toISOString();
  }
}

module.exports = Event;
