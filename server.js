"use strict";

const mongoose = require("mongoose");
const app = require("./src/app");
const predictionService = require("./src/services/prediction.service");

const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/prediction";

async function iniciar() {
  // 1. Conectar con MongoDB
  await mongoose.connect(MONGO_URI);
  console.log("Conexión a MongoDB establecida");

  // 2. Cargar el modelo ONNX antes de aceptar tráfico
  await predictionService.initModel();

  // 3. Arrancar servidor HTTP
  app.listen(PORT, () => {
    console.log(`prediction-service escuchando en http://localhost:${PORT}`);
  });
}

iniciar().catch((error) => {
  console.error("Error al iniciar prediction-service:", error);
  process.exit(1);
});