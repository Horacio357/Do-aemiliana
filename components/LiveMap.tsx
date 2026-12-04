"use client";

import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef } from "react";
import type L from "leaflet";

interface LiveMapProps {
  storeCoords: { lat: number; lng: number };
  driverCoords?: { lat: number; lng: number };
  destCoords?: { lat: number; lng: number };
  isActive: boolean;
}

export function LiveMap({
  storeCoords,
  driverCoords,
  destCoords,
  isActive,
}: LiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const centerLat = driverCoords?.lat ?? storeCoords.lat;
      const centerLng = driverCoords?.lng ?? storeCoords.lng;

      const map = leaflet.map(containerRef.current, {
        center: [centerLat, centerLng],
        zoom: 14,
        zoomControl: true,
      });

      leaflet
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        })
        .addTo(map);

      // Store Marker
      const storeIcon = leaflet.divIcon({
        className: "",
        html: `<div style="background:#171715;color:#D1B17C;border:2px solid #D1B17C;padding:4px 8px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.35);">Doña Emiliana</div>`,
        iconSize: [100, 28],
        iconAnchor: [50, 14],
      });
      leaflet
        .marker([storeCoords.lat, storeCoords.lng], { icon: storeIcon })
        .addTo(map);

      // Destination Marker (if provided)
      if (destCoords) {
        const destIcon = leaflet.divIcon({
          className: "",
          html: `<div style="background:#8b704c;color:#F6F1E8;border:2px solid #F6F1E8;padding:4px 8px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.3);">Tu domicilio</div>`,
          iconSize: [90, 28],
          iconAnchor: [45, 14],
        });
        leaflet
          .marker([destCoords.lat, destCoords.lng], { icon: destIcon })
          .addTo(map);
      }

      // Driver Marker
      const driverIcon = leaflet.divIcon({
        className: "",
        html: `<div style="width:22px;height:22px;border-radius:50%;background:#171715;border:3px solid #D1B17C;box-shadow:0 0 0 6px rgba(209,177,124,0.35);"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const dLat = driverCoords?.lat ?? storeCoords.lat;
      const dLng = driverCoords?.lng ?? storeCoords.lng;
      driverMarkerRef.current = leaflet
        .marker([dLat, dLng], { icon: driverIcon })
        .addTo(map);

      if (destCoords) {
        routeLineRef.current = leaflet
          .polyline(
            [
              [dLat, dLng],
              [destCoords.lat, destCoords.lng],
            ],
            { color: "#8b704c", weight: 3, dashArray: "6 6", opacity: 0.8 }
          )
          .addTo(map);
      }

      mapRef.current = map;
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        driverMarkerRef.current = null;
        routeLineRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update driver position smoothly without recreating map
  useEffect(() => {
    if (!mapRef.current || !driverMarkerRef.current || !driverCoords) return;
    driverMarkerRef.current.setLatLng([driverCoords.lat, driverCoords.lng]);
    if (isActive) {
      mapRef.current.panTo([driverCoords.lat, driverCoords.lng], {
        animate: true,
      });
    }
    if (routeLineRef.current && destCoords) {
      routeLineRef.current.setLatLngs([
        [driverCoords.lat, driverCoords.lng],
        [destCoords.lat, destCoords.lng],
      ]);
    }
  }, [driverCoords, destCoords, isActive]);

  return (
    <div className="relative h-[360px] w-full overflow-hidden border border-[#DDD5C8] bg-[#e9e1d4] md:h-[430px]">
      <div ref={containerRef} className="h-full w-full" />
      {!isActive && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] border border-[#DDD5C8] bg-[#F6F1E8]/95 px-3 py-1.5 text-xs text-[#686358] backdrop-blur-sm">
          Esperando que el cadete inicie el recorrido...
        </div>
      )}
    </div>
  );
}
