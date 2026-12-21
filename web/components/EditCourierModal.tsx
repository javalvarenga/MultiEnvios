import { useEffect } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  Button,
  Space,
} from "antd";

export interface CourierConfig {
  key: string;
  name: string;
  service: string;
  description: string;
  status: string;
  integration: string;
  remitente: string;
  usuario: string;
  password: string;
  originTown: string;
  originAddress: string;
  originPhone: string;
  sender: string;
  creditCode: string;
  printFormat: string;
  host: string;
  soapActionGenerateGuide: string;
  soapActionCancelGuide: string;
}

interface EditCourierModalProps {
  open: boolean;
  courier: CourierConfig | null;
  /** Indica que hay una petición de guardado en curso. */
  saving?: boolean;
  onClose: () => void;
  onSave: (updated: CourierConfig) => void;
}

export function EditCourierModal({
  open,
  courier,
  saving = false,
  onClose,
  onSave,
}: EditCourierModalProps) {
  const [form] = Form.useForm<CourierConfig>();

  useEffect(() => {
    if (open && courier) {
      form.setFieldsValue(courier);
    }
  }, [open, courier, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (courier) {
        const isActive = values.status === "Activa";
        onSave({
          ...courier,
          ...values,
          status: isActive ? "Activa" : "Inactiva",
          integration: isActive ? "Integración activa" : "Integración pendiente",
        });
      }
    } catch {
      // validation errors handled by form
    }
  };

  return (
    <Modal
      title={`Editar courier: ${courier?.name ?? ""}`}
      open={open}
      onCancel={onClose}
      footer={
        <Space>
          <Button onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="primary" onClick={handleOk} loading={saving}>
            Guardar
          </Button>
        </Space>
      }
      width={640}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={courier ?? undefined}
      >
        <Form.Item name="status" label="Estado de la integración">
          <Select
            options={[
              { value: "Activa", label: "Activa" },
              { value: "Inactiva", label: "Inactiva" },
            ]}
          />
        </Form.Item>
        <Form.Item name="remitente" label="Remitente">
          <Input />
        </Form.Item>
        <Form.Item name="sender" label="Sender">
          <Input />
        </Form.Item>
        <Form.Item name="usuario" label="Usuario">
          <Input />
        </Form.Item>
        <Form.Item name="password" label="Contraseña">
          <Input.Password />
        </Form.Item>
        <Form.Item name="creditCode" label="Código de crédito">
          <Input />
        </Form.Item>
        <Form.Item name="printFormat" label="Formato de impresión">
          <Select
            options={[
              { value: "1", label: "1" },
              { value: "2", label: "2" },
              { value: "4", label: "4" },
            ]}
          />
        </Form.Item>
        <Form.Item name="originTown" label="Código poblado origen">
          <Input />
        </Form.Item>
        <Form.Item name="originAddress" label="Dirección origen">
          <Input />
        </Form.Item>
        <Form.Item name="originPhone" label="Teléfono origen">
          <Input />
        </Form.Item>
        <Form.Item name="host" label="Host del servicio">
          <Input placeholder="https://api.courier.com" />
        </Form.Item>
        <Form.Item name="soapActionGenerateGuide" label="URL servicio de generación">
          <Input placeholder="/guias/generar" />
        </Form.Item>
        <Form.Item name="soapActionCancelGuide" label="URL servicio de cancelación">
          <Input placeholder="/guias/cancelar" />
        </Form.Item>
      </Form>
    </Modal>
  );
}