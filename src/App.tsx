import React, { useEffect, useState, useMemo, useRef } from "react";
import { GisFeature, LayerConfig, BaseMap } from "./types";
import Sidebar from "./components/Sidebar";
import MapComponent from "./components/MapComponent";
import AttributeTable from "./components/AttributeTable";
import Login from "./components/Login";
import ThemeToggle from "./components/ThemeToggle";
import {
  Database,
  Layers,
  Compass,
  Loader2,
  AlertTriangle,
  RefreshCw,
  LogOut,
  Table,
  Ruler,
  Info,
  Volume2,
  Globe,
  Monitor,
  FolderOpen,
  Search,
} from "lucide-react";

type OpenMenu = "file" | "view" | "layers" | "tools" | "help" | null;

function WindowsFlagIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <rect x="1" y="2" width="6" height="5" fill="#e53935" stroke="#000" strokeWidth="0.6" />
      <rect x="8" y="2" width="6" height="5" fill="#43a047" stroke="#000" strokeWidth="0.6" />
      <rect x="1" y="8" width="6" height="5" fill="#1e88e5" stroke="#000" strokeWidth="0.6" />
      <rect x="8" y="8" width="6" height="5" fill="#fdd835" stroke="#000" strokeWidth="0.6" />
    </svg>
  );
}

function formatClock(date: Date) {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function App() {
  const [features, setFeatures] = useState<GisFeature[]>([]);
  const [layers, setLayers] = useState<LayerConfig[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Theme State ("light" = classic Windows 2000, "dark" = high-contrast dark slate)
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("gis_portal_theme") as "light" | "dark") || "light";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("gis_portal_theme", nextTheme);
  };

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem("gis_portal_token") === "almorageoportal-authenticated-token";
  });

  const handleLogout = () => {
    localStorage.removeItem("gis_portal_token");
    setIsAuthenticated(false);
    setStartMenuOpen(false);
    setOpenMenu(null);
  };

  // Desktop & Window chrome state
  const [isMaximized, setIsMaximized] = useState<boolean>(true);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [startMenuOpen, setStartMenuOpen] = useState<boolean>(false);
  const [showAbout, setShowAbout] = useState<boolean>(false);
  const [clockText, setClockText] = useState<string>(() => formatClock(new Date()));
  const chromeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => setClockText(formatClock(new Date())), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (chromeRef.current && !chromeRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
      const target = e.target as HTMLElement;
      if (!target.closest("[data-w2k-start]")) {
        setStartMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutsideClick);
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Map & Interaction state
  const [activeBaseMap, setActiveBaseMap] = useState<string>("osm");
  const [selectedFeature, setSelectedFeature] = useState<GisFeature | null>(null);
  const [hoveredFeature, setHoveredFeature] = useState<GisFeature | null>(null);
  const [isTableCollapsed, setIsTableCollapsed] = useState<boolean>(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [zoomToLayerName, setZoomToLayerName] = useState<string | null>(null);

  // Dynamic Measurement state (Distance & Area)
  const [measureMode, setMeasureMode] = useState<"none" | "distance" | "area">("none");
  const [measurePoints, setMeasurePoints] = useState<{ lat: number; lng: number }[]>([]);

  const baseMaps: BaseMap[] = useMemo(
    () => [
      {
        id: "osm",
        name: "OpenStreetMap",
        url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        thumbnail: "",
        desc: "Standard road map style",
      },
      {
        id: "light",
        name: "CartoDB Light",
        url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        thumbnail: "",
        desc: "Minimalist grayscale background",
      },
      {
        id: "dark",
        name: "CartoDB Dark",
        url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        thumbnail: "",
        desc: "High-contrast dark canvas",
      },
      {
        id: "satellite",
        name: "Esri Satellite",
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        attribution: "Tiles &copy; Esri",
        thumbnail: "",
        desc: "Global high-res satellite photos",
      },
      {
        id: "terrain",
        name: "Esri Terrain",
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
        attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, USGS, NPS",
        thumbnail: "",
        desc: "Topographic outline contouring",
      },
      {
        id: "bhuvan",
        name: "ISRO Bhuvan",
        url: "/api/bhuvan-tiles/{z}/{x}/{y}",
        attribution: "Tiles &copy; ISRO Bhuvan &mdash; NRSC, Government of India",
        thumbnail: "",
        desc: "Indian National Geospatial Platform",
      },
    ],
    []
  );

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const layersRes = await fetch("/api/layers");
      if (!layersRes.ok) {
        throw new Error(`Failed to load layers metadata from server: ${layersRes.status}`);
      }
      const layersData = await layersRes.json();
      if (!layersData.success) {
        throw new Error(layersData.error || "Unknown error loading layers metadata");
      }

      const loadedLayers: LayerConfig[] = layersData.layers || [];
      setLayers(loadedLayers);

      const defaultVisible = loadedLayers.filter((l) => l.visible);
      const featuresList: GisFeature[] = [];

      await Promise.all(
        defaultVisible.map(async (layer) => {
          try {
            const featRes = await fetch(`/api/features?layer=${encodeURIComponent(layer.name)}`);
            if (featRes.ok) {
              const featData = await featRes.json();
              if (featData.success && Array.isArray(featData.features)) {
                featuresList.push(...featData.features);
              }
            }
          } catch (e) {
            console.error(`Error pre-loading default layer features for ${layer.name}:`, e);
          }
        })
      );

      setFeatures(featuresList);
      setLoading(false);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred while fetching GIS data.");
      setLoading(false);
    }
  };

  const fetchFeatures = async () => {
    fetchInitialData();
  };

  const loadLayerFeatures = async (layerName: string) => {
    try {
      const featRes = await fetch(`/api/features?layer=${encodeURIComponent(layerName)}`);
      if (!featRes.ok) throw new Error(`Status ${featRes.status}`);
      const featData = await featRes.json();
      if (featData.success && Array.isArray(featData.features)) {
        return featData.features;
      }
      return [];
    } catch (err) {
      console.error(`Failed to load layer features for ${layerName}:`, err);
      return [];
    }
  };

  const toggleLayer = async (id: string) => {
    const targetLayer = layers.find((l) => l.id === id);
    if (!targetLayer) return;

    const turningOn = !targetLayer.visible;

    if (turningOn && !targetLayer.loaded) {
      setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, loading: true } : l)));
      const newFeatures = await loadLayerFeatures(targetLayer.name);

      setFeatures((prev) => {
        const filtered = prev.filter(
          (f) => f.properties.layer !== targetLayer.name && f.properties.Layer !== targetLayer.name
        );
        return [...filtered, ...newFeatures];
      });

      setLayers((prev) =>
        prev.map((l) => (l.id === id ? { ...l, loaded: true, loading: false, visible: true } : l))
      );
    } else {
      if (!turningOn && selectedFeature) {
        const featLayerName =
          selectedFeature.properties.layer ||
          selectedFeature.properties.Layer ||
          selectedFeature.properties.LAYER;
        if (featLayerName === targetLayer.name) {
          setSelectedFeature(null);
        }
      }
      setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));
    }
  };

  const updateLayerOpacity = (id: string, opacity: number) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, opacity } : l)));
  };

  const updateLayerColor = (id: string, color: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, color, fillColor: color } : l))
    );
  };

  const handleResetToExtent = () => {
    setSelectedFeature(null);
    setHoveredFeature(null);
    setMeasureMode("none");
    setMeasurePoints([]);
    setZoomToLayerName("District-Boundary");
  };

  const toggleAllLayers = async (visible: boolean) => {
    if (visible) {
      const unloaded = layers.filter((l) => !l.loaded);
      if (unloaded.length > 0) {
        setLayers((prev) =>
          prev.map((l) => (!l.loaded ? { ...l, loading: true, visible: true } : { ...l, visible: true }))
        );
        try {
          const newFeaturesList: GisFeature[] = [];
          await Promise.all(
            unloaded.map(async (layer) => {
              try {
                const feats = await loadLayerFeatures(layer.name);
                newFeaturesList.push(...feats);
                setLayers((prev) =>
                  prev.map((l) =>
                    l.id === layer.id ? { ...l, loaded: true, loading: false, visible: true } : l
                  )
                );
              } catch (err) {
                console.error(`Error loading layer ${layer.name}:`, err);
                setLayers((prev) =>
                  prev.map((l) =>
                    l.id === layer.id ? { ...l, loading: false, visible: false } : l
                  )
                );
              }
            })
          );
          if (newFeaturesList.length > 0) {
            setFeatures((prev) => {
              const existingLayerNames = new Set(
                newFeaturesList.map((f) => (f.properties.layer || f.properties.Layer || "").toLowerCase())
              );
              const filtered = prev.filter(
                (f) => !existingLayerNames.has((f.properties.layer || f.properties.Layer || "").toLowerCase())
              );
              return [...filtered, ...newFeaturesList];
            });
          }
        } catch (err) {
          console.error("Error batch loading layers:", err);
        }
      } else {
        setLayers((prev) => prev.map((l) => ({ ...l, visible: true })));
      }
    } else {
      setLayers((prev) => prev.map((l) => ({ ...l, visible: false })));
      setSelectedFeature(null);
    }
  };

  const closeMenus = () => {
    setOpenMenu(null);
    setStartMenuOpen(false);
  };

  return (
    <div className="w2k-desktop flex flex-col h-screen w-screen overflow-hidden relative">
      {/* Classic Desktop Shortcut Column (visible behind restored window) */}
      {!isMaximized && (
        <div className="hidden sm:flex flex-col gap-4 p-3 absolute top-2 left-2 z-0 select-none text-white text-[11px] items-center w-[78px]">
          <button
            type="button"
            onClick={() => setIsMaximized(true)}
            className="flex flex-col items-center gap-1 bg-transparent border-0 text-white cursor-pointer text-center"
          >
            <Monitor className="w-7 h-7 drop-shadow-[1px_1px_0_#000]" />
            <span className="drop-shadow-[1px_1px_0_#000] leading-tight">My GIS Console</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsMaximized(true);
              setIsSidebarCollapsed(false);
            }}
            className="flex flex-col items-center gap-1 bg-transparent border-0 text-white cursor-pointer text-center"
          >
            <FolderOpen className="w-7 h-7 text-[#fdd835] drop-shadow-[1px_1px_0_#000]" />
            <span className="drop-shadow-[1px_1px_0_#000] leading-tight">Almora Layers</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsMaximized(true);
              setIsTableCollapsed(false);
            }}
            className="flex flex-col items-center gap-1 bg-transparent border-0 text-white cursor-pointer text-center"
          >
            <Table className="w-7 h-7 text-[#e0e0e0] drop-shadow-[1px_1px_0_#000]" />
            <span className="drop-shadow-[1px_1px_0_#000] leading-tight">Attribute Data</span>
          </button>
        </div>
      )}

      {/* Main Windows 2000 Application Window */}
      <div
        className={`flex-1 min-h-0 flex flex-col relative z-10 ${
          isMaximized ? "p-0" : "p-3 sm:pl-[92px] sm:pr-5 sm:pt-3 sm:pb-3"
        }`}
      >
        <div className="w2k-window flex-1 min-h-0 flex flex-col p-[2px]">
          {/* Active Windows 2000 Title Bar */}
          <div className="w2k-titlebar h-[22px] px-1.5 flex items-center justify-between shrink-0 select-none">
            <div className="flex items-center gap-1.5 min-w-0">
              <Compass className="w-3.5 h-3.5 text-[#ffff99] shrink-0" />
              <span className="truncate">
                District Almora GIS Management Console — [Code: 064]
              </span>
            </div>
            <div className="flex items-center gap-[2px] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsSidebarCollapsed(true);
                  setIsTableCollapsed(true);
                }}
                className="w2k-winbtn font-bold text-[11px]"
                title="Collapse side panes"
                aria-label="Minimize side panes"
              >
                <span className="translate-y-[2px] leading-none">_</span>
              </button>
              <button
                type="button"
                onClick={() => setIsMaximized((prev) => !prev)}
                className="w2k-winbtn"
                title={isMaximized ? "Restore Window" : "Maximize Window"}
                aria-label={isMaximized ? "Restore" : "Maximize"}
              >
                <span className="w-[8px] h-[7px] border border-t-2 border-current inline-block" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isAuthenticated) handleLogout();
                  else handleResetToExtent();
                }}
                className="w2k-winbtn font-bold text-[11px]"
                title={isAuthenticated ? "Log Off" : "Reset Extent"}
                aria-label="Close"
              >
                ×
              </button>
            </div>
          </div>

          {/* Menu Bar & Toolbar wrapper */}
          <div ref={chromeRef} className="bg-[var(--w2k-face)] shrink-0 select-none">
            {/* Classic Win2k Menu Bar */}
            <nav className="h-[21px] px-1 flex items-center gap-0.5 border-b border-[var(--w2k-shadow)] relative z-[1010]">
              {(
                [
                  { id: "file", label: "File" },
                  { id: "view", label: "View" },
                  { id: "layers", label: "Layers" },
                  { id: "tools", label: "Tools" },
                  { id: "help", label: "Help" },
                ] as const
              ).map((m) => (
                <div key={m.id} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === m.id ? null : m.id))}
                    className={`px-2 py-0.5 text-[11px] bg-transparent cursor-pointer ${
                      openMenu === m.id
                        ? "bg-[var(--w2k-sel-bg)] text-[var(--w2k-sel-text)] border border-transparent"
                        : "text-[var(--w2k-text)] border border-transparent hover:border-t-[var(--w2k-highlight)] hover:border-l-[var(--w2k-highlight)] hover:border-r-[var(--w2k-shadow)] hover:border-b-[var(--w2k-shadow)]"
                    }`}
                  >
                    <u>{m.label[0]}</u>
                    {m.label.slice(1)}
                  </button>

                  {openMenu === m.id && (
                    <div className="w2k-menu absolute left-0 top-full min-w-[190px] py-0.5 z-[1020]">
                      {m.id === "file" && (
                        <>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              fetchFeatures();
                              closeMenus();
                            }}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Sync Database</span>
                          </button>
                          <div className="w2k-divider-h my-0.5 mx-1" />
                          <button
                            type="button"
                            className="w2k-menu-item"
                            disabled={!isAuthenticated}
                            onClick={handleLogout}
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Log Off Admin...</span>
                          </button>
                        </>
                      )}
                      {m.id === "view" && (
                        <>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              setIsSidebarCollapsed((prev) => !prev);
                              closeMenus();
                            }}
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>{isSidebarCollapsed ? "Show Layer Tree" : "Hide Layer Tree"}</span>
                          </button>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              setIsTableCollapsed((prev) => !prev);
                              closeMenus();
                            }}
                          >
                            <Table className="w-3.5 h-3.5" />
                            <span>{isTableCollapsed ? "Show Attribute Table" : "Hide Attribute Table"}</span>
                          </button>
                          <div className="w2k-divider-h my-0.5 mx-1" />
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              handleResetToExtent();
                              closeMenus();
                            }}
                          >
                            <Globe className="w-3.5 h-3.5" />
                            <span>Zoom to District Extent</span>
                          </button>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              toggleTheme();
                              closeMenus();
                            }}
                          >
                            <Monitor className="w-3.5 h-3.5" />
                            <span>Switch to {theme === "light" ? "Dark" : "Classic"} Theme</span>
                          </button>
                        </>
                      )}
                      {m.id === "layers" && (
                        <>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              toggleAllLayers(true);
                              closeMenus();
                            }}
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Show All Layers</span>
                          </button>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              toggleAllLayers(false);
                              closeMenus();
                            }}
                          >
                            <Layers className="w-3.5 h-3.5 opacity-50" />
                            <span>Hide All Layers</span>
                          </button>
                        </>
                      )}
                      {m.id === "tools" && (
                        <>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              setMeasureMode("distance");
                              setMeasurePoints([]);
                              setIsSidebarCollapsed(false);
                              closeMenus();
                            }}
                          >
                            <Ruler className="w-3.5 h-3.5" />
                            <span>Measure Distance</span>
                          </button>
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              setMeasureMode("area");
                              setMeasurePoints([]);
                              setIsSidebarCollapsed(false);
                              closeMenus();
                            }}
                          >
                            <Ruler className="w-3.5 h-3.5" />
                            <span>Measure Area</span>
                          </button>
                          <div className="w2k-divider-h my-0.5 mx-1" />
                          <button
                            type="button"
                            className="w2k-menu-item"
                            onClick={() => {
                              setMeasureMode("none");
                              setMeasurePoints([]);
                              closeMenus();
                            }}
                          >
                            <span>Clear Measurements</span>
                          </button>
                        </>
                      )}
                      {m.id === "help" && (
                        <button
                          type="button"
                          className="w2k-menu-item"
                          onClick={() => {
                            setShowAbout(true);
                            closeMenus();
                          }}
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>About Almora GIS 2000...</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </nav>

            {/* Classic Raised Icon Toolbar */}
            <header className="min-h-[30px] px-1.5 py-0.5 flex items-center gap-1 border-t border-[var(--w2k-highlight)] border-b border-b-[var(--w2k-shadow)] overflow-x-auto">
              <button
                type="button"
                onClick={fetchFeatures}
                disabled={loading}
                className="w2k-toolbtn inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap shrink-0"
                title="Reload GIS layers from database"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#006400] ${loading ? "animate-spin" : ""}`} />
                <span>Sync</span>
              </button>

              <div className="w2k-divider-v h-[18px] mx-0.5 shrink-0" />

              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                className={`w2k-toolbtn inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap shrink-0 ${
                  !isSidebarCollapsed ? "w2k-toolbtn-active" : ""
                }`}
                title="Toggle Layer Tree"
              >
                <Layers className="w-3.5 h-3.5 text-[#0a246a]" />
                <span>Layers</span>
              </button>

              <button
                type="button"
                onClick={() => setIsTableCollapsed((prev) => !prev)}
                className={`w2k-toolbtn inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap shrink-0 ${
                  !isTableCollapsed ? "w2k-toolbtn-active" : ""
                }`}
                title="Toggle Attribute Table"
              >
                <Table className="w-3.5 h-3.5 text-[#404040]" />
                <span>Table</span>
              </button>

              <div className="w2k-divider-v h-[18px] mx-0.5 shrink-0" />

              <button
                type="button"
                onClick={() => {
                  const next = measureMode === "distance" ? "none" : "distance";
                  setMeasureMode(next);
                  setMeasurePoints([]);
                }}
                className={`w2k-toolbtn inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap shrink-0 ${
                  measureMode === "distance" ? "w2k-toolbtn-active font-bold" : ""
                }`}
                title="Measure Distance"
              >
                <Ruler className="w-3.5 h-3.5 text-[#800000]" />
                <span>Distance</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = measureMode === "area" ? "none" : "area";
                  setMeasureMode(next);
                  setMeasurePoints([]);
                }}
                className={`w2k-toolbtn inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap shrink-0 ${
                  measureMode === "area" ? "w2k-toolbtn-active font-bold" : ""
                }`}
                title="Measure Area"
              >
                <span className="text-[11px] leading-none text-[#006400]">⬡</span>
                <span>Area</span>
              </button>

              <div className="flex-1" />

              <div className="hidden md:flex items-center gap-2 text-[11px] text-[var(--w2k-text-muted)] w2k-num whitespace-nowrap shrink-0 px-1">
                <span>
                  Layers: <strong className="text-[var(--w2k-text)]">{layers.length}</strong>
                </span>
                <span>·</span>
                <span>
                  Entities: <strong className="text-[var(--w2k-text)]">{features.length}</strong>
                </span>
              </div>

              <div className="w2k-divider-v h-[18px] mx-0.5 shrink-0" />

              <ThemeToggle theme={theme} onToggle={toggleTheme} variant="header" />

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w2k-toolbtn inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap shrink-0"
                  title="Log off Almora GIS Portal"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#800000]" />
                  <span className="hidden sm:inline">Log Off</span>
                </button>
              )}
            </header>
          </div>

          {/* Main Workspace Container */}
          <main className="flex-1 flex overflow-hidden min-h-0 relative bg-[var(--w2k-face)] border-t border-[var(--w2k-highlight)]">
            {loading ? (
              <div className="absolute inset-0 bg-[var(--w2k-face)] flex items-center justify-center z-50 p-4">
                <div className="w2k-window w-full max-w-[380px] p-[2px]">
                  <div className="w2k-titlebar h-[20px] px-1.5 flex items-center justify-between">
                    <span>Synchronizing GIS Layers</span>
                    <Loader2 className="w-3 h-3 animate-spin" />
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <Database className="w-8 h-8 text-[#0a246a] shrink-0" />
                      <div className="text-[11px] leading-snug">
                        <div className="font-bold mb-1">Connecting to Almora Spatial Server...</div>
                        <div>
                          Downloading boundaries, rivers, roads, and village coordinates for District Almora (064).
                        </div>
                      </div>
                    </div>
                    {/* Classic Win2k Segmented Blue Progress Bar */}
                    <div className="w2k-sunken h-[18px] p-[2px] flex items-center gap-[2px] overflow-hidden">
                      {Array.from({ length: 14 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-full w-[10px] bg-[#0a246a] animate-pulse shrink-0"
                          style={{ animationDelay: `${i * 80}ms` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : error ? (
              <div className="absolute inset-0 bg-[var(--w2k-face)] flex items-center justify-center z-[100] p-4">
                <div className="w2k-window w-full max-w-[400px] p-[2px]">
                  <div className="w2k-titlebar h-[20px] px-1.5 flex items-center justify-between">
                    <span>Connection Error</span>
                    <button
                      type="button"
                      onClick={fetchFeatures}
                      className="w2k-winbtn text-[10px] font-bold"
                    >
                      ×
                    </button>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-8 h-8 text-[#cc6600] shrink-0" />
                      <div className="text-[11px] space-y-1.5 min-w-0">
                        <div className="font-bold">Could not reach the spatial database.</div>
                        <div className="w2k-sunken p-2 font-mono text-[10px] break-words">
                          {error}
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={fetchFeatures}
                        className="w2k-btn w2k-btn-default px-4 py-1"
                      >
                        Retry
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <Sidebar
                  theme={theme}
                  layers={layers}
                  toggleLayer={toggleLayer}
                  updateLayerOpacity={updateLayerOpacity}
                  updateLayerColor={updateLayerColor}
                  activeBaseMap={activeBaseMap}
                  setBaseMap={setActiveBaseMap}
                  baseMaps={baseMaps}
                  onReset={handleResetToExtent}
                  totalFeatures={features.length}
                  isCollapsed={isSidebarCollapsed}
                  setIsCollapsed={setIsSidebarCollapsed}
                  onZoomToLayer={setZoomToLayerName}
                  toggleAllLayers={toggleAllLayers}
                  measureMode={measureMode}
                  setMeasureMode={setMeasureMode}
                  measurePoints={measurePoints}
                  setMeasurePoints={setMeasurePoints}
                />

                <MapComponent
                  features={features}
                  layers={layers}
                  activeBaseMap={activeBaseMap}
                  baseMaps={baseMaps}
                  selectedFeature={selectedFeature}
                  onFeatureSelect={setSelectedFeature}
                  hoveredFeature={hoveredFeature}
                  setHoveredFeature={setHoveredFeature}
                  isTableCollapsed={isTableCollapsed}
                  setIsTableCollapsed={setIsTableCollapsed}
                  isSidebarCollapsed={isSidebarCollapsed}
                  measureMode={measureMode}
                  measurePoints={measurePoints}
                  setMeasurePoints={setMeasurePoints}
                  zoomToLayerName={zoomToLayerName}
                  clearZoomToLayer={() => setZoomToLayerName(null)}
                  toggleLayer={toggleLayer}
                />

                <AttributeTable
                  theme={theme}
                  features={features}
                  layers={layers}
                  selectedFeature={selectedFeature}
                  onFeatureSelect={setSelectedFeature}
                  isCollapsed={isTableCollapsed}
                  setIsCollapsed={setIsTableCollapsed}
                  onRefresh={fetchFeatures}
                />

                {!isAuthenticated && (
                  <Login theme={theme} onLoginSuccess={() => setIsAuthenticated(true)} />
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Classic Windows 2000 About Dialog */}
      {showAbout && (
        <div className="fixed inset-0 z-[2100] bg-black/30 flex items-center justify-center p-4">
          <div className="w2k-window w-full max-w-[380px] p-[2px]">
            <div className="w2k-titlebar h-[22px] px-1.5 flex items-center justify-between">
              <span>About Almora GIS 2000</span>
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="w2k-winbtn font-bold text-[11px]"
              >
                ×
              </button>
            </div>
            <div className="p-4 space-y-3 text-[11px]">
              <div className="flex items-center gap-3">
                <div className="w2k-sunken w-12 h-12 flex items-center justify-center shrink-0">
                  <Compass className="w-8 h-8 text-[#0a246a]" />
                </div>
                <div>
                  <div className="font-bold text-[13px]">Geography of District Almora</div>
                  <div className="text-[var(--w2k-text-muted)]">
                    Planners &amp; Administrators Console
                  </div>
                  <div className="text-[10px] w2k-num">District Code: 064 · State Code: 05</div>
                </div>
              </div>
              <div className="w2k-divider-h" />
              <div className="space-y-1 text-[11px]">
                <div>Active layers available: <strong className="w2k-num">{layers.length}</strong></div>
                <div>Loaded spatial entities: <strong className="w2k-num">{features.length}</strong></div>
                <div className="text-[10px] text-[var(--w2k-text-muted)] pt-1">
                  Coordinate Reference: WGS 84 (EPSG:4326) · Interactive Basemaps &amp; Measurement Tools
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowAbout(false)}
                  className="w2k-btn w2k-btn-default px-5 py-1"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Classic Windows 2000 Start Menu */}
      {startMenuOpen && (
        <div
          data-w2k-start
          className="w2k-menu fixed bottom-[28px] left-0 z-[2200] flex w-[235px] select-none"
        >
          {/* Vertical Navy Branding Strip (like "Windows 2000 Professional") */}
          <div className="w2k-start-stripe w-[24px] py-2 px-1 flex items-center justify-start shrink-0">
            <span className="text-[13px] font-bold">
              Almora <span className="font-normal">GIS 2000</span>
            </span>
          </div>

          <div className="flex-1 py-0.5 flex flex-col">
            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={() => {
                setIsSidebarCollapsed(false);
                closeMenus();
              }}
            >
              <Layers className="w-4 h-4 text-[#0a246a]" />
              <span>Layer Manager</span>
            </button>
            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={() => {
                setIsTableCollapsed(false);
                closeMenus();
              }}
            >
              <Table className="w-4 h-4 text-[#404040]" />
              <span>Attribute Table</span>
            </button>
            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={() => {
                handleResetToExtent();
                closeMenus();
              }}
            >
              <Search className="w-4 h-4 text-[#0055aa]" />
              <span>District Overview</span>
            </button>
            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={() => {
                setMeasureMode("distance");
                setMeasurePoints([]);
                setIsSidebarCollapsed(false);
                closeMenus();
              }}
            >
              <Ruler className="w-4 h-4 text-[#800000]" />
              <span>Measure Distance</span>
            </button>
            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={() => {
                fetchFeatures();
                closeMenus();
              }}
            >
              <RefreshCw className="w-4 h-4 text-[#006400]" />
              <span>Sync Database</span>
            </button>

            <div className="w2k-divider-h my-1 mx-1" />

            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={() => {
                toggleTheme();
                closeMenus();
              }}
            >
              <Monitor className="w-4 h-4" />
              <span>{theme === "light" ? "Dark Theme" : "Classic Theme"}</span>
            </button>
            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={() => {
                setShowAbout(true);
                closeMenus();
              }}
            >
              <Info className="w-4 h-4 text-[#0a246a]" />
              <span>About...</span>
            </button>

            <div className="w2k-divider-h my-1 mx-1" />

            <button
              type="button"
              className="w2k-menu-item py-1.5"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 text-[#800000]" />
              <span>Log Off Admin...</span>
            </button>
          </div>
        </div>
      )}

      {/* Classic Windows 2000 Bottom Taskbar */}
      <footer className="w2k-taskbar h-[28px] px-1 py-[2px] flex items-center gap-1 shrink-0 z-[1500] select-none">
        <button
          type="button"
          data-w2k-start
          onClick={() => {
            setStartMenuOpen((prev) => !prev);
            setOpenMenu(null);
          }}
          className={`h-[22px] px-2 inline-flex items-center gap-1.5 font-bold shrink-0 ${
            startMenuOpen ? "w2k-btn w2k-btn-pressed" : "w2k-btn"
          }`}
        >
          <WindowsFlagIcon />
          <span>Start</span>
        </button>

        <div className="w2k-divider-v h-[18px] mx-0.5 shrink-0" />

        {/* Quick Launch Icons */}
        <button
          type="button"
          onClick={fetchFeatures}
          className="w2k-toolbtn w-[22px] h-[22px] flex items-center justify-center shrink-0"
          title="Sync Database"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#006400]" />
        </button>
        <button
          type="button"
          onClick={handleResetToExtent}
          className="w2k-toolbtn w-[22px] h-[22px] flex items-center justify-center shrink-0"
          title="Fit District Extent"
        >
          <Globe className="w-3.5 h-3.5 text-[#0a246a]" />
        </button>

        <div className="w2k-divider-v h-[18px] mx-0.5 shrink-0" />

        {/* Taskbar Window Buttons */}
        <div className="flex-1 flex items-center gap-1 min-w-0 overflow-hidden">
          <button
            type="button"
            onClick={() => setIsMaximized(true)}
            className={`h-[22px] px-2 max-w-[190px] inline-flex items-center gap-1.5 truncate shrink-0 font-bold ${
              isMaximized ? "w2k-btn w2k-btn-pressed" : "w2k-btn"
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#0a246a] shrink-0" />
            <span className="truncate">Almora GIS Console</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            className={`hidden sm:inline-flex h-[22px] px-2 max-w-[130px] items-center gap-1.5 truncate shrink-0 ${
              !isSidebarCollapsed ? "w2k-btn w2k-btn-pressed font-bold" : "w2k-btn"
            }`}
          >
            <Layers className="w-3 h-3 shrink-0" />
            <span className="truncate">Layer Tree</span>
          </button>

          <button
            type="button"
            onClick={() => setIsTableCollapsed((prev) => !prev)}
            className={`hidden sm:inline-flex h-[22px] px-2 max-w-[140px] items-center gap-1.5 truncate shrink-0 ${
              !isTableCollapsed ? "w2k-btn w2k-btn-pressed font-bold" : "w2k-btn"
            }`}
          >
            <Table className="w-3 h-3 shrink-0" />
            <span className="truncate">Attribute Table</span>
          </button>
        </div>

        {/* Classic System Tray with live clock */}
        <div className="w2k-sunken-gray h-[22px] px-2 flex items-center gap-1.5 shrink-0 w2k-num">
          <Volume2 className="w-3.5 h-3.5 text-[var(--w2k-text-muted)]" />
          <span className="text-[11px]">{clockText}</span>
        </div>
      </footer>
    </div>
  );
}
