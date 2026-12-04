"use client";

import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef } from "react";
import type L from "leaflet";
import { Order } from "@/lib/types";

interface FleetMapProps {
  storeCoords: { lat: number; lng: number };
  orders: Order[];
}

export function FleetMap({ storeCoords, orders }: FleetMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const map = leaflet.map(containerRef.current, {
        center: [storeCoords.lat, storeCoords.lng],
        zoom: 13,
        zoomControl: true,
      });

      leaflet
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        })
        .addTo(map);

      const group = leaflet.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, [storeCoords.lat, storeCoords.lng]);

  useEffect(() => {
    let cancelled = false;

    async function renderMarkers() {
      if (!mapRef.current || !layerGroupRef.current) return;
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !layerGroupRef.current) return;

      const group = layerGroupRef.current;
      group.clearLayers();

      // Store Marker
      const storeIcon = leaflet.divIcon({
        className: "",
        html: `<div style="background:#171715;color:#D1B17C;border:2px solid #D1B17C;padding:4px 8px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.35);">Doña Emiliana</div>`,
        iconSize: [105, 28],
        iconAnchor: [52, 14],
      });
      leaflet
        .marker([storeCoords.lat, storeCoords.lng], { icon: storeIcon })
        .addTo(group);

      // Delivery Order Markers
      orders
        .filter((o) => o.deliveryMode === "envio" && o.status !== "entregado")
        .forEach((order) => {
          const lat = order.tracking?.lat ?? storeCoords.lat;
          const lng = order.tracking?.lng ?? storeCoords.lng;
          const hasProblem = order.driverMessages?.some(
            (m) => m.type === "problema"
          );
          const isActive = Boolean(order.tracking?.active);

          const pinColor = hasProblem
            ? "#dc2626"
            : isActive
            ? "#15803d"
            : "#8b704c";

          const icon = leaflet.divIcon({
            className: "",
            html: `<div style="background:${pinColor};color:#fff;border:2px solid #fff;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.35);">${order.id} · ${order.customerName.split(" ")[0]}${hasProblem ? " ⚠" : ""}</div>`,
            iconSize: [120, 26],
            iconAnchor: [60, 13],
          });

          leaflet
            .marker([lat, lng], { icon })
            .bindPopup(
              `<strong>${order.id}</strong><br/>${order.customerName}<br/>${order.address || ""}<br/>Estado: ${order.status}`
            )
            .addTo(group);
        });
    }

    renderMarkers();
    return () => {
      cancelled = true;
    };
  }, [orders, storeCoords.lat, storeCoords.lng]);

  return (
    <div className="relative h-[380px] w-full overflow-hidden border border-[#DDD5C8] bg-[#e9e1d4]">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
