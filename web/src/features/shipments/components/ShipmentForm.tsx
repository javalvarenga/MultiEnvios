import {
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Typography,
  Row,
  Col,
  Space,
  Divider,
  Table,
  Popconfirm,
  App as AntApp,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  SendOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
} from "@ant-design/icons";
import { useState, useEffect } from "react";
import { createGuide } from "../../../shared/guidesStorage";
import { fetchCourierSettings } from "../../../shared/api";
import { toCourierOptions, toGuideCourierKey } from "../../../shared/couriers";
import type { GuideRecipient, GuideParcel } from "../../../shared/api";

const { Title, Paragraph, Text } = Typography;

interface PackageItem {
  key: string;
  type: string;
  content: string;
  weight: number;
  quantity: number;
}

const PACKAGE_TYPE_OPTIONS = [
  { value: "Paquete", label: "Paquete" },
  { value: "Sobre", label: "Sobre" },
  { value: "Otros", label: "Otros" },
];

let packageKeyCounter = 0;

export function ShipmentForm() {
  const { message } = AntApp.useApp();
  const [form] = Form.useForm();

  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [courierOptions, setCourierOptions] = useState<{ value: string; label: string }[]>([]);
  const [courierId, setCourierId] = useState<string>("");

  useEffect(() => {
    async function loadCouriers() {
      try {
        const settings = await fetchCourierSettings();
        // Misma correccion que GuideWizard: la fila de CAEX llega como `caex`
        // (clave de la Configuracion) y el mapeo anterior la descartaba.
        const enabledCouriers = toCourierOptions(settings);
        setCourierOptions(enabledCouriers);
        if (enabledCouriers.length > 0) {
          setCourierId(enabledCouriers[0].value);
        }
      } catch (err) {
        message.error("No se pudieron cargar los couriers habilitados");
      }
    }
    loadCouriers();
  }, [message]);

  // Campos del formulario de paquete
  const [pkgType, setPkgType] = useState<string>("Paquete");
  const [pkgContent, setPkgContent] = useState<string>("");
  const [pkgWeight, setPkgWeight] = useState<number | null>(null);
  const [pkgQuantity, setPkgQuantity] = useState<number | null>(null);

  const resetPkgFields = () => {
    setPkgType("Paquete");
    setPkgContent("");
    setPkgWeight(null);
    setPkgQuantity(null);
    setEditingKey(null);
  };

  const handleAddPackage = () => {
    if (!pkgContent.trim()) {
      message.warning("Ingrese el contenido del paquete");
      return;
    }
    if (pkgWeight === null || pkgWeight <= 0) {
      message.warning("Ingrese el peso del paquete");
      return;
    }
    if (pkgQuantity === null || pkgQuantity <= 0) {
      message.warning("Ingrese la cantidad");
      return;
    }

    if (editingKey) {
      setPackages((prev) =>
        prev.map((p) =>
          p.key === editingKey
            ? { ...p, type: pkgType, content: pkgContent.trim(), weight: pkgWeight, quantity: pkgQuantity }
            : p,
        ),
      );
    } else {
      const newPkg: PackageItem = {
        key: `pkg-${++packageKeyCounter}`,
        type: pkgType,
        content: pkgContent.trim(),
        weight: pkgWeight,
        quantity: pkgQuantity,
      };
      setPackages((prev) => [...prev, newPkg]);
    }

    resetPkgFields();
  };

  const handleEditPackage = (record: PackageItem) => {
    setEditingKey(record.key);
    setPkgType(record.type);
    setPkgContent(record.content);
    setPkgWeight(record.weight);
    setPkgQuantity(record.quantity);
  };

  const handleDeletePackage = (key: string) => {
    setPackages((prev) => prev.filter((p) => p.key !== key));
    if (editingKey === key) {
      resetPkgFields();
    }
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    if (packages.length === 0) {
      message.error("Debe agregar al menos un paquete para generar la guía");
      return;
    }
    const totalWeight = packages.reduce((sum, p) => sum + p.weight, 0);
    const totalQuantity = packages.reduce((sum, p) => sum + p.quantity, 0);
    const reference = [values.reference1, values.reference2]
      .filter(Boolean)
      .join(" · ");
    // Correccion (ShipmentForm.tsx:153): mismo defecto que GuideWizard.tsx:79;
    // department y municipality se enviaban como "" y el backend los rechaza
    // con 400. Se toman de los inputs del formulario.
    const recipient: GuideRecipient = {
      name: String(values.recipient ?? ""),
      phone: String(values.phone ?? ""),
      department: String(values.department ?? "").trim(),
      municipality: String(values.municipality ?? "").trim(),
      town: String(values.town ?? "").trim(),
      address: String(values.address ?? ""),
      reference: reference || undefined,
    };
    const parcel: GuideParcel = {
      description: packages.map((p) => p.content).join(", "),
      quantity: totalQuantity,
      codAmount: 0,
      weight: totalWeight,
      type: packages[0]?.type ?? "Paquete",
    };
    const courierOption =
      courierOptions.find((c) => c.value === courierId) ?? courierOptions[0];
    if (!courierOption) {
      message.error("Debe seleccionar un courier habilitado");
      return;
    }
    // Se envia la clave que el backend valida (`cargo_expreso` para la fila
    // `caex`), no el nombre con que la guardo la Configuracion.
    const courierKey = toGuideCourierKey(courierOption.value);
    if (!courierKey) {
      message.error("Debe seleccionar un courier habilitado");
      return;
    }
    try {
      const guide = await createGuide({
        courier: courierKey,
        courierId: Number(courierOption.value),
        recipient,
        parcel,
        status: "Pendiente",
        cost: 0,
      });
      console.log("Guía generada:", guide);
      message.success(`Guía ${guide.trackingNumber} creada con éxito`);
      form.resetFields();
      setPackages([]);
      resetPkgFields();
    } catch (err) {
      const apiMessage = err instanceof Error ? err.message : "";
      message.error(apiMessage || "No se pudo crear la guía");
    }
  };

  const packageColumns: ColumnsType<PackageItem> = [
    {
      title: "Tipo",
      dataIndex: "type",
      key: "type",
      width: 100,
    },
    {
      title: "Contenido",
      dataIndex: "content",
      key: "content",
    },
    {
      title: "Peso (lb)",
      dataIndex: "weight",
      key: "weight",
      width: 100,
      render: (w: number) => w.toFixed(2),
    },
    {
      title: "Cantidad",
      dataIndex: "quantity",
      key: "quantity",
      width: 90,
    },
    {
      title: "Acciones",
      key: "actions",
      width: 100,
      render: (_: unknown, record: PackageItem) => (
        <Space>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditPackage(record)}
          />
          <Popconfirm
            title="¿Eliminar este paquete?"
            onConfirm={() => handleDeletePackage(record.key)}
            okText="Sí"
            cancelText="No"
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <div style={{ marginBottom: 24, textAlign: "center" }}>
        <Title level={2}>Nuevo Envío</Title>
        <Paragraph type="secondary">
          Complete los datos del destinatario para generar la guía
        </Paragraph>
      </div>

      <Card>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="Courier"
            name="courier"
            initialValue="1"
            rules={[{ required: true, message: "Seleccione un courier" }]}
          >
            <Select
              value={courierId}
              onChange={setCourierId}
              options={courierOptions}
              placeholder="Seleccione un courier"
            />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Destinatario"
                name="recipient"
                rules={[{ required: true, message: "Ingrese el nombre del destinatario" }]}
              >
                <Input placeholder="Nombre completo" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Teléfono"
                name="phone"
                rules={[{ required: true, message: "Ingrese el teléfono" }]}
              >
                <Input placeholder="+502 xxxx xxxx" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Dirección Exacta"
            name="address"
            rules={[{ required: true, message: "Ingrese la dirección" }]}
          >
            <Input placeholder="Calle, Zona, Ciudad" />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Departamento"
                name="department"
                rules={[{ required: true, message: "Ingrese el departamento" }]}
              >
                <Input placeholder="Ej: Guatemala" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Municipio"
                name="municipality"
                rules={[{ required: true, message: "Ingrese el municipio" }]}
              >
                <Input placeholder="Ej: Guatemala" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Referencia 1" name="reference1">
                <Input placeholder="Ejemplo: Casa color verde" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Referencia 2" name="reference2">
                <Input placeholder="Ejemplo: Cerca de tienda X" />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          {/* Sección de Paquetes */}
          <div style={{ marginBottom: 16 }}>
            <Title level={4} style={{ marginBottom: 4 }}>
              Paquetes
            </Title>
            <Paragraph type="secondary" style={{ marginBottom: 16 }}>
              Agregue al menos un paquete, sobre u otro. Sin paquetes agregados no
              es posible generar la guía.
            </Paragraph>
          </div>

          {/* Formulario de captura de paquete */}
          <div
            style={{
              border: "1px solid #e0e0e0",
              borderRadius: 8,
              padding: 16,
              marginBottom: 16,
              background: "#fafafa",
            }}
          >
            <Row gutter={12} align="bottom">
              <Col xs={24} sm={6}>
                <label style={{ display: "block", marginBottom: 4 }}>Tipo</label>
                <Select
                  value={pkgType}
                  onChange={setPkgType}
                  options={PACKAGE_TYPE_OPTIONS}
                  style={{ width: "100%" }}
                />
              </Col>
              <Col xs={24} sm={6}>
                <label style={{ display: "block", marginBottom: 4 }}>Contenido</label>
                <Input
                  value={pkgContent}
                  onChange={(e) => setPkgContent(e.target.value)}
                  placeholder="Ej: Ropa"
                />
              </Col>
              <Col xs={24} sm={5}>
                <label style={{ display: "block", marginBottom: 4 }}>Peso (lb)</label>
                <InputNumber
                  value={pkgWeight}
                  onChange={(v) => setPkgWeight(v ?? null)}
                  min={0.01}
                  step={0.1}
                  style={{ width: "100%" }}
                  placeholder="0.00"
                />
              </Col>
              <Col xs={24} sm={4}>
                <label style={{ display: "block", marginBottom: 4 }}>Cantidad</label>
                <InputNumber
                  value={pkgQuantity}
                  onChange={(v) => setPkgQuantity(v ?? null)}
                  min={1}
                  style={{ width: "100%" }}
                  placeholder="1"
                />
              </Col>
              <Col xs={24} sm={3}>
                <Button
                  block
                  icon={<PlusOutlined />}
                  onClick={handleAddPackage}
                >
                  {editingKey ? "Actualizar" : "Agregar"}
                </Button>
              </Col>
            </Row>
            {editingKey && (
              <div style={{ marginTop: 8 }}>
                <Button type="link" size="small" onClick={resetPkgFields}>
                  Cancelar edición
                </Button>
              </div>
            )}
          </div>

          {/* Lista de paquetes agregados */}
          <Table<PackageItem>
            columns={packageColumns}
            dataSource={packages}
            rowKey="key"
            pagination={false}
            size="small"
            locale={{ emptyText: "No hay paquetes agregados" }}
            style={{ marginBottom: 16 }}
          />

          {packages.length === 0 && (
            <div style={{ marginBottom: 16 }}>
              <Text type="danger">
                Debe agregar al menos un paquete para generar la guía
              </Text>
            </div>
          )}

          <Divider />

          <Space style={{ width: "100%", justifyContent: "flex-end", marginTop: 16 }}>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SendOutlined />}
              size="large"
              disabled={packages.length === 0}
            >
              Generar Guía
            </Button>
          </Space>
        </Form>
      </Card>
    </div>
  );
}
