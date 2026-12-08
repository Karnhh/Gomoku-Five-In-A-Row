// Neuro-symbolic board reading: a vision model points at the grid and the
// stones in a picture (neural), exact geometry and the rules of the game check
// the answer (symbolic), and problems are sent back for another try.
// See ../README.md for how each file maps to the course.
export * from './reader.ts';
export * from './geometry.ts';
export * from './checks.ts';
export * from './pipeline.ts';
export * from './mock.ts';
