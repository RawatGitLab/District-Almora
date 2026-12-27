import express from "express";
import path from "path";
import { MongoClient } from "mongodb";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import proj4 from "proj4";
import zlib from "zlib";

dotenv.config();

const UTM_44N = "+proj=utm +zone=44 +ellps=WGS84 +datum=WGS84 +units=m +no_defs";
const WGS_84 = "+proj=longlat +datum=WGS84 +no_defs";

// Pre-compile the coordinate converter to avoid parsing projection strings for every coordinate conversion
const coordinateConverter = proj4(UTM_44N, WGS_84);

// Helper to recursively project coordinates from UTM Zone 44N to WGS84 (lat/lng)
function projectCoordinates(coordinates: any): any {
  if (!Array.isArray(coordinates)) {
    return coordinates;
  }

  if ((coordinates.length === 2 || coordinates.length === 3) && typeof coordinates[0] === "number" && typeof coordinates[1] === "number") {
    const x = coordinates[0];
    const y = coordinates[1];
    // Check if coordinates are in UTM range (e.g. > 1000)
    if (Math.abs(x) > 1000 || Math.abs(y) > 1000) {
      try {
        const [lng, lat] = coordinateConverter.forward([x, y]);
        if (isFinite(lng) && isFinite(lat)) {
          return coordinates.length === 3 ? [lng, lat, coordinates[2]] : [lng, lat];
        }
      } catch (e) {
        console.error("Proj4 conversion error for coordinates:", [x, y], e);
      }
    }
    return coordinates;
  }

  return coordinates.map(projectCoordinates);
}

const app = express();
const PORT = 3000;

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB;
const MONGODB_COLLECTION = process.env.MONGODB_COLLECTION;

const hasMongoConfig = Boolean(MONGODB_URI && MONGODB_DB && MONGODB_COLLECTION);

let mongoClient: MongoClient | null = null;
let mongoOffline = !hasMongoConfig;

async function getMongoClient(): Promise<MongoClient | null> {
  if (!hasMongoConfig || !MONGODB_URI || !MONGODB_DB || !MONGODB_COLLECTION) {
    mongoOffline = true;
    return null;
  }

  if (mongoOffline) {
    return null;
  }

  if (!mongoClient) {
    try {
      const client = new MongoClient(MONGODB_URI, {
        serverSelectionTimeoutMS: 2000,
        connectTimeoutMS: 2000,
      });
      await client.connect();
      mongoClient = client;
      console.log("Connected to MongoDB Atlas successfully.");
    } catch (error) {
      console.warn("[AI Studio] MongoDB not reachable — falling back to in-memory Almora GIS data.", (error as Error)?.message || error);
      mongoOffline = true;
      mongoClient = null;
      return null;
    }
  }
  return mongoClient;
}

// MOCKED — in-memory Almora District GeoJSON stub used when MongoDB is unconfigured or offline
// (direct outbound TCP to external databases is restricted in AI Studio)
interface MockLayerDoc {
  _id: string;
  name: string;
  features: Array<{
    id: string;
    type: "Feature";
    geometry: { type: string; coordinates: any };
    properties: Record<string, any>;
  }>;
}

const MOCK_LAYERS: MockLayerDoc[] = [
  {
    _id: "mock-district-boundary",
    name: "District-Boundary",
    features: [
      {
        id: "almora-dist-1",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.05, 29.66],
            [79.16, 29.78],
            [79.34, 29.88],
            [79.56, 29.93],
            [79.77, 29.88],
            [79.96, 29.77],
            [80.04, 29.64],
            [79.97, 29.48],
            [79.82, 29.42],
            [79.62, 29.43],
            [79.42, 29.45],
            [79.23, 29.49],
            [79.09, 29.55],
            [79.05, 29.66],
          ]],
        },
        properties: {
          name: "Almora District",
          District_Code: "064",
          State: "Uttarakhand",
          HQ: "Almora",
          area_sq_km: 3139,
          No_HH: 140577,
          TOT_P: 622506,
          status: "Active Administrative Boundary",
        },
      },
    ],
  },
  {
    _id: "mock-tehsil-boundary",
    name: "Tehsil-Boundary",
    features: [
      {
        id: "tehsil-almora",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.52, 29.50], [79.78, 29.50], [79.80, 29.69], [79.53, 29.69], [79.52, 29.50],
          ]],
        },
        properties: { name: "Almora Tehsil", Tehsil_Nam: "Almora", area_sq_km: 418, TOT_P: 112450, No_HH: 25410 },
      },
      {
        id: "tehsil-ranikhet",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.31, 29.52], [79.52, 29.52], [79.53, 29.74], [79.31, 29.74], [79.31, 29.52],
          ]],
        },
        properties: { name: "Ranikhet Tehsil", Tehsil_Nam: "Ranikhet", area_sq_km: 382, TOT_P: 98320, No_HH: 22190 },
      },
      {
        id: "tehsil-dwarahat",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.32, 29.74], [79.53, 29.74], [79.54, 29.90], [79.31, 29.88], [79.32, 29.74],
          ]],
        },
        properties: { name: "Dwarahat Tehsil", Tehsil_Nam: "Dwarahat", area_sq_km: 274, TOT_P: 59840, No_HH: 13680 },
      },
      {
        id: "tehsil-bhikiyasain",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.09, 29.62], [79.31, 29.62], [79.31, 29.82], [79.12, 29.78], [79.09, 29.62],
          ]],
        },
        properties: { name: "Bhikiyasain Tehsil", Tehsil_Nam: "Bhikiyasain", area_sq_km: 312, TOT_P: 54120, No_HH: 12150 },
      },
      {
        id: "tehsil-someshwar",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.53, 29.69], [79.77, 29.69], [79.75, 29.87], [79.54, 29.88], [79.53, 29.69],
          ]],
        },
        properties: { name: "Someshwar Tehsil", Tehsil_Nam: "Someshwar", area_sq_km: 245, TOT_P: 47210, No_HH: 10940 },
      },
      {
        id: "tehsil-jainti",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.78, 29.50], [79.98, 29.54], [79.99, 29.73], [79.80, 29.72], [79.78, 29.50],
          ]],
        },
        properties: { name: "Jainti Tehsil", Tehsil_Nam: "Jainti", area_sq_km: 296, TOT_P: 41890, No_HH: 9520 },
      },
    ],
  },
  {
    _id: "mock-block-boundary",
    name: "Block-Boundary",
    features: [
      {
        id: "block-hawalbagh",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.54, 29.55], [79.70, 29.55], [79.71, 29.69], [79.55, 29.69], [79.54, 29.55],
          ]],
        },
        properties: { name: "Hawalbagh Block", Block_Name: "Hawalbagh", Tehsil_Nam: "Almora", area_sq_km: 215, TOT_P: 68420, No_HH: 15280 },
      },
      {
        id: "block-takula",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.56, 29.69], [79.75, 29.69], [79.74, 29.85], [79.56, 29.85], [79.56, 29.69],
          ]],
        },
        properties: { name: "Takula Block", Block_Name: "Takula", Tehsil_Nam: "Someshwar", area_sq_km: 238, TOT_P: 52340, No_HH: 12010 },
      },
      {
        id: "block-tarikhet",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.34, 29.53], [79.52, 29.53], [79.52, 29.69], [79.34, 29.69], [79.34, 29.53],
          ]],
        },
        properties: { name: "Tarikhet Block", Block_Name: "Tarikhet", Tehsil_Nam: "Ranikhet", area_sq_km: 264, TOT_P: 74910, No_HH: 16850 },
      },
      {
        id: "block-lamgara",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.70, 29.46], [79.88, 29.47], [79.88, 29.62], [79.70, 29.61], [79.70, 29.46],
          ]],
        },
        properties: { name: "Lamgara Block", Block_Name: "Lamgara", Tehsil_Nam: "Almora", area_sq_km: 208, TOT_P: 46180, No_HH: 10390 },
      },
      {
        id: "block-chaukhutia",
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [79.22, 29.78], [79.42, 29.78], [79.43, 29.90], [79.22, 29.88], [79.22, 29.78],
          ]],
        },
        properties: { name: "Chaukhutia Block", Block_Name: "Chaukhutia", Tehsil_Nam: "Dwarahat", area_sq_km: 252, TOT_P: 48650, No_HH: 11220 },
      },
    ],
  },
  {
    _id: "mock-roads",
    name: "Roads",
    features: [
      {
        id: "road-nh109",
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [79.49, 29.46], [79.56, 29.52], [79.62, 29.56], [79.66, 29.60], [79.64, 29.67], [79.61, 29.74], [79.59, 29.78],
          ],
        },
        properties: { name: "NH-109 (Kathgodam–Almora–Someshwar)", type: "National Highway", status: "All-Weather Paved" },
      },
      {
        id: "road-ranikhet-almora",
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [79.43, 29.64], [79.49, 29.63], [79.55, 29.61], [79.62, 29.59], [79.66, 29.60],
          ],
        },
        properties: { name: "Ranikhet–Almora Corridor", type: "State Highway", status: "Operational" },
      },
      {
        id: "road-dwarahat-chaukhutia",
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [79.43, 29.64], [79.43, 29.71], [79.43, 29.78], [79.35, 29.88],
          ],
        },
        properties: { name: "Ranikhet–Dwarahat–Chaukhutia Road", type: "State Highway", status: "Operational" },
      },
    ],
  },
  {
    _id: "mock-rivers",
    name: "River-Perennial(1965)",
    features: [
      {
        id: "river-kosi",
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [79.62, 29.85], [79.61, 29.78], [79.62, 29.71], [79.63, 29.64], [79.60, 29.56], [79.53, 29.50], [79.45, 29.47],
          ],
        },
        properties: { name: "Kosi River", type: "Perennial", basin: "Ramganga", status: "Flowing" },
      },
      {
        id: "river-suyal",
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [79.82, 29.66], [79.77, 29.62], [79.72, 29.58], [79.67, 29.56], [79.60, 29.56],
          ],
        },
        properties: { name: "Suyal River", type: "Perennial", basin: "Kosi Tributary", status: "Flowing" },
      },
      {
        id: "river-ramganga",
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [79.35, 29.90], [79.33, 29.83], [79.28, 29.76], [79.22, 29.69], [79.16, 29.61], [79.12, 29.54],
          ],
        },
        properties: { name: "Ramganga River", type: "Perennial", basin: "Ganga", status: "Flowing" },
      },
    ],
  },
  {
    _id: "mock-villages",
    name: "Villages",
    features: [
      { id: "vil-1", type: "Feature", geometry: { type: "Point", coordinates: [79.66, 29.60] }, properties: { village_name: "Almora Town", Block_Name: "Hawalbagh", Tehsil_Nam: "Almora", No_HH: 8420, TOT_P: 34122 } },
      { id: "vil-2", type: "Feature", geometry: { type: "Point", coordinates: [79.43, 29.64] }, properties: { village_name: "Ranikhet", Block_Name: "Tarikhet", Tehsil_Nam: "Ranikhet", No_HH: 4650, TOT_P: 18886 } },
      { id: "vil-3", type: "Feature", geometry: { type: "Point", coordinates: [79.43, 29.78] }, properties: { village_name: "Dwarahat", Block_Name: "Dwarahat", Tehsil_Nam: "Dwarahat", No_HH: 785, TOT_P: 3420 } },
      { id: "vil-4", type: "Feature", geometry: { type: "Point", coordinates: [79.61, 29.78] }, properties: { village_name: "Someshwar", Block_Name: "Takula", Tehsil_Nam: "Someshwar", No_HH: 412, TOT_P: 1890 } },
      { id: "vil-5", type: "Feature", geometry: { type: "Point", coordinates: [79.26, 29.70] }, properties: { village_name: "Bhikiyasain", Block_Name: "Bhikiyasain", Tehsil_Nam: "Bhikiyasain", No_HH: 620, TOT_P: 2740 } },
      { id: "vil-6", type: "Feature", geometry: { type: "Point", coordinates: [79.35, 29.88] }, properties: { village_name: "Chaukhutia", Block_Name: "Chaukhutia", Tehsil_Nam: "Chaukhutia", No_HH: 530, TOT_P: 2380 } },
      { id: "vil-7", type: "Feature", geometry: { type: "Point", coordinates: [79.85, 29.63] }, properties: { village_name: "Jageshwar", Block_Name: "Dhauladevi", Tehsil_Nam: "Almora", No_HH: 215, TOT_P: 980 } },
      { id: "vil-8", type: "Feature", geometry: { type: "Point", coordinates: [79.64, 29.64] }, properties: { village_name: "Kasar Devi", Block_Name: "Hawalbagh", Tehsil_Nam: "Almora", No_HH: 318, TOT_P: 1410 } },
    ],
  },
  {
    _id: "mock-education",
    name: "Education-All-Schools",
    features: [
      { id: "edu-1", type: "Feature", geometry: { type: "Point", coordinates: [79.655, 29.598] }, properties: { name: "GGIC Almora", type: "Girls Inter College", Block_Name: "Hawalbagh", status: "Functional" } },
      { id: "edu-2", type: "Feature", geometry: { type: "Point", coordinates: [79.668, 29.603] }, properties: { name: "Soban Singh Jeena University Campus", type: "Higher Education", Block_Name: "Hawalbagh", status: "Functional" } },
      { id: "edu-3", type: "Feature", geometry: { type: "Point", coordinates: [79.435, 29.646] }, properties: { name: "GIC Ranikhet", type: "Inter College", Block_Name: "Tarikhet", status: "Functional" } },
      { id: "edu-4", type: "Feature", geometry: { type: "Point", coordinates: [79.429, 29.776] }, properties: { name: "Kumaon Engineering College", type: "Higher Education", Block_Name: "Dwarahat", status: "Functional" } },
    ],
  },
  {
    _id: "mock-health",
    name: "Health-District-Hospitals",
    features: [
      { id: "hth-1", type: "Feature", geometry: { type: "Point", coordinates: [79.659, 29.595] }, properties: { name: "District Hospital Almora", type: "District Hospital", Block_Name: "Hawalbagh", status: "24x7 Operational" } },
      { id: "hth-2", type: "Feature", geometry: { type: "Point", coordinates: [79.646, 29.609] }, properties: { name: "Base Hospital Almora", type: "Base Hospital", Block_Name: "Hawalbagh", status: "24x7 Operational" } },
      { id: "hth-3", type: "Feature", geometry: { type: "Point", coordinates: [79.427, 29.642] }, properties: { name: "Sub-District Hospital Ranikhet", type: "Civil Hospital", Block_Name: "Tarikhet", status: "24x7 Operational" } },
    ],
  },
  {
    _id: "mock-police",
    name: "Police-Stations",
    features: [
      { id: "pol-1", type: "Feature", geometry: { type: "Point", coordinates: [79.658, 29.599] }, properties: { name: "Kotwali Almora", type: "Police Station", Tehsil_Nam: "Almora", status: "Active" } },
      { id: "pol-2", type: "Feature", geometry: { type: "Point", coordinates: [79.431, 29.645] }, properties: { name: "Kotwali Ranikhet", type: "Police Station", Tehsil_Nam: "Ranikhet", status: "Active" } },
      { id: "pol-3", type: "Feature", geometry: { type: "Point", coordinates: [79.612, 29.782] }, properties: { name: "PS Someshwar", type: "Police Station", Tehsil_Nam: "Someshwar", status: "Active" } },
    ],
  },
  {
    _id: "mock-polling-booth",
    name: "Polling-Booth",
    features: [
      { id: "pb-1", type: "Feature", geometry: { type: "Point", coordinates: [79.662, 29.597] }, properties: { name: "Booth 01 - Almora Nagar", Tehsil_Nam: "Almora", type: "Polling Booth", status: "Verified" } },
      { id: "pb-2", type: "Feature", geometry: { type: "Point", coordinates: [79.433, 29.641] }, properties: { name: "Booth 14 - Ranikhet Sadar", Tehsil_Nam: "Ranikhet", type: "Polling Booth", status: "Verified" } },
      { id: "pb-3", type: "Feature", geometry: { type: "Point", coordinates: [79.432, 29.781] }, properties: { name: "Booth 27 - Dwarahat Main", Tehsil_Nam: "Dwarahat", type: "Polling Booth", status: "Verified" } },
    ],
  },
];

// Enable JSON parser
app.use(express.json());

// API: Debug MongoDB schema
app.get("/api/debug", async (req, res) => {
  try {
    const client = await getMongoClient();
    if (!client || !MONGODB_DB || !MONGODB_COLLECTION) {
      return res.json({
        success: true,
        mode: "in-memory-fallback",
        totalCount: MOCK_LAYERS.length,
        sample: MOCK_LAYERS.slice(0, 3).map((l) => ({ name: l.name, featuresCount: l.features.length })),
        detectedLayers: {
          propertiesLayer: MOCK_LAYERS.map((l) => l.name),
          properties_capLayer: [],
          rootLayer: MOCK_LAYERS.map((l) => l.name),
        },
      });
    }

    const db = client.db(MONGODB_DB);
    const collection = db.collection(MONGODB_COLLECTION);

    const totalCount = await collection.countDocuments();
    const sample = await collection.find({}).limit(5).toArray();
    const distinctLayers = await collection.distinct("properties.layer").catch(() => []);
    const alternativeLayers = await collection.distinct("properties.Layer").catch(() => []);
    const rawDistinctLayers = await collection.distinct("layer").catch(() => []);

    res.json({
      success: true,
      mode: "mongodb",
      totalCount,
      sample,
      detectedLayers: {
        propertiesLayer: distinctLayers,
        properties_capLayer: alternativeLayers,
        rootLayer: rawDistinctLayers,
      },
    });
  } catch (error: any) {
    res.json({
      success: true,
      mode: "in-memory-fallback",
      warning: error.message || String(error),
      totalCount: MOCK_LAYERS.length,
      sample: MOCK_LAYERS.slice(0, 3).map((l) => ({ name: l.name, featuresCount: l.features.length })),
    });
  }
});

function determineGeometryType(layerName: string): "point" | "linestring" | "polygon" | "unknown" {
  const lower = layerName.toLowerCase();

  // Boundaries & Areas
  if (
    lower.includes("area") ||
    lower.includes("boundary") ||
    lower.includes("district") ||
    lower.includes("block") ||
    lower.includes("tehsil") ||
    lower.includes("tahsil") ||
    lower.includes("kotwali") ||
    lower.includes("thans") ||
    lower.includes("constituency") ||
    lower.includes("assembly")
  ) {
    return "polygon";
  }

  // Linear features, drainage, roads, rivers
  if (
    lower.includes("road") ||
    lower.includes("canal") ||
    lower.includes("water") ||
    lower.includes("drainage") ||
    lower.includes("linear") ||
    lower.includes("river") ||
    lower.includes("line")
  ) {
    return "linestring";
  }

  // Points: school, police, village, hospital, center, barriers, station, building, etc.
  if (
    lower.includes("village") ||
    lower.includes("school") ||
    lower.includes("centre") ||
    lower.includes("center") ||
    lower.includes("hospital") ||
    lower.includes("police") ||
    lower.includes("chauki") ||
    lower.includes("outpost") ||
    lower.includes("thana") ||
    lower.includes("headquater") ||
    lower.includes("barriers") ||
    lower.includes("station") ||
    lower.includes("building") ||
    lower.includes("polling") ||
    lower.includes("booth") ||
    lower.includes("election")
  ) {
    return "point";
  }

  return "polygon"; // Default fallback
}

function buildLayerConfigs(layersData: Array<{ name?: string; featuresCount: number }>) {
  const layersConfigs = layersData.map((doc, index) => {
    const name = doc.name || "Unnamed Layer";
    const type = determineGeometryType(name);

    let color = "#6366f1"; // default indigo
    let fillColor = "#818cf8";
    let weight = 2;
    let opacity = 0.85;
    let fillOpacity = 0.4;

    const lowerName = name.toLowerCase();
    if (type === "polygon") {
      color = "#000000"; // All polygon layers are hollow with black boundary
      fillColor = "transparent";
      fillOpacity = 0;
      weight = 2.0;
      opacity = 0.9;
    } else if (lowerName.includes("booth") || lowerName.includes("polling") || lowerName.includes("election")) {
      color = "#d97706"; // Amber for election points / polling booths
      fillColor = "#f59e0b";
      weight = 1.5;
      opacity = 0.95;
    } else if (lowerName.includes("village")) {
      color = "#ec4899"; // bright pink villages selector
      fillColor = "#f472b6";
      weight = 1.5;
      opacity = 0.95;
    } else if (lowerName.includes("river") || lowerName.includes("canal") || lowerName.includes("water")) {
      color = "#0ea5e9"; // stream sky blue
      fillColor = "#38bdf8";
      weight = 2.5;
      opacity = 1.0;
      fillOpacity = 0.1;
    } else {
      const hue = (index * 137.5) % 360;
      color = `hsl(${hue}, 70%, 45%)`;
      fillColor = `hsl(${hue}, 70%, 65%)`;
    }

    const isDefaultVisible = name === "District-Boundary";

    return {
      id: `layer-${index}-${name.replace(/\s+/g, "-")}`,
      name,
      visible: isDefaultVisible,
      type,
      color,
      fillColor,
      opacity,
      fillOpacity,
      weight,
      itemCount: doc.featuresCount,
      loaded: isDefaultVisible,
    };
  });

  const sortPriority = (type: string) => {
    if (type === "polygon") return 1;
    if (type === "linestring") return 2;
    if (type === "point") return 3;
    return 4;
  };

  layersConfigs.sort((a, b) => sortPriority(a.type) - sortPriority(b.type));
  return layersConfigs;
}

// Memory cache for processed layer features
const processedFeaturesCache = new Map<string, any[]>();

function getMockFeaturesForLayer(layerName: string) {
  const doc = MOCK_LAYERS.find((l) => l.name === layerName);
  if (!doc) return [];
  return doc.features.map((feat) => ({
    ...feat,
    properties: {
      ...feat.properties,
      layer: doc.name,
      name:
        feat.properties?.name ||
        feat.properties?.Name ||
        feat.properties?.village_name ||
        feat.properties?.Village_Name ||
        "",
    },
  }));
}

function sendJsonMaybeGzip(req: express.Request, res: express.Response, payload: any) {
  const jsonString = JSON.stringify(payload);
  const acceptEncoding = req.headers["accept-encoding"] || "";
  if (typeof acceptEncoding === "string" && acceptEncoding.includes("gzip")) {
    const gzipBuffer = zlib.gzipSync(jsonString);
    res.set({
      "Content-Encoding": "gzip",
      "Content-Type": "application/json",
    });
    return res.send(gzipBuffer);
  }
  res.set("Content-Type", "application/json");
  return res.send(jsonString);
}

// API: Get metadata of all layers
app.get("/api/layers", async (req, res) => {
  try {
    const client = await getMongoClient();
    if (!client || !MONGODB_DB || !MONGODB_COLLECTION) {
      const mockMeta = MOCK_LAYERS.map((doc) => ({
        name: doc.name,
        featuresCount: doc.features.length,
      }));
      return res.json({
        success: true,
        layers: buildLayerConfigs(mockMeta),
      });
    }

    const db = client.db(MONGODB_DB);
    const collection = db.collection(MONGODB_COLLECTION);

    console.log("Fetching layers metadata...");
    const layersData = await collection
      .aggregate([
        {
          $project: {
            name: 1,
            featuresCount: {
              $cond: {
                if: { $isArray: "$features" },
                then: { $size: "$features" },
                else: 1,
              },
            },
          },
        },
      ])
      .toArray();

    res.json({
      success: true,
      layers: buildLayerConfigs(layersData as Array<{ name?: string; featuresCount: number }>),
    });
  } catch (error: any) {
    console.warn("[AI Studio] Database offline during /api/layers — serving in-memory layers:", error.message || error);
    const mockMeta = MOCK_LAYERS.map((doc) => ({
      name: doc.name,
      featuresCount: doc.features.length,
    }));
    res.json({
      success: true,
      layers: buildLayerConfigs(mockMeta),
    });
  }
});

// API: Get features for a specific layer on demand
app.get("/api/features", async (req, res) => {
  const layerParam = req.query.layer as string;

  if (!layerParam) {
    return res.status(400).json({
      success: false,
      error: "Missing required query parameter: layer",
    });
  }

  try {
    if (processedFeaturesCache.has(layerParam)) {
      const features = processedFeaturesCache.get(layerParam) || [];
      return sendJsonMaybeGzip(req, res, {
        success: true,
        count: features.length,
        features,
      });
    }

    const client = await getMongoClient();
    if (!client || !MONGODB_DB || !MONGODB_COLLECTION) {
      const mockFeatures = getMockFeaturesForLayer(layerParam);
      processedFeaturesCache.set(layerParam, mockFeatures);
      return sendJsonMaybeGzip(req, res, {
        success: true,
        count: mockFeatures.length,
        features: mockFeatures,
      });
    }

    const db = client.db(MONGODB_DB);
    const collection = db.collection(MONGODB_COLLECTION);

    console.log(`[On Demand Fetch] Loading features for layer: ${layerParam}`);
    const doc = await collection.findOne({ name: layerParam });

    if (!doc) {
      return res.json({
        success: true,
        count: 0,
        features: [],
      });
    }

    const features: any[] = [];
    const layerName = doc.name || "Unassigned";

    if (Array.isArray(doc.features)) {
      for (let j = 0; j < doc.features.length; j++) {
        const feat = doc.features[j];
        const projectedGeom = feat.geometry
          ? {
              ...feat.geometry,
              coordinates: projectCoordinates(feat.geometry.coordinates),
            }
          : null;

        features.push({
          id: feat.id || `${doc._id.toString()}-${j}`,
          type: "Feature",
          geometry: projectedGeom,
          properties: {
            ...feat.properties,
            layer: layerName,
            name:
              feat.properties?.name ||
              feat.properties?.Name ||
              feat.properties?.village_name ||
              feat.properties?.Village_Name ||
              "",
          },
        });
      }
    } else if (doc.type === "Feature" || (doc.geometry && doc.properties)) {
      const projectedGeom = doc.geometry
        ? {
            ...doc.geometry,
            coordinates: projectCoordinates(doc.geometry.coordinates),
          }
        : null;

      features.push({
        id: doc._id.toString(),
        type: "Feature",
        geometry: projectedGeom,
        properties: {
          ...doc.properties,
          layer: layerName,
          name:
            doc.properties?.name ||
            doc.properties?.Name ||
            doc.properties?.village_name ||
            doc.properties?.Village_Name ||
            "",
        },
      });
    } else {
      const geometry = doc.geometry || (doc.coordinates ? { type: doc.geom_type || "Point", coordinates: doc.coordinates } : null);
      if (geometry) {
        const projectedGeom = {
          ...geometry,
          coordinates: projectCoordinates(geometry.coordinates),
        };

        features.push({
          id: doc._id.toString(),
          type: "Feature",
          geometry: projectedGeom,
          properties: {
            ...doc,
            layer: layerName,
            name: doc.name || doc.Name || doc.village_name || doc.Village_Name || "",
          },
        });
      }
    }

    processedFeaturesCache.set(layerParam, features);

    return sendJsonMaybeGzip(req, res, {
      success: true,
      count: features.length,
      features,
    });
  } catch (error: any) {
    console.warn(`[AI Studio] Database offline during /api/features (${layerParam}) — serving in-memory fallback.`);
    const mockFeatures = getMockFeaturesForLayer(layerParam);
    return sendJsonMaybeGzip(req, res, {
      success: true,
      count: mockFeatures.length,
      features: mockFeatures,
    });
  }
});

// Warm up default layers in memory cache on startup
async function warmupCache() {
  if (!hasMongoConfig) {
    console.log("[AI Studio] MongoDB env vars not configured — using in-memory Almora GIS stub data.");
    return;
  }

  try {
    console.log("Starting background layer cache warmup...");
    const client = await getMongoClient();
    if (!client || !MONGODB_DB || !MONGODB_COLLECTION) return;

    const db = client.db(MONGODB_DB);
    const collection = db.collection(MONGODB_COLLECTION);

    const defaultLayers = ["District-Boundary", "Tehsil-Boundary", "Block-Boundary"];
    for (const name of defaultLayers) {
      console.log(`[Cache Warmup] Warming up ${name}...`);
      const doc = await collection.findOne({ name });
      if (doc) {
        const features: any[] = [];
        const layerName = doc.name || "Unassigned";

        if (Array.isArray(doc.features)) {
          for (let j = 0; j < doc.features.length; j++) {
            const feat = doc.features[j];
            const projectedGeom = feat.geometry
              ? {
                  ...feat.geometry,
                  coordinates: projectCoordinates(feat.geometry.coordinates),
                }
              : null;

            features.push({
              id: feat.id || `${doc._id.toString()}-${j}`,
              type: "Feature",
              geometry: projectedGeom,
              properties: {
                ...feat.properties,
                layer: layerName,
                name:
                  feat.properties?.name ||
                  feat.properties?.Name ||
                  feat.properties?.village_name ||
                  feat.properties?.Village_Name ||
                  "",
              },
            });
          }
        }
        processedFeaturesCache.set(name, features);
        console.log(`[Cache Warmup] Warmup done for ${name}. Loaded ${features.length} features.`);
      }
    }
    console.log("Background layer cache warmup complete!");
  } catch (err) {
    console.warn("Background layer cache warmup skipped:", (err as Error)?.message || err);
  }
}

// Trigger cache warmup in background without blocking server startup
warmupCache().catch(() => {});

// API: Proxy Bhuvan tiles to bypass mixed content (HTTP over HTTPS) or self-signed cert blocks
app.get("/api/bhuvan-tiles/:z/:x/:y", async (req, res) => {
  const { z, x, y } = req.params;

  // Use http to bypass SSL issues, since we fetch on the server and return securely to the client
  const bhuvanUrl = `http://bhuvan-vec1.nrsc.gov.in/bhuvan/gts/vector/${z}/${x}/${y}.png`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout for quick failure/fallback

    const response = await fetch(bhuvanUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "http://bhuvan.nrsc.gov.in/",
        "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
      },
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.set("Content-Type", "image/png");
      res.set("Cache-Control", "public, max-age=86400"); // Cache for 24 hours
      return res.send(buffer);
    }

    // If Bhuvan tile server is down, fallback to OpenStreetMap
    console.warn(`Bhuvan tile server returned status ${response.status}. Falling back to standard OSM tile.`);
    const fallbackUrl = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
    const fallbackResponse = await fetch(fallbackUrl);
    if (fallbackResponse.ok) {
      const fallbackArray = await fallbackResponse.arrayBuffer();
      res.set("Content-Type", "image/png");
      return res.send(Buffer.from(fallbackArray));
    }
    res.status(502).send("Tile service unavailable");
  } catch (error) {
    // Graceful fallback to OpenStreetMap on connection error, timeout, or lookup failure
    try {
      const fallbackUrl = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
      const fallbackResponse = await fetch(fallbackUrl);
      if (fallbackResponse.ok) {
        const fallbackArray = await fallbackResponse.arrayBuffer();
        res.set("Content-Type", "image/png");
        return res.send(Buffer.from(fallbackArray));
      }
    } catch {
      // Ignore
    }
    res.status(502).send("Error fetching tile");
  }
});

// Route-level fallback middleware for MongoDB errors
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (
    err?.name === "MongoNetworkError" ||
    err?.name === "MongoServerSelectionError" ||
    err?.message?.includes("buffering timed out")
  ) {
    console.warn("[AI Studio] Database offline — returning mock empty response");
    if (req.method === "GET") {
      return res.json(req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {});
    }
    return res.status(503).json({ error: "Service temporarily unavailable (database offline)" });
  }
  next(err);
});

async function startServer() {
  // Vite dev server middleware integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server starting on http://0.0.0.0:${PORT} debug ready at /api/debug`);
  });
}

startServer();
