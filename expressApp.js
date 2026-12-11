import express from "express";

const app = express();
const PORT = 4000;

app.use(express.json({ limit: "1mb" }));

let employees = [
  { id: 1, name: "Rahul Sharma", employeeId: "EMP101", department: "IT", salary: 45000 },
  { id: 2, name: "Priya Verma", employeeId: "EMP102", department: "HR", salary: 40000 },
  { id: 3, name: "Aman Singh", employeeId: "EMP103", department: "Finance", salary: 42000 }
];

function validateEmployee(data, partial = false) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Request body must be a JSON object.";
  }

  const requiredFields = ["name", "employeeId", "department", "salary"];
  if (!partial && (data.id === undefined || data.id === null)) {
    return "Field 'id' is required.";
  }

  for (const field of requiredFields) {
    if (!partial || data[field] !== undefined) {
      if (data[field] === undefined || data[field] === null || data[field] === "") {
        return `Field '${field}' is required.`;
      }
    }
  }

  if (data.name !== undefined && (typeof data.name !== "string" || !data.name.trim())) {
    return "Name must be a non-empty string.";
  }
  if (data.employeeId !== undefined && (typeof data.employeeId !== "string" || !data.employeeId.trim())) {
    return "employeeId must be a non-empty string.";
  }
  if (data.department !== undefined && (typeof data.department !== "string" || !data.department.trim())) {
    return "Department must be a non-empty string.";
  }
  if (data.salary !== undefined && (!Number.isFinite(Number(data.salary)) || Number(data.salary) < 0)) {
    return "Salary must be a non-negative number.";
  }
  return null;
}

app.get("/", (req, res) => {
  res.json({ message: "Employee Management REST API is running.", endpoints: [
    "GET /employees", "GET /employees/:id", "POST /employees",
    "PUT /employees/:id", "DELETE /employees/:id"
  ] });
});

app.get("/employees", (req, res) => {
  res.status(200).json(employees);
});

app.get("/employees/:id", (req, res) => {
  const employee = employees.find(item => String(item.id) === req.params.id);
  if (!employee) {
    return res.status(404).json({ message: "Employee not found." });
  }
  res.status(200).json(employee);
});

app.post("/employees", (req, res) => {
  const validationError = validateEmployee(req.body);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  if (employees.some(item => String(item.id) === String(req.body.id))) {
    return res.status(409).json({ message: "Employee ID already exists." });
  }

  const newEmployee = {
    id: req.body.id,
    name: req.body.name.trim(),
    employeeId: req.body.employeeId.trim(),
    department: req.body.department.trim(),
    salary: Number(req.body.salary)
  };
  employees.push(newEmployee);
  res.status(201).json({ message: "Employee added successfully", employee: newEmployee });
});

app.put("/employees/:id", (req, res) => {
  const employeeIndex = employees.findIndex(item => String(item.id) === req.params.id);
  if (employeeIndex === -1) {
    return res.status(404).json({ message: "Employee not found." });
  }

  const validationError = validateEmployee(req.body, true);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const updated = { ...employees[employeeIndex], ...req.body };
  updated.id = employees[employeeIndex].id; // Keep the URL ID unchanged.
  if (updated.name !== undefined) updated.name = updated.name.trim();
  if (updated.employeeId !== undefined) updated.employeeId = updated.employeeId.trim();
  if (updated.department !== undefined) updated.department = updated.department.trim();
  if (updated.salary !== undefined) updated.salary = Number(updated.salary);

  employees[employeeIndex] = updated;
  res.status(200).json({ message: "Employee updated successfully.", employee: updated });
});

app.delete("/employees/:id", (req, res) => {
  const employeeIndex = employees.findIndex(item => String(item.id) === req.params.id);
  if (employeeIndex === -1) {
    return res.status(404).json({ message: "Employee not found." });
  }

  const deletedEmployee = employees.splice(employeeIndex, 1)[0];
  res.status(200).json({ message: "Employee deleted successfully.", employee: deletedEmployee });
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ message: "Invalid JSON request body." });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large." });
  }
  next(error);
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

app.listen(PORT, () => {
  console.log(`Express Server running at http://localhost:${PORT}`);
});
