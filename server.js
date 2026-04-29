const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "data.json");
const PUBLIC_DIR = path.join(__dirname, "public");

const DEFAULT_DATA = {
  prospects: [
    { name: "Cisco", count: 150 },
    { name: "NVIDIA", count: 150 },
    { name: "Disney", count: 150 },
    { name: "Snowflake", count: 150 },
    { name: "Databricks", count: 90 },
    { name: "SoFi", count: 51 },
    { name: "ZoomInfo", count: 50 },
    { name: "Zillow", count: 50 },
    { name: "BILL", count: 0 },
    { name: "PayPal", count: 0 },
    { name: "Atlassian", count: 0 },
    { name: "Expedia", count: 0 },
  ],
  toAdd: [],
  weeks: [],
  accountNotes: {},
  hotLeads: [],
};

// Ensure public directory exists.
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// Ensure data.json exists with defaults.
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_DATA, null, 2));
}

function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  }
  next();
});
app.use(express.static(PUBLIC_DIR));

// GET /api/data - returns entire data object.
app.get("/api/data", (_req, res) => {
  res.json(readData());
});

// PUT /api/data - replaces entire data object.
app.put("/api/data", (req, res) => {
  writeData(req.body);
  res.json(req.body);
});

// PATCH /api/data/:key - updates a single top-level key.
app.patch("/api/data/:key", (req, res) => {
  const data = readData();
  const val = req.body.value !== undefined ? req.body.value : req.body;
  data[req.params.key] = val;
  writeData(data);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Pipeline app running on port ${PORT}`);
});
