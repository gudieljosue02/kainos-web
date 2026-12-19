/* Builds ../prototipos/hero-ayer-hoy-cine.html, a single self-contained file.
   Run: npm install && npm run build */
import { build } from "esbuild";
import fs from "fs";

const r = await build({ entryPoints: ["src/engine.js"], bundle: true, minify: true, format: "iife", target: "es2019", write: false, legalComments: "none" });
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const fonts = fs.readFileSync("../prototipos/organismo-final-cinta-3d.html", "utf8").split("\n").slice(9, 21).join("\n");
const scene = JSON.parse(fs.readFileSync("scene.json", "utf8"));
const embed = (p) => {
  const ext = p.split(".").pop().toLowerCase();
  const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/" + ext;
  return "data:" + mime + ";base64," + fs.readFileSync(p).toString("base64");
};
scene.plate = embed(scene.plate);
if (scene.tablet) scene.tablet.src = embed(scene.tablet.src);
const out = fs.readFileSync("template.html", "utf8")
  .replace("{{FONTS}}", () => fonts)
  .replace("{{SCENE}}", () => JSON.stringify(scene))
  .replace("{{BUNDLE}}", () => js);
fs.writeFileSync("../prototipos/hero-ayer-hoy-cine.html", out);
console.log("hero-ayer-hoy-cine.html", (out.length / 1024).toFixed(0) + " KB");
