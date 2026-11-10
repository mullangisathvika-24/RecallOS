import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import CategoryTag from '@/components/CategoryTag';
import StatusPanel from '@/components/StatusPanel';
import { navigate } from '@/hooks/useRoute';
import { formatDate } from '@/lib/format';
import { recallMemories, type RecallResult } from '@/services/memoryAiService';

interface RecallEntry {
  id: number;
  question: string;
  status: 'loading' | 'done' | 'error';
  result?: RecallResult;
  error?: string;
}

interface RecallPageProps {
  initialQuestion: string;
}

export default function RecallPage({ initialQuestion }: RecallPageProps) {
  const [question, setQuestion] = useState('');
  const [entries, setEntries] = useState<RecallEntry[]>([]);
  const nextId = useRef(1);
  const askedInitial = useRef(false);

  const ask = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const id = nextId.current++;
    setEntries((current) => [{ id, question: clean, status: 'loading' }, ...current]);
    try {
      const result = await recallMemories(clean);
      setEntries((current) => current.map((e) => (e.id === id ? { ...e, status: 'done', result } : e)));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'The question could not be answered. Try again.';
      setEntries((current) => current.map((e) => (e.id === id ? { ...e, status: 'error', error: message } : e)));
    }
  }, []);

  useEffect(() => {
    if (initialQuestion && !askedInitial.current) {
      askedInitial.current = true;
      void ask(initialQuestion);
    }
  }, [initialQuestion, ask]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(question);
    setQuestion('');
  }

  return (
    <>
      <PageHeader
        eyebrow="Recall"
        title="Ask your memories"
        description="Answers come only from what you have saved. Every answer lists the memories it drew on, so you can check them."
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="recall-question" className="sr-only">
          Ask a question about your memories
        </label>
        <input
          id="recall-question"
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={1000}
          placeholder="What did I learn last month?"
          className="field py-3"
        />
        <button type="submit" className="btn-primary px-5 py-3" disabled={!question.trim()}>
          Ask
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </form>

      {entries.length === 0 ? (
        <div className="mt-12">
          <StatusPanel
            kind="empty"
            title="No questions yet"
            message="Try asking about a project, a decision or something you learned. Questions like 'last month' search by date."
          />
        </div>
      ) : (
        <ol className="mt-12 space-y-14">
          {entries.map((entry) => (
            <RecallItem key={entry.id} entry={entry} />
          ))}
        </ol>
      )}
    </>
  );
}

function RecallItem({ entry }: { entry: RecallEntry }) {
  return (
    <li className="animate-fade-up space-y-5">
      <h2 className="font-display text-xl text-ink-950">{entry.question}</h2>

      {entry.status === 'loading' && <StatusPanel kind="loading" title="Searching your memories..." />}

      {entry.status === 'error' && (
        <p role="alert" className="border-l-2 border-danger-500 pl-4 text-sm text-danger-700">
          {entry.error}
        </p>
      )}

      {entry.status === 'done' && entry.result && <RecallResultView result={entry.result} />}
    </li>
  );
}

function RecallResultView({ result }: { result: RecallResult }) {
  return (
    <div className="space-y-8">
      {result.answer ? (
        <div className="max-w-2xl space-y-2 border-l-2 border-brand-600 pl-5">
          <p className="eyebrow">Answer from your memories</p>
          <p className="whitespace-pre-wrap text-base leading-[1.6] text-ink-900">{result.answer}</p>
        </div>
      ) : (
        result.note && (
          <p className="flex max-w-2xl items-start gap-2.5 text-sm leading-relaxed text-ink-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sand-600" strokeWidth={1.75} aria-hidden="true" />
            {result.note}
          </p>
        )
      )}

      {result.references.length > 0 && (
        <section className="space-y-4" aria-label="Memories used">
          <p className="eyebrow">{result.answer ? 'Sources' : 'Matching memories'}</p>
          <ul className="divide-y divide-ink-200 border-y border-ink-200">
            {result.references.map((reference, index) => (
              <li key={reference.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/memories/${reference.id}`)}
                  className="group flex w-full items-start gap-4 py-4 text-left transition-colors hover:bg-white/70 sm:px-3"
                >
                  <span className="w-7 shrink-0 pt-0.5 font-display text-lg text-ink-500">[{index + 1}]</span>
                  <span className="min-w-0 flex-1 space-y-1.5">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <CategoryTag category={reference.category} />
                      <span className="text-xs text-ink-500">{formatDate(reference.createdAt)}</span>
                    </span>
                    <span className="block font-medium text-ink-950 group-hover:text-brand-800">{reference.title}</span>
                    {reference.excerpt && (
                      <span className="block text-sm leading-relaxed text-ink-600">{reference.excerpt}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
