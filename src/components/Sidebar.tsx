import React, { useState, useMemo } from "react";
import {
  Layers,
  Globe,
  Sliders,
  Check,
  Ruler,
  Trash2,
  Undo,
  GraduationCap,
  Heart,
  Shield,
  Waves,
  Compass,
  Loader2,
  Vote,
  Folder,
  FolderOpen,
  PanelLeftOpen,
  CheckSquare,
  Square,
} from "lucide-react";
import { LayerConfig, BaseMap } from "../types";

interface SidebarProps {
  theme?: "light" | "dark";
  layers: LayerConfig[];
  toggleLayer: (id: string) => void;
  updateLayerOpacity: (id: string, opacity: number) => void;
  updateLayerColor: (id: string, color: string) => void;
  activeBaseMap: string;
  setBaseMap: (id: string) => void;
  baseMaps: BaseMap[];
  onReset: () => void;
  totalFeatures: number;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  onZoomToLayer: (name: string) => void;
  toggleAllLayers: (visible: boolean) => void;

  // Measurement state passing
  measureMode: "none" | "distance" | "area";
  setMeasureMode: (mode: "none" | "distance" | "area") => void;
  measurePoints: { lat: number; lng: number }[];
  setMeasurePoints: React.Dispatch<React.SetStateAction<{ lat: number; lng: number }[]>>;
}

const ORIGINAL_LAYERS = new Set([
  "district-boundary",
  "block-boundary",
  "tehsil-boundary",
  "roads",
  "river-perennial(1965)",
  "river-perennial  (1965)",
  "river-non-perennial(1965)",
  "river-non-perennial  (1965)",
  "villages",
  "education-all-schools",
  "education-gov-girls-high-school",
  "education-gov-girls-inter-collages",
  "education-gov-high-schools",
  "education-gov-inter-collages",
  "education-higher-education",
  "education-junior-high-schools",
  "education-primary-schools",
  "health-additional-primary-health-centres",
  "health-allopathic-centres",
  "health-anm-centres",
  "health-base-hospitals",
  "health-civil-hospitals",
  "health-community-health-centres",
  "health-district-hospitals",
  "health-homopathic-centres",
  "health-primary-health-centres",
  "health-women-hospitals",
  "police-barriers",
  "police-chauki",
  "police-headquaters",
  "police-line",
  "police-outpost",
  "police-stations",
  "police-thana-headquaters",
  "village-under-police-jurisdiction",
  "polling_booth",
  "polling-booth",
  "assembly-constituency",
  "assembly_constituency",
  "election",
]);

export default function Sidebar({
  layers,
  toggleLayer,
  updateLayerOpacity,
  updateLayerColor,
  activeBaseMap,
  setBaseMap,
  baseMaps,
  totalFeatures,
  isCollapsed,
  setIsCollapsed,
  onZoomToLayer,
  toggleAllLayers,
  measureMode,
  setMeasureMode,
  measurePoints,
  setMeasurePoints,
}: SidebarProps) {
  const [isLayersCollapsed, setIsLayersCollapsed] = useState<boolean>(false);
  const [isBaseMapCollapsed, setIsBaseMapCollapsed] = useState<boolean>(true);
  const [isMeasureCollapsed, setIsMeasureCollapsed] = useState<boolean>(true);
  const [isAdminCollapsed, setIsAdminCollapsed] = useState<boolean>(false);
  const [isEducationCollapsed, setIsEducationCollapsed] = useState<boolean>(true);
  const [isHealthCollapsed, setIsHealthCollapsed] = useState<boolean>(true);
  const [isPoliceCollapsed, setIsPoliceCollapsed] = useState<boolean>(true);
  const [isRiverCollapsed, setIsRiverCollapsed] = useState<boolean>(true);
  const [isElectionCollapsed, setIsElectionCollapsed] = useState<boolean>(true);
  const [isOtherCollapsed, setIsOtherCollapsed] = useState<boolean>(false);
  const [failedPreviews, setFailedPreviews] = useState<Record<string, boolean>>({});

  const getBaseMapPreviewUrl = (map: BaseMap) => {
    if (map.thumbnail) return map.thumbnail;
    return map.url
      .replace("{s}", "a")
      .replace("{r}", "")
      .replace("{z}", "10")
      .replace("{x}", "738")
      .replace("{y}", "423");
  };

  const anyLayerActive = useMemo(() => layers.some((l) => l.visible), [layers]);

  const administrativeLayers = useMemo(
    () =>
      layers.filter((layer) => {
        const lower = layer.name.toLowerCase();
        if (!ORIGINAL_LAYERS.has(lower)) return false;
        const isPolice = lower.includes("police");
        const isHealth = lower.includes("health");
        const isRiver = lower.includes("river");
        const isEducation = lower.includes("education") || lower.includes("school") || lower.includes("collage");
        const isElection =
          lower.includes("election") ||
          lower.includes("polling") ||
          lower.includes("booth") ||
          lower.includes("constituency") ||
          lower.includes("assembly");
        if (isPolice || isHealth || isEducation || isRiver || isElection) return false;
        return (
          lower.includes("boundary") ||
          lower.includes("district") ||
          lower.includes("block") ||
          lower.includes("tehsil") ||
          lower.includes("tahsil") ||
          lower.includes("kotwali") ||
          lower.includes("thans")
        );
      }),
    [layers]
  );

  const educationLayers = useMemo(
    () =>
      layers.filter((layer) => {
        const lower = layer.name.toLowerCase();
        return lower.includes("education") || lower.includes("school") || lower.includes("collage");
      }),
    [layers]
  );

  const healthLayers = useMemo(
    () => layers.filter((layer) => layer.name.toLowerCase().includes("health")),
    [layers]
  );

  const policeLayers = useMemo(
    () => layers.filter((layer) => layer.name.toLowerCase().includes("police")),
    [layers]
  );

  const riverLayers = useMemo(
    () => layers.filter((layer) => layer.name.toLowerCase().includes("river")),
    [layers]
  );

  const electionLayers = useMemo(
    () =>
      layers.filter((layer) => {
        const lower = layer.name.toLowerCase();
        return (
          lower.includes("election") ||
          lower.includes("polling") ||
          lower.includes("booth") ||
          lower.includes("constituency") ||
          lower.includes("assembly")
        );
      }),
    [layers]
  );

  const otherLayers = useMemo(
    () =>
      layers.filter((layer) => {
        const lower = layer.name.toLowerCase();
        const isPolice = lower.includes("police");
        const isHealth = lower.includes("health");
        const isRiver = lower.includes("river");
        const isEducation = lower.includes("education") || lower.includes("school") || lower.includes("collage");
        const isElection =
          lower.includes("election") ||
          lower.includes("polling") ||
          lower.includes("booth") ||
          lower.includes("constituency") ||
          lower.includes("assembly");
        const isAdministrative =
          lower.includes("boundary") ||
          lower.includes("district") ||
          lower.includes("block") ||
          lower.includes("tehsil") ||
          lower.includes("tahsil") ||
          lower.includes("kotwali") ||
          lower.includes("thans");

        if (isPolice || isHealth || isRiver || isEducation || isAdministrative || isElection) return false;
        if (!ORIGINAL_LAYERS.has(lower)) return true;
        return true;
      }),
    [layers]
  );

  const renderLayerItem = (layer: LayerConfig) => (
    <div
      key={layer.id}
      className="py-0.5 pl-4 pr-1 border-l border-dotted border-[#808080] ml-2"
    >
      <div className="flex items-center justify-between gap-1 hover:bg-[var(--w2k-face-hover)] px-1 py-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => toggleLayer(layer.id)}
            disabled={layer.loading}
            className="p-0 bg-transparent border-0 cursor-pointer flex items-center justify-center shrink-0"
            title={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
          >
            {layer.loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0a246a]" />
            ) : layer.visible ? (
              <CheckSquare className="w-3.5 h-3.5 text-[#0a246a]" />
            ) : (
              <Square className="w-3.5 h-3.5 text-[#808080]" />
            )}
          </button>

          {/* Geometry Legend Swatch */}
          {layer.type === "point" && (
            <span
              className="w-2.5 h-2.5 inline-block border border-[#000000] shrink-0"
              style={{ backgroundColor: layer.color }}
            />
          )}
          {layer.type === "linestring" && (
            <span
              className="w-3.5 h-[3px] inline-block shrink-0"
              style={{ backgroundColor: layer.color }}
            />
          )}
          {layer.type === "polygon" && (
            <span
              className="w-3 h-3 inline-block border-2 bg-transparent shrink-0"
              style={{ borderColor: layer.color || "#000000" }}
            />
          )}
          {layer.type === "unknown" && (
            <span className="w-2.5 h-2.5 bg-[#808080] border border-[#000000] inline-block shrink-0" />
          )}

          <button
            type="button"
            onClick={() => toggleLayer(layer.id)}
            className={`text-[11px] truncate text-left bg-transparent border-0 p-0 cursor-pointer ${
              layer.visible ? "font-bold text-[var(--w2k-text)]" : "font-normal text-[var(--w2k-text-muted)]"
            }`}
            title={`${layer.name} (${layer.itemCount} items)`}
          >
            {layer.name}
          </button>
        </div>

        <button
          type="button"
          onClick={() => onZoomToLayer(layer.name)}
          className="w2k-toolbtn w-[18px] h-[18px] flex items-center justify-center shrink-0"
          title={`Zoom to ${layer.name}`}
        >
          <Compass className="w-3 h-3" />
        </button>
      </div>

      {/* Inline Win2k Style Sub-controls when layer is visible */}
      {layer.visible && (
        <div className="flex items-center gap-2 pl-5 pr-1 py-1">
          <input
            type="color"
            id={`color-${layer.id}`}
            value={layer.color}
            onChange={(e) => updateLayerColor(layer.id, e.target.value)}
            className="w-[18px] h-[16px] cursor-pointer p-0 bg-[var(--w2k-face)] border border-[#808080] shrink-0"
            title="Change layer color"
          />
          <Sliders className="w-3 h-3 text-[var(--w2k-text-muted)] shrink-0" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={layer.opacity}
            onChange={(e) => updateLayerOpacity(layer.id, parseFloat(e.target.value))}
            className="w2k-range flex-1 min-w-0"
            title="Adjust transparency"
          />
          <span className="text-[10px] w2k-num w-7 text-right text-[var(--w2k-text-muted)] shrink-0">
            {Math.round(layer.opacity * 100)}%
          </span>
        </div>
      )}
    </div>
  );

  const renderTreeGroup = (
    title: string,
    icon: React.ReactNode,
    groupLayers: LayerConfig[],
    collapsed: boolean,
    onToggle: () => void,
    emptyText: string
  ) => (
    <div className="select-none">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-1.5 px-1 py-1 text-left bg-transparent border-0 cursor-pointer hover:bg-[var(--w2k-sel-bg)] hover:text-[var(--w2k-sel-text)] group"
      >
        <span className="w2k-tree-box">{collapsed ? "+" : "−"}</span>
        <span className="shrink-0 flex items-center">{icon}</span>
        <span className="text-[11px] font-normal truncate flex-1">{title}</span>
        <span className="text-[10px] w2k-num opacity-75 shrink-0">({groupLayers.length})</span>
      </button>

      {!collapsed && (
        <div className="pb-1">
          {groupLayers.length === 0 ? (
            <div className="pl-7 py-1 text-[10px] text-[var(--w2k-text-muted)] italic">
              {emptyText}
            </div>
          ) : (
            groupLayers.map((layer) => renderLayerItem(layer))
          )}
        </div>
      )}
    </div>
  );

  // Haversine distance calculator (meters)
  const getHaversineDistance = (p1: { lat: number; lng: number }, p2: { lat: number; lng: number }) => {
    const R = 6371000;
    const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
    const dLng = ((p2.lng - p1.lng) * Math.PI) / 180;
    const lat1 = (p1.lat * Math.PI) / 180;
    const lat2 = (p2.lat * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const totalDistanceMeters = useMemo(() => {
    if (measurePoints.length < 2) return 0;
    let total = 0;
    for (let i = 0; i < measurePoints.length - 1; i++) {
      total += getHaversineDistance(measurePoints[i], measurePoints[i + 1]);
    }
    return total;
  }, [measurePoints]);

  const polygonAreaSqMeters = useMemo(() => {
    if (measurePoints.length < 3) return 0;
    let avgLat = 0;
    measurePoints.forEach((p) => (avgLat += p.lat));
    const refLat = ((avgLat / measurePoints.length) * Math.PI) / 180;
    const R = 6371000;
    const projected = measurePoints.map((p) => ({
      x: ((p.lng * Math.PI) / 180) * R * Math.cos(refLat),
      y: ((p.lat * Math.PI) / 180) * R,
    }));
    let area = 0;
    const n = projected.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      area += projected[i].x * projected[j].y;
      area -= projected[j].x * projected[i].y;
    }
    return Math.abs(area) / 2;
  }, [measurePoints]);

  const formatDistance = (meters: number) => {
    if (meters < 1000) return `${meters.toFixed(1)} m`;
    return `${(meters / 1000).toFixed(2)} km`;
  };

  const formatArea = (sqMeters: number) => {
    if (sqMeters < 100000) return `${sqMeters.toFixed(1)} m²`;
    const hectares = sqMeters / 10000;
    const sqKm = sqMeters / 1000000;
    return `${sqKm.toFixed(3)} km² (${hectares.toFixed(1)} Ha)`;
  };

  if (isCollapsed) {
    return (
      <aside className="w-[26px] bg-[var(--w2k-face)] border-r border-[var(--w2k-shadow)] flex flex-col items-center py-1 shrink-0 select-none">
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          title="Open Layer Tree"
          className="w2k-btn w-[20px] h-[20px] flex items-center justify-center mb-3"
        >
          <PanelLeftOpen className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          className="bg-transparent border-0 p-0 cursor-pointer text-[11px] font-bold text-[var(--w2k-text)] tracking-wide"
          style={{ writingMode: "vertical-rl" }}
          title="Open Layer Tree"
        >
          Layers &amp; Basemaps
        </button>
      </aside>
    );
  }

  return (
    <aside className="w-[268px] bg-[var(--w2k-face)] border-r border-[var(--w2k-shadow)] flex flex-col h-full shrink-0 select-none">
      {/* Classic MMC "Tree" header bar */}
      <div className="w2k-panel h-[22px] px-1.5 flex items-center justify-between shrink-0">
        <span className="text-[11px] font-normal flex items-center gap-1.5">
          <span>Tree</span>
          <span className="text-[10px] text-[var(--w2k-text-muted)] w2k-num">
            · {layers.length} layers
          </span>
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => toggleAllLayers(!anyLayerActive)}
            title={anyLayerActive ? "Hide All Layers" : "Show All Layers"}
            disabled={layers.some((l) => l.loading)}
            className="w2k-winbtn"
          >
            {layers.some((l) => l.loading) ? (
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
            ) : anyLayerActive ? (
              <CheckSquare className="w-2.5 h-2.5" />
            ) : (
              <Square className="w-2.5 h-2.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            title="Close Tree Pane"
            className="w2k-winbtn text-[10px] font-bold"
          >
            ×
          </button>
        </div>
      </div>

      {/* Main Sunken Tree Content Area (like Computer Management) */}
      <div className="flex-1 min-h-0 p-[2px] flex flex-col">
        <div className="w2k-sunken flex-1 min-h-0 overflow-y-auto p-1.5 space-y-2">
          {/* Root Node: Almora Spatial Console */}
          <div>
            <button
              type="button"
              onClick={() => setIsLayersCollapsed(!isLayersCollapsed)}
              className="w-full flex items-center gap-1.5 px-1 py-1 text-left bg-transparent border-0 cursor-pointer hover:bg-[var(--w2k-sel-bg)] hover:text-[var(--w2k-sel-text)]"
            >
              <span className="w2k-tree-box">{isLayersCollapsed ? "+" : "−"}</span>
              {isLayersCollapsed ? (
                <Folder className="w-3.5 h-3.5 text-[#c8a600] shrink-0" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5 text-[#c8a600] shrink-0" />
              )}
              <span className="text-[11px] font-bold truncate flex-1">
                Almora GIS Layers (Local)
              </span>
              <span className="text-[10px] w2k-num opacity-75 shrink-0">{totalFeatures}</span>
            </button>

            {!isLayersCollapsed && (
              <div className="pl-2 ml-1.5 border-l border-dotted border-[#808080] space-y-0.5 mt-0.5">
                {renderTreeGroup(
                  "Administrative",
                  <Layers className="w-3.5 h-3.5 text-[#0a246a]" />,
                  administrativeLayers,
                  isAdminCollapsed,
                  () => setIsAdminCollapsed(!isAdminCollapsed),
                  "No administrative layers."
                )}
                {renderTreeGroup(
                  "Education",
                  <GraduationCap className="w-3.5 h-3.5 text-[#0055aa]" />,
                  educationLayers,
                  isEducationCollapsed,
                  () => setIsEducationCollapsed(!isEducationCollapsed),
                  "No education layers."
                )}
                {renderTreeGroup(
                  "Health",
                  <Heart className="w-3.5 h-3.5 text-[#b00020]" />,
                  healthLayers,
                  isHealthCollapsed,
                  () => setIsHealthCollapsed(!isHealthCollapsed),
                  "No health layers."
                )}
                {renderTreeGroup(
                  "Police",
                  <Shield className="w-3.5 h-3.5 text-[#003366]" />,
                  policeLayers,
                  isPoliceCollapsed,
                  () => setIsPoliceCollapsed(!isPoliceCollapsed),
                  "No police layers."
                )}
                {renderTreeGroup(
                  "Rivers",
                  <Waves className="w-3.5 h-3.5 text-[#006699]" />,
                  riverLayers,
                  isRiverCollapsed,
                  () => setIsRiverCollapsed(!isRiverCollapsed),
                  "No river layers."
                )}
                {renderTreeGroup(
                  "Election",
                  <Vote className="w-3.5 h-3.5 text-[#996600]" />,
                  electionLayers,
                  isElectionCollapsed,
                  () => setIsElectionCollapsed(!isElectionCollapsed),
                  "No election layers."
                )}
                {otherLayers.length > 0 &&
                  renderTreeGroup(
                    "Other Layers",
                    <Sliders className="w-3.5 h-3.5 text-[#404040]" />,
                    otherLayers,
                    isOtherCollapsed,
                    () => setIsOtherCollapsed(!isOtherCollapsed),
                    "No other layers."
                  )}

                {layers.length === 0 && (
                  <div className="p-2 text-[11px] text-[var(--w2k-text-muted)]">
                    No layers loaded.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="w2k-divider-h" />

          {/* Base Map Gallery Node */}
          <div>
            <button
              type="button"
              onClick={() => setIsBaseMapCollapsed(!isBaseMapCollapsed)}
              className="w-full flex items-center gap-1.5 px-1 py-1 text-left bg-transparent border-0 cursor-pointer hover:bg-[var(--w2k-sel-bg)] hover:text-[var(--w2k-sel-text)]"
            >
              <span className="w2k-tree-box">{isBaseMapCollapsed ? "+" : "−"}</span>
              <Globe className="w-3.5 h-3.5 text-[#006400] shrink-0" />
              <span className="text-[11px] font-bold truncate flex-1">Base Map Gallery</span>
            </button>

            {!isBaseMapCollapsed && (
              <div className="grid grid-cols-2 gap-1.5 p-1.5">
                {baseMaps.map((map) => {
                  const isSelected = activeBaseMap === map.id;
                  const previewUrl = getBaseMapPreviewUrl(map);
                  const hasFailed = Boolean(failedPreviews[map.id]);

                  return (
                    <button
                      key={map.id}
                      type="button"
                      onClick={() => setBaseMap(map.id)}
                      title={map.desc || map.name}
                      className={`p-1 text-left flex flex-col gap-1 cursor-pointer ${
                        isSelected ? "w2k-btn w2k-btn-pressed" : "w2k-btn"
                      }`}
                    >
                      <div className="w2k-sunken h-[52px] w-full relative overflow-hidden flex items-center justify-center">
                        {/* Fallback background visible before load or on error */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          {map.id === "osm" && (
                            <div className="absolute inset-0 bg-[#e6f0e6] grid grid-cols-3 grid-rows-2">
                              <div className="border-r border-b border-[#b5ceb5]" />
                              <div className="border-r border-b border-[#b5ceb5] bg-[#d0e2f2]" />
                              <div className="border-b border-[#b5ceb5]" />
                              <div className="border-r border-[#b5ceb5]" />
                              <div className="border-r border-[#b5ceb5] bg-[#f4f1df]" />
                              <div />
                            </div>
                          )}
                          {map.id === "light" && <div className="absolute inset-0 bg-[#f0f0f0]" />}
                          {map.id === "dark" && <div className="absolute inset-0 bg-[#20242c]" />}
                          {map.id === "satellite" && <div className="absolute inset-0 bg-[#1f3b2c]" />}
                          {map.id === "terrain" && <div className="absolute inset-0 bg-[#dfd7c2]" />}
                          {map.id === "bhuvan" && (
                            <div className="absolute inset-0 flex flex-col">
                              <div className="flex-1 bg-[#ff9933]" />
                              <div className="flex-1 bg-white" />
                              <div className="flex-1 bg-[#138808]" />
                            </div>
                          )}
                        </div>

                        {!hasFailed && (
                          <img
                            src={previewUrl}
                            alt={`${map.name} preview`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedPreviews((prev) => ({ ...prev, [map.id]: true }))
                            }
                            className="relative z-[1] w-full h-full object-cover block"
                          />
                        )}

                        {isSelected && (
                          <span
                            className="absolute top-0.5 right-0.5 z-[2] bg-[#0a246a] text-white p-0.5 border border-white"
                            aria-label="Active basemap"
                          >
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </div>

                      <div
                        className={`text-[10px] px-1 py-0.5 truncate leading-tight ${
                          isSelected
                            ? "bg-[var(--w2k-sel-bg)] text-[var(--w2k-sel-text)] font-bold"
                            : "text-[var(--w2k-text)] font-normal"
                        }`}
                      >
                        {map.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="w2k-divider-h" />

          {/* Spatial Measurements Node */}
          <div>
            <button
              type="button"
              onClick={() => setIsMeasureCollapsed(!isMeasureCollapsed)}
              className="w-full flex items-center gap-1.5 px-1 py-1 text-left bg-transparent border-0 cursor-pointer hover:bg-[var(--w2k-sel-bg)] hover:text-[var(--w2k-sel-text)]"
            >
              <span className="w2k-tree-box">{isMeasureCollapsed ? "+" : "−"}</span>
              <Ruler className="w-3.5 h-3.5 text-[#800000] shrink-0" />
              <span className="text-[11px] font-bold truncate flex-1">Spatial Measurements</span>
            </button>

            {!isMeasureCollapsed && (
              <div className="p-1.5 space-y-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = measureMode === "distance" ? "none" : "distance";
                      setMeasureMode(next);
                      setMeasurePoints([]);
                    }}
                    className={`flex-1 py-1.5 px-2 inline-flex items-center justify-center gap-1 ${
                      measureMode === "distance" ? "w2k-btn w2k-btn-pressed font-bold" : "w2k-btn"
                    }`}
                  >
                    <Ruler className="w-3 h-3" />
                    <span>Distance</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = measureMode === "area" ? "none" : "area";
                      setMeasureMode(next);
                      setMeasurePoints([]);
                    }}
                    className={`flex-1 py-1.5 px-2 inline-flex items-center justify-center gap-1 ${
                      measureMode === "area" ? "w2k-btn w2k-btn-pressed font-bold" : "w2k-btn"
                    }`}
                  >
                    <span className="text-[11px] leading-none">⬡</span>
                    <span>Area</span>
                  </button>
                </div>

                {measureMode === "none" ? (
                  <div className="w2k-tooltip p-2 text-[10px]">
                    Select Distance or Area above, then click on the map to plot points.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="w2k-sunken-gray p-2 space-y-1">
                      <div className="text-[10px] text-[var(--w2k-text-muted)]">
                        {measureMode === "distance" ? "Total Distance:" : "Enclosed Area:"}
                      </div>
                      <div className="text-[13px] font-bold w2k-num text-[#0a246a] dark:text-[#7cb4ff]">
                        {measureMode === "distance"
                          ? formatDistance(totalDistanceMeters)
                          : measurePoints.length >= 3
                            ? formatArea(polygonAreaSqMeters)
                            : "Plot ≥ 3 points"}
                      </div>
                      <div className="text-[10px] text-[var(--w2k-text-muted)]">
                        Points plotted: <strong className="w2k-num">{measurePoints.length}</strong>
                      </div>
                    </div>

                    {measurePoints.length > 0 && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setMeasurePoints((prev) => prev.slice(0, -1))}
                          className="w2k-btn flex-1 py-1 px-2 inline-flex items-center justify-center gap-1"
                        >
                          <Undo className="w-3 h-3" />
                          <span>Undo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMeasurePoints([])}
                          className="w2k-btn flex-1 py-1 px-2 inline-flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3 text-[#800000]" />
                          <span>Clear</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Sunken Metadata Strip */}
      <div className="h-[22px] px-1 py-[2px] bg-[var(--w2k-face)] flex items-center gap-1 text-[10px] shrink-0">
        <div className="w2k-sunken-gray h-full px-1.5 flex items-center flex-1 w2k-num">
          State: <strong>05 (UK)</strong>
        </div>
        <div className="w2k-sunken-gray h-full px-1.5 flex items-center flex-1 w2k-num">
          District: <strong>064 (Almora)</strong>
        </div>
      </div>
    </aside>
  );
}
