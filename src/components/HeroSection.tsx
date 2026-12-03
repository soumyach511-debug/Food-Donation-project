import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Quote } from 'lucide-react'

interface QuoteSegment {
  text: string
  highlight?: boolean
}

const QUOTES: QuoteSegment[][] = [
  [
    { text: 'Your ' },
    { text: 'excess', highlight: true },
    { text: " could be someone's " },
    { text: 'necessity', highlight: true },
    { text: '.' },
  ],
  [
    { text: 'A little ' },
    { text: 'food', highlight: true },
    { text: ' from you, a little more ' },
    { text: 'hope', highlight: true },
    { text: ' for someone.' },
  ],
  [
    { text: "Don't waste what " },
    { text: 'someone else', highlight: true },
    { text: ' wishes to have.' },
  ],
  [
    { text: 'Every ' },
    { text: 'meal shared', highlight: true },
    { text: ' is a story of ' },
    { text: 'kindness', highlight: true },
    { text: '.' },
  ],
  [
    { text: "Let's make " },
    { text: 'hunger history', highlight: true },
    { text: ', one meal at a time.' },
  ],
  [
    { text: 'Your leftover food could become ' },
    { text: "someone's reason to smile today", highlight: true },
    { text: '.' },
  ],
  [
    { text: 'One meal can fill a stomach. One act of ' },
    { text: 'kindness', highlight: true },
    { text: ' can fill a ' },
    { text: 'heart', highlight: true },
    { text: '.' },
  ],
  [
    { text: 'Food is precious. ' },
    { text: 'Sharing it', highlight: true },
    { text: ' makes it ' },
    { text: 'priceless', highlight: true },
    { text: '.' },
  ],
  [
    { text: 'The food you ' },
    { text: 'save today', highlight: true },
    { text: " can change someone's " },
    { text: 'tomorrow', highlight: true },
    { text: '.' },
  ],
  [
    { text: "Be someone's reason to smile today. " },
    { text: 'Share a meal, share hope.', highlight: true },
  ],
  [
    { text: 'Kindness', highlight: true },
    { text: ' is best served on a plate.' },
  ],
  [
    { text: 'Together, we can turn food waste into ' },
    { text: 'nourishment', highlight: true },
    { text: ' and hunger into ' },
    { text: 'hope', highlight: true },
    { text: '.' },
  ],
]

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [visible, setVisible] = useState(true)
  const [manualTick, setManualTick] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setVisible(false)
      window.setTimeout(() => {
        setActiveIndex(prev => (prev + 1) % QUOTES.length)
        setVisible(true)
      }, 280)
    }, 5000)

    return () => window.clearInterval(timer)
  }, [manualTick])

  const handleSelectQuote = (index: number) => {
    if (index === activeIndex) return
    setManualTick(t => t + 1)
    setVisible(false)
    window.setTimeout(() => {
      setActiveIndex(index)
      setVisible(true)
    }, 260)
  }

  const currentQuote = QUOTES[activeIndex]

  return (
    <section
      className="fb-hero"
      aria-label="FoodBridge Hero"
      style={{
        backgroundImage: "url('/images/hero-food-donation.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="fb-hero-overlay" aria-hidden="true" />

      <div className="fb-hero-container">
        <div className="fb-hero-copy">
          <h1 className="fb-hero-title">
            Turn Excess Food
            <br />
            <span>Into Endless Hope.</span>
          </h1>

          <p className="fb-hero-subtitle">
            Every meal shared is a life touched.
            <br />
            Together, let&apos;s create a hunger-free world.
          </p>

          <div className="fb-quote-block" aria-live="polite">
            <div className="fb-quote-row">
              <span className="fb-quote-icon" aria-hidden="true">
                <Quote size={18} />
              </span>
              <blockquote className={visible ? 'fb-quote-text visible' : 'fb-quote-text'}>
                &ldquo;
                {currentQuote.map((seg, i) =>
                  seg.highlight ? (
                    <span key={i} className="fb-quote-softgreen">
                      {seg.text}
                    </span>
                  ) : (
                    <span key={i}>{seg.text}</span>
                  ),
                )}
                &rdquo;
              </blockquote>
            </div>

            <div className="fb-quote-dots" role="tablist" aria-label="Select inspirational quote">
              {QUOTES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`Quote ${idx + 1} of ${QUOTES.length}`}
                  className={idx === activeIndex ? 'fb-quote-dot active' : 'fb-quote-dot'}
                  onClick={() => handleSelectQuote(idx)}
                />
              ))}
            </div>
          </div>

          <div className="fb-hero-actions">
            <Link className="btn fb-btn-donate" to="/register">
              Donate Food ❤️
            </Link>
            <a className="btn fb-btn-explore" href="#how">
              Explore FoodBridge <ArrowRight size={17} />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
