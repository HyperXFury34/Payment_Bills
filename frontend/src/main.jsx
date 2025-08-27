import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";

const API = import.meta.env.VITE_API || "http://localhost:4001";

function useAuth() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const login = async (email, password) => {
    const { data } = await axios.post(`${API}/auth/login`, { email, password });
    localStorage.setItem("token", data.token);
    setToken(data.token);
  };
  return { token, login, logout: () => { localStorage.removeItem("token"); setToken(""); } };
}

function Invoices({ token }) {
  const headers = { Authorization: `Bearer ${token}` };
  const { data: invoices } = useQuery({
    queryKey: ["invoices"],
    queryFn: async () => (await axios.get(`${API}/invoices`, { headers })).data
  });
  if (!invoices) return <p>Loading...</p>;
  return (
    <div>
      <h2>Invoices</h2>
      <ul>
        {invoices.map(i => (
          <li key={i.id}>{i.number} — {i.customer} — ${i.amount/100} — {i.status}</li>
        ))}
      </ul>
    </div>
  );
}

function KPIs({ token }) {
  const headers = { Authorization: `Bearer ${token}` };
  const { data } = useQuery({
    queryKey: ["kpis"],
    queryFn: async () => (await axios.get(`${API}/kpis`, { headers })).data
  });
  if (!data) return null;
  return (
    <div style={{ marginTop: 16 }}>
      <h3>KPIs</h3>
      <p>Total Paid: ${data.totalPaid/100}</p>
      <p>Outstanding: ${data.outstanding/100}</p>
    </div>
  );
}

function App() {
  const { token, login, logout } = useAuth();
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("secret123");

  if (!token) {
    return (
      <div style={{ maxWidth: 320, margin: "40px auto" }}>
        <h1>Payments Dashboard</h1>
        <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" /><br/>
        <input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="Password" /><br/>
        <button onClick={()=>login(email, password)}>Login</button>
        <p style={{ fontSize: 12, opacity: 0.7 }}>Make sure the backend is running. First register via API if needed.</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 720, margin: "24px auto" }}>
      <button onClick={logout}>Logout</button>
      <Invoices token={token} />
      <KPIs token={token} />
    </div>
  );
}

const qc = new QueryClient();
createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={qc}><App/></QueryClientProvider>
);
