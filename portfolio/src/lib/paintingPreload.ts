import { paintingForPath, paintingPages } from "./whimsy";
import { paintingAssets } from "./paintingAssets";

export function paintingPreloadScript(choices: Record<string, string>) {
  const entries = paintingPages.map(({ path }) => ({ path, ...paintingAssets(paintingForPath(path, choices)!) }));

  // Runs before hydration on direct visits. It uses the same sources and media
  // queries as the rendered pictures, so a phone never preloads the desktop file.
  return `try{if(localStorage.getItem('portfolio-whimsy')==='on'){var path=location.pathname;if(!path.split('/').includes('edit')){var entries=${JSON.stringify(entries)},a=entries.find(function(a){return path===a.path||(a.path.indexOf('/blog/')===0&&path.indexOf(a.path+'/')===0)});if(a){var mobile=matchMedia(a.media).matches;[mobile?a.mobile:a.desktop,mobile?a.mobileOriginal:a.original].filter(Boolean).forEach(function(src){var p=document.createElement('link');p.rel='preload';p.as='image';p.href=src;document.head.appendChild(p)})}}}}catch(e){}`;
}
