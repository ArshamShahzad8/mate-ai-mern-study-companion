import Button from './Button';

export default function Modal({ title, children, onClose, actions }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">X</button>
        </div>
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-actions">{actions}</div>}
      </section>
    </div>
  );
}

export function ConfirmModal({ title, message, onCancel, onConfirm, busy }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      actions={(
        <>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>{busy ? 'Working...' : 'Delete'}</Button>
        </>
      )}
    >
      <p>{message}</p>
    </Modal>
  );
}
