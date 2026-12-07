import { useState } from "react";
import { Card, Typography, Input, Button, App as AntApp } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { login } from "../auth";

const { Title, Text } = Typography;

interface LoginScreenProps {
  onLogin: () => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState("demo@multienvios.gt");
  const [password, setPassword] = useState("demo123");
  const [loading, setLoading] = useState(false);
  const { message } = AntApp.useApp();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      message.error("Ingrese email y contraseña");
      return;
    }
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      onLogin();
    } catch (err) {
      message.error("Correo o contraseña incorrectos. Por favor, intente de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)",
        padding: 24,
      }}
    >
      <Card
        style={{ 
          width: "100%", 
          maxWidth: 400, 
          borderRadius: 16, 
          boxShadow: "0 10px 25px rgba(0,0,0,0.2)" 
        }}
        styles={{ body: { padding: 40 } }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <Title level={3} style={{ color: "#1976d2", marginBottom: 8, fontWeight: 700 }}>
            MULTIENVÍOS GT
          </Title>
          <Text type="secondary" style={{ fontSize: 14 }}>Inicie sesión para continuar</Text>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Input
            size="large"
            prefix={<MailOutlined style={{ color: "#1976d2" }} />}
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            style={{ borderRadius: 8 }}
          />
          <Input.Password
            size="large"
            prefix={<LockOutlined style={{ color: "#1976d2" }} />}
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onPressEnter={handleLogin}
            style={{ borderRadius: 8 }}
          />
          <Button
            type="primary"
            size="large"
            block
            loading={loading}
            onClick={handleLogin}
            style={{ 
              borderRadius: 8, 
              height: 45, 
              fontWeight: 600, 
              backgroundColor: "#1976d2",
              boxShadow: "0 4px 6px rgba(25, 118, 210, 0.3)"
            }}
          >
            Ingresar
          </Button>
          <Text type="secondary" style={{ textAlign: "center", fontSize: 12, opacity: 0.8 }}>
            Usuario demo: demo@multienvios.gt / demo123
          </Text>
        </div>
      </Card>
    </div>
  );
}
