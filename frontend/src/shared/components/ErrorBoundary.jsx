import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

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
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-8 text-center">
            <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 mb-2">
              Algo salió mal en esta pantalla
            </h1>
            <p className="text-slate-600 text-sm mb-6">
              El servidor local y los pedidos guardados están seguros. Recarga la pantalla para
              continuar trabajando.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-6 text-xs text-slate-500 break-words">
              Detalle: {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-touch w-full bg-brand-600 hover:bg-brand-700 text-white shadow-sm"
            >
              <RefreshCw className="w-5 h-5" />
              Recargar pantalla ahora
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
