const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json());

const users = new Map();

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidUuid = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

function getErrors(body, partial = false) {
  const { name, email, age } = body;
  const errors = [];

  if ((!partial || name !== undefined) && (typeof name !== "string" || !name.trim())) {
    errors.push("name must be a non-empty string");
  }
  if ((!partial || email !== undefined) && !isValidEmail(email)) {
    errors.push("email is not valid");
  }
  if ((!partial || age !== undefined) && !(Number.isInteger(age) && age >= 0 && age <= 150)) {
    errors.push("age must be a whole number between 0 and 150");
  }
  return errors;
}

// create
app.post("/users", (req, res) => {
  const errors = getErrors(req.body);
  if (errors.length) return res.status(400).json({ error: "Validation failed", details: errors });

  const user = {
    id: crypto.randomUUID(),
    name: req.body.name.trim(),
    email: req.body.email,
    age: req.body.age,
  };
  users.set(user.id, user);
  res.status(201).json(user);
});

// read all
app.get("/users", (req, res) => {
  res.json([...users.values()]);
});

// read one
app.get("/users/:id", (req, res) => {
  if (!isValidUuid(req.params.id)) return res.status(400).json({ error: "Invalid id" });

  const user = users.get(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

// update
app.put("/users/:id", (req, res) => {
  if (!isValidUuid(req.params.id)) return res.status(400).json({ error: "Invalid id" });

  const user = users.get(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  const errors = getErrors(req.body, true);
  if (errors.length) return res.status(400).json({ error: "Validation failed", details: errors });

  if (req.body.name !== undefined) user.name = req.body.name.trim();
  if (req.body.email !== undefined) user.email = req.body.email;
  if (req.body.age !== undefined) user.age = req.body.age;

  res.json(user);
});

// delete
app.delete("/users/:id", (req, res) => {
  if (!isValidUuid(req.params.id)) return res.status(400).json({ error: "Invalid id" });

  if (!users.delete(req.params.id)) return res.status(404).json({ error: "User not found" });
  res.status(204).end();
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  next(err);
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));