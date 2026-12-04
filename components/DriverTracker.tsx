"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Navigation,
  Pause,
  Play,
  Radio,
  Send,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { DriverMessage } from "@/lib/types";

interface DriverTrackerProps {
  orderId: string;
  token: string;
  customerName: string;
  customerPhone: string;
  address: string;
  initialLat: number;
  initialLng: number;
  destLat?: number;
  destLng?: number;
  initialStatus: string;
  initialMessages?: DriverMessage[];
}

export function DriverTracker({
  orderId,
  token,
  customerName,
  customerPhone,
  address,
  initialLat,
  initialLng,
  destLat,
  destLng,
  initialStatus,
  initialMessages = [],
}: DriverTrackerProps) {
  const [trackingActive, setTrackingActive] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [status, setStatus] = useState(initialStatus);
  const [coords, setCoords] = useState({ lat: initialLat, lng: initialLng });
  const [lastSent, setLastSent] = useState<string>("");
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<DriverMessage[]>(initialMessages);
  const [msgText, setMsgText] = useState("");
  const [msgType, setMsgType] = useState<"info" | "problema">("problema");
  const [sendingMsg, setSendingMsg] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const sendLocation = async (
    lat: number,
    lng: number,
    active: boolean,
    markDelivered = false
  ) => {
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          token,
          lat,
          lng,
          active,
          markDelivered,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data.status);
        setLastSent(new Date().toLocaleTimeString("es-AR"));
        setError("");
      } else {
        const err = await res.json();
        setError(err.error || "Error al enviar ubicación");
      }
    } catch {
      setError("Sin conexión al servidor");
    }
  };

  const stopAll = () => {
    if (watchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setTrackingActive(false);
    setSimulating(false);
  };

  useEffect(() => {
    return () => stopAll();
  }, []);

  const startRealGps = async () => {
    if (!("geolocation" in navigator)) {
      setError("Este navegador no soporta geolocalización.");
      return;
    }
    stopAll();
    setTrackingActive(true);
    setError("");

    // Keep screen awake on mobile while delivering
    if ("wakeLock" in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      } catch {
        // ignore if battery saver blocks wakeLock
      }
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        sendLocation(latitude, longitude, true);
      },
      (geoErr) => {
        setError(`Error GPS: ${geoErr.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
  };

  const startSimulation = () => {
    stopAll();
    setSimulating(true);
    setTrackingActive(true);
    let step = 0;
    const targetLat = destLat ?? initialLat + 0.012;
    const targetLng = destLng ?? initialLng + 0.012;

    simIntervalRef.current = setInterval(() => {
      step = Math.min(1, step + 0.08);
      const nextLat = initialLat + (targetLat - initialLat) * step;
      const nextLng = initialLng + (targetLng - initialLng) * step;
      setCoords({ lat: nextLat, lng: nextLng });
      sendLocation(nextLat, nextLng, true);
      if (step >= 1 && simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
        setSimulating(false);
      }
    }, 2500);
  };

  const handleMarkDelivered = async () => {
    stopAll();
    await sendLocation(coords.lat, coords.lng, false, true);
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    address || `${coords.lat},${coords.lng}`
  )}`;

  return (
    <div className="min-h-screen bg-[#171715] px-5 py-8 text-[#F6F1E8]">
      <div className="mx-auto max-w-md space-y-6">
        <div className="border-b border-[#37342d] pb-5">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D1B17C]">
            MODO CADETE · {orderId}
          </p>
          <h1 className="font-editorial mt-2 text-4xl">{customerName}</h1>
          {customerPhone && (
            <p className="mt-1 text-sm text-[#bdb5a8]">Tel: {customerPhone}</p>
          )}
          {address && (
            <p className="mt-2 text-sm text-[#F6F1E8]">{address}</p>
          )}
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 border border-[#D1B17C]/50 px-4 py-2 text-xs text-[#D1B17C]"
          >
            <Navigation className="h-3.5 w-3.5" />
            Abrir en Google Maps
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Live Status Card */}
        <div className="border border-[#37342d] bg-[#22211d] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#bdb5a8]">
              Estado actual
            </span>
            <span className="bg-[#D1B17C]/20 px-2.5 py-1 text-xs font-semibold uppercase text-[#D1B17C]">
              {status.replace("_", " ")}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Radio
              className={`h-5 w-5 ${
                trackingActive
                  ? "animate-pulse text-emerald-400"
                  : "text-[#686358]"
              }`}
            />
            <div className="text-xs text-[#bdb5a8]">
              <p>
                {trackingActive
                  ? simulating
                    ? "Simulando recorrido GPS..."
                    : "Transmitiendo GPS en vivo"
                  : "GPS en pausa"}
              </p>
              {lastSent && (
                <p className="text-[#D1B17C]">Último envío: {lastSent}</p>
              )}
            </div>
          </div>

          <p className="mt-3 font-mono text-[11px] text-[#686358]">
            Lat: {coords.lat.toFixed(5)} · Lng: {coords.lng.toFixed(5)}
          </p>
        </div>

        {error && (
          <p className="border border-red-500/40 bg-red-900/20 p-3 text-xs text-red-300">
            {error}
          </p>
        )}

        {/* Controls */}
        {status !== "entregado" ? (
          <div className="space-y-3">
            {!trackingActive ? (
              <button
                onClick={startRealGps}
                className="flex w-full items-center justify-center gap-2 bg-[#D1B17C] py-4 text-sm font-semibold text-[#171715]"
              >
                <Play className="h-4 w-4" />
                Iniciar reparto (GPS del celular)
              </button>
            ) : (
              <button
                onClick={stopAll}
                className="flex w-full items-center justify-center gap-2 border border-[#D1B17C] py-4 text-sm font-semibold text-[#D1B17C]"
              >
                <Pause className="h-4 w-4" />
                Pausar transmisión
              </button>
            )}

            <button
              onClick={startSimulation}
              className="w-full border border-[#464037] py-3 text-xs text-[#bdb5a8] transition hover:border-[#D1B17C] hover:text-[#F6F1E8]"
            >
              Simular recorrido (para probar desde PC)
            </button>

            <button
              onClick={handleMarkDelivered}
              className="flex w-full items-center justify-center gap-2 bg-emerald-700 py-4 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              Marcar como Entregado
            </button>
          </div>
        ) : (
          <div className="border border-emerald-500/40 bg-emerald-950/30 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-400" />
            <p className="font-editorial text-2xl">Pedido entregado</p>
            <p className="mt-1 text-xs text-[#bdb5a8]">
              El seguimiento finalizó correctamente.
            </p>
          </div>
        )}

        {/* Report Problem / Message to Owner */}
        <div className="border border-[#37342d] bg-[#22211d] p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D1B17C]">
            <AlertTriangle className="h-4 w-4" />
            Avisar al local / Reportar problema
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              "No atiende el timbre",
              "Demora por tránsito",
              "Dirección confusa",
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={async () => {
                  setSendingMsg(true);
                  try {
                    const res = await fetch("/api/orders/track", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        id: orderId,
                        token,
                        message: { text: preset, type: "problema" },
                      }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      if (data.driverMessages) setMessages(data.driverMessages);
                    }
                  } finally {
                    setSendingMsg(false);
                  }
                }}
                disabled={sendingMsg}
                className="border border-[#464037] bg-[#171715] px-2.5 py-1.5 text-[11px] text-[#F6F1E8] transition hover:border-[#D1B17C]"
              >
                {preset}
              </button>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!msgText.trim()) return;
              setSendingMsg(true);
              try {
                const res = await fetch("/api/orders/track", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    id: orderId,
                    token,
                    message: { text: msgText.trim(), type: msgType },
                  }),
                });
                if (res.ok) {
                  const data = await res.json();
                  if (data.driverMessages) setMessages(data.driverMessages);
                  setMsgText("");
                }
              } finally {
                setSendingMsg(false);
              }
            }}
            className="space-y-2.5"
          >
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMsgType("problema")}
                className={`flex-1 border py-1.5 text-xs font-medium ${
                  msgType === "problema"
                    ? "border-red-500 bg-red-900/30 text-red-200"
                    : "border-[#464037] text-[#bdb5a8]"
                }`}
              >
                Problema
              </button>
              <button
                type="button"
                onClick={() => setMsgType("info")}
                className={`flex-1 border py-1.5 text-xs font-medium ${
                  msgType === "info"
                    ? "border-[#D1B17C] bg-[#D1B17C]/20 text-[#D1B17C]"
                    : "border-[#464037] text-[#bdb5a8]"
                }`}
              >
                Aviso normal
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Escribí un mensaje para el dueño..."
                className="flex-1 border border-[#464037] bg-[#171715] px-3 py-2 text-xs text-[#F6F1E8] outline-none focus:border-[#D1B17C]"
              />
              <button
                type="submit"
                disabled={sendingMsg}
                className="flex items-center gap-1 bg-[#D1B17C] px-3.5 py-2 text-xs font-semibold text-[#171715]"
              >
                <Send className="h-3.5 w-3.5" />
                Enviar
              </button>
            </div>
          </form>

          {messages.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-[#37342d] pt-3">
              <p className="text-[10px] uppercase tracking-wider text-[#bdb5a8]">
                Mensajes enviados
              </p>
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`border px-3 py-2 text-xs ${
                    m.type === "problema"
                      ? "border-red-500/40 bg-red-950/30 text-red-200"
                      : "border-[#464037] bg-[#171715] text-[#F6F1E8]"
                  }`}
                >
                  <p>{m.text}</p>
                  <span className="mt-0.5 block text-[10px] opacity-70">
                    {new Date(m.createdAt).toLocaleTimeString("es-AR")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
