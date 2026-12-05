import { KokoroTTS } from "kokoro-js";
const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
const out = process.argv[2];
const lines = [
  ["af_heart","You said you cut load time by 40%. What did you try first that didn't work?"],
  ["am_michael","We added a cache in front of the API first. It should've been fine, but the numbers barely moved."],
  ["af_heart","So what did the profile actually show?"],
];
for (const [i,[voice,t]] of lines.entries()) {
  const a = await tts.generate(t, { voice });
  await a.save(`${out}/line${i}.wav`);
  console.log(i, voice, (a.audio.length/a.sampling_rate).toFixed(2)+"s");
}
