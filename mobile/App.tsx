import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";

const API_BASE = "http://172.22.3.200:4000";

export default function App() {
  const [phone, setPhone] = useState("+910000000001");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [token, setToken] = useState("");
  const [balance, setBalance] = useState(0);
  const [listener, setListener] = useState<any>(null);
  const [callId, setCallId] = useState("");
  const [callStatus, setCallStatus] = useState("idle");
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(false);

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  async function api(path: string, options: any = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong");
    }

    return data;
  }

  async function requestOTP() {
    try {
      setLoading(true);

      const data = await api("/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });

      setDevOtp(String(data.devOtp));
      Alert.alert("OTP Generated", `Development OTP: ${data.devOtp}`);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOTP() {
    try {
      setLoading(true);

      const data = await api("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, code: otp }),
      });

      setToken(data.token);

      Alert.alert("Success", "Login successful!");

      await loadDashboard(data.token);
    } catch (error: any) {
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadDashboard(authToken: string) {
    const authHeaders = {
      Authorization: `Bearer ${authToken}`,
    };

    const wallet = await fetch(`${API_BASE}/wallet`, {
      headers: authHeaders,
    }).then((r) => r.json());

    setBalance(wallet.balance);

    const listeners = await fetch(`${API_BASE}/listeners`, {
      headers: authHeaders,
    }).then((r) => r.json());

    const found = listeners.find((item: any) => item.id === "asha");

    setListener(found || null);
  }

  async function topUp() {
    try {
      const data = await api("/wallet/topups", {
        method: "POST",
        body: JSON.stringify({ amount: 5 }),
      });

      setBalance(data.balance);
      Alert.alert("Success", "₹5 added to your wallet!");
    } catch (error: any) {
      Alert.alert("Top-up Failed", error.message);
    }
  }

  async function startCall() {
    try {
      const data = await api("/calls", {
        method: "POST",
        body: JSON.stringify({ listener_id: "asha" }),
      });

      setCallId(data.call.id);
      setCallStatus("active");
      setElapsed(0);

      await refreshWallet();

      Alert.alert("Call Started", "You are connected to Asha!");
    } catch (error: any) {
      Alert.alert("Call Failed", error.message);
    }
  }

  async function refreshWallet() {
    const data = await api("/wallet");
    setBalance(data.balance);
  }

  async function sendHeartbeat() {
    try {
      const data = await api(`/calls/${callId}/heartbeat`, {
        method: "POST",
      });

      setBalance(data.balance);
      setElapsed(data.elapsedSeconds);

      if (data.status === "ended") {
        setCallStatus("ended");
        setCallId("");
        Alert.alert("Call Ended", "Your wallet balance is insufficient.");
      }
    } catch (error: any) {
      console.log("Heartbeat error:", error.message);
    }
  }

  async function endCall() {
    try {
      await api(`/calls/${callId}/end`, {
        method: "POST",
      });

      setCallStatus("ended");
      setCallId("");

      await refreshWallet();

      Alert.alert("Call Ended", "Your call has ended.");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  }

  useEffect(() => {
    if (callStatus !== "active" || !callId) return;

    const timer = setInterval(() => {
      setElapsed((previous) => previous + 1);
    }, 1000);

    const heartbeat = setInterval(() => {
      sendHeartbeat();
    }, 15000);

    return () => {
      clearInterval(timer);
      clearInterval(heartbeat);
    };
  }, [callStatus, callId]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>PULSE</Text>
        <Text style={styles.subtitle}>Connect. Talk. Feel Better.</Text>

        {!token ? (
          <View style={styles.card}>
            <Text style={styles.heading}>Welcome</Text>
            <Text style={styles.description}>
              Login to your Pulse account
            </Text>

            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone Number"
              keyboardType="phone-pad"
            />

            <TouchableOpacity style={styles.button} onPress={requestOTP}>
              <Text style={styles.buttonText}>Generate OTP</Text>
            </TouchableOpacity>

            {devOtp !== "" && (
              <>
                <Text style={styles.description}>
                  Development OTP: {devOtp}
                </Text>

                <TextInput
                  style={styles.input}
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="Enter OTP"
                  keyboardType="number-pad"
                />

                <TouchableOpacity
                  style={styles.button}
                  onPress={verifyOTP}
                >
                  <Text style={styles.buttonText}>Verify & Login</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.heading}>My Wallet</Text>

              <Text style={styles.balance}>₹{balance}</Text>

              <Text style={styles.description}>Available Balance</Text>

              <TouchableOpacity style={styles.button} onPress={topUp}>
                <Text style={styles.buttonText}>Add ₹5</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.heading}>Available Listener</Text>

              <Text style={styles.listenerName}>
                {listener?.name || "Asha"}
              </Text>

              <Text style={styles.description}>
                Your Pulse Listener
              </Text>

              {callStatus !== "active" ? (
                <TouchableOpacity
                  style={styles.button}
                  onPress={startCall}
                  disabled={balance < 1}
                >
                  <Text style={styles.buttonText}>Start Call</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <Text style={styles.timer}>
                    {formatTime(elapsed)}
                  </Text>

                  <Text style={styles.description}>
                    Call in progress
                  </Text>

                  <TouchableOpacity
                    style={styles.endButton}
                    onPress={endCall}
                  >
                    <Text style={styles.buttonText}>End Call</Text>
                  </TouchableOpacity>
                </>
              )}

              {callStatus === "ended" && (
                <Text style={styles.description}>
                  Previous call ended.
                </Text>
              )}
            </View>
          </>
        )}

        {loading && <ActivityIndicator size="large" />}

        <Text style={styles.footer}>
          Pulse Mobile Engineering Assessment
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F5FA",
  },
  content: {
    padding: 24,
    paddingTop: 65,
  },
  logo: {
    fontSize: 38,
    fontWeight: "bold",
    textAlign: "center",
    color: "#3454D1",
  },
  subtitle: {
    textAlign: "center",
    color: "#777",
    marginBottom: 30,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    borderRadius: 18,
    marginBottom: 20,
    elevation: 3,
  },
  heading: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#222",
  },
  description: {
    color: "#777",
    marginVertical: 10,
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: "#DDD",
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#3454D1",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
  },
  endButton: {
    backgroundColor: "#D93636",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  balance: {
    fontSize: 40,
    fontWeight: "bold",
    color: "#3454D1",
  },
  listenerName: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#3454D1",
  },
  timer: {
    fontSize: 42,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 20,
  },
  footer: {
    textAlign: "center",
    color: "#999",
    marginTop: 20,
    marginBottom: 30,
  },
});