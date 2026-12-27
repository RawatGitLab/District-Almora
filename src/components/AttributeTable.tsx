import { useState, useMemo, useEffect } from "react";
import { GisFeature, LayerConfig } from "../types";
import {
  Search,
  MapPin,
  AlertTriangle,
  Database,
  RefreshCw,
  PanelRightOpen,
  Table,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface AttributeTableProps {
  theme?: "light" | "dark";
  features: GisFeature[];
  layers: LayerConfig[];
  selectedFeature: GisFeature | null;
  onFeatureSelect: (feature: GisFeature | null) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  onRefresh?: () => void;
  activeLayerId?: string | null;
  onActiveLayerChange?: (layerId: string) => void;
}

const normalizeLayerString = (str: string) =>
  str.toLowerCase().replace(/[-_\s]+/g, " ").trim();

export const isFeatureInLayer = (feature: GisFeature, layer: LayerConfig): boolean => {
  if (!feature.properties) return false;
  const rawLayer = feature.properties.layer ?? feature.properties.Layer ?? feature.properties.LAYER;
  if (!rawLayer) return false;

  const rawStr = String(rawLayer);
  if (rawStr === layer.name || rawStr === layer.id) return true;

  const normRaw = normalizeLayerString(rawStr);
  const normName = normalizeLayerString(layer.name);
  const normId = normalizeLayerString(layer.id);

  if (normRaw === normName || normRaw === normId) return true;

  if (normName.includes("district") && normRaw.includes("district")) return true;
  if (normName.includes("block") && normRaw.includes("block")) return true;
  if (normName.includes("tehsil") && normRaw.includes("tehsil")) return true;
  if (normName.includes("booth") && normRaw.includes("booth")) return true;
  if (normName.includes("assembly") && normRaw.includes("assembly")) return true;
  if (normName.includes("school") && normRaw.includes("school")) return true;
  if (normName.includes("hospital") && normRaw.includes("hospital")) return true;
  if (normName.includes("police") && normRaw.includes("police")) return true;
  if (normName.includes("river") && normRaw.includes("river")) return true;

  return false;
};

export default function AttributeTable({
  features,
  layers,
  selectedFeature,
  onFeatureSelect,
  isCollapsed,
  setIsCollapsed,
  onRefresh,
  activeLayerId,
  onActiveLayerChange,
}: AttributeTableProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isStatusCollapsed, setIsStatusCollapsed] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [internalActiveLayerId, setInternalActiveLayerId] = useState<string>("");

  const activeLayers = useMemo(() => layers.filter((layer) => layer.visible), [layers]);

  useEffect(() => {
    if (activeLayerId) setInternalActiveLayerId(activeLayerId);
  }, [activeLayerId]);

  const currentLayer = useMemo(() => {
    if (activeLayers.length === 0) return null;
    const targetId = activeLayerId || internalActiveLayerId;
    if (targetId) {
      const found = activeLayers.find((l) => l.id === targetId || l.name === targetId);
      if (found) return found;
    }
    return activeLayers[activeLayers.length - 1] || activeLayers[0];
  }, [activeLayers, activeLayerId, internalActiveLayerId]);

  useEffect(() => {
    if (currentLayer && currentLayer.id !== internalActiveLayerId) {
      setInternalActiveLayerId(currentLayer.id);
    }
  }, [currentLayer, internalActiveLayerId]);

  const handleSelectLayerTab = (layerId: string) => {
    setInternalActiveLayerId(layerId);
    onActiveLayerChange?.(layerId);
  };

  const layerFeatures = useMemo(() => {
    if (!currentLayer) return [];
    return features.filter((f) => isFeatureInLayer(f, currentLayer));
  }, [features, currentLayer]);

  const columnKeys = useMemo(() => {
    if (layerFeatures.length === 0) return [];
    const keysSet = new Set<string>();
    const priorityKeys = [
      "name", "Name", "village_name", "Village_Name", "VILL_NAME", "Block_Name", "Tehsil_Nam",
      "no_hh", "No_HH", "households", "TOT_P", "tot_p", "population", "Population",
      "area_sq_km", "Area_Sq_Km", "area", "type", "Type", "Status", "status",
    ];

    layerFeatures.forEach((feat) => {
      if (feat.properties) {
        Object.keys(feat.properties).forEach((k) => {
          if (k !== "layer" && k !== "id" && k !== "fid" && k !== "color" && k !== "opacity") {
            keysSet.add(k);
          }
        });
      }
    });

    const allKeys = Array.from(keysSet);
    return allKeys.sort((a, b) => {
      const aIndex = priorityKeys.indexOf(a);
      const bIndex = priorityKeys.indexOf(b);
      if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [layerFeatures]);

  const filteredFeatures = useMemo(() => {
    if (!searchTerm.trim()) return layerFeatures;
    const lower = searchTerm.toLowerCase();
    return layerFeatures.filter((feat) => {
      if (!feat.properties) return false;
      return Object.values(feat.properties).some((val) => {
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(lower);
      });
    });
  }, [layerFeatures, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [currentLayer?.id, searchTerm]);

  const paginatedFeatures = useMemo(() => {
    const startIndex = (currentPage - 1) * 50;
    return filteredFeatures.slice(startIndex, startIndex + 50);
  }, [filteredFeatures, currentPage]);

  const layerStats = useMemo(() => {
    if (filteredFeatures.length === 0) return null;
    let totalHH = 0;
    let totalPopulation = 0;
    let hasHH = false;
    let hasPop = false;

    filteredFeatures.forEach((feat) => {
      const hhVal = feat.properties.No_HH ?? feat.properties.no_hh ?? feat.properties.households;
      if (hhVal !== undefined && hhVal !== null) {
        totalHH += Number(hhVal);
        hasHH = true;
      }
      const popVal =
        feat.properties.TOT_P ?? feat.properties.tot_p ?? feat.properties.pop ?? feat.properties.population ?? feat.properties.Population;
      if (popVal !== undefined && popVal !== null) {
        totalPopulation += Number(popVal);
        hasPop = true;
      }
    });

    return {
      totalHH: hasHH ? Math.round(totalHH) : null,
      totalPopulation: hasPop ? Math.round(totalPopulation) : null,
    };
  }, [filteredFeatures]);

  if (isCollapsed) {
    return (
      <aside className="w-[26px] bg-[var(--w2k-face)] border-l border-[var(--w2k-highlight)] flex flex-col items-center py-1 shrink-0 select-none">
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          title="Open Attribute Table"
          className="w2k-btn w-[20px] h-[20px] flex items-center justify-center mb-3"
        >
          <PanelRightOpen className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          className="bg-transparent border-0 p-0 cursor-pointer text-[11px] font-bold text-[var(--w2k-text)] tracking-wide"
          style={{ writingMode: "vertical-rl" }}
          title="Open Attribute Table"
        >
          Attribute Table
        </button>
      </aside>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filteredFeatures.length / 50));

  return (
    <aside className="w-[420px] max-w-[46vw] bg-[var(--w2k-face)] border-l border-[var(--w2k-highlight)] flex flex-col h-full shrink-0 select-none">
      {/* Classic Details Pane Header */}
      <div className="w2k-panel h-[22px] px-1.5 flex items-center justify-between shrink-0">
        <span className="text-[11px] flex items-center gap-1.5 truncate">
          <Table className="w-3 h-3 shrink-0" />
          <span className="truncate">
            Details{currentLayer ? ` — ${currentLayer.name}` : ""}
          </span>
        </span>
        <button
          type="button"
          onClick={() => setIsCollapsed(true)}
          title="Close Attribute Table"
          className="w2k-winbtn text-[10px] font-bold shrink-0"
        >
          ×
        </button>
      </div>

      {/* Filter & Summary Bar */}
      <div className="p-1.5 space-y-1.5 bg-[var(--w2k-face)] border-b border-[var(--w2k-shadow)] shrink-0">
        {currentLayer && (
          <div className="relative flex items-center gap-1">
            <label htmlFor="attr-filter" className="text-[11px] shrink-0 text-[var(--w2k-text-muted)]">
              Filter:
            </label>
            <div className="relative flex-1 min-w-0">
              <Search className="w-3 h-3 text-[var(--w2k-shadow)] absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="attr-filter"
                type="text"
                placeholder={`Filter rows in ${currentLayer.name}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w2k-input w-full h-[21px] pl-6 pr-2"
              />
            </div>
          </div>
        )}

        {/* Numeric Aggregates */}
        {layerStats && (layerStats.totalHH !== null || layerStats.totalPopulation !== null) && (
          <div className="flex items-center gap-2 text-[10px] w2k-num">
            {layerStats.totalHH !== null && (
              <div className="w2k-sunken-gray px-2 py-0.5 flex-1 truncate">
                Households: <strong>{layerStats.totalHH.toLocaleString()}</strong>
              </div>
            )}
            {layerStats.totalPopulation !== null && (
              <div className="w2k-sunken-gray px-2 py-0.5 flex-1 truncate">
                Population: <strong>{layerStats.totalPopulation.toLocaleString()}</strong>
              </div>
            )}
          </div>
        )}

        {/* Classic Windows 2000 Sheet Tabs */}
        {activeLayers.length > 0 && (
          <div className="flex gap-[2px] overflow-x-auto pb-[1px] pt-0.5">
            {activeLayers.map((layer) => {
              const isActive = layer.id === currentLayer?.id;
              const count = features.filter((f) => isFeatureInLayer(f, layer)).length;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => handleSelectLayerTab(layer.id)}
                  className={`px-2 py-0.5 text-[11px] whitespace-nowrap shrink-0 cursor-pointer border-t border-l border-r ${
                    isActive
                      ? "bg-[var(--w2k-window-bg)] text-[var(--w2k-text)] font-bold border-t-[var(--w2k-highlight)] border-l-[var(--w2k-highlight)] border-r-[var(--w2k-shadow-dark)]"
                      : "bg-[var(--w2k-face)] text-[var(--w2k-text-muted)] border-t-[var(--w2k-highlight)] border-l-[var(--w2k-highlight)] border-r-[var(--w2k-shadow)] hover:text-[var(--w2k-text)]"
                  }`}
                >
                  {layer.name} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Sunken Details List View Table */}
      <div className="flex-1 min-h-0 p-[2px] flex flex-col">
        <div className="w2k-sunken flex-1 min-h-0 overflow-auto relative">
          {!currentLayer ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-[var(--w2k-text-muted)]">
              <AlertTriangle className="w-6 h-6 text-[#cc6600] mb-2" />
              <div className="text-[11px] font-bold text-[var(--w2k-text)]">
                No GIS layers are currently active.
              </div>
              <div className="text-[11px] mt-1">
                Check a layer box in the left Tree pane to view attributes.
              </div>
            </div>
          ) : currentLayer.loading ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center">
              <RefreshCw className="w-5 h-5 animate-spin text-[#0a246a] mb-2" />
              <div className="text-[11px] font-bold">Loading {currentLayer.name}...</div>
            </div>
          ) : filteredFeatures.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-[var(--w2k-text-muted)]">
              <div className="text-[11px] font-bold text-[var(--w2k-text)]">No matching rows.</div>
              <div className="text-[11px] mt-1">
                {searchTerm.trim()
                  ? `No records matched "${searchTerm}".`
                  : `No feature records available for ${currentLayer.name}.`}
              </div>
            </div>
          ) : (
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="sticky top-0 z-10 select-none">
                  <th className="w2k-panel px-2 py-1 text-center w-9 font-normal whitespace-nowrap">#</th>
                  <th className="w2k-panel px-2 py-1 text-left w-16 font-normal whitespace-nowrap">Locate</th>
                  {columnKeys.map((key) => (
                    <th key={key} className="w2k-panel px-2 py-1 text-left font-normal whitespace-nowrap">
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedFeatures.map((feat, itemIndex) => {
                  const index = (currentPage - 1) * 50 + itemIndex;
                  const isSelected = selectedFeature?.id === feat.id;

                  return (
                    <tr
                      key={feat.id}
                      onClick={() => onFeatureSelect(feat)}
                      className={`cursor-pointer border-b border-[var(--w2k-grid-line)] ${
                        isSelected
                          ? "w2k-selected"
                          : "hover:bg-[var(--w2k-face-hover)] text-[var(--w2k-text)]"
                      }`}
                    >
                      <td className="px-2 py-1 text-center border-r border-[var(--w2k-grid-line)] w2k-num">
                        {index + 1}
                      </td>
                      <td className="px-1.5 py-0.5 border-r border-[var(--w2k-grid-line)]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFeatureSelect(feat);
                          }}
                          className="w2k-btn px-1.5 py-0.5 text-[10px] inline-flex items-center gap-0.5 w-full justify-center"
                          title="Zoom to feature"
                        >
                          <MapPin className="w-2.5 h-2.5" />
                          <span>Go</span>
                        </button>
                      </td>
                      {columnKeys.map((k) => {
                        const val = feat.properties[k];
                        return (
                          <td
                            key={k}
                            className="px-2 py-1 border-r border-[var(--w2k-grid-line)] whitespace-nowrap max-w-[160px] truncate w2k-num"
                            title={String(val ?? "")}
                          >
                            {val !== undefined && val !== null ? (
                              typeof val === "number" ? (
                                Number.isInteger(val) ? val : val.toFixed(4)
                              ) : (
                                String(val)
                              )
                            ) : (
                              "-"
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Pagination & Record Count Bar */}
      {currentLayer && (
        <div className="h-[24px] px-1 py-[2px] bg-[var(--w2k-face)] flex items-center gap-1 text-[10px] shrink-0">
          <div className="w2k-sunken-gray h-full px-2 flex items-center gap-2 flex-1 w2k-num truncate">
            <span>
              Rows: <strong>{filteredFeatures.length}</strong> / {layerFeatures.length}
            </span>
            {selectedFeature && isFeatureInLayer(selectedFeature, currentLayer) && (
              <span>· 1 selected</span>
            )}
          </div>
          {filteredFeatures.length > 50 && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="w2k-btn h-[20px] px-1.5"
              >
                Prev
              </button>
              <span className="w2k-num px-1">
                {currentPage}/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage >= totalPages}
                className="w2k-btn h-[20px] px-1.5"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Data Source Panel */}
      <div className="bg-[var(--w2k-face)] border-t border-[var(--w2k-highlight)] shrink-0">
        <button
          type="button"
          onClick={() => setIsStatusCollapsed(!isStatusCollapsed)}
          className="w-full h-[22px] px-2 flex items-center justify-between bg-transparent border-0 cursor-pointer text-[11px] hover:bg-[var(--w2k-face-hover)]"
        >
          <span className="flex items-center gap-1.5">
            <Database className="w-3 h-3 text-[#006400]" />
            <span>Spatial Data Source</span>
          </span>
          {isStatusCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>

        {!isStatusCollapsed && (
          <div className="p-2 pt-0 space-y-1.5 text-[10px]">
            <div className="grid grid-cols-2 gap-1 w2k-num">
              <div className="w2k-sunken-gray px-2 py-1">
                Layers: <strong>{layers.length}</strong>
              </div>
              <div className="w2k-sunken-gray px-2 py-1">
                Loaded: <strong>{features.length}</strong>
              </div>
            </div>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="w2k-btn w-full py-1 px-2 inline-flex items-center justify-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh Spatial Database</span>
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
