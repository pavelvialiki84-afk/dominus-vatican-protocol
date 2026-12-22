/* Suggest a reading language locally, without redirects or storage. */
(()=>{'use strict';
 const suggestion=document.getElementById('hub-suggestion');
 if(!suggestion||location.hash)return;
 const labels={"en":"Read in English","de":"Auf Deutsch lesen","fr":"Lire en français","it":"Leggi in italiano","es":"Leer en español","ru":"Читать на русском","nl":"Lees in het Nederlands","pl":"Czytaj po polsku","pt-BR":"Leia em português do Brasil"};
 const possible=(navigator.languages?.length?navigator.languages:[navigator.language]).filter(Boolean);
 const lang=possible.map(v=>{const base=v.toLowerCase().split('-')[0];return base==='pt'?'pt-BR':base;}).find(v=>Object.prototype.hasOwnProperty.call(labels,v));
 if(!lang)return;
 const href='#read-'+lang.toLowerCase();
 if(!document.getElementById(href.slice(1)))return;
 const link=document.createElement('a');link.href=href;link.lang=lang;link.textContent=labels[lang];
 suggestion.append(link);suggestion.hidden=false;
})();
