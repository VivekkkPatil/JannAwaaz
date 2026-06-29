import React, { useState, useRef, useEffect } from "react";
import { Issue, IssueStatus } from "../types";
import { Layers, Crosshair, Flame, MapPin } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface InteractiveMapProps {
  issues: Issue[];
  selectedIssue: Issue | null;
  onSelectIssue: (issue: Issue) => void;
  onSelectLocation: (lat: number, lng: number) => void;
  selectedNewLocation: { latitude: number; longitude: number } | null;
  categoryFilter: string;
  statusFilter: string;
}

// Distance helper (Haversine formula in Km)
function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function InteractiveMap({
  issues,
  selectedIssue,
  onSelectIssue,
  onSelectLocation,
  selectedNewLocation,
  categoryFilter,
  statusFilter,
}: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const heatmapLayerRef = useRef<L.LayerGroup | null>(null);

  const [showHeatmap, setShowHeatmap] = useState(true);
  const [isSatelliteView, setIsSatelliteView] = useState(true);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [19.0760, 72.8777],
      zoom: 12,
      zoomControl: false,
      minZoom: 10,
      maxZoom: 18,
      maxBounds: [
        [18.8000, 72.6500],
        [19.3500, 73.1000]
      ],
      maxBoundsViscosity: 1.0
    });

    mapRef.current = map;

    // Load satellite tile layer by default
    const satelliteUrl = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
    const satelliteAttr = "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community";

    const tileLayer = L.tileLayer(satelliteUrl, { attribution: satelliteAttr }).addTo(map);
    tileLayerRef.current = tileLayer;

    // Layer Group for Heatmap Circles
    const heatmapLayer = L.layerGroup().addTo(map);
    heatmapLayerRef.current = heatmapLayer;

    // Layer Group for Pins/Markers
    const markersLayer = L.layerGroup().addTo(map);
    markersLayerRef.current = markersLayer;

    // Trigger immediate resize recalculation
    setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    }, 100);

    // Watch resize
    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update Map Theme (Satellite vs. Street Style)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url = isSatelliteView
      ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

    const attribution = isSatelliteView
      ? "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community"
      : "&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors &copy; <a href='https://carto.com/attributions'>CARTO</a>";

    const newTileLayer = L.tileLayer(url, { attribution }).addTo(map);
    tileLayerRef.current = newTileLayer;
  }, [isSatelliteView]);

  // Handle Map Clicks to Drop / Position Pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      onSelectLocation(e.latlng.lat, e.latlng.lng);
    };

    map.on("click", handleMapClick);
    return () => {
      map.off("click", handleMapClick);
    };
  }, [onSelectLocation]);

  // Render Heatmap of Unresolved Issues
  useEffect(() => {
    const heatmapLayer = heatmapLayerRef.current;
    if (!heatmapLayer) return;

    heatmapLayer.clearLayers();

    if (!showHeatmap) return;

    // Unresolved issues (anything except Resolved)
    const unresolved = issues.filter((i) => i.status !== IssueStatus.RESOLVED);
    console.log(`[InteractiveMap] Heatmap rendering: ${unresolved.length} unresolved issues found.`);

    unresolved.forEach((issue) => {
      // Calculate local unresolved issue density within 1.5km
      const nearbyCount = unresolved.filter((other) => {
        return (
          getDistanceInKm(
            issue.latitude,
            issue.longitude,
            other.latitude,
            other.longitude
          ) <= 1.5
        );
      }).length;

      let color = "#fbbf24"; // Vibrant yellow-amber (Low density)
      let radius = 450;
      let fillOpacity = 0.35;
      let strokeColor = "#f59e0b";

      if (nearbyCount >= 4) {
        color = "#ef4444"; // Vivid red (High density)
        radius = 750;
        fillOpacity = 0.55;
        strokeColor = "#dc2626";
      } else if (nearbyCount >= 2) {
        color = "#f97316"; // Vivid orange (Medium density)
        radius = 600;
        fillOpacity = 0.45;
        strokeColor = "#ea580c";
      }

      // 1. Large ambient heat halo circle
      const heatCircle = L.circle([issue.latitude, issue.longitude], {
        color: strokeColor,
        fillColor: color,
        fillOpacity: fillOpacity,
        stroke: true,
        weight: 1.5,
        opacity: fillOpacity + 0.2,
        radius: radius,
      });

      // 2. High-intensity hotspot core epicenter dot
      const coreCircle = L.circle([issue.latitude, issue.longitude], {
        color: "#ffffff",
        fillColor: strokeColor,
        fillOpacity: 0.85,
        stroke: true,
        weight: 1,
        opacity: 0.9,
        radius: 40,
      });

      const tooltipContent = `
        <div class="p-2 font-sans text-xs bg-slate-950 text-white rounded-xl shadow-lg border border-slate-800">
          <div class="flex items-center gap-1.5 font-bold">
            <span>${nearbyCount >= 4 ? "🚨 Critical Heat Zone" : nearbyCount >= 2 ? "⚠️ Moderate Heat Zone" : "🟡 Sparse Heat Zone"}</span>
          </div>
          <p class="text-[10px] text-slate-300 mt-1 font-medium">
            Contains <span class="font-bold text-amber-400">${nearbyCount}</span> unresolved grievance${nearbyCount > 1 ? "s" : ""} nearby.
          </p>
          <div class="mt-1 border-t border-slate-800 pt-1 text-[9px] text-slate-400">
            Category: ${issue.category}
          </div>
        </div>
      `;

      // Bind dynamic info tooltip when hovering
      heatCircle.bindTooltip(tooltipContent, {
        sticky: true,
        direction: "top",
        className: "custom-heatmap-tooltip"
      });

      coreCircle.bindTooltip(tooltipContent, {
        sticky: true,
        direction: "top",
        className: "custom-heatmap-tooltip"
      });

      heatmapLayer.addLayer(heatCircle);
      heatmapLayer.addLayer(coreCircle);
    });
  }, [issues, showHeatmap]);

  // Handle Selected Issue Marker or New Pinned Location Marker
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    // 1. If we have a newly selected/dropped pin location for reporting, show it!
    if (selectedNewLocation) {
      const { latitude, longitude } = selectedNewLocation;

      const customIcon = L.divIcon({
        className: "custom-new-location-marker",
        html: `
          <div class="relative flex items-center justify-center">
            <span class="animate-ping absolute inline-flex h-9 w-9 rounded-full bg-indigo-400 opacity-60"></span>
            <span class="relative inline-flex rounded-full h-4.5 w-4.5 bg-indigo-600 border-2 border-white shadow-lg animate-bounce"></span>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      L.marker([latitude, longitude], { icon: customIcon })
        .addTo(markersLayer)
        .bindPopup(`
          <div class="p-2 font-sans min-w-[120px]">
            <span class="text-[9px] font-mono font-extrabold uppercase tracking-wider text-indigo-600 block">Location Selected</span>
            <p class="text-xs font-semibold text-slate-700 mt-0.5">Ready to report grievance</p>
          </div>
        `, { closeButton: false })
        .openPopup();

      map.setView([latitude, longitude], 14, { animate: true });
    }
    // 2. If an existing issue is actively inspected/selected, show its clean pinpoint marker so they can locate it
    else if (selectedIssue) {
      const { latitude, longitude, title, category, status } = selectedIssue;

      const customIcon = L.divIcon({
        className: "custom-selected-marker",
        html: `
          <div class="relative flex items-center justify-center">
            <span class="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-rose-400 opacity-50"></span>
            <span class="relative inline-flex rounded-full h-4 w-4 bg-rose-600 border-2 border-white shadow-md"></span>
          </div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });

      const marker = L.marker([latitude, longitude], { icon: customIcon })
        .addTo(markersLayer)
        .bindPopup(`
          <div class="p-2 font-sans max-w-[180px]">
            <span class="text-[9px] font-mono font-bold uppercase tracking-wider text-rose-600 block">${category}</span>
            <h5 class="text-xs font-bold text-slate-800 mt-0.5 leading-tight truncate">${title}</h5>
            <p class="text-[9px] text-slate-400 mt-0.5 font-medium">${status}</p>
          </div>
        `, { closeButton: false });

      marker.openPopup();
      map.setView([latitude, longitude], 14, { animate: true });
    }
  }, [selectedIssue, selectedNewLocation]);

  return (
    <div className="relative w-full h-full bg-slate-100 rounded-[32px] overflow-hidden shadow-sm border border-slate-200 flex flex-col" id="interactive-map-container">
      
      {/* Floating HUD Controller */}
      <div className="absolute top-4 left-4 right-4 z-[1000] flex justify-between items-center gap-2 pointer-events-none">
        
        {/* Toggle Heatmap Overlay */}
        <button
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all duration-300 shadow-md border cursor-pointer active:scale-95 ${
            showHeatmap
              ? "bg-slate-900 border-slate-700 text-amber-400"
              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
          title="Toggle Unresolved Density Heatmap"
        >
          <Flame className={`w-4 h-4 ${showHeatmap ? "animate-pulse" : ""}`} />
          <span>{showHeatmap ? "Heatmap Active" : "Heatmap Disabled"}</span>
        </button>

        {/* View Style Switcher */}
        <button
          onClick={() => setIsSatelliteView(!isSatelliteView)}
          className="pointer-events-auto flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all duration-300 shadow-md border cursor-pointer active:scale-95 bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          title="Switch Map Tile View"
        >
          <Layers className="w-4 h-4 text-slate-500" />
          <span>{isSatelliteView ? "Satellite view" : "Street Map"}</span>
        </button>
      </div>

      {/* Actual Map Canvas Area */}
      <div 
        ref={mapContainerRef} 
        className="relative flex-1 w-full h-full z-[1] bg-slate-900 cursor-crosshair"
      />
      
      {/* Heatmap Legend Overlay & Interactive Hint */}
      <div className="absolute bottom-4 left-4 right-4 z-[1000] flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 pointer-events-none">
        
        {/* Help Tip */}
        <div className="bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl border border-slate-200 shadow-lg flex items-center gap-2.5 max-w-sm pointer-events-auto">
          <Crosshair className="w-4 h-4 text-indigo-600 shrink-0" />
          <p className="text-[11px] text-slate-600 font-medium leading-tight">
            <span className="font-bold text-slate-800">Drop Pin Feature:</span> Click any location on the satellite map to pin and geo-report civic issues.
          </p>
        </div>

        {/* Heatmap Legend (Only shown if heatmap active) */}
        {showHeatmap && (
          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 shadow-lg flex flex-col gap-1.5 min-w-[180px] pointer-events-auto select-none">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Unresolved Density
            </span>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-red-100 animate-pulse"></span>
              <span className="text-[10px] font-bold text-slate-700">🚨 Critical Zone (4+ issues)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 ring-2 ring-orange-100"></span>
              <span className="text-[10px] font-bold text-slate-700">⚠️ Moderate Zone (2-3 issues)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 ring-2 ring-yellow-100"></span>
              <span className="text-[10px] font-bold text-slate-700">🟡 Sparse Zone (1 issue)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

