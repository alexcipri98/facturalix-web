document.addEventListener("DOMContentLoaded", () => {
  const demoBtn = document.getElementById("demoBtn");
  const modal = document.getElementById("demoModal");
  const closeBtn = document.getElementById("closeDemo");
  const iframe = document.getElementById("demoVideo");

  if (!demoBtn) return;

  const YOUTUBE_EMBED_URL =
  "https://www.youtube.com/embed/C5udAoWbdVM" +
  "?autoplay=1" +
  "&rel=0" +
  "&vq=hd1080";

  demoBtn.addEventListener("click", (e) => {
    e.preventDefault();
    iframe.src = YOUTUBE_EMBED_URL;
    modal.style.display = "flex";
  });

  function closeModal() {
    modal.style.display = "none";
    iframe.src = ""; // parar vídeo
  }

  closeBtn.addEventListener("click", closeModal);

  modal.addEventListener("click", (e) => {
    if (e.target.classList.contains("video-modal-backdrop")) {
      closeModal();
    }
  });
});