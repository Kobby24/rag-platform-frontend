import { motion } from 'framer-motion';
import { ArrowRight, ChevronRight, Code2, KeyRound, Layers3, MessageSquareCode, MonitorSmartphone, ShieldCheck, Sparkles, UploadCloud } from 'lucide-react';
import { useState } from 'react';
import { spring } from './ui';

const steps = [
  {
    icon: UploadCloud,
    title: 'Upload Knowledge',
    description: 'Drop PDFs, TXT files, JSON docs, or product notes into a secure ingestion pipeline.',
  },
  {
    icon: KeyRound,
    title: 'Generate Secure API Key',
    description: 'Create a separate key for each project, ready to use straight away.',
  },
  {
    icon: MessageSquareCode,
    title: 'Integrate & Chat',
    description: 'Call a REST endpoint from any stack and ship AI answers powered by your own data.',
  },
];

const demoQuestions = [
  {
    question: 'How do I get an API key?',
    answer: 'Create an account, enter a project name in the dashboard, and choose Create Project.',
  },
  {
    question: 'Which files can I upload?',
    answer: 'PDF, TXT, JSON, and Markdown (.md) files.',
  },
  {
    question: 'How do I call the API?',
    answer: 'Send a POST request to /api/v1/chat with your key as a Bearer token and a JSON body containing "message".',
  },
];

export function Landing({ onSignUp }: { onSignUp: (trigger: HTMLElement) => void }) {
  const [demoIndex, setDemoIndex] = useState(0);

  return (
          <motion.main
            key="landing"
            tabIndex={-1}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mx-auto max-w-7xl px-4 pb-24 pt-8 outline-none sm:px-6 lg:px-8 lg:pt-14"
          >
            <section className="grid grid-cols-1 items-center gap-12 py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:py-14">
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="relative">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-4 py-2 text-sm text-teal-light shadow-glow">
                  <ShieldCheck className="h-4 w-4" />
                  Secure retrieval. Instant developer UX.
                </div>
                <h1 className="max-w-4xl text-balance text-5xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
                  Build AI Assistants with Your Data in Minutes.
                </h1>
                <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-400 sm:text-xl">
                  Upload docs, generate a secure API key, and instantly get a REST endpoint that answers from your knowledge base and lists its sources.
                </p>
                <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                  <button
                    onClick={(event) => onSignUp(event.currentTarget)}
                    className="group inline-flex items-center justify-center gap-2 rounded-full bg-teal px-6 py-3.5 text-base font-semibold text-white shadow-glow pressable hover:bg-teal-dark hover:shadow-[0_0_0_1px_rgba(10,124,110,0.5),0_0_50px_rgba(10,124,110,0.35)]"
                  >
                    Start Building
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                  </button>
                  <a
                    href="#test-drive"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3.5 text-base font-semibold text-white pressable hover:border-amber/60 hover:bg-white/10 hover:shadow-glow-amber"
                  >
                    Try the Demo
                    <ChevronRight className="h-4 w-4" />
                  </a>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {[
                    ['4 formats', 'PDF, TXT, JSON, and Markdown'],
                    ['1 endpoint', 'Chat over plain REST'],
                    ['Per project', 'A separate key for each app'],
                  ].map(([value, label]) => (
                    <div key={label} className="rounded-3xl border border-white/10 bg-deep-slate/75 p-4 shadow-2xl shadow-black/40">
                      <div className="text-2xl font-black text-white">{value}</div>
                      <div className="mt-1 text-sm text-slate-400">{label}</div>
                    </div>
                  ))}
                </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.08 }} className="relative">
                <div className="absolute -left-4 -top-4 h-24 w-24 rounded-full bg-teal/20 blur-3xl" />
                <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-amber/15 blur-3xl" />
                <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-deep-slate/80 p-5 shadow-[0_25px_120px_rgba(0,0,0,0.65)]">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Platform Snapshot</div>
                      <div className="mt-1 text-xl font-semibold text-white">Production-ready RAG API</div>
                    </div>
                    <div className="rounded-full border border-teal/30 bg-teal/10 px-3 py-1 text-xs text-teal-light">Example</div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4">
                    <div className="rounded-3xl border border-white/10 bg-black/40 p-4">
                      <div className="flex items-center gap-3 text-sm text-slate-300">
                        <Code2 className="h-4 w-4 text-teal-light" /> REST endpoint
                      </div>
                      <pre className="mt-4 overflow-auto rounded-2xl border border-white/10 bg-black/60 p-4 font-mono text-[0.8125rem] leading-relaxed text-slate-200">
                        <code>{`POST /api/v1/chat
Authorization: Bearer YOUR_KEY

{ "message": "Reset access?" }`}</code>
                      </pre>
                    </div>
                    <div className="rounded-3xl border border-white/10 bg-black/40 p-4">
                      <div className="flex items-center gap-3 text-sm text-slate-300">
                        <Layers3 className="h-4 w-4 text-amber" /> Sources used
                      </div>
                      <div className="mt-4 space-y-2">
                        {['Onboarding.pdf', 'API-guide.json', 'Security.txt'].map((source, index) => (
                          <div key={source} className="flex items-center justify-between rounded-2xl border border-white/10 bg-deep-slate-2/70 px-4 py-2 text-sm text-slate-300">
                            <span>{source}</span>
                            <span className="text-xs text-slate-400">#{index + 1}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

              </div>
              </motion.div>
            </section>

            <section id="how-it-works" className="scroll-mt-20 py-14 lg:py-20">
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}>
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
                    <Sparkles className="h-4 w-4 text-amber" /> How it works
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">From raw knowledge to a secure chat API in three steps.</h2>
                  <p className="mt-4 text-lg leading-relaxed text-slate-400">
                    The workflow is simple enough for an afternoon build, but structured enough for production teams.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                  {steps.map((step, index) => {
                    const Icon = step.icon;
                    return (
                      <article
                        key={step.title}
                        className="group rounded-[1.75rem] border border-white/10 bg-deep-slate/80 p-6 shadow-xl shadow-black/30"
>
                        <div className="flex items-center justify-between">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-teal/20 bg-teal/10 text-teal-light">
                            <Icon className="h-6 w-6" />
                          </div>
                          <div className="text-sm font-mono text-slate-400">0{index + 1}</div>
                        </div>
                        <h3 className="mt-6 text-xl font-semibold text-white">{step.title}</h3>
                        <p className="mt-3 leading-relaxed text-slate-400">{step.description}</p>
                        <div className="mt-6 h-px w-full bg-gradient-to-r from-teal/70 via-white/10 to-transparent" />
                      </article>
                    );
                  })}
                </div>
              </motion.div>
            </section>

            <section id="test-drive" className="scroll-mt-20 py-14 lg:py-20">
              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }}>
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber/20 bg-amber/10 px-4 py-2 text-sm text-amber">
                    <MonitorSmartphone className="h-4 w-4" /> Interactive playground
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">Test drive the RAG flow before you ship.</h2>
                  <p className="mt-4 text-lg leading-relaxed text-slate-400">
                    Pick a question to see how a chat looks. These are scripted examples. Sign up to ask about your own documents.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-6 shadow-xl shadow-black/30">
                  <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Sample questions</div>
                  <h3 className="mt-1 text-2xl font-semibold text-white">Pick a question</h3>
                  <div className="mt-6 space-y-3">
                    {demoQuestions.map((item, index) => (
                      <button
                        key={item.question}
                        onClick={() => setDemoIndex(index)}
                        aria-pressed={demoIndex === index}
                        className={`pressable flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-4 text-left text-base ${
                          demoIndex === index ? 'border-teal bg-teal/20 text-white' : 'border-white/10 bg-black/40 text-slate-200 hover:border-teal/60'
                        }`}
                      >
                        {item.question}
                        <ChevronRight className="h-4 w-4 shrink-0 text-teal-light" />
                      </button>
                    ))}
                  </div>
                </div>

                  <div className="flex min-h-[20rem] flex-col rounded-[2rem] border border-white/10 bg-deep-slate/75 shadow-xl shadow-black/30">
                    <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
                      <div>
                        <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Chat interface</div>
                        <div className="mt-1 text-2xl font-semibold text-white">Ask the assistant</div>
                      </div>
                      <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">Scripted</div>
                    </div>
                    <div aria-live="polite" className="flex-1 space-y-4 px-6 py-5">
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-3xl bg-teal px-4 py-3 text-sm leading-relaxed text-white">{demoQuestions[demoIndex].question}</div>
                    </div>
                    <motion.div key={demoIndex} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
                      <div className="max-w-[85%] rounded-3xl border border-white/10 bg-black/40 px-4 py-3 text-sm leading-relaxed text-slate-200">
                        {demoQuestions[demoIndex].answer}
                      </div>
                    </motion.div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </section>

            <section id="security" className="scroll-mt-20 py-14 lg:py-20">
              <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                <div className="rounded-[2rem] border border-white/10 bg-deep-slate/75 p-8 shadow-xl shadow-black/30">
                  <div className="inline-flex items-center gap-2 rounded-full border border-coral/20 bg-coral/10 px-4 py-2 text-sm text-coral">
                    <ShieldCheck className="h-4 w-4" /> Security built in
                  </div>
                  <h2 className="mt-5 text-3xl font-bold tracking-tight text-white">Every project is kept separate.</h2>
                  <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-400">
                    Document text is stored so it can be searched, and sent to Google Gemini to write answers. The{' '}
                    <a href="/privacy.html" className="text-teal-light underline underline-offset-4 hover:text-white">
                      privacy policy
                    </a>{' '}
                    lists everyone who handles it.
                  </p>
                  <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[
                      ['Keys we cannot read', 'A new API key is shown once. After that, we keep only a hash of it.'],
                      ['Projects kept apart', 'A search covers one project, and results are checked again before the answer.'],
                      ['Delete any time', 'Remove one file, or a whole project with its key, from your dashboard.'],
                      ['Limits on guessing', 'Repeated login attempts are blocked for a while.'],
                    ].map(([title, copy]) => (
                      <div key={title} className="rounded-3xl border border-white/10 bg-black/40 p-5">
                        <div className="text-base font-semibold text-white">{title}</div>
                        <div className="mt-2 text-sm leading-relaxed text-slate-400">{copy}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-teal/15 to-deep-slate/80 p-8 shadow-xl shadow-black/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase tracking-[0.08em] text-slate-400">Developer snippet</div>
                      <div className="mt-1 text-2xl font-semibold text-white">Ship with one endpoint</div>
                    </div>
                    <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-slate-300">JSON response</div>
                  </div>
                  <pre className="mt-6 overflow-auto rounded-[1.75rem] border border-white/10 bg-black/70 p-5 font-mono text-sm leading-relaxed text-slate-200">
{`{
  "reply": "Use Bearer auth with your project key.",
  "sources": [
    { "source": "API-guide.pdf", "page": 2 }
  ]
}`}
                  </pre>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {['Fast retrieval', 'Secure keys', 'Listed sources'].map((label) => (
                      <span key={label} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-slate-300">
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            </section>
          
            <footer className="flex flex-wrap items-center gap-x-6 border-t border-white/10 pt-6 text-sm text-slate-400">
              <span>RAG-as-a-Service</span>
              <a href="/privacy.html" className="pressable inline-flex items-center hover:text-white">Privacy</a>
              <a href="/terms.html" className="pressable inline-flex items-center hover:text-white">Terms</a>
            </footer>
          </motion.main>
  );
}
