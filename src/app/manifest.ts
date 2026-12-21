// -----------------------------------------------------------------------------
// Web app manifest: tells the phone "this website can be installed as an app"
// -----------------------------------------------------------------------------
// Next.js turns this file into /manifest.webmanifest and adds the <link> tag to
// every page by itself. Android reads it to get the app's name, icon and
// colours when you choose "Install app".
//
// Important: the browser fetches this file WITHOUT your login cookies, so
// src/proxy.ts has to let it through. Otherwise the browser gets the login page
// instead, and the app can't be installed.
// -----------------------------------------------------------------------------
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    // `id` is the app's permanent identity. With it, start_url can change later
    // without the phone thinking it's a different app.
    id: '/',
    name: 'Get Better',
    short_name: 'Get Better', // shown under the icon
    description: 'A gentle daily check-in for mood, sleep, meds and more.',
    start_url: '/',
    // "standalone" = no address bar, so it looks like a normal app.
    display: 'standalone',
    // Used for the splash screen while the app starts. Same colour as --bg in
    // globals.css (light mode: a manifest can only have one colour).
    background_color: '#faf8f5',
    theme_color: '#faf8f5',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        // "maskable" = Android may cut this one into its own shape (circle,
        // rounded square...). The colour goes all the way to the edges and the
        // drawing stays in the middle, so nothing important is cut off.
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
