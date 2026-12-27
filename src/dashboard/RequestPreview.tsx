import { ClipboardCopy } from 'lucide-react';
import { BASE_URL } from '../api';
import { card, eyebrow, pillButton } from '../ui';
import type { AddToast } from './types';

function buildCurl(message: string) {
  const body = JSON.stringify({ message: message.trim() || 'Ask a question about your documents' });
  return `curl -X POST "${BASE_URL}/api/v1/chat" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${body.replace(/'/g, "'\\''")}'`;
}

export function RequestPreview({ message, addToast }: { message: string; addToast: AddToast }) {
  const curl = buildCurl(message);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(curl);
      addToast('success', 'Copied', 'Replace YOUR_API_KEY with your project key.');
    } catch {
      addToast('error', 'Copy failed', 'Your browser blocked copying.');
    }
  };

  return (
    <div className={card}>
      <div className="flex items-center justify-between">
        <div>
          <div className={eyebrow}>cURL</div>
          <h2 className="mt-1 text-xl font-semibold text-white">Call it from your app</h2>
        </div>
        <button onClick={() => void copy()} className={pillButton}>
          <ClipboardCopy className="h-4 w-4" />
          Copy
        </button>
      </div>
      <pre className="mt-5 overflow-auto rounded-[1.5rem] border border-white/10 bg-black/70 p-5 font-mono text-sm leading-relaxed text-slate-200">{curl}</pre>
      <p className="mt-4 text-sm leading-relaxed text-slate-400">
        Use the key you saved when you created the project. Call the API from your server, not from a web page, so nobody can read the key.
      </p>
    </div>
  );
}
