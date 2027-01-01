import type { Gray } from "../engine/image.ts";
/** Where pictures come from: the tablet's camera, cut to the shape the checker was measured with. */
export const size = { w: 1600, h: 1200 }, small = { w: 160, h: 120 };
const sheet = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true })!; };
export class Camera {
  private full = sheet(size.w, size.h);
  private tiny = sheet(small.w, small.h);
  readonly stream: MediaStream;
  private video: HTMLVideoElement;
  private constructor(stream: MediaStream, video: HTMLVideoElement) { this.stream = stream; this.video = video; }
  static async open(video: HTMLVideoElement): Promise<Camera> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't use the camera here. The page has to be open over https.");
    let s: MediaStream; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } } }); }
    catch (e) { const n = (e as Error).name; throw new Error(n === "NotAllowedError" ? "The camera is blocked. Allow it for this page in the browser's settings, then try again." : n === "NotFoundError" ? "This device has no camera." : "The camera is busy in another app. Close that app, then try again."); }
    video.srcObject = s; await video.play(); return new Camera(s, video);
  }
  /** The short side of the picture. Under 1,000 points small print is hard to read. */
  get short() { return Math.min(this.video.videoWidth, this.video.videoHeight); }
  private draw(g: CanvasRenderingContext2D) { const { videoWidth: vw, videoHeight: vh } = this.video, { width: w, height: h } = g.canvas, k = Math.min(vw / w, vh / h); g.drawImage(this.video, (vw - w * k) / 2, (vh - h * k) / 2, w * k, h * k, 0, 0, w, h); return g.getImageData(0, 0, w, h); }
  picture(): ImageData { return this.draw(this.full); }
  peek(): Gray { const p = this.draw(this.tiny), d = new Float32Array(small.w * small.h); for (let i = 0; i < d.length; i++) d[i] = 0.299 * p.data[i * 4] + 0.587 * p.data[i * 4 + 1] + 0.114 * p.data[i * 4 + 2]; return { ...small, d }; }
  close() { for (const t of this.stream.getTracks()) t.stop(); this.video.srcObject = null; }
}
export function jpeg(p: ImageData): Promise<Blob> { const c = document.createElement("canvas"); c.width = p.width; c.height = p.height; c.getContext("2d")!.putImageData(p, 0, 0); return new Promise((yes, no) => c.toBlob((b) => (b ? yes(b) : no(new Error("The picture could not be saved."))), "image/jpeg", 0.85)); }
let sound: AudioContext | undefined;
/** A short high note for a pass, two long low ones for anything else. The screen says the same, so nobody has to hear it. */
export function ring(good: boolean) {
  try { sound ??= new AudioContext(); const at = sound.currentTime; for (const [hz, from, long] of good ? [[1320, 0, 0.09]] : [[330, 0, 0.28], [262, 0.34, 0.4]]) { const o = sound.createOscillator(), g = sound.createGain(); o.type = good ? "sine" : "square"; o.frequency.value = hz; g.gain.setValueAtTime(good ? 0.25 : 0.12, at + from); g.gain.exponentialRampToValueAtTime(0.001, at + from + long); o.connect(g).connect(sound.destination); o.start(at + from); o.stop(at + from + long); } } catch { /* a tablet without sound still shows the answer */ }
}
