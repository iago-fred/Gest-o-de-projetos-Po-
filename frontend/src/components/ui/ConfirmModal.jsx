import styled from "styled-components";
import Button from "./Button";
import Modal from "./Modal";

const Message = styled.p`
  font-size: 0.92rem;
  color: var(--text-secondary);
  line-height: 1.5;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 6px;
`;

export default function ConfirmModal({
  open,
  title = "Confirmar cancelamento",
  message = "Tem certeza que deseja cancelar? As alterações não salvas serão perdidas.",
  confirmLabel = "Sim, cancelar",
  cancelLabel = "Voltar",
  confirmVariant = "primary",
  onConfirm,
  onCancel,
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="400px" zIndex={60}>
      <Message>{message}</Message>
      <Actions>
        <Button type="button" variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button type="button" variant={confirmVariant} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </Actions>
    </Modal>
  );
}
