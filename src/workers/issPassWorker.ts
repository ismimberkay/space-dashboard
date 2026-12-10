import { predictIssPasses } from "../astro/iss";
import type { WorkerRequest, WorkerResponse } from "../types";

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  if (request.type !== "predict") {
    return;
  }
  try {
    const passes = predictIssPasses(request.omm, request.location, request.weather, request.now);
    const response: WorkerResponse = { type: "success", passes };
    self.postMessage(response);
  } catch (error) {
    const response: WorkerResponse = { type: "error", message: error instanceof Error ? error.message : "ISS geçişleri hesaplanamadı." };
    self.postMessage(response);
  }
};
