import { Component, type ReactNode } from 'react';
import { TOWERS } from '../data/campusData';

interface BoundaryProps {
  children: ReactNode;
  onError?: () => void;
  fallback?: ReactNode;
}

export class ModelErrorBoundary extends Component<BoundaryProps> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid h-full content-center gap-3 px-6 sm:px-12">
        {this.props.fallback ?? <>
          <h2 className="text-xl font-semibold">Цветок курая</h2>
          <p role="status" className="text-sm text-ink-muted">
            Не удалось открыть 3D-макет. Проверьте поддержку WebGL в браузере.
          </p>
          <ul className="divide-y divide-border text-sm">
            {TOWERS.map((t) => (
              <li key={t.id} className="flex justify-between py-1.5">
                {t.name}
                <span className="font-mono">{t.floors} эт.</span>
              </li>
            ))}
          </ul>
        </>}
        <button
          type="button"
          className="w-fit cursor-pointer rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-ink"
          onClick={() => this.setState({ failed: false })}
        >
          Попробовать снова
        </button>
      </div>
    );
  }
}
