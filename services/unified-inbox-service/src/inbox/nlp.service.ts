import { Injectable, Logger } from '@nestjs/common';
const Sentiment = require('sentiment');

export interface SentimentAnalysisResult {
  score: number;
  comparative: number;
  label: 'highly_negative' | 'negative' | 'neutral' | 'positive' | 'highly_positive';
  isEscalated: boolean;
  tokens: string[];
  words: string[];
}

@Injectable()
export class NlpService {
  private readonly logger = new Logger(NlpService.name);
  private sentimentAnalyzer: any;

  constructor() {
    this.sentimentAnalyzer = new Sentiment();
  }

  /**
   * Analyzes the sentiment of a given text string.
   * Uses the 'sentiment' npm package to score the text based on AFINN-165.
   */
  public analyzeText(text: string): SentimentAnalysisResult {
    if (!text || text.trim() === '') {
      return {
        score: 0,
        comparative: 0,
        label: 'neutral',
        isEscalated: false,
        tokens: [],
        words: [],
      };
    }

    try {
      const result = this.sentimentAnalyzer.analyze(text);
      
      // The score is an absolute integer, comparative is score / number of words
      const { score, comparative, tokens, words } = result;
      
      let label: SentimentAnalysisResult['label'] = 'neutral';
      let isEscalated = false;

      // Determine the label based on comparative score (average sentiment per word)
      if (comparative <= -1.5 || score <= -5) {
        label = 'highly_negative';
        isEscalated = true; // Auto-escalate highly negative messages
      } else if (comparative < -0.2) {
        label = 'negative';
      } else if (comparative > 1.5 || score >= 5) {
        label = 'highly_positive';
      } else if (comparative > 0.2) {
        label = 'positive';
      }

      this.logger.debug(`Analyzed text: Score=${score}, Comparative=${comparative.toFixed(2)}, Label=${label}`);

      return {
        score,
        comparative,
        label,
        isEscalated,
        tokens,
        words,
      };
    } catch (error) {
      this.logger.error(`Failed to analyze sentiment: ${error.message}`, error.stack);
      // Fallback
      return {
        score: 0,
        comparative: 0,
        label: 'neutral',
        isEscalated: false,
        tokens: [],
        words: [],
      };
    }
  }
}
