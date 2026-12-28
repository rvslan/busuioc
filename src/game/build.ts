// When this copy of the game was built, and from which commit, for the about sheet's last line (main.ts).
// scripts/build-pages.ts writes the real values into the built public/game/build.js on every build: the
// commit Vercel builds (on Vercel the build is the deploy), or locally git's. These stand in until then,
// and the about sheet leaves the line out.
export const BUILT: { date: string; commit: string } = { date: '', commit: '' };
