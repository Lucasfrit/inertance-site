/* SPDX-License-Identifier: AGPL-3.0-or-later */
(()=>{
 const button=document.querySelector('[data-theme-toggle]');
 function apply(theme){document.documentElement.dataset.theme=theme;button.textContent=theme==='dark'?'Light mode':'Dark mode';button.setAttribute('aria-label',`Switch to ${theme==='dark'?'light':'dark'} theme`);}
 let saved;try{saved=localStorage.getItem('inertance-theme')}catch{}
 apply(['light','dark'].includes(saved)?saved:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
 button.addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';apply(theme);try{localStorage.setItem('inertance-theme',theme)}catch{}});
 const back=document.querySelector('[data-return]');
 // A same-origin opener is the live simulator tab. Retain its document, history,
 // playhead and viewport; no serialization or reload is needed.
 if(new URLSearchParams(location.search).get('from')==='app')back.addEventListener('click',e=>{try{const opener=window.opener;if(opener&&!opener.closed&&opener.location.origin===location.origin&&/\/app\/(?:index\.html)?$/.test(opener.location.pathname)){e.preventDefault();opener.focus();window.close();}}catch{ /* ordinary /app/ link is the fallback */ }});
 const links=[...document.querySelectorAll('.toc a')];
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){links.forEach(a=>{if(a.hash==='#'+entry.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}},{rootMargin:'-10% 0px -65% 0px'});document.querySelectorAll('main section[id],main article[id]').forEach(s=>observer.observe(s));}
})();
