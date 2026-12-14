import { useEffect, useState } from 'react';

const SLIDES = [
  { title: 'Big screens for match night', text: '4K Smart TVs and speakers', image: 'tv', category: 'TV & Audio', tone: 'violet' },
  { title: 'Work from anywhere', text: 'Light laptops with fast storage', image: 'laptop', category: 'Laptops', tone: 'teal' },
  { title: 'Upgrade your home', text: 'Energy saving appliances', image: 'washer', category: 'Appliances', tone: 'rose' },
];

export default function Hero({ onCategory }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, []);
  const slide = SLIDES[index];

  return (
    <section className={`hero ${slide.tone}`}>
      <div>
        <h1>{slide.title}</h1>
        <p>{slide.text}</p>
        <button onClick={() => onCategory(slide.category)}>Shop now</button>
      </div>
      <img src={`/images/products/${slide.image}.svg`} alt="" />
      <div className="dots">
        {SLIDES.map((s, i) => (
          <button key={s.title} aria-label={`Show slide ${i + 1}`} className={i === index ? 'on' : ''} onClick={() => setIndex(i)} />
        ))}
      </div>
    </section>
  );
}
