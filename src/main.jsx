import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { STARTER_CHOICES } from "./data/constants";
import { finishLoading, setProgress, startLoader } from "./loader";
import { fetchPokemonBatch } from "./services/pokeapi";
import "./styles.css";

/** Keep the screen up long enough for the run animation to read, but never hang on a slow API. */
const MIN_SHOW_MS = 1600;
const MAX_WAIT_MS = 8000;

async function boot() {
  const started = performance.now();
  startLoader();

  // Preload the starter Pokémon (cached), so the first screen the player sees is ready.
  const preload = fetchPokemonBatch(
    STARTER_CHOICES.map((s) => s.id),
    (done, total) => setProgress(30 + (done / total) * 65, "CATCHING POKÉMON…"),
  );
  await Promise.race([preload, new Promise((r) => setTimeout(r, MAX_WAIT_MS))]);

  const elapsed = performance.now() - started;
  if (elapsed < MIN_SHOW_MS) await new Promise((r) => setTimeout(r, MIN_SHOW_MS - elapsed));

  ReactDOM.createRoot(document.getElementById("root")).render(<App />);
  await finishLoading();
}

boot();
