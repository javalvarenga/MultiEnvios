import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { logout } from "../api/auth";
import {
  fetchCourierSettings,
  updateCourierSettings,
  type CourierSettings,
} from "../api/settings";

export default function ConfigScreen() {
  const [couriers, setCouriers] = useState<CourierSettings[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const navigation = useNavigation<any>();

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchCourierSettings();
        setCouriers(data);
      } catch (err) {
        Alert.alert("Error", "No se pudo cargar la configuración de couriers");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleToggleCourier = async (courier: CourierSettings) => {
    setSaving(true);
    try {
      const newStatus = !courier.isEnabled;
      await updateCourierSettings(courier.courier, newStatus, courier.config);
      setCouriers((prev) =>
        prev.map((c) => (c.courier === courier.courier ? { ...c, isEnabled: newStatus } : c)),
      );
      Alert.alert("Éxito", "La configuración ha sido guardada correctamente");
    } catch (err) {
      Alert.alert("Error", "No se pudo actualizar el estado del courier");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Cerrar sesión",
      "¿Está seguro que desea salir?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Salir",
          style: "destructive",
          onPress: async () => {
            await logout();
            navigation.getParent()?.replace("Login");
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text>Cargando configuraciones...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView style={styles.flex}>
        <Text style={styles.title}>Configuración</Text>
        <Text style={styles.subtitle}>
          Administra couriers, credenciales y variables de configuración
        </Text>

        <Text style={styles.sectionTitle}>Couriers</Text>
        {couriers.length === 0 ? (
          <Text style={styles.emptyText}>No hay couriers configurados</Text>
        ) : (
          couriers.map((c) => (
            <View key={c.courier} style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.courierName}>{c.courier}</Text>
                  <Text style={styles.integration}>
                    Configuración persistida en servidor.
                  </Text>
                </View>
                <View style={styles.switchContainer}>
                  <Text style={styles.statusLabel}>
                    {c.isEnabled ? "Activa" : "Inactiva"}
                  </Text>
                  <Switch
                    value={c.isEnabled}
                    onValueChange={() => handleToggleCourier(c)}
                    disabled={saving}
                  />
                </View>
              </View>
            </View>
          ))
        )}

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutBtnText}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7fa" },
  flex: { flex: 1 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, fontWeight: "800", color: "#1976d2", padding: 16 },
  subtitle: { fontSize: 14, color: "#666", paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    padding: 16,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  switchContainer: {
    alignItems: "center",
    gap: 4,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
  },
  courierName: { fontSize: 18, fontWeight: "700", color: "#333" },
  integration: { fontSize: 13, color: "#888", marginTop: 4 },
  emptyText: { textAlign: "center", color: "#999", marginTop: 20 },
  logoutBtn: {
    backgroundColor: "#f44336",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 24,
  },
  logoutBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
