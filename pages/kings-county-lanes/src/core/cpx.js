/* cpx: the controller prompt (vendor/controller-prompt.js, Place of Sands 1.0's, byte for byte), started before the game.
   It draws the hand-over flash, the "Controller's in" chip and the can't-draw card, keeps the back guard on consoles
   and TVs, and knows each console browser's buttons. The game's own PADS (core/input.js) reads the pads and tells it
   what happens. A plain script, so it runs before the modules, as Place of Sands starts it. */
(function () {
  try {
    window.CPX = ControllerPrompt.start({
      url: 'https://hessvacio.com/pages/kings-county-lanes/',     /* the phone code's address */
      poll: false, autoTitle: false, storageKey: 'kcl_prompt',
      place: 'the alley', roles: { jump: 'bowls', act: 'acts', menu: 'opens the menu', menuShort: 'Menu' },      /* the alley's words, not Place of Sands' (Totals, the block) */
      words: { xbox: { plaque: { wait: 'Controller moving a pointer? Hold the Menu button and Edge hands it to the game.' } } }
    });
  } catch (e) { window.CPX = undefined; try { console.warn('Kings County Lanes: the controller prompt did not start', e); } catch (e2) {} }
  /* the title's line, while the alley loads (main.js keeps it after): the hand-over on an Xbox, nothing on a phone */
  try {
    var h = document.getElementById('padHint'), l = window.CPX ? String(window.CPX.plaqueLine() || '') : '';
    if (h && window.CPX && window.CPX.view().pad !== 'in') { h.textContent = l; h.hidden = !l; }
  } catch (e) {}
  /* A press the browser also turns into a click (a Switch's A clicks whatever its pointer is on) is that press over
     again: while a pad button the game uses is down, and for 150 ms after (PADS tells the prompt), a mouse press or a
     click the browser made is dropped. On the Switch the click can land before the game has read the pad at all, so
     there the pad is read at the click itself. Clicks the page makes itself (the game's own .click()) are never touched. */
  function padDown() {
    try {
      var l = navigator.getGamepads ? navigator.getGamepads() : null; if (!l) return false;
      for (var i = 0; i < l.length; i++) { var p = l[i]; if (!p || p.connected === false || p.mapping !== 'standard' || !p.buttons) continue;
        for (var b = 0; b < 4; b++) { var x = p.buttons[b]; if (x && (x.pressed === true || x.value > 0.5)) return true; } }
    } catch (e) {}
    return false;
  }
  function echo(e) {
    try {
      if (e.isTrusted !== true || !window.CPX) return;
      if (!(e.type === 'click' || e.type === 'mousedown' || e.pointerType === 'mouse')) return;
      if (window.CPX.isEcho() || (window.CPX.lane === 'reserved' && padDown())) { e.preventDefault(); e.stopImmediatePropagation(); }
    } catch (x) {}
  }
  if (window.addEventListener) { window.addEventListener('pointerdown', echo, true); window.addEventListener('mousedown', echo, true); window.addEventListener('click', echo, true); }
})();
