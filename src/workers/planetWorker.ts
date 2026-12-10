import { buildPlanetReport } from "../astro/planets";
import type { PlanetWorkerRequest, PlanetWorkerResponse } from "../types";

self.onmessage = (event: MessageEvent<PlanetWorkerRequest>) => {
  if (event.data.type !== "build") return;
  try {
    const report = buildPlanetReport(event.data.location, event.data.now);
    const response: PlanetWorkerResponse = { type: "success", report };
    self.postMessage(response);
  } catch (error) {
    const response: PlanetWorkerResponse = {
      type: "error",
      message: error instanceof Error ? error.message : "Gezegen raporu hesaplanamadı."
    };
    self.postMessage(response);
  }
};
