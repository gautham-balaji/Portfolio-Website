/** What handy-voice does with a sentence, as its README and tests describe it. */
export interface Phrase {
  id: string;
  said: string;
  /** What lands in the text field. */
  types: string;
  then: 'send' | 'tab' | 'nothing';
  because: string;
}

export const PHRASES: readonly Phrase[] = [
  {
    id: 'send',
    said: 'Sounds good. Send.',
    types: 'Sounds good.',
    then: 'send',
    because: '“Send” on its own at the end means press Enter, so the message goes out.',
  },
  {
    id: 'type',
    said: 'I will send it tomorrow.',
    types: 'I will send it tomorrow.',
    then: 'nothing',
    because: 'Here “send” is part of the sentence, so it gets typed and nothing goes out.',
  },
  {
    id: 'tab',
    said: 'Jarvis, new tab.',
    types: '',
    then: 'tab',
    because: 'Say “Jarvis” first and it runs a command. Nothing gets typed.',
  },
];
