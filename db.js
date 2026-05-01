const clubs = [
  {
    id: "cultural",
    name: "Cultural Club",
    category: "Culture",
    head: "Aditi Sharma",
    email: "aditi.sharma@sau.ac.in",
    assignedBudget: 600000,
    office: "Student Centre 1.04",
    members: 96
  },
  {
    id: "sports",
    name: "Sports Club",
    category: "Athletics",
    head: "Rohan Mehta",
    email: "rohan.mehta@sau.ac.in",
    assignedBudget: 450000,
    office: "Sports Complex",
    members: 118
  },
  {
    id: "literary",
    name: "Debate and Literary Society",
    category: "Literary",
    head: "Nusrat Alam",
    email: "nusrat.alam@sau.ac.in",
    assignedBudget: 300000,
    office: "Library Annexe",
    members: 74
  },
  {
    id: "technology",
    name: "Technology and Innovation Club",
    category: "Technology",
    head: "Karan Singh",
    email: "karan.singh@sau.ac.in",
    assignedBudget: 500000,
    office: "Innovation Lab",
    members: 89
  },
  {
    id: "outreach",
    name: "Community Outreach Cell",
    category: "Service",
    head: "Samira Rahman",
    email: "samira.rahman@sau.ac.in",
    assignedBudget: 350000,
    office: "Student Affairs Wing",
    members: 62
  },
  {
    id: "music",
    name: "Music and Performing Arts Club",
    category: "Arts",
    head: "Divya Nair",
    email: "divya.nair@sau.ac.in",
    assignedBudget: 275000,
    office: "Auditorium Green Room",
    members: 58
  }
];

const events = [
  {
    id: "evt-cultural-night",
    clubId: "cultural",
    title: "South Asian Cultural Night",
    type: "Festival",
    date: "2026-05-18",
    venue: "SAU Auditorium",
    expectedParticipants: 220,
    requestedAmount: 185000,
    approvedAmount: 170000,
    status: "approved",
    paymentStatus: "approved",
    proposalNote: "Regional performances, guest artists, lighting and student refreshments.",
    registrationMode: "Open",
    registrationUrl: "https://forms.gle/sau-cultural-night",
    adminNote: "Approved with negotiated vendor quotation.",
    paymentNote: "Advance payment cleared by administration.",
    registrations: [
      {
        name: "Riya Kapoor",
        email: "riya.kapoor@sau.ac.in",
        studentId: "SAU26-041"
      }
    ]
  },
  {
    id: "evt-futsal-league",
    clubId: "sports",
    title: "Monsoon Futsal League",
    type: "Tournament",
    date: "2026-05-24",
    venue: "SAU Sports Complex",
    expectedParticipants: 160,
    requestedAmount: 125000,
    approvedAmount: 118000,
    status: "approved",
    paymentStatus: "pending",
    proposalNote: "Inter-school league with referees, first-aid desk, kits and refreshments.",
    registrationMode: "Team registration",
    registrationUrl: "https://forms.gle/sau-futsal",
    adminNote: "Event approved. Payment awaiting administration clearance.",
    paymentNote: "",
    registrations: []
  },
  {
    id: "evt-policy-debate",
    clubId: "literary",
    title: "SAU Policy Debate Cup",
    type: "Debate",
    date: "2026-06-02",
    venue: "Seminar Hall 2",
    expectedParticipants: 90,
    requestedAmount: 72000,
    approvedAmount: 0,
    status: "pending",
    paymentStatus: "pending",
    proposalNote: "Debate tournament with adjudicator honorarium, trophies and printing.",
    registrationMode: "Open",
    registrationUrl: "https://forms.gle/sau-policy-debate",
    adminNote: "",
    paymentNote: "",
    registrations: []
  },
  {
    id: "evt-hack-lab",
    clubId: "technology",
    title: "SAU Hack Lab 2026",
    type: "Workshop",
    date: "2026-06-08",
    venue: "Computer Lab 3",
    expectedParticipants: 120,
    requestedAmount: 160000,
    approvedAmount: 0,
    status: "pending",
    paymentStatus: "pending",
    proposalNote: "Two-day product sprint with cloud credits, mentors, meals and certificates.",
    registrationMode: "Open",
    registrationUrl: "https://forms.gle/sau-hack-lab",
    adminNote: "",
    paymentNote: "",
    registrations: []
  },
  {
    id: "evt-health-camp",
    clubId: "outreach",
    title: "Neighbourhood Health Camp",
    type: "Outreach",
    date: "2026-06-15",
    venue: "SAU Community Hall",
    expectedParticipants: 250,
    requestedAmount: 135000,
    approvedAmount: 0,
    status: "pending",
    paymentStatus: "pending",
    proposalNote: "Basic screening camp with partner doctors, supplies, logistics and reporting.",
    registrationMode: "Volunteer registration",
    registrationUrl: "https://forms.gle/sau-health-camp",
    adminNote: "",
    paymentNote: "",
    registrations: []
  },
  {
    id: "evt-acoustic-evening",
    clubId: "music",
    title: "Acoustic Courtyard Evening",
    type: "Performance",
    date: "2026-05-30",
    venue: "Central Courtyard",
    expectedParticipants: 140,
    requestedAmount: 58000,
    approvedAmount: 50000,
    status: "approved",
    paymentStatus: "approved",
    proposalNote: "Student performances with sound rental and stage setup.",
    registrationMode: "Open",
    registrationUrl: "https://forms.gle/sau-acoustic",
    adminNote: "Approved within club quarterly budget.",
    paymentNote: "Payment released to vendor.",
    registrations: []
  }
];

const users = [
  {
    id: "usr-admin",
    name: "Administration Desk",
    email: "admin@sau.ac.in",
    role: "admin",
    department: "Administration"
  },
  {
    id: "usr-student-affairs",
    name: "Student Affairs Office",
    email: "studentaffairs@sau.ac.in",
    role: "admin",
    department: "Student Affairs"
  }
];

function currencyTotal(items, selector) {
  return items.reduce((total, item) => total + Number(selector(item) || 0), 0);
}

function getClubById(id) {
  return clubs.find((club) => club.id === id);
}

function getEventById(id) {
  return events.find((event) => event.id === id);
}

function eventWithClub(event) {
  const club = getClubById(event.clubId);
  return {
    ...event,
    clubName: club ? club.name : "Unassigned",
    clubHead: club ? club.head : "Unassigned"
  };
}

function budgetRows() {
  return clubs.map((club) => {
    const clubEvents = events.filter((event) => event.clubId === club.id);
    const approvedPayments = clubEvents.filter((event) => event.paymentStatus === "approved");
    const awaitingPayments = clubEvents.filter(
      (event) => event.status === "approved" && event.paymentStatus === "pending"
    );
    const pendingProposals = clubEvents.filter((event) => event.status === "pending");
    const spent = currencyTotal(approvedPayments, (event) => event.approvedAmount);
    const awaitingPayment = currencyTotal(awaitingPayments, (event) => event.approvedAmount || event.requestedAmount);
    const pendingRequests = currencyTotal(pendingProposals, (event) => event.requestedAmount);

    return {
      clubId: club.id,
      clubName: club.name,
      head: club.head,
      assignedBudget: club.assignedBudget,
      spent,
      awaitingPayment,
      pendingRequests,
      remainingBudget: Math.max(club.assignedBudget - spent - awaitingPayment, 0),
      utilizationRate: club.assignedBudget
        ? Math.round(((spent + awaitingPayment) / club.assignedBudget) * 100)
        : 0,
      eventCount: clubEvents.length
    };
  });
}

function overview() {
  const rows = budgetRows();
  const totalBudget = currencyTotal(clubs, (club) => club.assignedBudget);
  const spent = currencyTotal(rows, (row) => row.spent);
  const awaitingPayment = currencyTotal(rows, (row) => row.awaitingPayment);
  const pendingRequests = currencyTotal(rows, (row) => row.pendingRequests);

  return {
    totalBudget,
    spent,
    awaitingPayment,
    pendingRequests,
    availableBudget: Math.max(totalBudget - spent - awaitingPayment, 0),
    clubCount: clubs.length,
    upcomingEventCount: events.filter((event) => event.status === "approved").length,
    pendingProposalCount: events.filter((event) => event.status === "pending").length,
    pendingPaymentCount: events.filter(
      (event) => event.status === "approved" && event.paymentStatus === "pending"
    ).length,
    budgetRows: rows,
    events: events.map(eventWithClub),
    clubs
  };
}

function nextId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

module.exports = {
  db: {
    clubs,
    events,
    users
  },
  budgetRows,
  eventWithClub,
  getClubById,
  getEventById,
  nextId,
  overview
};
