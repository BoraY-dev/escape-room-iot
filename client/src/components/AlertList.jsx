import { useEffect, useRef, useState } from "react";
import { formatTime } from "../game/format.js";

const LABELS = { hintRequested: "Hráči žádají o nápovědu", timeExpired: "Čas hry vypršel", gatewayOffline: "Gateway je offline", deviceOffline: "Zařízení je offline" };

export default function AlertList({ alertList = [], devicesById = {} }) {
  const audio = useRef(null);
  const seenHint = useRef(null);
  const [sound, setSound] = useState(false);
  const [soundError, setSoundError] = useState(false);
  const hint = alertList.find((alert) => alert.type === "hintRequested")?.at;
  useEffect(() => () => { audio.current?.close().catch(() => {}); }, []);
  useEffect(() => {
    if (!hint || seenHint.current === hint) return;
    seenHint.current = hint;
    if (!sound || audio.current?.state !== "running") return;
    const ctx = audio.current;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    oscillator.start(); oscillator.stop(ctx.currentTime + 0.4);
  }, [hint, sound]);

  async function toggleSound() {
    if (sound) { setSound(false); return; }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!audio.current || audio.current.state === "closed") audio.current = new AudioContext();
      await audio.current.resume();
      setSound(audio.current.state === "running");
      setSoundError(audio.current.state !== "running");
    } catch { setSoundError(true); }
  }
  return (
    <section aria-label="Upozornění hry">
      <button className="link" aria-pressed={sound} onClick={toggleSound}>{sound ? "Vypnout zvuk nápovědy" : "Zapnout zvuk nápovědy"}</button>
      {soundError && <p className="muted">Prohlížeč nepovolil zvuk. Upozornění se nadále zobrazují na obrazovce.</p>}
      <div aria-live="polite" className="game-alerts">
        {alertList.map((alert) => <div key={`${alert.type}:${alert.deviceId ?? ""}`} className={`alert alert-warning ${alert.type === "hintRequested" ? "game-hint" : ""}`}>
          <div><strong>{LABELS[alert.type] ?? alert.type}</strong>
            {alert.deviceId && <span> — {devicesById[alert.deviceId]?.name ?? alert.deviceId}</span>}
            {(alert.at || alert.since) && <div>{formatTime(alert.at ?? alert.since)}</div>}
          </div>
        </div>)}
      </div>
    </section>
  );
}
