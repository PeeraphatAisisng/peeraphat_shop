export function initBannerSlider(container, banners) {
  if (!container) return () => {};

  const slides = [...container.querySelectorAll('.banner-slide')];
  const dots = [...container.querySelectorAll('.dot-btn')];
  let active = 0;
  let timer;

  function setSlide(index) {
    active = index;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
    const banner = banners[index];
    if (!banner || !slides[index]) return;
    const slide = slides[index];
    const title = slide.querySelector('h3');
    const text = slide.querySelector('p');
    const note = slide.querySelector('strong');
    if (title) title.textContent = banner.title;
    if (text) text.textContent = banner.text;
    if (note) note.textContent = banner.note;
  }

  function reset() {
    clearInterval(timer);
    timer = setInterval(() => setSlide((active + 1) % slides.length), 4200);
  }

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      setSlide(Number(dot.dataset.dot));
      reset();
    });
  });

  setSlide(0);
  reset();

  return () => clearInterval(timer);
}
