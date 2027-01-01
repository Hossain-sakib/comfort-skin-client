import { CircleAlert, CircleCheck, CircleMinus } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CloseButton } from './CloseButton';

type Outcome = 'success' | 'rejected' | 'cancelled';
const presentation = {
  success: { title: 'Success', Icon: CircleCheck },
  rejected: { title: 'Action rejected', Icon: CircleAlert },
  cancelled: { title: 'Cancelled', Icon: CircleMinus },
};

export function ActionFeedback({ outcome, message, onClose }: { outcome: Outcome; message: string; onClose: () => void }) {
  const { Icon, title } = presentation[outcome];
  return <div className="flex min-w-0 items-start gap-2 rounded-lg border border-neutral-300 bg-white p-3 text-neutral-950 shadow-lg">
    <Icon size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
    <div className="min-w-0 flex-1 text-sm wrap-anywhere" role={outcome === 'rejected' ? 'alert' : 'status'}>
      <p className="font-bold">{title}</p>
      <p className="mt-1">{message}</p>
    </div>
    <CloseButton label="Dismiss notification" onClose={onClose} />
  </div>;
}

const FeedbackContext = createContext<(outcome: Outcome, message: string) => void>(() => {});

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<{ outcome: Outcome; message: string }>();
  const notify = useCallback((outcome: Outcome, message: string) => setFeedback({ outcome, message }), []);
  useEffect(() => {
    if (!feedback || feedback.outcome === 'rejected') return;
    const timer = window.setTimeout(() => setFeedback(undefined), 7000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  return <FeedbackContext.Provider value={notify}>
    {children}
    {feedback && <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[110] md:inset-x-auto md:right-5 md:bottom-5 md:w-96 print:hidden">
      <ActionFeedback {...feedback} onClose={() => setFeedback(undefined)} />
    </div>}
  </FeedbackContext.Provider>;
}

export function useFeedback() {
  return useContext(FeedbackContext);
}
