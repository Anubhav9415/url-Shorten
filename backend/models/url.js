const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { getIsMongoConnected } = require("../connect");

const urlSchema = new mongoose.Schema(
  {
    shortId: {
      type: String,
      required: true,
      unique: true,
    },
    redirectUrl: {
      type: String,
      required: true,
    },
    visitHistory: [
      {
        timestamp: {
          type: Number,
        },
      },
    ],
  },
  { timestamps: true }
);

const MongooseURL = mongoose.model("URL", urlSchema);

// Persistent file-backed JSON store when MongoDB is not connected
const DATA_DIR = path.join(__dirname, "../data");
const DATA_FILE = path.join(DATA_DIR, "urls.json");

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([]), "utf-8");
  }
}

function readData() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

function writeData(data) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
}

const URLAdapter = {
  async findOne(query) {
    if (getIsMongoConnected()) {
      return MongooseURL.findOne(query);
    }
    const data = readData();
    if (query && query.shortId) {
      return data.find((item) => item.shortId === query.shortId) || null;
    }
    return null;
  },

  async create(doc) {
    if (getIsMongoConnected()) {
      return MongooseURL.create(doc);
    }
    const data = readData();
    const now = new Date().toISOString();
    const newDoc = {
      shortId: doc.shortId,
      redirectUrl: doc.redirectUrl,
      visitHistory: doc.visitHistory || [],
      createdAt: now,
      updatedAt: now,
    };
    data.push(newDoc);
    writeData(data);
    return newDoc;
  },

  async findOneAndUpdate(query, update) {
    if (getIsMongoConnected()) {
      return MongooseURL.findOneAndUpdate(query, update);
    }
    const data = readData();
    const index = data.findIndex((item) => item.shortId === query.shortId);
    if (index === -1) return null;

    const entry = data[index];
    if (update && update.$push && update.$push.visitHistory) {
      if (!entry.visitHistory) entry.visitHistory = [];
      entry.visitHistory.push(update.$push.visitHistory);
    }
    entry.updatedAt = new Date().toISOString();
    writeData(data);
    return entry;
  },

  async find(query) {
    if (getIsMongoConnected()) {
      return MongooseURL.find(query);
    }
    const data = readData();
    if (query && query.shortId && query.shortId.$in) {
      const ids = query.shortId.$in;
      return data.filter((item) => ids.includes(item.shortId));
    }
    return data;
  },
};

module.exports = URLAdapter;
