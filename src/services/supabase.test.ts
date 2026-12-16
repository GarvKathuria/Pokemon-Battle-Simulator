import { describe, expect, it } from "vitest";
import { explainFailure } from "./supabase";

describe("explainFailure", () => {
  it("points at the likely cause", () => {
    expect(explainFailure(0, "")).toMatch(/PAUSED/);
    expect(explainFailure(401, "")).toMatch(/key rejected|Row Level Security/);
    expect(explainFailure(404, "")).toMatch(/table not found/);
    expect(explainFailure(400, 'Could not find the "pass_hash" column')).toMatch(/column mismatch/);
  });
});
