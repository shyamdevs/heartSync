# For Kelly in Bloom

Next.js 15 App Router, React 19 and Lenis. The page uses TypeScript components and a browser-side JavaScript animation controller. The flower renderer, song and fonts ship locally.

## Local development

Use Node.js 22 and run these commands from the folder containing package.json in Windows PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:3000. Scroll to the seed and hold it until the bloom starts. Try zooming, opening the language list and scrolling to the final quote. If the browser blocks audio, tap the sound button.

On macOS or Linux use npm instead of npm.cmd. The matching SWC WebAssembly fallback is included for systems where native SWC cannot load.

## Production

Run `npm run build` and then `npm run preview` to serve the static export locally. Open the address printed by the preview command.

For Vercel, push the extracted files to GitHub with package.json at the repository root. Import that repository, choose Next.js and keep the default build and output settings. No environment variables are needed. Keep the repo private if you want to limit access to the source. The deployed site has no password protection.

## Personalization

- Edit the opening and story in components/Story.tsx and the closing quote in components/FlowerControls.tsx.
- The header lives in app/page.tsx. Styles live in app/globals.css.
- lib/bloom.js handles playback, gestures and the animation timeline. lib/messages.json contains the language list. The 3D renderer includes its own flower data.
- Replace public/bloom.mp3 to change the track.

The flower renderer in public/rose.js was adapted from Omar (@roadtrip_ao), https://github.com/devREPO-work/for-her. Keep the notices in the renderer.
