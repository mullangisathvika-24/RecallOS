import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { navigate } from '@/hooks/useRoute';

const SUGGESTED_QUESTIONS = [
  'What technologies did I use in my projects?',
  'What did I learn last month?',
  'What decisions did I make recently?',
];

export default function RecallEntry() {
  const [question, setQuestion] = useState('');

  function ask(text: string) {
    const clean = text.trim();
    if (!clean) return;
    navigate(`/recall?q=${encodeURIComponent(clean)}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(question);
  }

  return (
    <section className="space-y-5 rounded-lg border border-ink-200 bg-white p-6 sm:p-8" aria-labelledby="recall-entry-title">
      <div className="space-y-2">
        <p className="eyebrow text-brand-700">Recall</p>
        <h2 id="recall-entry-title" className="font-display text-2xl text-ink-950">
          Ask what you have saved
        </h2>
        <p className="text-sm leading-relaxed text-ink-600">
          Answers come only from your own memories, and every answer points back to the entries it used.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="recall-entry-input" className="sr-only">
          Ask a question about your memories
        </label>
        <input
          id="recall-entry-input"
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="What did I decide about the launch?"
          maxLength={1000}
          className="field py-3"
        />
        <button type="submit" className="btn-primary px-5 py-3" disabled={!question.trim()}>
          Ask
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </form>

      <ul className="flex flex-col gap-1 border-t border-ink-100 pt-4 sm:flex-row sm:flex-wrap sm:gap-x-6">
        {SUGGESTED_QUESTIONS.map((text) => (
          <li key={text}>
            <button
              type="button"
              onClick={() => ask(text)}
              className="py-1 text-left text-sm text-ink-600 underline-offset-4 transition-colors hover:text-brand-800 hover:underline"
            >
              {text}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
