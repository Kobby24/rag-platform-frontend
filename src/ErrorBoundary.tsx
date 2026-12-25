import { Component, ErrorInfo, ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The page crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center text-white">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="text-slate-300">Reload the page to carry on. Your projects and files are safe.</p>
        <button onClick={() => window.location.reload()} className="pressable rounded-full bg-teal px-6 py-3 font-semibold hover:bg-teal-dark">
          Reload
        </button>
      </main>
    );
  }
}
