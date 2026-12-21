import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createShipment, type PackageInput, type PackageType } from "../api/shipments";
import { fetchCourierSettings, type CourierSettings } from "../api/settings";

const PACKAGE_TYPES: { value: PackageType; label: string }[] = [
  { value: "package", label: "Paquete" },
  { value: "envelope", label: "Sobre" },
  { value: "other", label: "Otros" },
];

interface WizardState {
  recipientName: string;
  address: string;
  phone: string;
  reference1: string;
  courierId: string;
  pkgType: PackageType;
  pkgContent: string;
  pkgWeight: string;
  pkgQuantity: string;
}

const initialState: WizardState = {
  recipientName: "",
  address: "",
  phone: "",
  reference1: "",
  courierId: "",
  pkgType: "package",
  pkgContent: "",
  pkgWeight: "",
  pkgQuantity: "",
};

export default function ShipmentWizard() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<WizardState>(initialState);
  const [submitting, setSubmitting] = useState(false);
  const [guideId, setGuideId] = useState<string | null>(null);
  const [courierOptions, setCourierOptions] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    async function loadCouriers() {
      try {
        const settings = await fetchCourierSettings();
        const enabledCouriers = settings
          .filter((s) => s.isEnabled)
          .map((s) => ({
            value: s.courier,
            label: s.courier,
          }));
        setCourierOptions(enabledCouriers);
        if (enabledCouriers.length > 0) {
          setFormData((prev) => ({ ...prev, courierId: enabledCouriers[0].value }));
        }
      } catch (err) {
        Alert.alert("Error", "No se pudieron cargar los couriers habilitados");
      }
    }
    loadCouriers();
  }, []);

  const updateField = (field: keyof WizardState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const nextStep = () => setStep((s) => s + 1);
  const prevStep = () => setStep((s) => s - 1);

  const validateStep1 = () => {
    if (!formData.recipientName.trim() || !formData.address.trim()) {
      Alert.alert("Validación", "Por favor complete el nombre y la dirección");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.pkgContent.trim()) {
      Alert.alert("Validación", "Ingrese el contenido del paquete");
      return false;
    }
    const weight = parseFloat(formData.pkgWeight);
    const quantity = parseInt(formData.pkgQuantity, 10);
    if (isNaN(weight) || weight <= 0) {
      Alert.alert("Validación", "Ingrese un peso válido");
      return false;
    }
    if (isNaN(quantity) || quantity < 1) {
      Alert.alert("Validación", "Ingrese una cantidad válida");
      return false;
    }
    return true;
  };

  const handleCreateShipment = async () => {
    setSubmitting(true);
    try {
      const shipment = await createShipment({
        recipientName: formData.recipientName.trim(),
        address: formData.address.trim(),
        packages: [
          {
            type: formData.pkgType,
            content: formData.pkgContent.trim(),
            weight: parseFloat(formData.pkgWeight),
            quantity: parseInt(formData.pkgQuantity, 10),
          },
        ],
      });
      setGuideId(shipment.id);
      setStep(4);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo crear el envío";
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <View>
            <Text style={styles.sectionTitle}>Datos de la Guía</Text>
            <Text style={styles.label}>Destinatario</Text>
            <TextInput
              style={styles.input}
              value={formData.recipientName}
              onChangeText={(v) => updateField("recipientName", v)}
              placeholder="Nombre completo"
            />
            <Text style={styles.label}>Teléfono</Text>
            <TextInput
              style={styles.input}
              value={formData.phone}
              onChangeText={(v) => updateField("phone", v)}
              placeholder="+502 xxxx xxxx"
              keyboardType="phone-pad"
            />
            <Text style={styles.label}>Dirección Exacta</Text>
            <TextInput
              style={styles.input}
              value={formData.address}
              onChangeText={(v) => updateField("address", v)}
              placeholder="Calle, Zona, Ciudad"
            />
            <Text style={styles.label}>Referencia</Text>
            <TextInput
              style={styles.input}
              value={formData.reference1}
              onChangeText={(v) => updateField("reference1", v)}
              placeholder="Ej: Casa color verde"
            />
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={() => validateStep1() && nextStep()}
            >
              <Text style={styles.submitBtnText}>Siguiente</Text>
            </TouchableOpacity>
          </View>
        );
      case 2:
        return (
          <View>
            <Text style={styles.sectionTitle}>Datos del Paquete</Text>
            <View style={styles.typeRow}>
              {PACKAGE_TYPES.map((t) => (
                <TouchableOpacity
                  key={t.value}
                  style={[styles.typeBtn, formData.pkgType === t.value && styles.typeBtnActive]}
                  onPress={() => updateField("pkgType", t.value)}
                >
                  <Text style={[styles.typeBtnText, formData.pkgType === t.value && styles.typeBtnTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Contenido</Text>
            <TextInput
              style={styles.input}
              value={formData.pkgContent}
              onChangeText={(v) => updateField("pkgContent", v)}
              placeholder="Ej: Ropa"
            />
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Peso (lb)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.pkgWeight}
                  onChangeText={(v) => updateField("pkgWeight", v)}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Cantidad</Text>
                <TextInput
                  style={styles.input}
                  value={formData.pkgQuantity}
                  onChangeText={(v) => updateField("pkgQuantity", v)}
                  placeholder="1"
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <View style={styles.btnRow}>
              <TouchableOpacity style={[styles.submitBtn, styles.backBtn]} onPress={prevStep}>
                <Text style={styles.submitBtnText}>Atrás</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={() => validateStep2() && nextStep()}
              >
                <Text style={styles.submitBtnText}>Siguiente</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      case 3:
        return (
          <View>
            <Text style={styles.sectionTitle}>Revisión de Envío</Text>
            <View style={styles.reviewBox}>
              <Text style={styles.reviewLabel}>Destinatario:</Text>
              <Text style={styles.reviewValue}>{formData.recipientName}</Text>
              <Text style={styles.reviewLabel}>Dirección:</Text>
              <Text style={styles.reviewValue}>{formData.address}</Text>
              <Text style={styles.reviewLabel}>Teléfono:</Text>
              <Text style={styles.reviewValue}>{formData.phone || "N/A"}</Text>
              <Text style={styles.reviewLabel}>Referencia:</Text>
              <Text style={styles.reviewValue}>{formData.reference1 || "N/A"}</Text>
              <View style={styles.divider} />
              <Text style={styles.reviewLabel}>Paquete:</Text>
              <Text style={styles.reviewValue}>
                {PACKAGE_TYPES.find((t) => t.value === formData.pkgType)?.label} - {formData.pkgContent}
              </Text>
              <Text style={styles.reviewValue}>
                {formData.pkgWeight} lb · {formData.pkgQuantity} unidad(es)
              </Text>
            </View>
            <View style={styles.btnRow}>
              <TouchableOpacity style={[styles.submitBtn, styles.backBtn]} onPress={prevStep}>
                <Text style={styles.submitBtnText}>Atrás</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleCreateShipment}
                disabled={submitting}
              >
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Confirmar y Generar</Text>}
              </TouchableOpacity>
            </View>
          </View>
        );
      case 4:
        return (
          <View style={styles.centered}>
            <Text style={styles.successTitle}>¡Guía Generada!</Text>
            <Text style={styles.successSubtitle}>ID de Guía: {guideId}</Text>
            <TouchableOpacity
              style={styles.downloadBtn}
              onPress={() => Alert.alert("Descarga", "Descargando PDF de la guía...")}
            >
              <Text style={styles.submitBtnText}>Descargar Guía</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.submitBtn, styles.backBtn, { marginTop: 20 }]} onPress={() => { setGuideId(null); setFormData(initialState); setStep(1); }}>
              <Text style={styles.submitBtnText}>Crear otro envío</Text>
            </TouchableOpacity>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Nuevo Envío</Text>
          <Text style={styles.stepIndicator}>Paso {step} de 4</Text>
          {renderStep()}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7fa" },
  flex: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "800", color: "#1976d2" },
  stepIndicator: { fontSize: 14, color: "#666", marginBottom: 16, marginTop: 4 },
  label: { fontSize: 14, fontWeight: "600", color: "#333", marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#333",
    backgroundColor: "#fff",
  },
  row: { flexDirection: "row", gap: 12, marginTop: 12 },
  col: { flex: 1 },
  divider: { height: 1, backgroundColor: "#e0e0e0", marginVertical: 15 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#333", marginBottom: 12 },
  typeRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  typeBtnActive: { backgroundColor: "#1976d2", borderColor: "#1976d2" },
  typeBtnText: { fontSize: 14, color: "#555" },
  typeBtnTextActive: { color: "#fff", fontWeight: "700" },
  submitBtn: {
    backgroundColor: "#1976d2",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 24,
  },
  backBtn: { backgroundColor: "#607d8b" },
  btnRow: { flexDirection: "row", gap: 12, marginTop: 24 },
  submitBtnText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  reviewBox: { backgroundColor: "#fff", padding: 16, borderRadius: 8, elevation: 1 },
  reviewLabel: { fontSize: 14, fontWeight: "700", color: "#666", marginTop: 8 },
  reviewValue: { fontSize: 16, color: "#333", marginBottom: 4 },
  centered: { alignItems: "center", justifyContent: "center", marginTop: 40 },
  successTitle: { fontSize: 22, fontWeight: "800", color: "#2e7d32", marginBottom: 8 },
  successSubtitle: { fontSize: 16, color: "#666", marginBottom: 24 },
  downloadBtn: {
    backgroundColor: "#2e7d32",
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: "center",
  },
});
