import React, { useState, useEffect } from 'react';
import {
  Stepper,
  Step,
  StepLabel,
  Button,
  Box,
  Typography,
  Paper,
  Divider,
  CircularProgress
} from '@mui/material';
import {
  Form,
  Input,
  InputNumber,
  Select,
  Row,
  Col,
  Space,
  App as AntApp,
} from 'antd';
import { SendOutlined, DownloadOutlined, LeftOutlined } from '@ant-design/icons';
import { createGuide } from '../../../shared/guidesStorage';
import { fetchCourierSettings } from '../../../shared/api';
import { toCourierOptions, toGuideCourierKey } from '../../../shared/couriers';
import type { GuideRecipient, GuideParcel } from '../../../shared/api';

const PACKAGE_TYPE_OPTIONS = [
  { value: "Paquete", label: "Paquete" },
  { value: "Sobre", label: "Sobre" },
  { value: "Otros", label: "Otros" },
];

export function GuideWizard() {
  const { message } = AntApp.useApp();
  const [activeStep, setActiveStep] = useState(0);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [createdGuideId, setCreatedGuideId] = useState<string | null>(null);
  const [courierOptions, setCourierOptions] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    async function loadCouriers() {
      try {
        const settings = await fetchCourierSettings();
        // La Configuracion guarda CAEX con la clave `caex` (ConfigScreen.tsx) y
        // el mapeo anterior solo reconocia `cargo_expreso`/el nombre visible,
        // por lo que descartaba la fila y el selector quedaba vacio.
        const enabledCouriers = toCourierOptions(settings);
        setCourierOptions(enabledCouriers);
        if (enabledCouriers.length > 0) {
          // initialValue solo se evalua al montar, con la lista aun vacia: se
          // preselecciona la primera opcion cuando la carga termina.
          form.setFieldsValue({ courier: enabledCouriers[0].value });
        }
      } catch (err) {
        message.error("No se pudieron cargar los couriers habilitados");
      }
    }
    loadCouriers();
  }, [message, form]);

  const handleNext = () => setActiveStep((prev) => prev + 1);
  const handleBack = () => setActiveStep((prev) => prev - 1);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const reference = [values.reference1, values.reference2]
        .filter(Boolean)
        .join(" · ");

      // Correccion (GuideWizard.tsx:79): department y municipality se enviaban
      // hardcodeados como "" y el backend (guideController.ts:65-72) los exige
      // como texto no vacio, respondiendo 400 "El departamento es requerido" /
      // "El municipio es requerido", por lo que la guia nunca se creaba.
      const recipient: GuideRecipient = {
        name: String(values.recipient ?? ""),
        phone: String(values.phone ?? ""),
        department: String(values.department ?? "").trim(),
        municipality: String(values.municipality ?? "").trim(),
        address: String(values.address ?? ""),
        reference: reference || undefined,
      };

      const parcel: GuideParcel = {
        description: String(values.pkgContent ?? ""),
        quantity: values.pkgQuantity || 1,
        codAmount: 0,
        weight: values.pkgWeight || 0,
        type: values.pkgType ?? "Paquete",
      };

      const courierOption = courierOptions.find((c) => c.value === values.courier) ?? courierOptions[0];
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

      const guide = await createGuide({
        courier: courierKey,
        courierId: Number(courierOption.value),
        recipient,
        parcel,
        status: "Pendiente",
        cost: 0,
      });

      setCreatedGuideId(guide.trackingNumber);
      message.success(`Guía ${guide.trackingNumber} creada con éxito`);
      handleNext();
    } catch (error) {
      // Correccion (GuideWizard.tsx:116): todo error de la API se mostraba como
      // "complete todos los campos obligatorios", ocultando el 400 real del
      // backend. `form.validateFields()` lanza su propio objeto de validacion;
      // cualquier otro error se muestra con el mensaje que devolvio la API.
      if (error && typeof error === "object" && "errorFields" in error) {
        message.error("Por favor, complete todos los campos obligatorios");
        return;
      }
      const apiMessage = error instanceof Error ? error.message : "";
      message.error(apiMessage || "No se pudo crear la guía");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!createdGuideId) return;
    window.open(`/api/guides/pdf/${createdGuideId}`, '_blank');
  };

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Form form={form} layout="vertical">
            <Form.Item
              label="Courier"
              name="courier"
              initialValue={courierOptions.length > 0 ? courierOptions[0].value : undefined}
              rules={[{ required: true, message: "Seleccione un courier" }]}
            >
              <Select options={courierOptions} data-testid="guide-courier-select" />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Destinatario"
                  name="recipient"
                  rules={[{ required: true, message: "Ingrese el nombre" }]}
                >
                  <Input placeholder="Nombre completo" data-testid="guide-recipient-input" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Teléfono"
                  name="phone"
                  rules={[{ required: true, message: "Ingrese el teléfono" }]}
                >
                  <Input placeholder="+502 xxxx xxxx" data-testid="guide-phone-input" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item
              label="Dirección Exacta"
              name="address"
              rules={[{ required: true, message: "Ingrese la dirección" }]}
            >
              <Input placeholder="Calle, Zona, Ciudad" data-testid="guide-address-input" />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Departamento"
                  name="department"
                  rules={[{ required: true, message: "Ingrese el departamento" }]}
                >
                  <Input placeholder="Ej: Guatemala" data-testid="guide-department-input" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Municipio"
                  name="municipality"
                  rules={[{ required: true, message: "Ingrese el municipio" }]}
                >
                  <Input placeholder="Ej: Guatemala" data-testid="guide-municipality-input" />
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
          </Form>
        );
      case 1:
        return (
          <Form form={form} layout="vertical">
            <Form.Item
              label="Tipo de Paquete"
              name="pkgType"
              initialValue="Paquete"
              rules={[{ required: true }]}
            >
              <Select options={PACKAGE_TYPE_OPTIONS} />
            </Form.Item>
            <Form.Item
              label="Contenido"
              name="pkgContent"
              rules={[{ required: true, message: "Ingrese el contenido" }]}
            >
              <Input placeholder="Ej: Ropa, Electrónicos" data-testid="guide-content-input" />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Peso (lb)"
                  name="pkgWeight"
                  rules={[{ required: true, message: "Ingrese el peso" }]}
                >
                  <InputNumber style={{ width: '100%' }} min={0.1} step={0.1} data-testid="guide-weight-input" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Cantidad"
                  name="pkgQuantity"
                  initialValue={1}
                  rules={[{ required: true, message: "Ingrese la cantidad" }]}
                >
                  <InputNumber style={{ width: '100%' }} min={1} />
                </Form.Item>
              </Col>
            </Row>
          </Form>
        );
      case 2:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>Revisión de Datos</Typography>
            <Divider />
            <Form.Item label="Destinatario" noStyle>
              <Typography variant="body1">
                <strong>Nombre:</strong> {form.getFieldValue('recipient')}
              </Typography>
            </Form.Item>
            <Typography variant="body2" color="textSecondary" style={{ marginBottom: 16 }}>
              <strong>Dirección:</strong> {form.getFieldValue('address')}
              </Typography>
            <Typography variant="body2" color="textSecondary" style={{ marginBottom: 16 }}>
              <strong>Departamento:</strong> {form.getFieldValue('department')} | <strong>Municipio:</strong> {form.getFieldValue('municipality')}
              </Typography>
            <Divider />
            <Typography variant="h6" gutterBottom>Detalle del Paquete</Typography>
            <Typography variant="body1">
              <strong>Contenido:</strong> {form.getFieldValue('pkgContent')}
              </Typography>
            <Typography variant="body2">
              <strong>Peso:</strong> {form.getFieldValue('pkgWeight')} lb | <strong>Cantidad:</strong> {form.getFieldValue('pkgQuantity')}
              </Typography>
          </Box>
        );
      case 3:
        return (
          <Box textAlign="center" py={4}>
            <Typography variant="h5" gutterBottom>¡Guía Generada!</Typography>
            <Typography variant="body1" mb={3}>
              El número de seguimiento es: <strong>{createdGuideId}</strong>
            </Typography>
            <Button
              variant="contained"
              color="primary"
              size="large"
              startIcon={<DownloadOutlined />}
              onClick={handleDownloadPdf}
            >
              Descargar Guía PDF
            </Button>
          </Box>
        );
      default:
        return null;
    }
  };

  return (
    <Paper elevation={3} style={{ maxWidth: 800, margin: '0 auto', padding: '16px', borderRadius: 16 }}>
      <Typography variant="h4" align="center" gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
        Nuevo Envío
      </Typography>
      <Stepper activeStep={activeStep} style={{ marginBottom: 32 }} sx={{ '& .MuiStepLabel-label': { fontSize: { xs: '0.75rem', sm: '0.875rem' } } }}>
        <Step><StepLabel>Datos de Guía</StepLabel></Step>
        <Step><StepLabel>Paquete</StepLabel></Step>
        <Step><StepLabel>Revisión</StepLabel></Step>
        <Step><StepLabel>Descarga</StepLabel></Step>
      </Stepper>

      <Box sx={{ minHeight: 300, padding: { xs: 0, sm: 16 } }}>
        {renderStepContent(activeStep)}
      </Box>

      <Divider sx={{ my: 4 }} />

      <Box display="flex" justifyContent="space-between">
        <Button
          disabled={activeStep === 0 || activeStep === 3}
          onClick={handleBack}
          startIcon={<LeftOutlined />}
        >
          Atrás
        </Button>
        
        {activeStep < 3 && (
          <Button
            variant="contained"
            color="primary"
            disabled={loading}
            onClick={activeStep === 2 ? handleSubmit : handleNext}
            endIcon={activeStep === 2 ? <SendOutlined /> : null}
          >
            {loading ? <CircularProgress size={24} /> : (activeStep === 2 ? 'Confirmar y Crear' : 'Siguiente')}
          </Button>
        )}
      </Box>
    </Paper>
  );
}
