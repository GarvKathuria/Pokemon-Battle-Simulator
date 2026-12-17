import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./ErrorBoundary";
import { reportMissingEnv } from "./config";
import { STARTER_CHOICES } from "./data/constants";
import { reportProgress, runLoader } from "./loader";
import { fetchPokemonBatch } from "./services/pokeapi";
import { supaHealthCheck } from "./services/supabase";
import "./styles.css";

// Hide any image that fails to load (instead of the browser's grey broken-image box).
// Capture phase, because image load/error events don't bubble.
document.addEventListener(
  "error",
  (e) => {
    if (e.target instanceof HTMLImageElement) e.target.dataset.broken = "";
  },
  true,
);
document.addEventListener(
  "load",
  (e) => {
    if (e.target instanceof HTMLImageElement) delete e.target.dataset.broken;
  },
  true,
);

reportMissingEnv();

// Log Supabase connectivity (and the reason if it fails) to the browser console.
supaHealthCheck();

// Real work behind the intro: preload the starter Pokémon (cached after the first visit).
const work = fetchPokemonBatch(
  STARTER_CHOICES.map((s) => s.id),
  (done, total) => reportProgress(done / total),
);

// Mount the game underneath the overlay as soon as data is ready, then play the finale.
work.finally(() =>
  ReactDOM.createRoot(document.getElementById("root")).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  ),
);
runLoader(work);
