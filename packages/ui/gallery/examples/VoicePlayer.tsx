import { RecordingDot, VoicePlayer } from "../../src";

export const about = { group: "Content", order: 6, height: 280, width: 760 } as const;

/** Twelve seconds of a soft hum that rises and falls like somebody talking, made here so that there is something to play. */
function hum() {
  const rate = 8000;
  const seconds = 12;
  const count = rate * seconds;
  const bytes = new Uint8Array(44 + count);
  const view = new DataView(bytes.buffer);
  const peaks = Array.from({ length: 96 }, () => 0);
  const text = (at: number, letters: string) => {
    for (let i = 0; i < letters.length; i++) bytes[at + i] = letters.charCodeAt(i);
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + count, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, count, true);
  for (let i = 0; i < count; i++) {
    const t = i / rate;
    const quiet = Math.sin(t * 1.15) > -0.75 ? 1 : 0.06;
    const loud = Math.max(0, 0.55 + 0.45 * Math.sin(t * 9 + 2 * Math.sin(t * 1.7))) * quiet;
    const bar = Math.floor((i / count) * peaks.length);
    bytes[44 + i] = 128 + Math.round(38 * loud * Math.sin(2 * Math.PI * (150 * t + 3 * Math.sin(t * 2.3))));
    peaks[bar] = Math.max(peaks[bar] ?? 0, loud);
  }
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { seconds, peaks, url: `data:audio/wav;base64,${btoa(raw)}` };
}
const sound = hum();
const visit = Array.from({ length: 96 }, (_, i) => {
  const wave = Math.abs(Math.sin(i * 0.61) * Math.cos(i * 0.17) + Math.sin(i * 2.3) * 0.28);
  return Math.round((0.12 + wave * 0.8 * (i % 17 > 13 ? 0.15 : 1)) * 100) / 100;
});

export default () => (
  <div className="col">
    <div>
      <p className="cap">Press play, or press the picture of the sound to jump</p>
      <VoicePlayer {...sound} />
    </div>
    <div>
      <p className="cap">Kitchen visit, printers. A note whose sound is not on this device</p>
      <VoicePlayer seconds={94} peaks={visit} bars={88} />
    </div>
    <div>
      <p className="cap">While a recording runs, this leads back to it from anywhere</p>
      <RecordingDot seconds={42} onOpen={() => {}} />
    </div>
  </div>
);
