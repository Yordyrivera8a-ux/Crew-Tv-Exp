import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { adminFetch } from "@/hooks/use-admin-auth";

interface Order {
  id: number;
  sessionId: string;
  status: string;
  total: string;
  customerName?: string;
  customerEmail?: string;
  paymentId?: string;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  paid: "text-green-400 border-green-400/40",
  pending: "text-yellow-400 border-yellow-400/40",
  failed: "text-red-400 border-red-400/40",
  cancelled: "text-white/30 border-white/20",
};

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch("/admin/orders")
      .then((r) => r.json())
      .then((d) => { setOrders((d as { orders: Order[]; total: number }).orders); setTotal((d as { orders: Order[]; total: number }).total); })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="mb-8">
          <p className="text-xs tracking-[0.5em] text-white/40 mb-1">GESTIÓN</p>
          <h1 className="text-3xl font-black tracking-tighter uppercase">
            Pedidos <span className="text-white/30 text-xl">({total})</span>
          </h1>
        </div>

        <div className="border border-white/10 overflow-x-auto">
          <table className="w-full text-xs tracking-widest">
            <thead>
              <tr className="border-b border-white/10 text-white/40">
                <th className="text-left px-4 py-3"># PEDIDO</th>
                <th className="text-left px-4 py-3">CLIENTE</th>
                <th className="text-left px-4 py-3">TOTAL</th>
                <th className="text-left px-4 py-3">ESTADO</th>
                <th className="text-left px-4 py-3">FECHA</th>
                <th className="text-left px-4 py-3">PAGO ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-white/30">CARGANDO...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-white/30">SIN PEDIDOS AÚN</td>
                </tr>
              ) : orders.map((o) => (
                <tr key={o.id} className="hover:bg-white/3 transition-colors">
                  <td className="px-4 py-3 font-bold">#{o.id}</td>
                  <td className="px-4 py-3">
                    <div>{o.customerName || "—"}</div>
                    <div className="text-white/30">{o.customerEmail || ""}</div>
                  </td>
                  <td className="px-4 py-3">${Number(o.total).toLocaleString("es-CO")}</td>
                  <td className="px-4 py-3">
                    <span className={`border px-2 py-0.5 ${STATUS_COLORS[o.status] ?? "text-white/40 border-white/20"}`}>
                      {o.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-white/40">
                    {new Date(o.createdAt).toLocaleDateString("es-CO")}
                  </td>
                  <td className="px-4 py-3 text-white/30 truncate max-w-[120px]">
                    {o.paymentId || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
