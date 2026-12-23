import { useUI } from '../../store/ui';
import { tr } from '../../lib/i18n';

export function LoadingScreen() {
  const lang = useUI(s => s.lang);
  return (
    <div className="loading" role="status">
      <svg className="loading-mark" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 54V28L32 10l22 18v26" /><path d="M24 54V40h16v14" /></svg>
      <span>{tr('loading', lang)}</span>
    </div>
  );
}
