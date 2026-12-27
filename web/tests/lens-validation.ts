// Lens validation gate (run via: npx tsx tests/lens-validation.ts)
import { ALL_LENSES } from "../lib/intelligence/lenses";
import { validateLens } from "../lib/intelligence/lenses/framework";

const problems = ALL_LENSES.flatMap(validateLens);
console.log(problems.length ? problems : "all lenses valid");
console.log(ALL_LENSES.map((l) => `${l.id}:${l.principles.length}p/${l.frameworks.length}f/${l.limitations.length}lim/${l.exercises.length}ex`).join(" "));
if (ALL_LENSES.length !== 7 || problems.length) process.exit(1);
