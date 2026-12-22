import React from 'react';
import { RefreshCw } from 'lucide-react';
import { BrandMark } from '../branding/BrandMark';

/**
 * Captura errores de renderizado en React para evitar pantallas en blanco
 * durante la atención en caja o cocina.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Se produjo un problema inesperado en la interfaz.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[UI ErrorBoundary]', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-cream-100 p-4">
          <div className="w-full max-w-md animate-pop-in rounded-[2rem] border-2 border-brand-100 bg-white p-8 text-center shadow-card">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[1.6rem] bg-blush shadow-[0_14px_26px_-16px_rgba(225,29,63,0.6)]">
              <BrandMark className="h-14 w-14" />
            </div>
            <h1 className="mb-2 text-2xl font-bold text-ink-900">
              Algo salió mal en esta pantalla
            </h1>
            <p className="mb-6 text-sm font-medium leading-relaxed text-ink-600">
              El servidor local y los pedidos guardados están seguros. Recarga la pantalla para
              continuar trabajando.
            </p>
            <div className="mb-6 break-words rounded-2xl border-2 border-brand-100 bg-cream-100 p-3 text-xs font-semibold text-ink-500">
              Detalle: {this.state.errorMessage}
            </div>
            <button type="button" onClick={this.handleReload} className="btn-touch btn-primary w-full">
              <RefreshCw className="h-5 w-5" aria-hidden="true" />
              Recargar pantalla ahora
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
