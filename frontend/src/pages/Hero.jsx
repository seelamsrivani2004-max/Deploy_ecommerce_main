import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CookingPot,
  Gem,
  Headphones,
  Shirt,
} from "lucide-react";
import { formatCurrency } from "../utils/currency";

const offers = [
  {
    id: "fashion",
    eyebrow: "STYLE THAT FEELS LIKE YOU",
    title: "Fresh looks for every day",
    offer: "UP TO 50% OFF",
    description: "Explore new-season fashion for women, men and kids.",
    action: "Explore fashion",
    icon: Shirt,
    theme: "fashion",
  },
  {
    id: "jewellery",
    eyebrow: "A LITTLE EXTRA SPARKLE",
    title: "Make every moment shine",
    offer: `DEALS FROM ${formatCurrency(1766.55)}`,
    description: "Discover jewellery and thoughtful finishing touches.",
    action: "Discover jewellery",
    icon: Gem,
    theme: "jewellery",
  },
  {
    id: "kitchen",
    eyebrow: "GOOD FOOD STARTS HERE",
    title: "Make room for something delicious",
    offer: "SAVE UP TO 35%",
    description: "Find kitchen essentials made for everyday cooking.",
    action: "Shop kitchen",
    icon: CookingPot,
    theme: "kitchen",
  },
  {
    id: "gadgets",
    eyebrow: "UPGRADE YOUR EVERYDAY",
    title: "Big ideas. Brilliant gadgets.",
    offer: "SPECIAL ONLINE OFFERS",
    description: "Shop audio, smart devices and more must-have tech.",
    action: "Explore gadgets",
    icon: Headphones,
    theme: "gadgets",
  },
];

const Hero = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeOffer = offers[activeIndex];
  const OfferIcon = activeOffer.icon;

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % offers.length);
    }, 4500);
    return () => window.clearInterval(intervalId);
  }, []);

  const showOffer = (index) => {
    setActiveIndex((index + offers.length) % offers.length);
  };

  const scrollToCategories = () => {
    document
      .getElementById("shop-categories")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="promo-section" aria-label="Special offers">
      <div className="container">
        <div
          className={`promo-slide promo-${activeOffer.theme}`}
          key={activeOffer.id}
          aria-live="polite"
        >
          <div className="promo-copy">
            <span className="promo-eyebrow">{activeOffer.eyebrow}</span>
            <h1>{activeOffer.title}</h1>
            <span className="promo-offer">{activeOffer.offer}</span>
            <p>{activeOffer.description}</p>
            <button
              type="button"
              className="btn btn-light rounded-pill px-4 fw-semibold"
              onClick={scrollToCategories}
            >
              {activeOffer.action}
              <ArrowRight size={17} className="ms-2" />
            </button>
          </div>
          <div className="promo-art" aria-hidden="true">
            <span className="promo-orbit promo-orbit-one" />
            <span className="promo-orbit promo-orbit-two" />
            <div className="promo-icon-card">
              <OfferIcon size={118} strokeWidth={1.3} />
            </div>
            <div className="promo-floating-tag">
              <span>CLICKMART</span>
              <strong>Good finds. Great prices.</strong>
            </div>
          </div>

          <button
            type="button"
            className="promo-arrow promo-prev"
            aria-label="Previous offer"
            onClick={() => showOffer(activeIndex - 1)}
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            className="promo-arrow promo-next"
            aria-label="Next offer"
            onClick={() => showOffer(activeIndex + 1)}
          >
            <ArrowRight size={20} />
          </button>
          <div className="promo-dots" aria-label="Choose an offer">
            {offers.map((offer, index) => (
              <button
                type="button"
                key={offer.id}
                className={`promo-dot ${
                  index === activeIndex ? "active" : ""
                }`}
                aria-label={`Show offer ${index + 1}: ${offer.title}`}
                aria-current={index === activeIndex}
                onClick={() => showOffer(index)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
