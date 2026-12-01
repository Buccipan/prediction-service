"use strict";

const predictionService = require("../services/prediction.service");

function getHealth(req, res) {
  res.status(200).json({
    status: "ok",
    service: "prediction-service"
  });
}

function getReady(req, res) {
  const ready = predictionService.isReady();
  const modelVersion = predictionService.getModelVersion();

  if (!ready) {
    return res.status(503).json({
      ready: false,
      modelVersion,
      message: "Model is not ready"
    });
  }

  return res.status(200).json({
    ready: true,
    modelVersion
  });
}

function getFeatures(req, res) {
  res.status(200).json({
    features: predictionService.getFeatures()
  });
}

async function predict(req, res) {
  try {
    const { features, meta } = req.body || {};
    const result = await predictionService.predict(features, meta);
    return res.status(201).json(result);
  } catch (error) {
    console.error("Error en POST /predictions:", error);

    const status = error.status || 500;
    const message =
      status === 400 || status === 503
        ? error.message
        : "Error interno al ejecutar la predicción o guardar en MongoDB";

    return res.status(status).json({ error: message });
  }
}

module.exports = {
  getHealth,
  getReady,
  getFeatures,
  predict
};