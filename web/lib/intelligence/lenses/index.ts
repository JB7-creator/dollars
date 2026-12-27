// ============================================================================
// LENS REGISTRY — the seven intelligence layers in one place.
// The orchestrator imports ALL_LENSES from here; selection (keyword scoring,
// 'full board') lives in ../orchestrator. Attribution doctrine for every lens
// is documented in ./framework and agent-blueprint/06-BOARD-DOCTRINE.md.
// ============================================================================
import type { Lens } from "./framework";
import { strategyLens } from "./strategy";
import { businessLens } from "./business";
import { operationsLens } from "./operations";
import { productLens } from "./product";
import { engineeringLens } from "./engineering";
import { leverageLens } from "./leverage";
import { behaviourLens } from "./behaviour";

export const ALL_LENSES: Lens[] = [
  strategyLens,
  businessLens,
  operationsLens,
  productLens,
  engineeringLens,
  leverageLens,
  behaviourLens,
];

// Re-export the framework types (and the validator) for consumers of lenses.
export type { Lens, Principle, DecisionFramework, AttributionClass } from "./framework";
export { validateLens } from "./framework";
