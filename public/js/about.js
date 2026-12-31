// About cards: deal in when seen, then tilt toward the cursor
{
  const block = document.querySelector("#about");
  const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add("in");
  }), { threshold: .15 });
  for (const card of block.querySelectorAll(".card")) {
    seen.observe(card);
    card.addEventListener("pointermove", (e) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - .5) * 12}deg`);
      card.style.setProperty("--rx", `${(.5 - (e.clientY - box.top) / box.height) * 12}deg`);
      card.style.setProperty("--up", "-8px");
    });
    card.addEventListener("pointerleave", () => ["--rx", "--ry", "--up"].forEach((name) => card.style.removeProperty(name)));
  }
  const watch = () => {
    const box = block.getBoundingClientRect();
    document.body.classList.toggle("in-about", box.top < 60 && box.bottom > 60);
  };
  addEventListener("scroll", watch, { passive: true });
  watch();
}
