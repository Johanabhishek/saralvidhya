export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
}

/**
 * Heuristically parses a markdown string into a list of multiple-choice questions.
 * Expects formats like:
 * 1. Question text
 * A) Option 1
 * B) Option 2
 * C) Option 3
 * D) Option 4
 * Answer: A (or true/false statement with explanation)
 * Explanation: ...
 */
export function parseQuestionBank(markdownText: string): QuizQuestion[] {
  if (!markdownText) return [];

  const questions: QuizQuestion[] = [];
  // Split the markdown by standard numbered question starts (e.g. "1.", "2.", "1. ")
  // We use a regex that looks for newline followed by number followed by dot
  const blocks = markdownText.split(/(?=\n\s*\d+\.\s+)/);

  for (const block of blocks) {
    if (!block.trim() || !/^\s*\d+\.\s+/.test(block)) continue;

    // First line is usually the question
    const lines = block.split('\n').map(l => l.trim()).filter(l => l);
    const qLine = lines[0].replace(/^\d+\.\s*/, '').replace(/\*\*([^*]+)\*\*/g, '$1');

    // Find options: A) B) C) D) or - or bullet points
    const options: string[] = [];
    let optRegex = /^([A-D][\)\.]|-|\*)\s+(.+)/i;
    let fallbackOptionsStarted = false;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (/answer/i.test(line) || /جواب/i.test(line)) break; // stop at answer line (Urdu: جواب)

      const match = line.match(optRegex);
      if (match) {
        options.push(match[2].trim());
      } else if (fallbackOptionsStarted) {
        // sometimes options are just listed without letters
        options.push(line.replace(/^[-\*]\s*/, '').trim());
      }
    }

    if (options.length === 0) {
      // LLM might have not used bullets for options before the Answer line
      // Try fetching lines between Q line and Answer line
      const ansIndex = lines.findIndex(l => /answer/i.test(l) || /جواب/i.test(l));
      if (ansIndex > 1) {
        for (let i = 1; i < ansIndex; i++) {
          const clean = lines[i].replace(/^[a-dA-D][\)\.]\s+/, '').replace(/^[-\*]\s*/, '').trim();
          if (clean) options.push(clean);
        }
      }
    }

    // Ensure we have something
    if (options.length < 2) continue; // Not a valid MCQ

    // Find answer and explanation
    let answerIndex = 0;
    let explanation = "";

    const ansLineIdx = lines.findIndex(l => /answer/i.test(l) || /جواب/i.test(l) || /correct/i.test(l) || /صحیح/i.test(l));
    if (ansLineIdx !== -1) {
      const ansText = lines[ansLineIdx];
      // Try to find letter A, B, C, or D in the answer text
      const letterMatch = ansText.match(/(?:Answer|جواب).*?([A-D])/i);
      if (letterMatch) {
         const letter = letterMatch[1].toUpperCase();
         if (letter === 'A') answerIndex = 0;
         else if (letter === 'B') answerIndex = 1;
         else if (letter === 'C') answerIndex = 2;
         else if (letter === 'D') answerIndex = 3;
      } else {
        // If no explicit letter, check if an option is a substring of the answer text
        const bestMatch = options.findIndex(opt => ansText.includes(opt));
        if (bestMatch !== -1) answerIndex = bestMatch;
      }

      // Everything after answer line is explanation
      const expLineIdx = lines.findIndex(l => /explanation/i.test(l) || /وضاحت/i.test(l));
      if (expLineIdx !== -1) {
         explanation = lines.slice(expLineIdx).join(' ').replace(/^(Explanation|وضاحت)[\s:]*/i, '').trim();
      } else {
         explanation = lines.slice(ansLineIdx + 1).join(' ').trim();
      }
    }

    questions.push({
      q: qLine,
      options: options.slice(0, 4), // max 4
      answer: answerIndex >= 0 && answerIndex < options.length ? answerIndex : 0,
      explanation: explanation || "No explanation provided."
    });
  }

  return questions;
}
