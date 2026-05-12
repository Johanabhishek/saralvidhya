import { useEffect, useCallback, useState } from 'react';
import { googleTtsSpeak, googleTtsStop } from '@/services/googleTtsService';

interface Card {
  front: string;
  back: string;
}

interface Props {
  cards: Card[];
  subjectId?: string;
}

const SUBJECT_LANG: Record<string, string> = {
  pubadm_ur: 'ur-PK',
  hindi: 'hi-IN',
  telugu: 'te-IN',
};

export default function FlashcardsView({ cards, subjectId = 'english' }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [animationDirection, setAnimationDirection] = useState<'next' | 'prev' | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const lang = SUBJECT_LANG[subjectId] ?? 'en-IN';

  const totalCards = cards?.length || 0;
  const currentCard = cards[currentIndex];
  const safeFront = currentCard?.front || (currentCard as any)?.question || '';
  const cleanTitle = typeof safeFront === 'string' ? safeFront.replace(/^Flash Cards\s*-\s*/i, '') : safeFront;
  const safeBack = currentCard?.back || (currentCard as any)?.answer || '';
  const speakText = `${cleanTitle}. ${safeBack}`;

  const clampIndex = (nextIndex: number) => {
    if (nextIndex < 0) return 0;
    if (nextIndex >= totalCards) return totalCards - 1;
    return nextIndex;
  };

  const prevCard = useCallback(() => {
    if (currentIndex === 0 || isAnimating) return;
    setAnimationDirection('prev');
    setIsAnimating(true);
    setCurrentIndex((current) => clampIndex(current - 1));
    window.setTimeout(() => {
      setIsAnimating(false);
      setAnimationDirection(null);
    }, 380);
  }, [currentIndex, isAnimating]);

  const nextCard = useCallback(() => {
    if (currentIndex === totalCards - 1 || isAnimating) return;
    setAnimationDirection('next');
    setIsAnimating(true);
    setCurrentIndex((current) => clampIndex(current + 1));
    window.setTimeout(() => {
      setIsAnimating(false);
      setAnimationDirection(null);
    }, 380);
  }, [currentIndex, isAnimating, totalCards]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        prevCard();
      } else if (e.key === 'ArrowRight') {
        nextCard();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prevCard, nextCard]);

  // Removed flipped state reset

  // Stop TTS on unmount
  useEffect(() => () => googleTtsStop(), []);

  const handleSpeak = () => {
    if (speakingIdx === currentIndex) {
      googleTtsStop();
      setSpeakingIdx(null);
      return;
    }
    googleTtsStop();
    googleTtsSpeak(
      speakText,
      lang,
      () => setSpeakingIdx(currentIndex),
      () => setSpeakingIdx(null),
    );
  };

  if (!cards || !Array.isArray(cards) || cards.length === 0) {
    return <p>No flashcards available for this chapter.</p>;
  }

  return (
    <div className="flashcards-rich flashcards-fast">
      {/* Read aloud button at top right */}
      <div className="read-aloud-tool-pill read-aloud-tool-pill--transport" style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 10 }}>
        <div className="read-aloud-play-cluster">
          <button
            onClick={handleSpeak}
            className="read-aloud-play-btn"
            type="button"
            aria-label={speakingIdx === currentIndex ? 'Stop reading' : 'Read aloud'}
            data-label={speakingIdx === currentIndex ? 'Stop' : 'Read aloud'}
          >
            {speakingIdx === currentIndex ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '2px' }}>
                <path d="M8 5v14l11-7z"/>
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="flashcards-stage">
        <button
          type="button"
          className="flashcard-nav-button"
          onClick={prevCard}
          disabled={currentIndex === 0}
          aria-label="Previous card"
        >
          ←
        </button>

        <div className="flashcard-frame single-face">
          <div
            key={currentIndex}
            className={`flashcard-content-static ${animationDirection ? `flashcard-animate-flip-${animationDirection}` : ''}`}
          >
            <div className="flashcard-top-row">
              <span className="card-counter">{currentIndex + 1} / {totalCards}</span>
            </div>
            <div className="flashcard-scroll-area">
              <div className="flashcard-section question-section">
                <div className="flashcard-title">{cleanTitle}</div>
              </div>
              <div className="flashcard-separator"></div>
              <div className="flashcard-section answer-section">
                <div className="flashcard-back-content">{safeBack}</div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="flashcard-nav-button"
          onClick={nextCard}
          disabled={currentIndex === totalCards - 1}
          aria-label="Next card"
        >
          →
        </button>
      </div>


      <div className="flashcard-progress-bar">
        <div className="flashcard-progress-fill" style={{ width: `${((currentIndex + 1) / totalCards) * 100}%` }} />
      </div>
    </div>
  );
}
