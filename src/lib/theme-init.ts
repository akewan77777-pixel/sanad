/**
 * The theme bootstrap that runs before first paint. It lives in a plain module
 * (no 'use client') on purpose: the root layout is a server component, and
 * importing this string from a client module made Next inline the client
 * reference stub into the <script>, which threw a SyntaxError on every load.
 */
export const THEME_KEY = 'ledgr:theme';

export const THEME_INIT = `(function(){try{var k='${THEME_KEY}';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches)?'light':'dark';}var r=document.documentElement;r.classList.remove('light');r.classList.remove('dark');r.classList.add(t);r.style.colorScheme=t;}catch(e){}})();`;
