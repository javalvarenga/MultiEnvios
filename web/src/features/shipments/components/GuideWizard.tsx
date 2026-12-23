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
import { fetchCourierSettings, fetchGuidePdf, fetchLocations, type LocationDepartment } from '../../../shared/api';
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
  // `id` (identificador en la API, sirve para descargar el PDF) y numero de
  // guia (el seguimiento que ve el usuario) son valores distintos.
  const [createdGuideId, setCreatedGuideId] = useState<string | null>(null);
  const [createdTrackingNumber, setCreatedTrackingNumber] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [courierOptions, setCourierOptions] = useState<{ value: string; label: string }[]>([]);
  // Catalogo departamento -> municipios que alimenta los selects en cascada.
  const [locations, setLocations] = useState<LocationDepartment[]>([]);
  // Correccion (GuideWizard.tsx:57): el departamento se leia con
  // `form.getFieldValue` al renderizar, pero elegir una opcion no vuelve a
  // renderizar el componente, asi que los municipios nunca se actualizaban y
  // el selector de municipio quedaba deshabilitado. Se guarda en estado.
  const [selectedDepartment, setSelectedDepartment] = useState<string | undefined>(undefined);

  useEffect(() => {
    fetchLocations()
      .then(setLocations)
      .catch(() => message.error("No se pudieron cargar los departamentos y municipios"));
  }, [message]);

  /** Municipios del departamento elegido (vacios si no hay seleccion). */
  const municipalityOptions = (() => {
    const found = locations.find((d) => d.name === selectedDepartment);
    return (found?.municipalities ?? []).map((name) => ({ value: name, label: name }));
  })();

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
        town: String(values.town ?? "").trim(),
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

      // La API identifica la guia por `id` (GET /api/guides/:id), no por el
      // numero de guia, asi que se guarda el id para poder descargar su PDF.
      setCreatedGuideId(guide.id);
      setCreatedTrackingNumber(guide.trackingNumber);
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

  const handleDownloadPdf = async () => {
    if (!createdGuideId) return;
    try {
      setDownloadingPdf(true);
      // Correccion (GuideWizard.tsx:157): se abria `/api/guides/pdf/<numero>`,
      // ruta que no existe y que ademas no llevaba el token que exige el
      // backend, por lo que la descarga fallaba siempre. Se pide el PDF con el
      // token y se descarga el archivo recibido.
      const blob = await fetchGuidePdf(createdGuideId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = createdTrackingNumber
        ? `guia-${createdTrackingNumber}.pdf`
        : "guia.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      message.error("No se pudo descargar la guía");
    } finally {
      setDownloadingPdf(false);
    }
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
                  rules={[{ required: true, message: "Seleccione el departamento" }]}
                >
                  <Select
                    placeholder="Seleccione un departamento"
                    options={locations.map((d) => ({ value: d.name, label: d.name }))}
                    onChange={(value: string) => {
                      setSelectedDepartment(value);
                      form.setFieldsValue({ municipality: undefined, town: undefined });
                    }}
                    data-testid="guide-department-select"
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Municipio"
                  name="municipality"
                  dependencies={['department']}
                  rules={[{ required: true, message: "Seleccione el municipio" }]}
                >
                  <Select
                    placeholder="Seleccione un municipio"
                    options={municipalityOptions}
                    disabled={municipalityOptions.length === 0}
                    onChange={() => form.setFieldsValue({ town: undefined })}
                    data-testid="guide-municipality-select"
                  />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Poblado"
                  name="town"
                  dependencies={['municipality']}
                  rules={[{ required: true, whitespace: true, message: "Ingrese el poblado" }]}
                >
                  <Input placeholder="Ej: Zona 10" data-testid="guide-town-input" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label="Teléfono adicional" name="phone2">
                  <Input placeholder="Opcional" />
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
              <strong>Departamento:</strong> {form.getFieldValue('department')} | <strong>Municipio:</strong> {form.getFieldValue('municipality')} | <strong>Poblado:</strong> {form.getFieldValue('town')}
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
              El número de seguimiento es: <strong>{createdTrackingNumber}</strong>
            </Typography>
            <Button
              variant="contained"
              color="primary"
              size="large"
              disabled={downloadingPdf}
              startIcon={downloadingPdf ? <CircularProgress size={24} /> : <DownloadOutlined />}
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
