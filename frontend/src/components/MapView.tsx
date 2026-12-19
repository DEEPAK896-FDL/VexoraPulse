import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, WifiOff } from 'lucide-react';
import { CITIES } from '../engine';
import { useVexoraStore } from '../store/useVexoraStore';

export const MapView: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const {
    cityId,
    crashCoords,
    crashTriggered,
    hospitals,
    rankedHospitals,
    selectedHospitalId,
    ambulanceCoords,
    assignedAmbulanceId,
    dispatchStatus,
    bystanderCoords,
    setBystanderCoords,
    activeTab,
    sidebarOpen,
    sidebarWidth,
    offlineMapMode,
    setOfflineMapMode,
    demoModeActive,
    demoCaption,
  } = useVexoraStore();

  const [tileErrorCount, setTileErrorCount] = useState(0);
  const city = CITIES[cityId];

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [city.center.lat, city.center.lng],
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });

    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    });

    tiles.on('tileerror', () => {
      setTileErrorCount((c) => {
        const next = c + 1;
        if (next >= 4) {
          setOfflineMapMode(true);
        }
        return next;
      });
    });

    tiles.addTo(map);
    const group = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    layerGroupRef.current = group;
    tileLayerRef.current = tiles;

    // ResizeObserver prevents black rectangular gaps on any container resize
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      ro.observe(mapContainerRef.current);
    }

    const onWinResize = () => map.invalidateSize({ animate: false });
    window.addEventListener('resize', onWinResize);

    return () => {
      window.removeEventListener('resize', onWinResize);
      ro?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Re-center and invalidateSize when city, sidebarOpen, or sidebarWidth changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.invalidateSize({ animate: false });
    const t = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 260);
    return () => window.clearTimeout(t);
  }, [sidebarOpen, sidebarWidth, cityId]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView([city.center.lat, city.center.lng], 13, { animate: true });
  }, [cityId]);

  // Toggle OSM tile visibility when offlineMapMode changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const tiles = tileLayerRef.current;
    if (!map || !tiles) return;
    if (offlineMapMode) {
      if (map.hasLayer(tiles)) map.removeLayer(tiles);
    } else {
      if (!map.hasLayer(tiles)) tiles.addTo(map);
    }
  }, [offlineMapMode]);

  // Render markers & route on layerGroup
  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map) return;

    group.clearLayers();

    // 1. Riders
    city.riders.forEach((r) => {
      const icon = L.divIcon({
        className: 'vp-rider-pin',
        html: `<div style="width:12px;height:12px;border-radius:9999px;background:#1FD187;border:2px solid #0B0D10;box-shadow:0 0 0 2px rgba(31,209,135,0.35);"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      L.marker([r.coords.lat, r.coords.lng], { icon })
        .bindTooltip(`${r.label} · ${r.speedKmh} km/h`, { direction: 'top' })
        .addTo(group);
    });

    // 2. Hospitals (icon + badge; excluded hospitals dimmed with an X)
    const rankedMap = new Map(rankedHospitals.map((r) => [r.hospital.id, r]));
    hospitals.forEach((h) => {
      const ranked = rankedMap.get(h.id);
      const isExcluded = ranked ? !ranked.eligible : h.divertOverride;
      const isSelected = h.id === selectedHospitalId && !isExcluded;
      const borderColor = isExcluded ? '#FF3B30' : isSelected ? '#1FD187' : '#FFB400';
      const opacity = isExcluded ? '0.55' : '1';
      const badgeText = isExcluded
        ? `✕ ${h.divertOverride ? 'DIVERT' : 'EXCL'}`
        : `✚ ${h.icuBedsAvailable} ICU`;

      const icon = L.divIcon({
        className: 'vp-hospital-pin',
        html: `<div style="opacity:${opacity};display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:5px;background:#0B0D10;color:${borderColor};border:1.5px solid ${borderColor};font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;white-space:nowrap;">${badgeText}</div>`,
        iconSize: [78, 22],
        iconAnchor: [39, 11],
      });
      L.marker([h.coords.lat, h.coords.lng], { icon })
        .bindTooltip(
          `${h.name} (${h.tier})${isExcluded && ranked ? ' — ' + ranked.exclusionReasons.join(', ') : ''}`,
          { direction: 'top' },
        )
        .addTo(group);
    });

    // 3. Crash Pin (dual shockwave rings when triggered)
    const crashHtml = crashTriggered
      ? `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
           <div class="vp-impact-pulse" style="position:absolute;inset:0;border-radius:9999px;border:2px solid #FF3B30;background:rgba(255,59,48,0.22);"></div>
           <div class="vp-impact-pulse" style="position:absolute;inset:5px;border-radius:9999px;border:1.5px solid #FFB400;animation-delay:0.45s;"></div>
           <div style="width:14px;height:14px;border-radius:9999px;background:#FF3B30;border:2px solid #F4F1EA;"></div>
         </div>`
      : `<div style="width:14px;height:14px;border-radius:9999px;background:#FFB400;border:2px solid #0B0D10;"></div>`;

    const crashIcon = L.divIcon({
      className: 'vp-crash-pin',
      html: crashHtml,
      iconSize: crashTriggered ? [36, 36] : [14, 14],
      iconAnchor: crashTriggered ? [18, 18] : [7, 7],
    });
    L.marker([crashCoords.lat, crashCoords.lng], { icon: crashIcon })
      .bindTooltip(crashTriggered ? 'ACTIVE CRASH PIN' : 'Monitored Corridor Node', {
        direction: 'top',
      })
      .addTo(group);

    // 4. Ambulance & Route
    const selectedHospital = hospitals.find((h) => h.id === selectedHospitalId);
    const assignedAmb =
      city.ambulances.find((a) => a.id === assignedAmbulanceId) ?? city.ambulances[0];

    if (crashTriggered && selectedHospital) {
      L.polyline(
        [
          [assignedAmb.baseCoords.lat, assignedAmb.baseCoords.lng],
          [crashCoords.lat, crashCoords.lng],
          [selectedHospital.coords.lat, selectedHospital.coords.lng],
        ],
        {
          color: '#FFB400',
          weight: 3,
          dashArray: '6, 6',
          opacity: 0.9,
        },
      ).addTo(group);
    }

    const ambIcon = L.divIcon({
      className: 'vp-amb-pin',
      html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:5px;background:#FFB400;color:#0B0D10;border:1.5px solid #0B0D10;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:800;white-space:nowrap;"><span style="width:6px;height:6px;border-radius:9999px;background:#FF3B30;"></span>AMB ${assignedAmb.type}</div>`,
      iconSize: [70, 22],
      iconAnchor: [35, 11],
    });
    L.marker([ambulanceCoords.lat, ambulanceCoords.lng], { icon: ambIcon })
      .bindTooltip(`${assignedAmb.callsign} (${dispatchStatus})`, { direction: 'top' })
      .addTo(group);

    // 5. Draggable Bystander Pin (visible on Tab 6)
    if (activeTab === 6) {
      L.circle([crashCoords.lat, crashCoords.lng], {
        radius: 150,
        color: '#1FD187',
        fillColor: '#1FD187',
        fillOpacity: 0.1,
        weight: 1.5,
        dashArray: '4, 4',
      }).addTo(group);

      const byIcon = L.divIcon({
        className: 'vp-bystander-pin',
        html: `<div style="padding:2px 6px;border-radius:9999px;background:#F4F1EA;color:#0B0D10;border:2px solid #0B0D10;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;cursor:grab;">BYSTANDER</div>`,
        iconSize: [76, 22],
        iconAnchor: [38, 11],
      });
      const marker = L.marker([bystanderCoords.lat, bystanderCoords.lng], {
        icon: byIcon,
        draggable: true,
      })
        .bindTooltip('Drag bystander pin to test 150 m geofence', { direction: 'top' })
        .addTo(group);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setBystanderCoords({ lat: pos.lat, lng: pos.lng });
      });
    }
  }, [
    city,
    crashCoords,
    crashTriggered,
    hospitals,
    rankedHospitals,
    selectedHospitalId,
    ambulanceCoords,
    assignedAmbulanceId,
    dispatchStatus,
    bystanderCoords,
    activeTab,
  ]);

  return (
    <div className="relative flex-1 h-full min-h-[240px] bg-[#0B0D10] overflow-hidden">
      {/* Stylized Offline Grid Backdrop */}
      <div
        className={`absolute inset-0 vp-grid-bg pointer-events-none transition-opacity ${
          offlineMapMode ? 'opacity-100' : 'opacity-25'
        }`}
      />

      {/* Leaflet Container */}
      <div
        ref={mapContainerRef}
        className={`w-full h-full z-10 ${offlineMapMode ? '' : 'vp-dark-tiles'}`}
      />

      {/* Map Mode & Legend Overlay */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2 select-none">
        <button
          type="button"
          onClick={() => setOfflineMapMode(!offlineMapMode)}
          onMouseDown={(e) => e.preventDefault()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#0B0D10]/95 border border-white/20 text-xs font-mono-telemetry text-[#F4F1EA] hover:border-[#FFB400] transition-colors cursor-pointer select-none"
        >
          {offlineMapMode ? (
            <>
              <WifiOff className="w-3.5 h-3.5 text-[#FFB400]" />
              Grid Fallback Map
            </>
          ) : (
            <>
              <Layers className="w-3.5 h-3.5 text-[#1FD187]" />
              OSM Live Tiles {tileErrorCount > 0 ? '(Fallback ready)' : ''}
            </>
          )}
        </button>

        <div className="hidden sm:flex items-center gap-3 px-2.5 py-1.5 rounded-md bg-[#0B0D10]/95 border border-white/15 text-[11px] font-mono-telemetry text-white/85 select-none">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#1FD187]" /> Rider
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#FF3B30]" /> Crash
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-[#FFB400]" /> Amb / ER
          </span>
        </div>
      </div>

      {/* Demo Mode Live Caption Banner */}
      {(demoModeActive || demoCaption) && (
        <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-lg z-20 rounded-lg bg-[#0B0D10]/95 border-2 border-[#FFB400] px-4 py-2.5 shadow-xl">
          <div className="text-[10px] font-mono-telemetry uppercase tracking-widest text-[#FFB400]">
            {demoModeActive ? '90s Autoplay Demo · Synced' : 'Demo Complete'}
          </div>
          <div className="text-xs sm:text-sm font-medium text-[#F4F1EA] mt-0.5">
            {demoCaption}
          </div>
        </div>
      )}
    </div>
  );
};
