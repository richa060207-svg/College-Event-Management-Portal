class Club {
  constructor({ id, name, category, head, email, assignedBudget, office = "", members = 0 }) {
    this.id = id;
    this.name = name;
    this.category = category;
    this.head = head;
    this.email = email;
    this.assignedBudget = Number(assignedBudget || 0);
    this.office = office;
    this.members = Number(members || 0);
  }
}

module.exports = Club;
