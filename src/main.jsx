import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./ErrorBoundary";
import { STARTER_CHOICES } from "./data/constants";
import { reportProgress, runLoader } from "./loader";
import { fetchPokemonBatch } from "./services/pokeapi";
import "./styles.css";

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
