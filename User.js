class User {
  constructor({ id, name, email, role = "student", department = "", clubId = "", studentId = "" }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.role = role;
    this.department = department;
    this.clubId = clubId;
    this.studentId = studentId;
    this.createdAt = new Date().toISOString();
  }
}

module.exports = User;
