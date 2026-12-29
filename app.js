/* Productive compatibility loader
   The repository's complete application code is in script.js.
   This file loads it under the filename expected by the live page.
*/
(function () {
  "use strict";

  var existing = document.querySelector('script[data-productive-main-script]');
  if (existing) return;

  var script = document.createElement("script");
  script.src = new URL("script.js", document.baseURI).href;
  script.defer = true;
  script.dataset.productiveMainScript = "true";
  script.onerror = function () {
    console.error("Productive could not load script.js. Check that script.js is in the repository root.");
  };
  document.head.appendChild(script);
})();
