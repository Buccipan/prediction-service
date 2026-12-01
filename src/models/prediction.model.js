"use strict";

const mongoose = require("mongoose");

const PredictionSchema = new mongoose.Schema({
  features: {
    type: [Number],
    required: true
  },
  prediction: {
    type: Number,
    required: true
  },
  modelVersion: {
    type: String,
    default: "v1.0"
  },
  latencyMs: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  meta: {
    dataId: { type: String, default: null },
    source: { type: String, default: "unknown" },
    correlationId: { type: String, default: null }
  }
});

module.exports = mongoose.model("Prediction", PredictionSchema);