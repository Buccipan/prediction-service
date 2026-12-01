"use strict";

const ort = require("onnxruntime-node");
const path = require("path");
const fs = require("fs");
const Prediction = require("../models/prediction.model");

const MODEL_VERSION = "v1.0";

const modelPath = path.join(__dirname, "../../modelo/modelo.onnx");
const normPath = path.join(__dirname, "../../modelo/normalizacion.json");

// Cargar parámetros de normalización al iniciar el módulo
const norm = JSON.parse(fs.readFileSync(normPath, "utf8"));

let session = null;

async function initModel() {
  session = await ort.InferenceSession.create(modelPath);
  console.log("Modelo ONNX cargado correctamente");
}

function isReady() {
  return session !== null;
}

function getModelVersion() {
  return MODEL_VERSION;
}

function getFeatures() {
  return norm.features;
}

async function predict(features, meta = {}) {
  // 1. Comprobar disponibilidad del modelo (503)
  if (!isReady()) {
    const error = new Error("Model is not ready");
    error.status = 503;
    throw error;
  }

  // 2. Validar vector de entrada (400)
  if (
    !Array.isArray(features) ||
    features.length !== norm.mean.length ||
    !features.every((v) => typeof v === "number" && Number.isFinite(v))
  ) {
    const error = new Error(
      `Se esperan exactamente ${norm.mean.length} valores numéricos finitos`
    );
    error.status = 400;
    throw error;
  }

  const startTime = Date.now();

  // 3. Normalizar con los parámetros del entrenamiento
  const datosNormalizados = features.map(
    (valor, i) => (valor - norm.mean[i]) / norm.scale[i]
  );

  // 4. Construir tensor [1, 7] y ejecutar inferencia ONNX
  const tensor = new ort.Tensor(
    "float32",
    Float32Array.from(datosNormalizados),
    [1, datosNormalizados.length]
  );

  const resultado = await session.run({
    [session.inputNames[0]]: tensor
  });

  const predictionValue = Number(resultado[session.outputNames[0]].data[0]);
  const latencyMs = Date.now() - startTime;
  const timestamp = new Date();

  // 5. Persistir en MongoDB
  const registroGuardado = await Prediction.create({
    features,
    prediction: predictionValue,
    modelVersion: MODEL_VERSION,
    latencyMs,
    timestamp,
    meta: {
      dataId: meta.dataId || null,
      source: meta.source || "unknown",
      correlationId: meta.correlationId || null
    }
  });

  // 6. Devolver estructura exacta del contrato
  return {
    predictionId: registroGuardado._id.toString(),
    prediction: predictionValue,
    timestamp: timestamp.toISOString(),
    latencyMs
  };
}

module.exports = {
  initModel,
  isReady,
  getModelVersion,
  getFeatures,
  predict
};