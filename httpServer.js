import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = 3000;

// Part A uses an in-memory JavaScript array (no database).
const employees = [
  { id: 1, name: "Rahul Sharma", employeeId: "EMP101", department: "IT", salary: 45000 },
  { id: 2, name: "Priya Verma", employeeId: "EMP102", department: "HR", salary: 40000 },
  { id: 3, name: "Aman Singh", employeeId: "EMP103", department: "Finance", salary: 42000 }
];

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

function sendHtmlFile(res, filename) {
  const fullPath = path.join(PUBLIC_DIR, filename);
  fs.readFile(fullPath, "utf8", (error, content) => {
    if (error) {
      console.error("File read error:", error.message);
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("500 Internal Server Error: Unable to read the requested file.");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(content);
  });
}

function serveStaticFile(req, res, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(res, 400, { message: "Invalid URL encoding." });
    return;
  }

  const requestedPath = path.resolve(PUBLIC_DIR, `.${decodedPath}`);
  if (!requestedPath.startsWith(PUBLIC_DIR + path.sep)) {
    sendJson(res, 403, { message: "Access denied." });
    return;
  }

  fs.readFile(requestedPath, (error, content) => {
    if (error) {
      const status = error.code === "ENOENT" ? 404 : 500;
      sendJson(res, status, { message: status === 404 ? "Static file not found." : "Unable to read file." });
      return;
    }

    const extension = path.extname(requestedPath).toLowerCase();
    const contentTypes = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".svg": "image/svg+xml"
    };
    res.writeHead(200, { "Content-Type": contentTypes[extension] || "application/octet-stream" });
    res.end(content);
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Request body is too large."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("Request body must contain valid JSON."));
      }
    });
    req.on("error", reject);
  });
}

function isValidEmployee(employee) {
  return employee &&
    employee.id !== undefined && employee.id !== null &&
    typeof employee.name === "string" && employee.name.trim() &&
    typeof employee.employeeId === "string" && employee.employeeId.trim() &&
    typeof employee.department === "string" && employee.department.trim() &&
    Number.isFinite(Number(employee.salary)) && Number(employee.salary) >= 0;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (req.method === "GET" && pathname === "/") {
    sendHtmlFile(res, "index.html");
    return;
  }

  if (req.method === "GET" && pathname === "/about") {
    sendHtmlFile(res, "about.html");
    return;
  }

  if (req.method === "GET" && pathname === "/employees") {
    sendJson(res, 200, employees);
    return;
  }

  if (req.method === "POST" && pathname === "/add-employee") {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.includes("application/json")) {
      sendJson(res, 415, { message: "Content-Type must be application/json." });
      return;
    }

    try {
      const employee = await readJsonBody(req);
      if (!isValidEmployee(employee)) {
        sendJson(res, 400, {
          message: "Invalid employee. Required fields: id, name, employeeId, department and a non-negative salary."
        });
        return;
      }
      if (employees.some(item => String(item.id) === String(employee.id))) {
        sendJson(res, 409, { message: "An employee with this ID already exists." });
        return;
      }

      const newEmployee = { ...employee, salary: Number(employee.salary) };
      employees.push(newEmployee);
      sendJson(res, 201, { message: "Employee added successfully.", employee: newEmployee });
    } catch (error) {
      sendJson(res, 400, { message: error.message });
    }
    return;
  }

  if (req.method === "GET" && pathname.startsWith("/static/")) {
    serveStaticFile(req, res, pathname.slice("/static".length));
    return;
  }

  sendJson(res, 404, { message: "Route not found." });
});

server.listen(PORT, () => {
  console.log(`HTTP Server running at http://localhost:${PORT}`);
});
