// Sidebar hover fix: defines keepOpen() and scheduleClose() used in dashboard.html
// Prevents ReferenceErrors and keeps sidebar from closing while hovered.

(() => {
  let closeTimer = null;

  function clearCloseTimer() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  // Called when mouse enters sidebar
  window.keepOpen = function keepOpen() {
    clearCloseTimer();
  };

  // Called when mouse leaves sidebar or arrow area
  window.scheduleClose = function scheduleClose(delay = 250) {
    clearCloseTimer();
    closeTimer = setTimeout(() => {
      const sidebar = document.getElementById("sidebar");
      if (!sidebar) return;
      // If you use an 'open' class, remove it. Otherwise hide inline.
      sidebar.classList.remove("open");
      sidebar.style.transform = ""; // let your CSS control it
    }, delay);
  };
})();
