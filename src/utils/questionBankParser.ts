export interface ParsedQa {
  question: string;
  answer: string;
}

export interface QuestionBankEntry {
  id: string;
  subjectId: string;
  subjectName: string;
  chapterNumber: number;
  chapterName: string;
  question: string;
  shortAnswer: string;
  longAnswer: string;
}

function normalizeText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function parseUniversal(markdown: string): ParsedQa[] {
    const lines = markdown.split(/\r?\n/);
    const questions: string[] = [];
    const answers: string[] = [];
    
    let mode: 'q' | 'a' = 'q';
    let currentText = '';
    let currentType: 'q' | 'a' | null = null;
    
    const pushCurrent = () => {
        if (currentType === 'q' && currentText.trim()) questions.push(currentText);
        if (currentType === 'a' && currentText.trim()) answers.push(currentText);
        currentText = '';
        currentType = null;
    };
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const lowerLine = line.toLowerCase();
        
        // Mode switching to Answer
        const isAnswerHeading = lowerLine.match(/^(?:#+|\*\*).*(?:answer key|جوابات|نمونہ جوابات|خاکہ جوابات)/i) || 
                                lowerLine.replace(/^[#*\s-]+|[*\s-:]+$/g, '') === 'answers';
                                
        // Mode switching to Question
        const isQuestionHeading = lowerLine.match(/^(?:#+|\*\*).*(?:part|section|حصہ)/i) || 
                                  lowerLine.match(/^(?:#+|\*\*).*(?:questions?|سوالات)/i);

        if (isAnswerHeading && !isQuestionHeading) {
            pushCurrent();
            mode = 'a';
            continue;
        }
        
        if (isQuestionHeading) {
            pushCurrent();
            mode = 'q';
            continue;
        }
        
        // Numbered list items (e.g. "1. What is...")
        const numMatch = line.match(/^\d+\.\s+(.+)$/);
        if (numMatch) {
            pushCurrent();
            currentType = mode;
            currentText = numMatch[1];
            continue;
        }
        
        // Inline answers (e.g. "* **Model Answer:** ...")
        const inlineMatch = line.match(/^(?:[-*]\s*)?\*\*(?:Model Answer|Answer):\*\*\s*(.+)$/i) || 
                            line.match(/^(?:[-*]\s*)?(?:Model Answer|Answer):\s*(.+)$/i);
        if (inlineMatch) {
            pushCurrent();
            currentType = 'a';
            currentText = inlineMatch[1];
            continue;
        }
        
        // Continuation lines
        if (currentType && line.length > 0 && !line.startsWith('---') && !line.match(/^(?:#+|\*\*)/)) {
            currentText += '\n' + line;
        }
    }
    pushCurrent();
    
    const result: ParsedQa[] = [];
    const maxLen = Math.max(questions.length, answers.length);
    for (let i = 0; i < maxLen; i++) {
        const q = questions[i] ? normalizeText(questions[i]) : '';
        const a = answers[i] ? normalizeText(answers[i]) : '';
        if (q) {
            result.push({ question: q, answer: a });
        }
    }
    
    return result;
}

export function parseQuestionBankMarkdown(markdown: string, subjectId: string, subjectName: string, chapterNumber: number, chapterName: string): QuestionBankEntry[] {
  const parsed = parseUniversal(markdown);
  
  return parsed.map((p, index) => ({
    id: `${subjectId}-${chapterNumber}-${index}`,
    subjectId,
    subjectName,
    chapterNumber,
    chapterName,
    question: p.question,
    shortAnswer: p.answer,
    longAnswer: p.answer
  }));
}
