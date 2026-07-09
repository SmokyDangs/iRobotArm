import { useEffect, useRef } from 'react';

/**
 * ContextMenu – universelles Rechtsklick-Dropdown
 *
 * Props:
 *   x, y       – Bildschirmkoordinaten (px) wo das Menü erscheint
 *   items      – Array von { label, icon, danger, onClick, separator }
 *   onClose    – Callback wenn Menü geschlossen werden soll
 */
export default function ContextMenu({ x, y, items, onClose }) {
  const menuRef = useRef(null);

  // Schließen bei Klick außerhalb oder Escape
  useEffect(() => {
    const handleDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  // Verhindere, dass das Menü aus dem Viewport ragt
  const adjustedX = Math.min(x, window.innerWidth - 200);
  const adjustedY = Math.min(y, window.innerHeight - items.length * 38 - 16);

  return (
    <div
      ref={menuRef}
      className="ctx-menu"
      style={{ left: adjustedX, top: adjustedY }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item, i) =>
        item.separator ? (
          <div key={`sep-${i}`} className="ctx-menu-separator" />
        ) : (
          <button
            key={item.label}
            className={`ctx-menu-item ${item.danger ? 'danger' : ''}`}
            onClick={() => {
              item.onClick();
              onClose();
            }}
          >
            {item.icon && <span className="ctx-menu-icon">{item.icon}</span>}
            <span>{item.label}</span>
          </button>
        )
      )}
    </div>
  );
}
